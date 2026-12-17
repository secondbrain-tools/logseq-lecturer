// Test App: renders the component ID so a browser check can see the mount.
export function mountComponent({ host, componentId }) {
  host.textContent = 'fixture-simulator: ' + componentId;
  return { dispose: () => { host.textContent = ''; } };
}
