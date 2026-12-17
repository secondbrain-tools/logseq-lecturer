export class RibbonSaves {
  #tail = Promise.resolve();
  #pending = new WeakMap();
  #generation = 0;

  invalidate() {
    this.#generation++;
  }

  enqueue(run) {
    const generation = this.#generation;
    const result = this.#tail.then(() => {
      if (generation !== this.#generation) throw new Error('Graph changed before saving.');
      return run();
    });
    this.#tail = result.catch(() => {});
    return result;
  }

  requestSave(drafts, key, draft, write, acknowledge, automatic = false) {
    const pending = this.#pending.get(draft);
    if (pending) return pending;
    const lineage = draft.lineage ?? (draft.lineage = {});
    const result = this.enqueue(async () => {
      if (!drafts.has(key) || drafts.get(key).lineage !== lineage) return false;
      if (automatic && lineage.failed) return false;
      try {
        lineage.verified = await write(lineage.verified);
      } catch (error) {
        lineage.failed = true;
        throw error;
      }
      lineage.failed = false;
      if (drafts.get(key) === draft) drafts.delete(key);
      acknowledge(lineage.verified);
      return true;
    });
    this.#pending.set(draft, result);
    const clear = () => this.#pending.delete(draft);
    result.then(clear, clear);
    return result;
  }
}

