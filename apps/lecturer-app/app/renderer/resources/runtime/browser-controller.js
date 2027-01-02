/* One command installs one complete layout. Navigation is an explicit page operation. */
globalThis.LecturerBrowserController = function (layout, plan, view) {
  'use strict';
  let state = layout.initial(plan);
  function address(value) {
    const raw = value.trim();
    const authority = /^https?:\/\/([^/?#]+)/i.exec(raw)?.[1];
    if (authority && !authority.includes('@') && !/[\\\s\x00-\x1f\x7f]/.test(raw)) {
      try {
        const url = new URL(raw);
        const hostname = url.hostname.replace(/\.$/,'');
        if (hostname && !hostname.startsWith('.') && !hostname.endsWith('.') && !hostname.includes('..')
            && !url.username && !url.password && url.port !== '0') return url;
      } catch { /* Do not repeat a potentially private input in the error. */ }
    }
    throw Error('Enter a full HTTP or HTTPS address without credentials and with a valid port.');
  }
  function dispatch(command) {
    try {
      if (['reload','open','navigate','reset-address'].includes(command.type)) {
        const entry = state.entries[command.page];
        const editing = command.type === 'navigate';
        if (editing && entry.source === 'code-server') throw Error('The editor address is managed by the session.');
        view.navigate(entry, command.type, editing ? address(command.url) : null);
        return true;
      }
      const next = command.type === 'restore' ? layout.initial(plan) : layout.transition(state, command);
      view.project(next, command);
      state = next;
    } catch (error) {
      view.message(error.message);
      return false;
    }
  }
  return {dispatch, get state() { return state; }};
};
