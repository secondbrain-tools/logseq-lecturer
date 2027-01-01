/* One command installs one complete layout. Navigation is an explicit page operation. */
globalThis.LecturerBrowserController = function (layout, plan, view) {
  'use strict';
  let state = layout.initial(plan);
  function dispatch(command) {
    try {
      if (command.type === 'reload' || command.type === 'open') {
        view.navigate(state.entries[command.page], command.type);
        return;
      }
      const next = command.type === 'restore' ? layout.initial(plan) : layout.transition(state, command);
      view.project(next, command);
      state = next;
    } catch (error) {
      view.message(error.message);
    }
  }
  return {dispatch, get state() { return state; }};
};
