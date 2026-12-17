/** View-only decisions. No database mutation and no implicit save-on-blur. */
export function initialOutlineMode(setting){return setting==='edit'?'edit':'minimal';}
export function mayAutoCollapse(state,{automatic=true,inside=false,auxiliary=false}={}) {
  return automatic && state.mode==='edit' && !inside && !auxiliary &&
    !state.dirty && !state.saving && !state.error && !state.model?.conflict && !state.pinned;
}
export function holdsAutoCollapse(state){return state.mode==='edit'&&(state.dirty||state.saving||state.error||Boolean(state.model?.conflict)||state.pinned);}
