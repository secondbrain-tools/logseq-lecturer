/** Error transport is inconsistent across host builds: Error, string or object. */
export function errorText(error) {
  if (error instanceof Error || error?.message) return String(error.message);
  if (typeof error === 'string') return error;
  try { return JSON.stringify(error) || String(error); } catch { return String(error); }
}
export function contextualError(stage, error) {
  return new Error(`${stage}\n${errorText(error)}`, { cause: error });
}
export function errorDetails(error) {
  const text = errorText(error);
  return error?.stack && !error.stack.startsWith(text) ? `${text}\n${error.stack}` : error?.stack || text;
}
