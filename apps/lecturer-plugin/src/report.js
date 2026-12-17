/** Append-only operation history. No graph API calls and no implicit clear on errors.
 * Routine start-up messages are shown for the current session but never persisted. */
export const ROUTINE_MESSAGE = /^(Ready\. Lecturer |Start-value tracking ready:)/;
export class OperationReport {
  constructor({ render = () => {}, storage = null, key = 'logseq-lecturer-operation-history-v1', maxChars = 524288, clock = () => new Date().toISOString() } = {}) {
    Object.assign(this, { render, storage, key, maxChars, clock }); this.text = ''; this.persisted = ''; this.storageAvailable = Boolean(storage);
    try { this.persisted = this.text = storage?.getItem(key) || ''; } catch { this.storageAvailable = false; }
    this.render(this.text);
  }
  append(message) { return this.add(message, true); }
  /** Show a start-up or housekeeping message without adding it to the persisted history. */
  routine(message) { return this.add(message, false); }
  add(message, persist) {
    const entry = `[${this.clock()}] ${String(message)}`;
    const grow = text => {
      const next = text ? `${text}\n${entry}` : entry;
      return next.length > this.maxChars ? '[Older history truncated at the local storage limit]\n' + next.slice(-this.maxChars) : next;
    };
    this.text = grow(this.text); if (persist) this.persisted = grow(this.persisted);
    this.commit(persist); return entry;
  }
  begin(label) { this.append(`----- ${label} -----`); }
  error(message) { this.append(`ERROR\n${String(message)}`); }
  clear() { this.text = ''; this.persisted = ''; this.commit(true); }
  snapshot() { return this.text; }
  commit(persist = true) {
    this.render(this.text);
    if (persist && this.storageAvailable) try { this.storage.setItem(this.key, this.persisted); } catch { this.storageAvailable = false; }
  }
}
/** The latest meaningful entry for the collapsed report: no timestamp, section marker or routine message. */
export function summaryLine(text) {
  const lines = String(text).split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim().replace(/^\[[^\]]+\]\s*/, '');
    if (!line || /^-+ .* -+$/.test(line) || ROUTINE_MESSAGE.test(line) || line === 'ERROR') continue;
    return line;
  }
  return '';
}
export function availableReportStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}
/**
 * Coalesce repeated calls into at most one call per interval (leading and trailing).
 * The operation report can hold up to 512 KiB; re-rendering it for every appended line
 * kept the plugin's main thread busy for seconds during Install schema.
 */
export function coalesce(fn, { interval = 100, now = () => Date.now(), setTimer = (f, ms) => setTimeout(f, ms) } = {}) {
  let pending = false, last = -Infinity;
  const run = () => { pending = false; last = now(); fn(); };
  return () => {
    if (pending) return;
    const wait = interval - (now() - last);
    if (wait <= 0) { run(); return; }
    pending = true; setTimer(run, wait);
  };
}
