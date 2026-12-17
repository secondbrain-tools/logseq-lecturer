import { errorText } from './errors.js';
/** Bound read-only requests. A timeout does not cancel the host's underlying RPC.
 * Never automatically retry a write or release a write lock because of this helper.
 */
export function withTimeout(fn, ms = 8000, label = 'Logseq request') {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} did not respond within ${ms} ms. The UI remains available; check Diagnostics.`)), ms);
    Promise.resolve().then(fn).then(resolve,reject).finally(() => clearTimeout(timer));
  });
}
const TIMEOUT_TEXT = /did not respond within \d+ ms|\[deferred timeout\]/;
/** True when the error, or any wrapped cause, is a read timeout from this
 * adapter or from the host's plugin bridge. */
export function isTimeoutError(error) {
  for (let e = error, depth = 0; e && depth < 10; e = e.cause, depth++) if (TIMEOUT_TEXT.test(errorText(e))) return true;
  return false;
}
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
/** Repeat a read-only check while the host is busy. Only for reads: the
 * caller must never pass a function that writes. */
export async function retryRead(fn, { delaysMs = [], retryable = isTimeoutError, onRetry = () => {} } = {}) {
  for (let attempt = 0; ; attempt++) {
    try { return await fn(attempt); }
    catch (error) {
      if (attempt >= delaysMs.length || !retryable(error)) throw error;
      onRetry({ check: attempt + 2, total: delaysMs.length + 1, delayMs: delaysMs[attempt], error });
      await sleep(delaysMs[attempt]);
    }
  }
}
