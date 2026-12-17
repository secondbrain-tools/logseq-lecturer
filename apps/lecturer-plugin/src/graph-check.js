/**
 * Graph checks without repeated host calls. Logseq can switch the current graph
 * at any moment, so a write is preceded and followed by a check. A gateway that
 * counts its host calls confirms the graph once until it calls the host again:
 * two checks with no host call between them cover the same moment.
 * Other gateways (the test doubles) ask the host every time.
 */
export async function currentGraph(gateway) {
  return gateway.confirmedGraph ? gateway.confirmedGraph() : gateway.graphToken();
}
export async function isGraph(gateway, token) {
  return gateway.confirmGraph ? gateway.confirmGraph(token) : await gateway.graphToken() === token;
}
/** Counts every call into the SDK's App, DB and Editor APIs. */
export function countHostCalls(sdk, onCall) {
  if (!sdk || typeof sdk !== 'object') return sdk;
  // The SDK may return a new object per access; a weak cache keeps no area alive.
  const areas = new WeakMap();
  const wrap = area => {
    if (!area || typeof area !== 'object') return area;
    if (!areas.has(area)) areas.set(area, new Proxy(area, {
      get(target, name) {
        const value = Reflect.get(target, name);
        return typeof value === 'function' ? (...args) => { onCall(); return value.apply(target, args); } : value;
      }
    }));
    return areas.get(area);
  };
  // Getters run on the SDK object itself, not on the proxy.
  return new Proxy(sdk, { get(target, name) {
    const value = Reflect.get(target, name);
    return ['App', 'DB', 'Editor'].includes(name) ? wrap(value) : value;
  } });
}
