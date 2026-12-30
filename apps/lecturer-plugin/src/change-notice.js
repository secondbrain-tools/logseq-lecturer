import {entityId} from './model.js';

import {pairedEdit} from './paired-edit.js';

export function changeNotice(send = globalThis.fetch, sdk) {
  const pair = sdk && pairedEdit(sdk, send);
  let latest;
  // The random stream lives only until the plugin unloads. A range lets the
  // desktop distinguish intentional batching from an undelivered request.
  const stream = Array.from(crypto.getRandomValues(new Uint8Array(12)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  // Send only a coarse, per-stream group. Collisions just cause extra reads.
  const salt = parseInt(stream.slice(0, 8), 16);
  let groups = new Set();
  function include(event) {
    const blocks = Array.isArray(event?.blocks) ? event.blocks : [];
    const edits = Array.isArray(event?.txData) ? event.txData : [];
    if (!groups || !blocks.length && !edits.length || blocks.length + edits.length > 256) {
      groups = null;
      return;
    }
    const ids = [...blocks.map(entityId), ...edits.map(d => Array.isArray(d) ? d[0] : d?.e)];
    for (const id of ids) {
      if (!Number.isSafeInteger(id) || id <= 0) { groups = null; return; }
      const group = Math.imul(id ^ salt, 0x9e3779b1) >>> 24;
      groups.add(group.toString(16).padStart(2, '0'));
      if (groups.size > 32) { groups = null; return; }
    }
  }
  let sequence = 0, sent = 0;
  let nextSend = 0, timer, pending = false, disposed = false;
  async function flush() {
    if (disposed) return;
    nextSend = Date.now() + 25;
    pending = false;
    const first = sent + 1;
    sent = sequence;
    const hint = groups?.size ? '&groups=' + [...groups].sort().join('') : '';
    groups = new Set();
    const event = latest;
    latest = undefined;
    const path = '/lecturer/v1/changed?stream=' + stream + '&first=' + first + '&last=' + sent + hint;
    try {
      if (pair && hint && event && first === sent && await pair.deliver(event, path)) return;
      if (disposed) return;
      await send('http://127.0.0.1:12316' + path, {
        method: 'POST', mode: 'cors', credentials: 'omit', redirect: 'error',
        referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(1000)
      });
    } catch {
      nextSend = Date.now() + 500;
      // Auto Generate is optional. Its independent poll also covers lost notices.
    } finally {
      timer = undefined;
      if (pending && !disposed) schedule();
    }
  }
  function notify(event) {
    if (disposed) return;
    latest = event;
    include(event);
    sequence++;
    pending = true;
    schedule();
  }
  function schedule() {
    if (timer !== undefined) return;
    const wait = nextSend - Date.now();
    // Coalesce synchronous SDK bursts before the host starts the next render.
    if (wait <= 0) {
      timer = null;
      queueMicrotask(flush);
    } else {
      timer = setTimeout(flush, wait);
    }
  }
  return {notify, reset() { latest = undefined; pair?.reset(); }, dispose() { pair?.reset(); disposed = true; clearTimeout(timer); }};
}
