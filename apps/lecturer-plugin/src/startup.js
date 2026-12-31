import {DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT} from '../config/native-controls.js';
/** Small, graph-independent startup shell. Keep graph/schema work out of this file. */
import { errorText } from './errors.js';
import { DEFAULT_OUTLINE_MODE } from '../config/appearance.js';
export { errorText } from './errors.js';
export const VERSION = "0.11.0";
export const SETTINGS = [
  {key:'nativeStructuralTags',type:'string',default:DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT,title:'Structural tag allowlist',description:'Built-in tag IDs treated as structural, one per line. Edit in Lecturer → Appearance.'},
  {key:'compactNativeControls',type:'boolean',default:true,title:'Hide redundant native property controls',description:'Hide native property controls on nodes that only use Lecturer fields.'},
  {key:'outlineMode',type:'enum',enumChoices:['auto','minimal','edit'],enumPicker:'select',default:DEFAULT_OUTLINE_MODE,title:'Default outline view',description:'Automatic opens fields after tagging and collapses them when you leave the block.'},
  { key:'tagPrefix', type:'string', default:'ll.', title:'Tag prefix', description:'Change it in Lecturer → Setup → Options; it applies with the next installation.' },
  { key:'showSlideReferences',type:'boolean',default:true,title:'Show slide references',description:'Show each Slide\'s reference number (S1, S2, ...) in its outline controls. Lecturer problem reports use the same numbers. Display only; nothing is written to the graph.' },
  { key:'inlineControls',type:'boolean',default:true,title:'Inline progressive controls',description:'Show Lecturer fields directly in the outline.' },
      { key:'nativeAuthoring', type:'boolean', default:true, title:'Native type controls and configured start values', description:'Fill start values when you add a Lecturer tag. Existing content is not changed.' },
  { key:'enableStyles', type:'boolean', default:true, title:'Enable authoring styles', description:'Decorate Lecturer nodes without changing their content.' },
  { key:'showLabels', type:'boolean', default:true, title:'Show concept labels', description:'Show Slide, Question, Exercise and other CSS labels.' }
];

/**
 * The real SDK calls ready's callback without awaiting its returned Promise.
 * Therefore handle initialization errors INSIDE that callback, not only on ready().
 * view is injected so startup behavior can be tested without a browser or host.
 */
export function launch(sdk, initialize, view = {}, { handshakeWarningMs = 12000 } = {}) {
  const started = Date.now(), events = [], off = [];
  let actions, disposed = false, entered = false, resolveReady;
  const settled = new Promise(resolve => { resolveReady = resolve; });
  const note = text => {
    events.push(`${Date.now()-started} ms | ${text}`);
    if (events.length > 100) events.shift();
    view.diagnostics?.([`Lecturer ${VERSION}`, ...events].join('\n'));
  };
  const fail = (stage, error) => {
    const message = `${stage}: ${errorText(error)}`;
    note(message); view.report?.(message); console.error('[Lecturer]', message, error);
  };
  const register = (label, fn) => {
    try {
      const result = fn();
      if (typeof result === 'function') off.push(result);
      else if (result && typeof result.then === 'function') result.catch(error => fail(label, error));
    } catch (error) { fail(label, error); }
  };
  const invoke = (tab='setup', uuid) => {
    if (disposed) return;
    if (actions) return Promise.resolve().then(() => actions.open(tab, uuid)).catch(error => fail('Open Lecturer',error));
    register('Show setup', () => sdk.showMainUI());
    view.selectTab?.(tab === 'diagnostics' ? 'diagnostics' : 'setup');
    view.report?.('Lecturer initialization has not completed. Open Diagnostics for details.');
  };
  const dispose = () => {
    disposed = true; clearTimeout(watchdog);
    for (const fn of off.splice(0)) { try { fn(); } catch {} }
    actions?.dispose?.(); resolveReady(null);
  };
  note('Entry loaded; waiting for Logseq SDK connection.');
  const build = globalThis.__logseqLecturerBuild;
  if (build) note(`Loaded ${build.entry}; build ${build.fingerprint}; version ${build.version}.`);
  const watchdog = setTimeout(() => {
    if (!entered && !disposed) fail('SDK connection', new Error('No ready callback received. Check Logseq developer console and the loaded plugin folder.'));
  }, handshakeWarningMs);
  const onReady = () => {
    if (disposed || entered) return;
    entered = true; clearTimeout(watchdog);
    note('SDK connected. Registering settings and entry points before graph queries.');
    register('Settings schema', () => sdk.useSettingsSchema(SETTINGS));
    register('Panel position', () => sdk.setMainUIInlineStyle({ position:'fixed', zIndex:100, left:'50%', top:'5vh', transform:'translateX(-50%)', width:'min(860px, 94vw)', height:'90vh', borderRadius:'12px', boxShadow:'0 12px 60px rgba(0,0,0,0.25)' }));
    register('Toolbar model', () => sdk.provideModel({ openLecturer: () => invoke('toolbar') }));
    register('Toolbar', () => sdk.App.registerUIItem('toolbar', { key:'lecturer-toolbar', template:'<a class="button ll-toolbar-trigger" role="button" tabindex="0" aria-haspopup="menu" data-on-click="openLecturer" title="Lecturer" aria-label="Lecturer"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1 9v11a2 2 0 0 0 2 2h15M4 6v11a2 2 0 0 0 2 2h15"/><rect x="7" y="2" width="16" height="14" rx="2.5"/><path d="M14 6.8h5.5m-3.5 4.4h3.5"/></g><g fill="currentColor"><circle cx="10.8" cy="6.8" r="1.35"/><circle cx="12.8" cy="11.2" r="1.15"/></g></svg></a>' }));
    register('Configuration command', () => sdk.App.registerCommandPalette({ key:'lecturer-open', label:'Lecturer: open configuration' }, () => invoke()));
    register('Inspector command', () => sdk.App.registerCommandPalette({ key:'lecturer-inspect', label:'Lecturer: edit selected node' }, () => invoke('inspector')));
    register('Diagnostics command', () => sdk.App.registerCommandPalette({ key:'lecturer-diagnostics', label:'Lecturer: diagnostics' }, () => invoke('diagnostics')));
    register('Block menu', () => sdk.Editor.registerBlockContextMenuItem('Lecturer: type and properties', event => invoke('inspector', event?.uuid)));
    register('Slash command', () => sdk.Editor.registerSlashCommand('Lecturer: choose type', () => invoke('inspector')));
    register('Page menu', () => sdk.App.registerPageMenuItem('Lecturer: open configuration', () => invoke()));
    register('Unload handler', () => sdk.beforeunload(async () => dispose()));
    note('Entry points registered. Initializing local configuration.');
    Promise.resolve().then(() => initialize({ sdk, note })).then(result => {
      if (disposed) { result?.dispose?.(); return; }
      actions = result;
      note('Authoring UI ready. Schema installation only runs on explicit request.');
      resolveReady(actions);
    }).catch(error => {
      fail('Initialization failed', error);
      register('Show startup failure', () => sdk.showMainUI());
      resolveReady(null);
    });
  };
  try {
    if (!sdk || typeof sdk.ready !== 'function') throw new Error('Official Logseq SDK missing. Load the folder containing package.json in Logseq, not index.html.');
    const result = sdk.ready(onReady);
    if (result && typeof result.catch === 'function') result.catch(error => { fail('SDK connection failed', error); clearTimeout(watchdog); resolveReady(null); });
  } catch (error) { fail('SDK bootstrap failed', error); clearTimeout(watchdog); resolveReady(null); }
  return { settled, dispose, invoke, note, get events() { return [...events]; } };
}
