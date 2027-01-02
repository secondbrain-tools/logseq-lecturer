import {liveCodingPair,applyLiveCodingPreset} from './browser-fields.js';
import {refreshScope} from './refresh-scope.js';
import {changeNotice} from './change-notice.js';
import {RibbonSaves} from './ribbon-saves.js';
import {assignStructureTag,structureAction} from './structure-actions.js';
import {saveTextOnLeave} from './ribbon-text-input.js';
import {formattingEntry,codeDetail} from './formatting-presentation.js';
import {ribbonModel,ribbonPosition,fieldValueState,ribbonPlacement,ribbonFieldLabel,ribbonFieldSize,ribbonChoiceLabel,ribbonHelpProperty,ribbonSelectState,ribbonEmptyLabel,ribbonControl,ribbonFieldScope,ribbonRetiredValues} from './ribbon-model.js';
import {ribbonNavigation,markFieldValue,updateTabIndicator,ribbonGroup,ribbonFieldContainer,updateDetailIndicators,ribbonChoiceControl,placeValueWord,ribbonAlignGrid,linkTool,decorateRibbonGroup,markFieldScope,arrangeRibbonGroups,retiredValuesNotice,suggestSiteIcon} from './ribbon-view.js';
import {linkedEdit,linearInDocument,linearControl,joinPlan,joinDescription,captionDraftOpen} from './ribbon-linking.js';
import {PropertyPicker} from './property-picker.js';
import {parseStructuralTagList} from './native-structural-tags.js';
import {DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT} from '../config/native-controls.js';
import {formatNativeDiagnostics} from './native-diagnostics.js';
import {labelWithGlyph} from './property-glyph.js';
import {DefaultSettings} from './default-settings.js';
import {DefaultsUI} from './defaults-ui.js';
import { ThemeBridge } from './theme.js';
import { DEFAULT_OUTLINE_MODE } from '../config/appearance.js';
import { OutlineControls } from './outline-controls.js';
import { AuthoringController } from './authoring-controller.js';
import { initializeDefaults } from './authoring-defaults.js';
import { syncNativeType, nativeTypeKey } from './native-type.js';
import { resolvedDateMode, resolveDateLabel, isoDate } from './publication-metadata.js';
import { VisibilityMigration, visibilitySnapshot, LEGACY_VISIBILITY } from './visibility.js';
import { familyTags, familyState, switchTagFamily } from './tag-selector.js';
import { fieldIsRelevant, orderedFields, availableChoices, editorGroup } from './field-ui.js';
import { appendPropertyHelp,disposePropertyHelp } from './property-help.js';
import { withContentContext } from './content-context.js';
import { validateAuthoringValue, completeLength } from './authoring-contract.js';
import { retiredInputDiagnostics, withoutRetiredValues } from './authoring-scope.js';
import { availablePresets, preparePreset } from './authoring-presets.js';
import { browserContext, appIdSuggestions, outlineModel, saveOutlineField, saveRibbonText, isOutputCaption, typeContext } from './outline-fields.js';
import {artifactListControl,showAppIdSuggestions} from './artifact-list-control.js';
import {appComponentTitle,documentFallbackHint} from './app-component-display.js';
import { OperationReport, availableReportStorage, coalesce, summaryLine, ROUTINE_MESSAGE } from './report.js';
import { errorDetails } from './errors.js';
import { launch, VERSION, errorText } from './startup.js';
import definition from '../config/schema.js';
import shippedStyles from '../config/styles.js';
import { resolveSchema, normalizePrefix, attr, entityId, entityUuid, entityIdent, entityTitle, authoredTitle, referenceIds, inheritedPropertyKeys } from './model.js';
import { LogseqGateway, decodePropertyValue, directTagIds, propertyReferenceIds } from './api.js';
import { SchemaInstaller } from './installer.js';
import { schemaFingerprint, deriveSetupStatus, summarizePlan, optionsDiffer } from './setup-status.js';
import { SettingsStore } from './store.js';
import { StyleController, validateStyles, tagKeyClosure } from './style-engine.js';
import { nodeCandidates } from './node-candidates.js';

const $ = id => document.getElementById(id);
const element = (tag, text, className) => {
  const node = document.createElement(tag); if (text != null) node.textContent = text;
  if (className) node.className = className; return node;
};
let reportText = '';
const renderReport = coalesce(() => {
  const view = $('report'); if (!view) return;
  const follow = view.scrollHeight - view.scrollTop - view.clientHeight < 50;
  view.textContent = reportText;
  if (follow) view.scrollTop = view.scrollHeight;
  const latest = $('report-latest');
  if (latest) latest.textContent = summaryLine(reportText);
});
/** Routine start-up and housekeeping messages stay visible but are not persisted. */
const routineAware = message => ROUTINE_MESSAGE.test(String(message)) ? journal.routine(message) : journal.append(message);
/** Show an outcome next to the action that started it; failures use the error style. */
function showResult(id, text, failed = false) {
  const node = $(id); if (!node) return;
  node.textContent = text || ''; node.hidden = !text; node.classList.toggle('failed', Boolean(failed));
}
/** The report starts collapsed; errors open it so their details are never hidden. */
function setReportExpanded(open) {
  const toggle = $('toggle-report'), body = $('report-body'); if (!toggle || !body) return;
  toggle.setAttribute('aria-expanded', String(open)); body.hidden = !open;
  const latest = $('report-latest'); if (latest) latest.hidden = open;
  if (open) { const view = $('report'); if (view) view.scrollTop = view.scrollHeight; }
}
const journal = new OperationReport({ storage:availableReportStorage(), render:text => { reportText = text; renderReport(); } });
const report = message => journal.append(message);
const append = report;
const handled = (fn, resultId) => async (...args) => {
  try { return await fn(...args); }
  catch (error) {
    journal.error(errorDetails(error));
    if (resultId && !error?.resultShown) showResult(resultId, errorText(error), true);
    setReportExpanded(true);
    window.__logseqLecturer?.note(errorText(error));
    console.error('[Lecturer]', error);
  }
};

async function main({ sdk, note }) {
  const theme=new ThemeBridge({sdk,targetDocument:document,onStatus:text=>{const status=$('theme-status');if(status)status.textContent=text;}});
  theme.start();
  const schema = await resolveSchema(definition);
  const gateway = new LogseqGateway(sdk, { onDiagnostic:append });
  const setupGateway = new LogseqGateway(sdk, { onDiagnostic:append, schemaSetup:true });
  const store = new SettingsStore(sdk);
  const fingerprint = schemaFingerprint(schema);
  const installer = new SchemaInstaller(gateway, schema, store, append, { setupGateway, fingerprint });
  const visibilityMigration = new VisibilityMigration(installer);
  let currentGraph=null, setupReview=null;
  let migrationPreview=null, showAllFields=false, inspectorRibbonState=null, inspectorPicker=null;
  const inspectorDrafts = new Map();
  const off = [];
  let runtimePromise = null, selection = null, selectionToken = null, panelOpen = false, disposed = false, graphProbe = null;
  let settings = { tagPrefix: 'll.', enableStyles: true, showLabels: true, nativeAuthoring:true, inlineControls:true, compactNativeControls:true, showSlideReferences:true, nativeStructuralTags:DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT, outlineMode:DEFAULT_OUTLINE_MODE, ...sdk.settings };
  let styles = shippedStyles;
  if (settings.stylesJson) {
    try { styles = validateStyles(JSON.parse(settings.stylesJson), schema); }
    catch (error) { append('Saved styles are invalid; using shipped styles. ' + error.message); }
  }
  async function runtime(force = false) {
    if (force) runtimePromise = null;
    if (!runtimePromise) {
      const current = installer.inventory().catch(error => {
        if (current === runtimePromise) runtimePromise = null;
        throw error;
      });
      runtimePromise = current;
    }
    return runtimePromise;
  }
  const decorator = new StyleController(sdk, gateway, schema, styles, runtime, () => settings, text => { $('style-status').textContent = text; }, { isBusy:()=>installer.busy });
  const defaultService=new DefaultSettings({schema,gateway,installer,store,getRuntime:runtime,onMessage:append});
  const getDefaults=token=>defaultService.get(token);
  const authoring=new AuthoringController({gateway,installer,schema,getRuntime:runtime,beginBaseline:()=>outline.beginBaseline(),enabled:()=>settings.nativeAuthoring,getDefaultSettings:getDefaults,onTagged:event=>outline.requestAutoEdit(event),onMessage:routineAware,onComplete:()=>{decorator.schedule();outline.schedule();}});
  const ribbonSaves = new RibbonSaves();
  const outline=new OutlineControls({ribbonSaves,sdk,gateway,installer,schema,getRuntime:runtime,settings:()=>settings,openInspector:(uuid,key)=>openField(uuid,key),visibilityMigration,onMessage:append,getDefaultSettings:getDefaults,onDiagnostics:publishNativeDiagnostics,assignTag});
  outline.start();
  const defaultsUI=new DefaultsUI({schema,service:defaultService,gateway,onMessage:append,onSaved:async()=>{runtimePromise=null;outline.schedule();}});
  const saveSettings = patch => { settings = { ...settings, ...patch }; sdk.updateSettings(patch); };
  const bind = (id, fn, event = 'click', resultId) => $(id).addEventListener(event, handled(fn, resultId));
  const ownTagKeys = (node, inv) => {
    const ids = new Set(directTagIds(node));
    return schema.tags.filter(t => inv.tags.has(t.key) && ids.has(entityId(inv.tags.get(t.key)))).map(t => t.key);
  };
  const renderSettings = () => {
    $('prefix').value = settings.tagPrefix; $('current-prefix').textContent = settings.tagPrefix;
    $('prefix-example').textContent = `#${settings.tagPrefix}Slide`;
    $('enable-styles').checked = settings.enableStyles;
    $('show-labels').checked = settings.showLabels;
    $('inline-controls').checked = settings.inlineControls;
    $('compact-native-controls').checked = settings.compactNativeControls;
    $('native-structural-tags').value = settings.nativeStructuralTags ?? DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT;
    $('outline-mode').value = settings.outlineMode;
    $('styles-json').value = JSON.stringify(styles, null, 2);
  };
  let currentTab = 'setup', returnTab = 'help';
  function selectTab(name) {
    if (name === 'inspector') $('inspector-tab').hidden = false;
    if (name === 'diagnostics' && currentTab !== 'diagnostics') returnTab = currentTab;
    currentTab = name;
    for (const tab of document.querySelectorAll('.tab')) tab.classList.toggle('active', tab.id === name);
    for (const button of document.querySelectorAll('[data-tab]')) {
      const active = button.dataset.tab === name;
      button.classList.toggle('active', active); button.setAttribute('aria-selected', String(active));
      button.tabIndex = active || (name === 'diagnostics' && button.dataset.tab === returnTab) ? 0 : -1;
    }
  }
  // Tablist keyboard model: arrows and Home/End move between visible tabs and activate them.
  document.querySelector('nav[role=tablist]').addEventListener('keydown', event => {
    const tabs = [...document.querySelectorAll('nav [role=tab]')].filter(tab => !tab.hidden);
    const index = tabs.indexOf(document.activeElement); if (index < 0) return;
    const next = { ArrowRight:index + 1, ArrowLeft:index - 1, Home:0, End:tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault(); const tab = tabs[(next + tabs.length) % tabs.length]; tab.focus(); tab.click();
  });
  for (const button of document.querySelectorAll('[data-tab]')) button.addEventListener('click', handled(async () => {
    selectTab(button.dataset.tab);
    if (button.dataset.tab === 'defaults') await defaultsUI.load();
    if (button.dataset.tab === 'inspector') await renderInspector();
  }));
  $('catalogue-panel').addEventListener('toggle', handled(async () => { if ($('catalogue-panel').open) await renderCatalogue(); }));
  for (const id of ['help-diagnostics','footer-diagnostics']) bind(id, () => { selectTab('diagnostics'); $('diagnostics-back').focus(); });
  bind('diagnostics-back', () => { selectTab(returnTab); document.querySelector(`[data-tab=${returnTab}]`)?.focus(); });
  for (const link of document.querySelectorAll('[data-help]')) link.addEventListener('click', handled(() => {
    selectTab('help'); const target = $(link.dataset.help); target?.scrollIntoView({ block:'start' });
  }));
  bind('save-defaults',()=>defaultsUI.save(),'click','defaults-status');
  $('defaults').addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 's' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); $('save-defaults').click(); }
  });
  bind('defaults-only-set',()=>defaultsUI.filter($('defaults-only-set').checked),'change');
  bind('reload-defaults',()=>defaultsUI.load({discard:true}));
  bind('defaults-tag',()=>defaultsUI.changeTag(defaultsUI.tag),'change');
  async function updateGraphLabel() {
    const token = await gateway.requireDb();
    const graph = await gateway.read('App.getCurrentGraph', () => sdk.App.getCurrentGraph());
    $('graph').textContent = `Graph: ${graph.name || token}`;
    currentGraph = token; renderSetupStatus();
    return token;
  }
  async function captureSelection(uuid) {
    const token = await gateway.graphToken();
    let node;
    if (uuid) node = await gateway.block(uuid);
    else {
      const selected = await gateway.read('Editor.getSelectedBlocks', () => sdk.Editor.getSelectedBlocks());
      node = (Array.isArray(selected) && selected[0]) || await gateway.read('Editor.getCurrentBlock', () => sdk.Editor.getCurrentBlock()) || await gateway.read('Editor.getCurrentPage', () => sdk.Editor.getCurrentPage());
      node = node && entityUuid(node) ? await gateway.block(entityUuid(node)) : null;
    }
    if (token !== await gateway.graphToken()) throw new Error('Graph changed while reading selection. Select the node again.');
    selection = node ? entityUuid(node) : null; selectionToken = token;
  }
  async function selectedNode() {
    const target = selection, token = selectionToken;
    if (!target) return null;
    if (token !== await gateway.graphToken()) throw new Error('The selection belongs to a different graph. Select the node again.');
    const node = await gateway.block(target);
    if (target !== selection || token !== selectionToken) throw new Error('Selection changed while loading. Refresh the selected node.');
    return node;
  }
  async function openField(uuid,key){
    await open('inspector',uuid);
    $('property-editor').dispatchEvent(new CustomEvent('ll-reveal-field',{detail:key}));
    const input=document.getElementById('field-'+key);if(!input)return;
    const row=input.closest('.field-row');if(row?.hidden){const toggle=document.getElementById('show-all-fields');if(toggle&&!toggle.checked){toggle.checked=true;toggle.dispatchEvent(new Event('change'));}}
    for(let p=input.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
    input.scrollIntoView({block:'nearest'});input.focus({preventScroll:true});
  }
  async function assignTag(action) {
    try {
      await ribbonSaves.enqueue(()=>installer.exclusive(async()=>{
        const session=await installer.session();
        const inv=await runtime(true);
        const node=await assignStructureTag(action,schema,inv,gateway,session);
        outline.tagAssigned(action);
        if(settings.nativeAuthoring){
          authoring.acknowledgeTag(node,inv.tags.get(action.key),session.token);
          await initializeDefaults(gateway,session,action.uuid,schema,inv,[action.key],append,{overrides:getDefaults(session.token)});
        }
      }));
    } catch(error) {
      journal.error(errorDetails(error));
      sdk.UI.showMsg(errorText(error),'error');
      return false;
    } finally {
      decorator.schedule();
      outline.schedule(0);
    }
  }

  async function openToolbar() {
    const trigger=outline.doc?.querySelector('.ll-toolbar-trigger');
    if(!trigger || !outline.menu)return open();
    if(outline.menu.trigger===trigger)return outline.menu.close();
    const showPageAction=outline.menu.openToolbar(trigger,()=>open());
    try {
      const graph=await gateway.graphToken();
      const uuid=await gateway.currentPageUuid();
      if(uuid){
        // Opening Settings must not trigger full schema discovery.
        const inv=outline.inventory?.graph===graph?outline.inventory.inv:await installer.inventory({tags:schema.tags,properties:[]});
        if(inv.tags.has('publication')){
          const action=await structureAction(await gateway.block(uuid),schema,inv,await gateway.parentEdges(),gateway,true);
          if(action && graph===await gateway.graphToken())return showPageAction(()=>assignTag({...action,graph}));
        }
      }
    } catch(error) { note('Page action unavailable: '+errorText(error)); }
    showPageAction(null);
  }
  async function open(tab = 'setup', uuid) {
    if(tab==='toolbar')return openToolbar();
    // Start capturing context before focus moves, but never await it to show Setup.
    const captured = tab === 'inspector' ? captureSelection(uuid).catch(error => {
      selection = null; selectionToken = null; throw error;
    }) : Promise.resolve();
    const target = tab === 'catalogue' ? 'help' : tab;
    panelOpen = true; sdk.showMainUI(); selectTab(target); renderSettings();
    if (target === 'setup') renderSetupStatus();
    if (tab === 'inspector') { await captured; await renderInspector(); }
    else if (tab === 'catalogue') { $('catalogue-panel').open = true; await renderCatalogue(); }
    // Setup, Help, Styles and Diagnostics do NOT read the whole schema.
  }
  let nativeDiagnosticText='';
  function publishNativeDiagnostics(result){
    const build=globalThis.__logseqLecturerBuild;
    nativeDiagnosticText=formatNativeDiagnostics({...result,build:{version:VERSION,fingerprint:build?.fingerprint||'source',entry:build?.entry||'source entry'}});
    $('native-diagnostics-report').textContent=nativeDiagnosticText;
    $('native-diagnostics-status').textContent='Snapshot complete. Native controls and graph data were not changed.';
    $('copy-native-diagnostics').disabled=false;$('save-native-diagnostics').disabled=false;
    journal.begin('Native controls diagnostics (read-only)');append(nativeDiagnosticText);
    panelOpen=true;sdk.showMainUI();selectTab('diagnostics');
  }
  bind('diagnose-native-controls',async()=>{
    const button=$('diagnose-native-controls');button.disabled=true;
    $('native-diagnostics-status').textContent='Reading current schema and mounted controls; no changes are being applied.';
    try{publishNativeDiagnostics(await outline.diagnoseNativeControls());$('native-diagnostics-status').textContent='Snapshot complete. Native controls and graph data were not changed.';}
    catch(error){$('native-diagnostics-status').textContent='Inspection failed; the last snapshot below (if any) was not replaced. '+errorText(error);throw error;}
    finally{button.disabled=false;}
  });
  bind('copy-native-diagnostics',async()=>{
    if(!nativeDiagnosticText)throw new Error('Run native-controls diagnostics first.');
    try{await navigator.clipboard.writeText(nativeDiagnosticText);}catch{throw new Error('Clipboard unavailable. Use Save native report.');}
  });
  bind('save-native-diagnostics',()=>{
    if(!nativeDiagnosticText)throw new Error('Run native-controls diagnostics first.');
    const url=URL.createObjectURL(new Blob([nativeDiagnosticText],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=`logseq-lecturer-${VERSION}-native-controls.txt`;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
  });
  function close() { panelOpen = false; sdk.hideMainUI({ restoreEditingCursor: true }); }
  bind('close', close);
  // Escape closes the panel, except while a form field or an open menu owns the key.
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    const target = event.target;
    if (target?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable=true], .ll-outline-menu')) return;
    close();
  });
  const installProgress = $('install-progress'), installBar = $('install-progress-bar');
  const installStatus = $('install-progress-status'), installStep = $('install-progress-step');
  const installNote = $('install-progress-note');
  let installWaitTimer, installRunning = false, reviewTimer, reviewRun = 0, checkFailedGraph = null;
  function hideInstallProgress() {
    clearTimeout(installWaitTimer);
    installProgress.hidden = true;
  }
  function setInstallProgress({ completed, total, phase, detail }) {
    if (installProgress.hidden) return;
    clearTimeout(installWaitTimer);
    const status = `Phase ${completed + 1} of ${total} · ${phase}`;
    if (installStatus.textContent !== status) installStatus.textContent = status;
    installBar.max = total;
    installBar.value = completed;
    installBar.setAttribute('aria-valuetext', `${completed} of ${total} phases complete`);
    installStep.textContent = detail;
    installNote.textContent = '';
    installWaitTimer = setTimeout(() => {
      installNote.textContent = 'Still working on this step.';
    }, 8000);
  }
  // Setup status: derived from the plugin-local checkpoint only; never a graph read.
  // Ordinary reviews keep the current prefix; only Rename tag prefix uses the Maintenance input.
  let reviewMode = 'update';
  const setupOptions = (mode = reviewMode) => ({ prefix:mode === 'rename' ? normalizePrefix($('prefix').value) : settings.tagPrefix, resetNames:$('reset-names').checked, hideEmpty:$('hide-empty-lecturer').checked });
  const currentOptions = mode => { try { return setupOptions(mode); } catch { return null; } };
  const sameOptions = (a, b) => Boolean(a && b) && a.prefix === b.prefix && a.resetNames === b.resetNames && a.hideEmpty === b.hideEmpty;
  function setupResult(text) { const node = $('setup-result'); node.textContent = text || ''; node.hidden = !text; }
  function renderLegacyNotice() {
    const counts = migrationPreview && migrationPreview.graph === currentGraph ? migrationPreview.counts : null;
    const legacy = counts ? (counts.exact ?? 0) + (counts.inherited ?? 0) + (counts.review ?? 0) : 0;
    $('legacy-notice').hidden = !legacy;
    $('legacy-notice-text').textContent = legacy ? `${legacy} ${legacy === 1 ? 'block still uses' : 'blocks still use'} the old visibility fields.` : '';
  }
  function renderSetupStatus() {
    $('options-changed').hidden = !optionsDiffer({ resetNames:$('reset-names').checked, hideEmpty:$('hide-empty-lecturer').checked });
    renderLegacyNotice();
    const primary = $('setup-primary'), secondary = $('setup-secondary');
    if (!currentGraph) {
      $('setup-status-title').textContent = 'Connecting to Logseq...'; $('setup-status-text').textContent = '';
      primary.hidden = secondary.hidden = $('setup-content-note').hidden = true; return null;
    }
    const status = installRunning && !installProgress.hidden
      ? { kind:'installing', title:'Installing schema', text:'' }
      : deriveSetupStatus({ checkpoint:store.get(currentGraph), fingerprint, checkFailed:checkFailedGraph === currentGraph });
    $('setup-status').dataset.status = status.kind;
    $('setup-status-title').textContent = status.title;
    $('setup-status-text').textContent = status.text;
    const blocked = !$('setup-review').hidden || installRunning;
    primary.hidden = !status.primary || blocked;
    if (status.primary) { primary.textContent = status.primary.label; primary.dataset.action = status.primary.action; }
    secondary.hidden = !status.secondary || blocked;
    if (status.secondary) { secondary.textContent = status.secondary.label; secondary.dataset.action = status.secondary.action; }
    $('setup-content-note').hidden = primary.hidden || status.primary.action !== 'review';
    return status;
  }
  const REVIEW_MESSAGES = {
    running:'Reviewing changes. Nothing is written yet.',
    ready:'These changes will be made:',
    empty:'Nothing needs to change.',
    blocked:'The installation is blocked:',
    failed:'The review could not be completed. Review again; the operation report shows the cause.',
    stale:'Options or the graph changed. Review the changes again before installing.'
  };
  function showReview(kind, { summary, full } = {}) {
    clearTimeout(reviewTimer);
    $('setup-review').hidden = false; $('setup-review').dataset.state = kind;
    $('setup-review-status').textContent = REVIEW_MESSAGES[kind];
    $('setup-review-lines').replaceChildren(...(kind === 'ready' ? summary.lines.map(line => element('li', line)) : []));
    const conflicts = $('setup-review-conflicts');
    conflicts.replaceChildren(...(kind === 'blocked' ? summary.conflicts.map(line => element('li', line)) : []));
    conflicts.hidden = kind !== 'blocked';
    const notes = $('setup-review-notes'); notes.textContent = summary?.notesLine ?? '';
    notes.hidden = !summary?.notesLine || !['ready','empty','blocked'].includes(kind);
    $('setup-review-safe').hidden = kind !== 'ready';
    $('setup-review-details').hidden = !full; $('setup-review-details').open = false;
    $('setup-review-report').textContent = full ?? '';
    const confirm = $('confirm-install');
    confirm.hidden = $('setup-backup-note').hidden = kind !== 'ready';
    confirm.textContent = summary?.onlyRenames ? 'Rename now' : deriveSetupStatus({ checkpoint:store.get(currentGraph), fingerprint }).kind === 'unchecked' ? 'Install now' : 'Update now';
    $('review-again').hidden = !['failed','stale','blocked'].includes(kind);
    $('review-verify').hidden = kind !== 'empty';
    if (kind === 'running') reviewTimer = setTimeout(() => {
      $('setup-review-status').textContent = 'Still waiting for Logseq. Nothing is written yet.';
    }, 8000);
    renderSetupStatus();
  }
  function closeReview() {
    clearTimeout(reviewTimer); reviewRun++; setupReview = null;
    $('setup-review').hidden = true; renderSetupStatus();
  }
  function invalidateReview() {
    if ($('setup-review').hidden || $('setup-review').dataset.state === 'running') return;
    if (setupReview || $('setup-review').dataset.state === 'ready') { setupReview = null; showReview('stale'); }
  }
  async function runReview(mode = 'update') {
    reviewMode = mode;
    const options = setupOptions(mode), run = ++reviewRun;
    $('setup-status').scrollIntoView?.({ block:'nearest' });
    setupResult(''); setupReview = null; showReview('running');
    try {
      await schemaOperation('Preview changes (read-only)', async () => {
        const plan = await installer.preview(options.prefix, { resetNames:options.resetNames, hideEmptyFields:options.hideEmpty });
        const full = formatPlan(plan); report(full);
        if (run !== reviewRun) return;
        if (plan.token !== currentGraph || !sameOptions(options, currentOptions(mode))) { showReview('stale'); return; }
        const summary = summarizePlan(plan);
        if (summary.conflicts.length) showReview('blocked', { summary, full });
        else if (summary.empty) showReview('empty', { summary, full });
        else { setupReview = { graph:plan.token, options, mode }; showReview('ready', { summary, full }); }
      });
    } catch (error) {
      if (run === reviewRun) showReview('failed');
      throw error;
    }
  }
  async function runVerify() {
    setupResult('');
    await schemaOperation('Verify stored schema (read-only)', async () => {
      const result = await installer.verify();
      report(verificationText(result));
      checkFailedGraph = result.ok ? null : currentGraph;
      const outcome = result.ok ? 'Check passed. The stored Lecturer tags and fields are complete.' : `Check found ${result.problems.length} problem(s). The operation report lists them.`;
      setupResult(outcome); if ($('setup-maintenance').open) showResult('maintenance-result', outcome, !result.ok);
    });
    if (!$('setup-review').hidden) closeReview(); else renderSetupStatus();
  }
  async function schemaOperation(label, fn) {
    if (installer.busy) throw new Error('Another Lecturer operation is running.');
    if (label !== 'Preview changes (read-only)') invalidateReview();
    const controls = ['setup-primary','setup-secondary','confirm-install','review-again','review-verify','verify-schema','hide-empty-fields','preview-uninstall','uninstall','clear-report','prefix','reset-names','hide-empty-lecturer','preview-visibility','apply-visibility'];
    for (const id of controls) $(id).disabled = true;
    journal.begin(label);
    try { return await fn(); }
    finally {
      for (const id of controls) $(id).disabled = false;
      updateGuards();
      runtimePromise = null; decorator.invalidate(); outline.invalidate();
      authoring.invalidate();
      try { await authoring.prime(); } catch(error) { append('Start-value tracking paused: '+errorText(error)); }
    }
  }
  const verificationText = result => [
    result.ok ? 'Stored schema verification passed.' : 'Stored schema is incomplete.',
    ...Object.keys(result.expected).map(key => `${key}: ${result.counts[key]}/${result.expected[key]}`),
    ...result.problems, ...result.warnings.map(w => 'WARNING: ' + w)
  ].join('\n');
  async function runInstall(options) {
    setupResult('');
    await schemaOperation('Install / update', async () => {
      report('Installing / updating schema. Do not switch graphs or edit schema definitions.');
      installProgress.hidden = false; installRunning = true;
      installStatus.textContent = ''; installStep.textContent = ''; installNote.textContent = ''; installBar.value = 0;
      renderSetupStatus();
      let result;
      try {
        result = await installer.install(options.prefix, {
          resetNames:options.resetNames, hideEmptyFields:options.hideEmpty, onProgress:setInstallProgress
        });
      } finally {
        clearTimeout(installWaitTimer);
        installRunning = false;
        const status = renderSetupStatus();
        if (!result && !installProgress.hidden) {
          // Preflight can fail before the installer saves a checkpoint.
          if (status?.kind === 'stopped') {
            installStatus.textContent = '';
            if (installStep.textContent === status.lastStep) installStep.textContent = '';
            installNote.textContent = '';
          } else {
            installStatus.textContent = 'Installation stopped';
            installNote.textContent = 'Review changes before trying again.';
          }
        }
      }
      if (!installProgress.hidden) {
        installBar.value = installBar.max;
        installBar.removeAttribute('aria-valuetext');
        installStatus.textContent = 'Installation complete';
        installStep.textContent = '';
        installNote.textContent = '';
      }
      saveSettings({ tagPrefix:result.prefix });
      checkFailedGraph = null; runtimePromise = null; renderSettings(); renderSetupStatus();
      report(verificationText(result.verification));
      report('Installation complete. Stored tag-property assignments were verified. Existing content and custom labels were preserved.');
      if(options.hideEmpty)report('Native empty Lecturer fields are configured to stay hidden. Reload Logseq to refresh its native property display.');
      try { await renderCatalogue(); } catch (error) { append('Catalogue refresh failed after successful installation: ' + errorText(error)); }
    });
  }
  const optionsChanged = () => { invalidateReview(); renderSetupStatus(); };
  const prefixError = text => { $('prefix-error').textContent = text || ''; $('prefix-error').hidden = !text; };
  bind('prefix', () => {
    prefixError('');
    try { $('prefix-example').textContent = '#' + normalizePrefix($('prefix').value) + 'Slide'; }
    catch { $('prefix-example').textContent = 'Invalid prefix'; }
    optionsChanged();
  }, 'input');
  bind('review-rename', () => {
    let next;
    try { next = normalizePrefix($('prefix').value); }
    catch (error) { prefixError(error.message); return; }
    if (next === settings.tagPrefix) { prefixError(`Enter a prefix that differs from the current one (${settings.tagPrefix}).`); return; }
    prefixError('');
    return runReview('rename');
  });
  bind('apply-options', () => runReview('update'));
  bind('reset-names', optionsChanged, 'change');
  bind('hide-empty-lecturer', optionsChanged, 'change');
  bind('setup-primary', () => $('setup-primary').dataset.action === 'verify' ? runVerify() : runReview());
  bind('setup-secondary', () => $('setup-secondary').dataset.action === 'verify' ? runVerify() : runReview());
  bind('verify-schema', runVerify);
  bind('review-verify', runVerify);
  bind('review-again', () => runReview(reviewMode));
  bind('cancel-review', closeReview);
  bind('confirm-install', async () => {
    const review = setupReview, options = review ? currentOptions(review.mode) : null;
    if (!review || review.graph !== currentGraph || !sameOptions(review.options, options)) { setupReview = null; showReview('stale'); return; }
    setupReview = null; clearTimeout(reviewTimer); $('setup-review').hidden = true;
    await runInstall(options);
  });
  bind('open-legacy-conversion', () => {
    $('setup-maintenance').open = true; $('visibility-migration').open = true;
    $('visibility-migration').scrollIntoView({ block:'nearest' });
  });
  bind('hide-empty-fields',()=>schemaOperation('Hide empty Lecturer fields only',async()=>{
    showResult('maintenance-result','');
    const result=await installer.configureEmptyDisplay();
    report(`Native display complete: ${result.verified}/${result.total} verified, ${result.sent} changed. Reload Logseq to refresh its native property display. Content, tags and choices were not changed.`);
    showResult('maintenance-result',`Display setting applied to ${result.verified} of ${result.total} fields. Reload Logseq to see it.`);
  }),'click','maintenance-result');
  bind('preview-uninstall', () => schemaOperation('Check uninstall blockers (read-only)', async () => {
    showResult('uninstall-check-result','');
    const p = await installer.previewUninstall();
    report(p.blockers.length ? 'Uninstall blocked:\n' + p.blockers.join('\n') : `No external uses found. ${p.entities.length} schema entities are eligible for removal. Nothing deleted.`);
    showResult('uninstall-check-result', p.blockers.length
      ? `Removal is blocked by ${p.blockers.length} use(s) in your content. The operation report lists them. Nothing was deleted.`
      : `No uses found. ${p.entities.length} unused definitions can be removed. Nothing was deleted.`, p.blockers.length > 0);
  }),'click','uninstall-check-result');
  bind('uninstall', () => schemaOperation('Uninstall unused schema', async () => {
    showResult('uninstall-result','');
    await installer.uninstall($('confirm-uninstall').value);
    $('confirm-uninstall').value = ''; runtimePromise = null;
    report('Unused Lecturer schema removed. The extension itself remains installed.');
    $('uninstall-panel').open = false; showResult('uninstall-check-result','');
    showResult('uninstall-result','Unused Lecturer tags and fields were removed. The extension remains installed; disable it in Logseq to finish.');
    renderSetupStatus();
    await renderCatalogue();
  }),'click','uninstall-check-result');
  function updateGuards() {
    $('uninstall').disabled = $('confirm-uninstall').value !== 'UNINSTALL';
    const previewReady = Boolean(migrationPreview) && migrationPreview.graph === currentGraph;
    $('apply-visibility').disabled = !previewReady || !$('migration-backup').checked;
    $('apply-visibility-guard').textContent = !previewReady ? 'Run Preview conversion first.' : $('migration-backup').checked ? 'Ready to convert the exact values found by the preview.' : 'Confirm the backup to enable the conversion.';
  }
  const guardWhenIdle = () => { if (!installer.busy) updateGuards(); };
  $('confirm-uninstall').addEventListener('input', guardWhenIdle);
  $('migration-backup').addEventListener('change', guardWhenIdle);
  for (const [id,key] of [['enable-styles','enableStyles'], ['show-labels','showLabels']]) bind(id, () => {
    saveSettings({ [key]: $(id).checked }); decorator.invalidate();outline.schedule();
  }, 'change');
  bind('compact-native-controls',()=>{saveSettings({compactNativeControls:$('compact-native-controls').checked});outline.schedule();},'change');
  bind('apply-native-structural-tags',()=>{
    try {
      const identifiers=parseStructuralTagList($('native-structural-tags').value);
      saveSettings({nativeStructuralTags:identifiers.join('\n')});outline.schedule();$('native-structural-dirty').hidden=true;
      $('native-structural-tags').value=identifiers.join('\n');
      $('native-structural-status').textContent=identifiers.length
        ?'Saved exact structural-tag exceptions. Fields, unknown parents and explicit native access remain protected.'
        :'Saved an empty list. All extra tags and parents now keep native controls available.';
      report('Structural-tag policy saved locally. No graph data changed. Run Diagnose native controls for a fresh snapshot.');
    }catch(error){$('native-structural-status').textContent=error.message;throw error;}
  });
  bind('reset-native-structural-tags',()=>{
    saveSettings({nativeStructuralTags:DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT});
    $('native-structural-tags').value=DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT;outline.schedule();
    $('native-structural-status').textContent='Restored Page and Root. No graph data changed.';
  });
  bind('inline-controls',()=>{saveSettings({inlineControls:$('inline-controls').checked});outline.invalidate();},'change');
  bind('outline-mode',()=>{saveSettings({outlineMode:$('outline-mode').value});outline.setDefaultMode(settings.outlineMode);},'change');
  let stylesBeforeReset = null;
  const stylesError = text => { $('styles-error').textContent = text || ''; $('styles-error').hidden = !text; };
  const markStylesDirty = dirty => { $('styles-dirty').hidden = !dirty; };
  function parseStylesText(text) {
    try { return JSON.parse(text); }
    catch (error) {
      const at = /position (\d+)/.exec(error.message), line = /line (\d+) column (\d+)/.exec(error.message);
      let where = line ? `line ${line[1]}, column ${line[2]}` : '';
      if (!where && at) { const before = text.slice(0, Number(at[1])).split('\n'); where = `line ${before.length}, column ${before.at(-1).length + 1}`; }
      throw new Error(`The style configuration is not valid JSON${where ? ' at ' + where : ''}. The applied styles are unchanged.`);
    }
  }
  function applyStyles(value, message) {
    styles = value; decorator.styles = styles;
    saveSettings({ stylesJson: value === shippedStyles ? '' : JSON.stringify(styles) }); decorator.invalidate();
    stylesError(''); markStylesDirty(false); report(message);
  }
  bind('apply-styles', () => {
    stylesError(''); showResult('styles-result','');
    try { applyStyles(validateStyles(parseStylesText($('styles-json').value), schema), 'Style configuration validated and applied. No graph data changed.'); }
    catch (error) { stylesError(errorText(error)); throw error; }
    stylesBeforeReset = null; $('undo-reset-styles').hidden = true;
    showResult('styles-result','Styles applied to the editor.');
  });
  bind('reset-styles', () => {
    if (styles !== shippedStyles) stylesBeforeReset = styles;
    applyStyles(shippedStyles, 'Shipped styles restored.'); renderSettings();
    $('undo-reset-styles').hidden = !stylesBeforeReset;
    showResult('styles-result', stylesBeforeReset ? 'Shipped styles restored. Undo brings back your previous configuration.' : 'Shipped styles are already in use.');
  });
  bind('undo-reset-styles', () => {
    if (!stylesBeforeReset) return;
    applyStyles(stylesBeforeReset, 'Previous style configuration restored.'); stylesBeforeReset = null; renderSettings();
    $('undo-reset-styles').hidden = true; showResult('styles-result','Previous style configuration restored.');
  });
  $('styles-json').addEventListener('input', () => markStylesDirty(true));
  $('styles-json').addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); $('apply-styles').click(); }
  });
  $('native-structural-tags').addEventListener('input', () => { $('native-structural-dirty').hidden = false; });
  $('style-keys').addEventListener('toggle', () => {
    const list = $('style-key-list'); if (!$('style-keys').open || list.childElementCount) return;
    for (const tag of schema.tags.filter(t => !t.legacy)) {
      const row = element('div', null, 'key-row'); row.append(element('code', tag.key), element('span', ' ' + tag.name, 'muted')); list.append(row);
    }
  });
  const fullReport = () => $('startup-diagnostics').textContent + '\n\n' + journal.snapshot();
  bind('toggle-report', () => setReportExpanded($('toggle-report').getAttribute('aria-expanded') !== 'true'));
  bind('copy-report', async () => {
    try { await navigator.clipboard.writeText(fullReport()); }
    catch { throw new Error('Clipboard permission unavailable. Use Save report, or select and copy the visible report text.'); }
  });
  bind('save-report', () => {
    const url = URL.createObjectURL(new Blob([fullReport()], {type:'text/plain;charset=utf-8'}));
    const a = document.createElement('a'); a.href = url;
    a.download = `logseq-lecturer-${VERSION}-report.txt`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  });
  bind('clear-report', () => {
    if (installer.busy) throw new Error('Wait for the current operation before clearing its report.');
    journal.clear(); report('Operation history cleared by the user.');
  });
  bind('refresh-selection', async () => { await captureSelection(); await renderInspector(); });
  const downloadJson = (name,value) => {
    const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
    const a=element('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),15000);
  };
  bind('preview-visibility',()=>schemaOperation('Preview Visibility migration (read-only)',async()=>{
    migrationPreview=await visibilityMigration.inspect();
    $('migration-status').textContent=`${migrationPreview.records.length} node(s): ${migrationPreview.counts.exact??0} exact conversions, ${migrationPreview.counts.inherited??0} inherited cleanups, ${migrationPreview.counts.review??0} need review, ${migrationPreview.counts.existing??0} already have Visibility.`;
    report($('migration-status').textContent); renderLegacyNotice();
    const review=$('migration-review'); review.replaceChildren();
    for(const record of migrationPreview.records.filter(r=>['review','existing'].includes(r.status)).slice(0,100)) {
      const button=element('button',`Review ${record.uuid.slice(0,8)} (${record.status})`);
      button.addEventListener('click',handled(()=>open('inspector',record.uuid))); review.append(button);
    }
    for(const record of migrationPreview.records) report(`${record.uuid}: ${record.status}${record.target?' -> '+record.target:''}${record.reason?' / '+record.reason:''}`);
  }));
  bind('save-migration',async()=>{
    const graph=await gateway.graphToken();
    downloadJson('lecturer-visibility-migration.json',{graph,preview:migrationPreview?.graph===graph?migrationPreview:null,backups:store.get(graph)?.visibilityBackups??[]});
  });
  bind('apply-visibility',()=>schemaOperation('Apply exact Visibility conversions',async()=>{
    if(!$('migration-backup').checked)throw new Error('Back up the graph and confirm the backup checkbox before converting values.');
    const result=await visibilityMigration.apply(migrationPreview);
    report(`Visibility migration complete: ${result.length} exact/inherited conversions. Ambiguous cases and existing unified values were left unchanged.`);
    migrationPreview=null; $('migration-backup').checked=false; renderLegacyNotice(); $('migration-status').textContent=`Converted ${result.length} value(s). Run Preview again to review remaining legacy values.`;
  }));


  async function renderCatalogue() {
    const inv = await runtime(); const container = $('catalogue-tree'); container.replaceChildren();
    const depth = new Map();
    for (const t of schema.tags) {
      const level = t.parents.length ? 1 + Math.max(...t.parents.map(p => depth.get(p) ?? 0)) : 0;
      depth.set(t.key, level);
      const row = element('div', null, 'tag-entry'); row.style.marginInlineStart = `${Math.min(level,5) * 1.1}rem`;
      const entity = inv.tags.get(t.key);
      const button = element('button', '#' + (entity ? entityTitle(entity) : settings.tagPrefix + t.name));
      button.disabled = !entity;
      button.addEventListener('click', handled(async () => { await sdk.Editor.openInRightSidebar(t.uuid); close(); }));
      row.append(button);
      if (t.abstract) row.append(element('span', 'base type', 'base-badge'));
      row.append(element('p', t.description ?? '', 'muted'));
      const fields = inheritedPropertyKeys(schema, [t.key]).map(k => schema.properties.find(p => p.key === k).label);
      if (fields.length) row.append(element('p', 'Fields: ' + fields.join(', '), 'muted'));
      if (t.contexts?.length) row.append(element('p', 'Suggested in: ' + t.contexts.map(k => schema.tags.find(x => x.key === k).name).join(', '), 'muted'));
      container.append(row);
    }
  }
  async function contextOf(node, inv, edges) {
    const known = new Map([...inv.tags].map(([k,e]) => [entityId(e),k]));
    const seen = new Set(); let parent = referenceIds(attr(node, 'block/parent'))[0] ?? referenceIds(attr(node, 'block/page'))[0];
    for (let i = 0; parent != null && i < 100 && !seen.has(parent); i++) {
      seen.add(parent); const item = await gateway.pull(parent); if (!item) break;
      const keys = tagKeyClosure(directTagIds(item), known, edges);
      if (keys.length) return keys;
      parent = referenceIds(attr(item, 'block/parent'))[0];
    }
    return [];
  }
  async function mutateSelected(fn, target = selection, token = selectionToken) {
    return ribbonSaves.enqueue(()=>installer.exclusive(async () => {
      const session = await installer.session();
      if (session.token !== token || !target || target !== selection || !await gateway.block(target)) throw new Error('Selection changed. Refresh the selected node before editing.');
      // Schema definitions are not authoring instances; prevent self-tagging via this UI.
      const inv = await runtime();
      const schemaIds = new Set([...inv.tags.values(), ...inv.properties.values(), ...inv.choices.values()].map(entityUuid));
      if (schemaIds.has(target)) throw new Error('Select an authoring node, not a Lecturer schema definition.');
      const beforeNode=await gateway.block(target);
      await session.write(() => fn(target,session));
      const after=await gateway.block(target),known=new Map([...inv.tags].map(([k,e])=>[entityId(e),k]));
      const effective=tagKeyClosure(directTagIds(after),known,await gateway.parentEdges());
      const addedIds=directTagIds(after).filter(id=>!directTagIds(beforeNode).includes(id));
      const addedKeys=tagKeyClosure(addedIds,known,await gateway.parentEdges());
      if(addedKeys.length){await initializeDefaults(gateway,session,target,schema,inv,addedKeys,append,{overrides:getDefaults(session.token)});outline.requestAutoEdit({uuid:target,graph:session.token});}
      if(effective.includes('block'))await syncNativeType(gateway,session,target,schema,schema.selectors.find(s=>s.nativeProperty==='block_type'),inv);
      decorator.schedule(); outline.schedule(); await renderInspector();
    }));
  }
  async function renderInspector() {
    const picker = $('tag-picker'), editor = $('property-editor'); inspectorPicker?.dispose();if(editor._lpRevealListener){editor.removeEventListener('ll-reveal-field',editor._lpRevealListener);delete editor._lpRevealListener;} picker.hidden=false;picker.replaceChildren(); editor.replaceChildren();
    const node = await selectedNode();
    if (!node) { $('selected-title').textContent = 'No node selected. Use the Lecturer block context menu on an authoring block.'; return; }
    $('selected-title').textContent = entityTitle(node) || entityUuid(node);
    const renderTarget = entityUuid(node), renderToken = selectionToken;
    if(inspectorRibbonState?.uuid!==renderTarget||inspectorRibbonState?.graph!==renderToken){
      const targetKey=JSON.stringify([renderToken,renderTarget]);
      inspectorRibbonState={uuid:renderTarget,graph:renderToken,active:'tag',revealed:new Set(),split:new Set(),drafts:inspectorDrafts.get(targetKey)??new Map()};
    }
    const targetKey=JSON.stringify([renderToken,renderTarget]);
    const ribbonState=inspectorRibbonState;inspectorPicker=new PropertyPicker(document);
    const inv = await runtime(), edges = await gateway.parentEdges();
    const applied = new Set(ownTagKeys(node, inv));
    const known = new Map([...inv.tags].map(([k,e]) => [entityId(e),k]));
    const effective = tagKeyClosure(directTagIds(node), known, edges);
    const context = await contextOf(node, inv, edges);
    if(effective.some(k=>schema.tags.some(t=>t.key===k&&!t.abstract))) {
      const defaults=element('button',effective.includes('publication')?'Apply missing lecture defaults':'Apply missing start values');defaults.id='apply-selected-defaults';
      defaults.addEventListener('click',handled(()=>mutateSelected((uuid,session)=>initializeDefaults(gateway,session,uuid,schema,inv,effective,append,{overrides:getDefaults(session.token)}),renderTarget,renderToken)));
      picker.append(defaults,element('p','Fills only missing values using Start values for this graph and content type. Existing values and old Date labels are preserved. Adding a Lecturer tag initializes these while native authoring controls are enabled.','muted'));
    }
    picker.append(element('h3', 'Content type'));
    picker.append(element('p', 'Choose the content function. View controls appearance; Layout arranges children. Images and code are recognized from content.', 'muted'));
    const familyKeys=new Set((schema.selectors??[]).flatMap(selector=>familyTags(schema,selector).map(t=>t.key)));
    for(const selector of schema.selectors??[]) {
      if(!effective.includes(selector.parentTag) && (effective.includes('structure') || effective.includes('configuration')))continue;
      const state=familyState(node,schema,selector,inv), row=element('div',null,'type-selector');row.dataset.llField=selector.nativeProperty;
      const label=element('label');labelWithGlyph(label,schema.properties.find(p=>p.key===selector.nativeProperty),selector.label); label.htmlFor='selector-'+selector.key;
      const input=element('select'); input.id='selector-'+selector.key;
      input.append(new Option(state.conflict?'Multiple types - choose one to resolve':'Choose a type...',state.conflict?'__conflict':''));
      input.options[0].disabled=true;
      const offered=new Set(availableChoices(schema.properties.find(p=>p.key===selector.nativeProperty),{$context:await typeContext(node,inv,edges,gateway)},state.key).map(c=>c.key));
      for(const t of state.family.filter(t=>offered.has(t.key)||state.applied.some(a=>a.key===t.key))) {
        const title=t.selectorLabel ?? t.name.split('.').at(-1).replace(/([a-z])([A-Z])/g,'$1 $2');
        const option=new Option(title,t.key); option.disabled=!inv.tags.has(t.key); input.append(option);
      }
      input.value=state.key;
      const save=element('button','Apply type');
      save.addEventListener('click',handled(()=>mutateSelected((uuid,session)=>switchTagFamily(gateway,session,uuid,schema,selector,input.value,inv),renderTarget,renderToken)));
      row.append(label,input,save,element('p','Changes the actual tag and synchronizes the native Block type field. Unrelated tags and existing property values are preserved.','muted'));
      const selectorSpec=schema.properties.find(p=>p.key===selector.nativeProperty);if(selectorSpec)appendPropertyHelp(row,selectorSpec,{value:state.key,control:input});
      if(selector.nativeProperty&&inv.properties.has(selector.nativeProperty))try{
        const nativeKey=nativeTypeKey(node,schema,selector,inv);
        if(nativeKey&&nativeKey!==state.key)row.append(element('p',`Stored native type (${nativeKey}) differs from the actual tags. Choose and Apply type to resolve. No startup reconciliation was performed.`,'note'));
      }catch(error){row.append(element('p',error.message,'note'));}
      if(state.conflict)row.append(element('p','Multiple Lecturer types are applied. No type was selected automatically.','note'));
      picker.append(row);
    }
    const choices = element('div', null, 'tag-choices');
    for (const t of schema.tags.filter(t => !t.abstract && !familyKeys.has(t.key))) {
      const installed = inv.tags.get(t.key), isApplied = applied.has(t.key);
      const recommended = context.length ? t.contexts?.some(k => context.includes(k)) : !t.contexts?.length;
      const button = element('button', (isApplied ? 'Remove ' : 'Add ') + (installed ? entityTitle(installed) : settings.tagPrefix + t.name));
      button.className = [isApplied ? 'applied' : '', recommended ? 'suggested' : ''].join(' ');
      button.title = t.description; button.disabled = !installed;
      button.addEventListener('click', handled(() => mutateSelected(uuid => isApplied ? gateway.removeBlockTag(uuid, installed) : gateway.addBlockTag(uuid, installed), renderTarget, renderToken)));
      choices.append(button);
    }
    if(effective.includes('block')) { const other=element('details',null,'other-types'); other.append(element('summary','Other Lecturer tags'),choices);picker.append(other); } else picker.append(choices);
    const contextualModel=effective.length?null:await outlineModel(node,schema,inv,gateway,edges);
    const keys = contextualModel?.keys??inheritedPropertyKeys(schema, effective);
    if(contextualModel){if(ribbonState.active==='tag')ribbonState.active=formattingEntry(contextualModel).tab;editor.append(element('p','Settings apply to matching content in this whole Logseq block. No Block tag is required.','muted'));}
    if(effective.length)for (const key of LEGACY_VISIBILITY) { const p=inv.properties.get(key); if(p && attr(node,entityIdent(p))!=null && !keys.includes(key)) keys.push(key); }
    if(!contextualModel && LEGACY_VISIBILITY.some(key=>keys.includes(key)) && inv.properties.has('visibility') && !keys.includes('visibility'))keys.push('visibility');
    if (!keys.length) { editor.append(element('p', 'Add an installed Lecturer type to see its fields.', 'muted')); return; }
    editor.append(element('h3', 'Local property values'));
    editor.append(element('p', 'Only relevant fields are shown. Save each field explicitly. Hidden fields keep their stored values; changing type never deletes them.', 'muted'));
    const allLabel=element('label',null,'check'), allToggle=element('input'); allToggle.type='checkbox'; allToggle.checked=showAllFields; allToggle.id='show-all-fields';
    allLabel.append(allToggle,document.createTextNode('Show all fields, including currently irrelevant settings')); editor.append(allLabel);
    if(LEGACY_VISIBILITY.some(key=>keys.includes(key))) editor.append(element('p','Legacy visibility values exist. Saving Visibility (or Clear local value) explicitly replaces both old values, after saving a local migration record. Use Setup to preview graph-wide exact conversions.','note'));

    const choiceIds = new Map();
    for (const p of schema.properties) for (const c of p.choices ?? []) {
      const item = inv.choices.get(c.uuid); if (item) choiceIds.set(entityId(item), c);
    }
    const referenceNodes = new Map();
    const refIds = new Set(effective.some(t=>['slide-background','block-background'].includes(t))?referenceIds(attr(node,'block/refs')):[]);
    for (const key of keys) {
      const p = schema.properties.find(x => x.key === key), installed = inv.properties.get(key);
      if (installed) for (const id of propertyReferenceIds(attr(node, entityIdent(installed)),p)) refIds.add(id);
    }
    for (const ref of await gateway.pullMany([...refIds])) referenceNodes.set(entityId(ref), ref);
    const storedValues=Object.fromEntries(schema.properties.map(p=>[p.key,inv.properties.has(p.key)?decodePropertyValue(attr(node,entityIdent(inv.properties.get(p.key))),p,choiceIds,referenceNodes):undefined]));
    const liveValues=withoutRetiredValues(structuredClone(storedValues));
    liveValues.date_mode=resolvedDateMode(liveValues);
    if(effective.includes('block'))liveValues.block_type=familyState(node,schema,schema.selectors.find(s=>s.nativeProperty==='block_type'),inv).key;
    if(['browser-pane','group'].includes(liveValues.block_type))Object.assign(liveValues,await browserContext(node,inv,edges,gateway));
    Object.assign(liveValues,withContentContext(liveValues,node,effective,referenceNodes));
    if(effective.includes('publication')&&storedValues.visibility!=null&&storedValues.visibility!=='show'){
      const notice=element('p','Existing Lecture visibility restricts export: '+String(storedValues.visibility)+'. Use Logseq native properties to inspect or reset this value.','ll-publication-restriction');editor.append(notice);
    }
    const retired=retiredInputDiagnostics(schema,effective,storedValues);
    {const notice=retiredValuesNotice(document,ribbonRetiredValues(schema,retired,storedValues));if(notice)editor.append(notice);}
    const datePreview=element('p',null,'note');datePreview.id='date-preview';
    if(effective.includes('publication'))editor.append(datePreview);
    const rows=[], groups=new Map();
    const header=element('div',null,'ll-ribbon-header');
    const appComponent=effective.includes('app-component');
    const heading=contextualModel?'Content formatting':effective.includes('slide')?'Slide':effective.includes('block')?'Block':effective.includes('publication')?'Lecture':'Settings';
    header.append(appComponent?appComponentTitle(document,storedValues.app_component_id):element('strong',heading));
    editor.append(header);if(!contextualModel&&effective.includes('block'))for(const selector of picker.querySelectorAll('.type-selector'))header.append(selector);
    if(appComponent)editor.append(documentFallbackHint(document));
    const typesDetail=element('details');typesDetail.append(element('summary','Types and start values'),picker);if(!contextualModel)editor.append(typesDetail);
    const panel=element('div',null,'ll-inspector-ribbon'),navHost=element('div'),draftBar=element('div',null,'ll-ribbon-actions');editor.append(draftBar,navHost,panel);
    const updateDraftStatus=()=>{
      updateIndicators();
      if(ribbonState.drafts.size)inspectorDrafts.set(targetKey,ribbonState.drafts);else inspectorDrafts.delete(targetKey);
      draftBar.hidden=!ribbonState.drafts.size;if(draftBar.childElementCount){draftBar.firstElementChild.textContent=`${ribbonState.drafts.size} unsaved fields`;return;}
      draftBar.append(element('span',`${ribbonState.drafts.size} unsaved fields`));
      const saveAll=element('button','Save changes'),discard=element('button','Discard drafts');saveAll.type=discard.type='button';saveAll.dataset.llExplicitCommit=discard.dataset.llExplicitCommit='true';
      discard.addEventListener('click',handled(async()=>{ribbonState.drafts.clear();inspectorDrafts.delete(targetKey);await renderInspector();}));
      saveAll.addEventListener('click',handled(async()=>{
        saveAll.disabled=true;let saved=0;
        try{for(const key of [...ribbonState.drafts.keys()]){const row=rows.find(r=>r.property.key===key);if(!row?.save)throw new Error('Field no longer editable.');await row.save();saved++;}}
        catch(error){report(`${saved} saved; ${ribbonState.drafts.size} remaining. ${error.message}`);throw error;}
        finally{saveAll.disabled=false;}
      }));draftBar.append(saveAll,discard);
    };
    const ribbonInput={context:contextualModel?.context,types:effective,values:liveValues,storedValues,all:orderedFields(schema,keys).filter(p=>inv.properties.has(p.key))};
    const pendingValues=()=>Object.fromEntries([...ribbonState.drafts].map(([key,draft])=>[key,draft.value]));
    const updateIndicators=()=>{const pending=pendingValues(),ribbon=ribbonModel(schema,ribbonInput,{active:ribbonState.active,revealed:ribbonState.revealed,split:ribbonState.split,showAll:showAllFields,pending});for(const tab of ribbon.tabs){const button=navHost.querySelector(`[data-ll-tab="${tab.key}"]`);if(button)updateTabIndicator(button,tab);}for(const {property,row}of rows)markFieldValue(row,fieldValueState(ribbonInput,property.key,pending));for(const selector of header.querySelectorAll('.type-selector[data-ll-field]'))markFieldValue(selector,fieldValueState(ribbonInput,selector.dataset.llField,pending));updateDetailIndicators(editor);};
    let extraPresets=null;
    const revealInspector=key=>{const spec=schema.properties.find(p=>p.key===key);if(!spec)return;ribbonState.revealed.add(key);const tab=ribbonPosition(spec,liveValues,effective);if(!['header','visibility'].includes(tab))ribbonState.active=tab;applyConditions();const input=document.getElementById('field-'+key)??document.getElementById('selector-'+schema.selectors.find(s=>s.nativeProperty===key)?.key);for(let parent=input?.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;input?.focus({preventScroll:true});};
    const headerTools=element('div',null,'ll-header-tools'),fieldSearch=element('button','Find a field…');fieldSearch.type='button';headerTools.append(fieldSearch);header.append(headerTools);
    fieldSearch.addEventListener('click',()=>{const current=ribbonModel(schema,ribbonInput,{active:ribbonState.active,revealed:ribbonState.revealed,split:ribbonState.split,showAll:showAllFields,pending:pendingValues()});inspectorPicker.open(fieldSearch,current.search,editor,spec=>revealInspector(spec.key));});
    if(editor._lpRevealListener)editor.removeEventListener('ll-reveal-field',editor._lpRevealListener);
    editor._lpRevealListener=event=>revealInspector(event.detail);editor.addEventListener('ll-reveal-field',editor._lpRevealListener);

    function groupFor(p) {
      const info=ribbonPlacement(p,liveValues,effective);
      if(['header','visibility'].includes(info.tab))return header;
      if(!groups.has(info.key)){const group=ribbonGroup(document,info);panel.append(group);groups.set(info.key,group);}
      return ribbonFieldContainer(document,groups.get(info.key),info,ribbonState);
    }
    function applyConditions() {
      if(effective.includes('publication'))try{datePreview.textContent='Date preview: '+(resolveDateLabel(liveValues,{generatedAt:new Date(),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone})||'(no date)')+(resolvedDateMode(liveValues)==='generation'?' - illustration only; recalculated by the exporter at generation.':'');}catch(e){datePreview.textContent='Date preview: '+e.message;}
      const ribbon=ribbonModel(schema,ribbonInput,{active:ribbonState.active,revealed:ribbonState.revealed,split:ribbonState.split,showAll:showAllFields,pending:pendingValues()});ribbonState.active=ribbon.active;
      const gridShown=rows.some(r=>r.property.key==='halign')&&rows.some(r=>r.property.key==='valign');
      for(const {property,row,input,help} of rows) {
        const role=ribbon.roles.get(property.key)?.role;
        row.hidden=ribbon.hiddenLinked.has(property.key)||gridShown&&property.key==='valign'||role!=='linear'&&!ribbonState.revealed.has(property.key)&&!fieldIsRelevant(property,liveValues,{showAll:showAllFields});
        help?.update(liveValues[property.key]);
        if(input?.tagName==='SELECT'&&!input.multiple){const empty=[...input.options].find(o=>o.value==='');if(empty)empty.textContent=ribbonEmptyLabel(property,liveValues);}
        if(property.choices&&input){const allowed=new Set(availableChoices(property,liveValues,liveValues[property.key]).map(c=>c.key));for(const option of input.options)if(option.value){const c=property.choices.find(c=>c.key===option.value);option.hidden=!allowed.has(option.value)&&!option.selected;option.disabled=!c||!inv.choices.has(c.uuid)||option.hidden;}}
      }
      for(const field of rows)field.paint?.(ribbon);
      for(const group of groups.values())group.hidden=![...group.querySelectorAll('.field-row')].some(row=>!row.hidden);
      const nav=ribbonNavigation(document,ribbon,panel,key=>{ribbonState.active=key;applyConditions();navHost.querySelector(`[data-ll-tab="${key}"]`)?.focus({preventScroll:true});});navHost.replaceChildren(nav);
      picker.hidden=false;
      for(const group of groups.values()){
        if(group.dataset.ribbonTab===ribbon.active){if(group.parentElement!==panel)panel.append(group);}
        else group.remove();
      }
      let previousGroup=null;for(const info of ribbon.groups){const group=groups.get(info.key);if(!group)continue;const next=previousGroup?previousGroup.nextElementSibling:panel.firstElementChild;if(next!==group)panel.insertBefore(group,next);previousGroup=group;}
      const entries=[];
      for(const info of ribbon.groups){
        const group=groups.get(info.key);if(!group)continue;decorateRibbonGroup(document,group,info);entries.push({info,element:group});
        const legend=group.querySelector(':scope>legend');for(const tool of legend.querySelectorAll('.ll-link-tool'))tool.remove();
        for(const field of rows)if(group.contains(field.row))markFieldScope(document,field.row,ribbonFieldScope(ribbon,field.property),info.target);
        for(const {key:linkKey}of info.links??[]){const link=ribbon.links.get(linkKey);
        const choiceProperty=schema.properties.find(q=>q.key===(link.setting.shared??link.setting.presentation));
        legend.append(linkTool(document,{state:link.state,label:link.setting.label,joinLabel:joinDescription(link,v=>ribbonChoiceLabel(choiceProperty,String(v),choiceProperty?.choices?.find(c=>c.key===String(v))?.label??String(v))),named:info.links.length>1},{
          onSplit:()=>{if(captionDraftOpen(link,ribbonState.drafts))return report('Save the caption before splitting.');ribbonState.split.add(link.setting.key);applyConditions();document.getElementById('field-'+link.setting.presentation)?.closest('.field-row')?.querySelector('.ll-choice button,select,input')?.focus({preventScroll:true});},
          onJoin:handled(async()=>{
            const plan=joinPlan(link,ribbonInput.storedValues);
            if(captionDraftOpen(link,ribbonState.drafts)||plan.some(w=>ribbonState.drafts.has(w.key)))throw new Error('Save or discard the unsaved changes of this setting before Join.');
            if(selection!==renderTarget||selectionToken!==renderToken)throw new Error('Selection changed. Refresh before joining.');
            const baseline=await outlineModel(node,schema,inv,gateway,edges);let saved=0;
            try{for(const w of plan){await ribbonSaves.enqueue(()=>saveOutlineField({gateway,installer,schema,inv,model:baseline,graph:renderToken,key:w.key,input:w.input,visibilityMigration,defaultSettings:getDefaults(renderToken)}));saved++;}}
            catch(error){report(`${saved} of ${plan.length} Join changes saved. ${error.message}`);throw error;}
            ribbonState.split.delete(link.setting.key);decorator.schedule();outline.schedule();await renderInspector();report(`${link.setting.label} joined.`);
          })}));
        }
      }
      arrangeRibbonGroups(document,panel,entries);
      if(extraPresets){extraPresets.hidden=Boolean(contextualModel);typesDetail.append(extraPresets);}
      updateDraftStatus();
    }
    allToggle.addEventListener('change',()=>{showAllFields=allToggle.checked;applyConditions();});
    for (const property of orderedFields(schema,keys)) {
      if(property.deprecated||property.key==='visibility'&&effective.includes('publication'))continue;
      const key=property.key;
      if(schema.selectors.some(selector=>selector.nativeProperty===key))continue;
      const p = schema.properties.find(x => x.key === key), installed = inv.properties.get(key);
      if (!installed) continue;
      const raw = attr(node, entityIdent(installed));
      const value = p.key==='date_mode'?resolvedDateMode(liveValues):decodePropertyValue(raw, p, choiceIds, referenceNodes)??(isOutputCaption(key)?storedValues.figure_caption:undefined);
      const row = element('div', null, 'field-row');row.dataset.llField=p.key;
      const size=ribbonFieldSize(p);if(size)row.dataset.llSize=size;
      const inputId = 'field-' + p.key;
      const label = element('label'); labelWithGlyph(label,p,ribbonFieldLabel(p,authoredTitle(p,installed) || p.label)); label.htmlFor = inputId; row.append(label);
      const fieldState={property:p,row};rows.push(fieldState);
      let input, read, listControl;
      if(p.validation==='json-artifact-list'){
        input=element('input');input.type='hidden';input.hidden=true;input.value=value??'';
        listControl=artifactListControl(document,p,input.value,raw=>{
          input.value=raw;
          input.dispatchEvent(new Event('change',{bubbles:true}));
        });
        listControl.entry.id=inputId;
        row.append(listControl.root);
        read=()=>{validateAuthoringValue(p,input.value);return input.value||null;};
      } else if (p.choices) {
        input = element('select'); input.multiple = p.cardinality === 'many';
        const menu=ribbonSelectState(p,value,liveValues);
        if (!input.multiple&&menu.empty) input.append(new Option(menu.empty.label,menu.empty.key));
        // Header segments paint their own fallback. Keep the draft empty until an explicit choice.
        const headerChoice=p.key==='visibility'||p.key==='slide_type';
        if(headerChoice)input.append(new Option('',''));
        const selected = new Set(Array.isArray(value) ? value : value == null ? [] : [value]);
        for (const c of input.multiple?availableChoices(p,liveValues,value):menu.choices) {
          const choiceEntity = inv.choices.get(c.uuid);
          const option = new Option(ribbonChoiceLabel(p,c.key,choiceEntity ? entityTitle(choiceEntity) : c.label,value,liveValues), c.key);
          option.disabled = !choiceEntity; option.selected = input.multiple?selected.has(c.key):(headerChoice?value:menu.value)===c.key;  input.append(option);
        }
        // Unknown/user-added choices must not disappear merely by opening the inspector.
        const unknown = [...selected].filter(v => !p.choices.some(c => c.key === v));
        if (unknown.length) {row.append(element('p', 'Additional custom values exist. Use native properties to edit them; opening this form preserves them.', 'note'));for(const key of unknown){const option=new Option(`Custom value: ${key}`,String(key));option.selected=true;option.disabled=true;input.append(option);}}
        read = () => {
          const selectedOptions = [...input.selectedOptions].filter(o => o.value);
          validateAuthoringValue(p,input.multiple?selectedOptions.map(o=>o.value):selectedOptions[0]?.value);
          const ids = selectedOptions.map(o => {const c=p.choices.find(c=>c.key===o.value);if(!c)throw new Error('Use Native fields to preserve or edit this custom choice.');return entityId(inv.choices.get(c.uuid));});
          return input.multiple ? (ids.length ? ids : null) : ids[0] ?? null;
        };
      } else if (p.type === 'node') {
        // The native Logseq picker remains available for very large sets.
        const validKeys = new Set(p.nodeTags ?? []);
        const restrictedIds = [...new Set([...known.keys(), ...edges.flat()])].filter(id => tagKeyClosure([id], known, edges).some(k => validKeys.has(k)));
        if (!restrictedIds.length) {
          row.append(element('p', 'Use the native Logseq Node picker for this unrestricted property.', 'muted')); groupFor(p).append(row); continue;
        }
        input = element('select'); input.multiple = p.cardinality === 'many';
        if (!input.multiple&&p.key!=='visibility') input.append(new Option(ribbonEmptyLabel(p,liveValues), ''));
        const selected = new Set(referenceIds(raw));
        const candidates = new Map((await nodeCandidates(gateway, restrictedIds)).map(e => [entityId(e),e]));
        for (const id of selected) if (!candidates.has(id) && referenceNodes.has(id)) candidates.set(id, referenceNodes.get(id));
        for (const [id,e] of candidates) {
          const option = new Option(entityTitle(e) || entityUuid(e), String(id)); option.selected = selected.has(id); input.append(option);
        }
        read = () => { const ids = [...input.selectedOptions].filter(o => o.value).map(o => Number(o.value)); return input.multiple ? ids.length ? ids : null : ids[0] ?? null; };
      } else if (p.type === 'date' && p.cardinality==='one') {
        input=element('input');input.type='date';input.value=typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)?value:'';
        read=()=>input.value?isoDate(input.value):null;
      } else if (p.cardinality === 'many' && p.type !== 'default') {
        row.append(element('p', 'Use Logseq native properties to edit this field. The schema datatype and cardinality are installed.', 'muted')); groupFor(p).append(row); continue;
      } else if (p.type === 'checkbox') {
        input = element('select');
        for (const [v,t] of [['',ribbonEmptyLabel(p,liveValues)],['true','Yes'],['false','No']]) input.append(new Option(v?ribbonChoiceLabel(p,v,t):t,v));
        input.value = value === true ? 'true' : value === false ? 'false' : '';
        read = () => input.value === '' ? null : input.value === 'true';
      } else {
        input = element(p.cardinality === 'many'||p.ui?.multiline||p.validation==='json-object' ? 'textarea' : 'input');
        input.value = value == null ? '' : Array.isArray(value) ? value.join('\n') : String(value);
        if (p.type === 'number') {
          input.type = 'number'; input.step = p.integer ? '1' : 'any';
          if (p.min != null) input.min = p.min; if (p.max != null) input.max = p.max;
        } else if (p.type === 'url') input.type = 'url';
        read = () => {
          const s = completeLength(p,input.value.trim()); if (!s) return null;
          validateAuthoringValue(p,s);
          if (p.type === 'number') {
            const n = Number(s);
            if (!Number.isFinite(n) || (p.integer && !Number.isInteger(n)) || (p.min != null && n < p.min) || (p.max != null && n > p.max)) throw new Error(`Invalid ${p.label}: check range and integer requirements.`);
            return n;
          }
          if (p.type === 'url') { try { new URL(s); } catch { throw new Error('Enter an absolute URL.'); } }
          return p.cardinality === 'many' ? s.split('\n').map(v => v.trim()).filter(Boolean) : s;
        };
      }
      if(!listControl){input.id=inputId;input.setAttribute('aria-label',authoredTitle(p,installed)||p.label);}
      fieldState.input=input;fieldState.listControl=listControl;row.append(input);
      if(p.key==='icon')suggestSiteIcon(input);
      if(p.key==='app_component_app_id'){
        let request=0;
        const refreshSuggestions=async()=>{
          const revision=++request;
          try{
            const current=await gateway.block(renderTarget);
            const suggestions=await appIdSuggestions(current,schema,inv,gateway,edges);
            if(revision===request&&selection===renderTarget&&selectionToken===renderToken&&
              await gateway.graphToken()===renderToken&&input.isConnected)showAppIdSuggestions(input,suggestions);
          }catch{if(revision===request&&input.isConnected)showAppIdSuggestions(input,[]);}
        };
        input.addEventListener('focus',()=>void refreshSuggestions());
        showAppIdSuggestions(input,await appIdSuggestions(node,schema,inv,gateway,edges));
      }
      const draft=ribbonState.drafts.get(key);
      if(draft){if(input.multiple){for(const option of input.options)option.selected=draft.value.includes(option.value);}else input.value=draft.value;listControl?.render(input.value);try{liveValues[key]=p.choices?(input.multiple?draft.value:input.value||undefined):read();}catch{}}
      let committedInput=value==null?'':Array.isArray(value)?value.join('\n'):String(value), committedRaw=raw, committedStored=storedValues?.[key];
      if(p.export?.path==='figure.caption')fieldState.refreshCaption=()=>{
        committedStored=storedValues[key];
        committedRaw=attr(node,entityIdent(installed));
        committedInput=committedStored??(isOutputCaption(key)?storedValues.figure_caption:null)??'';
        if(!ribbonState.drafts.has(key))input.value=committedInput;
      };
      const rememberDraft=()=>{
        delete row.dataset.llInvalid;
        const prior=ribbonState.drafts.get(key);
        const next=input.multiple?[...input.selectedOptions].map(o=>o.value):input.value;
        if(prior?.value===next && prior.userEdited)return;
        if(!input.multiple && next===committedInput && !prior?.lineage?.started)ribbonState.drafts.delete(key);
        else ribbonState.drafts.set(key,{value:next,raw:prior?prior.raw:committedRaw,stored:prior?prior.stored:committedStored,lineage:prior?.lineage??{},userEdited:true});
        updateDraftStatus();
      };
      input.addEventListener('input',rememberDraft);
      if(input.tagName==='SELECT'||listControl)input.addEventListener('change',rememberDraft);
      if((input.tagName==='SELECT'&&p.type!=='node'&&(!input.multiple||key==='outputs'))||(input.tagName==='INPUT'&&ribbonControl(p,{}).form==='segments')){
        // The visual control stages a draft through the hidden select; Save commits it like the list did.
        const host=element('span',null,'ll-choice-host');row.insertBefore(host,input);
        const labelText=label.lastElementChild?.textContent??'';
        const stage=(target,v)=>{if(v===undefined)return;if(target.multiple){const set=new Set(Array.isArray(v)?v:[]);for(const o of target.options)o.selected=set.has(o.value);}else if(target.tagName==='SELECT'){if(![...target.options].some(o=>o.value===''))target.append(new Option('',''));target.value=v==null?'':String(v);}else target.value=v==null?'':String(v);target.dispatchEvent(new Event('input',{bubbles:true}));target.dispatchEvent(new Event('change',{bubbles:true}));};
        const other=k=>rows.find(r=>r.property.key===k);
        fieldState.paint=ribbon=>{
          const role=ribbon.roles.get(key)?.role,link=role?ribbon.links.get(ribbon.roles.get(key).link):null,current=input.multiple?[...input.selectedOptions].map(o=>o.value).filter(Boolean):input.value===''?null:input.value;
          const name=role==='linked'&&!link.setting.shared?link.setting.label:role==='linear'?'Linear in document':labelText;
          label.querySelector('.ll-label-value')?.remove();if(label.lastElementChild)label.lastElementChild.textContent=name;
          // A field named like its group shows the group title only, as in the outline editor.
          {const placed=ribbonPlacement(p,liveValues,effective);label.toggleAttribute('data-ll-repeats-group',!placed.detail&&name===placed.label);}
          host.replaceChildren();input.hidden=false;label.classList.remove('ll-visually-hidden');fieldState.companions=[];
          if(key==='valign'&&other('halign'))return;
          // A presentation-only layout staged from the linked gallery is shown in the gallery until it is saved.
          // A saved presentation-only layout is the linked value too.
          const layoutGallery=role==='linked'&&link.setting.key==='layout'&&key===link.setting.shared;
          const staged=layoutGallery?(ribbonState.drafts.has(link.setting.presentation)?liveValues[link.setting.presentation]:link.presentationOnly??undefined):undefined;
          let control=role==='linear'?linearControl(link,current):ribbonControl(p,liveValues,staged??current);
          if(key==='halign'&&other('valign')){
            const v=other('valign');fieldState.companions=[v];input.hidden=true;label.classList.add('ll-visually-hidden');
            const grid=ribbonAlignGrid(document,{h:control,v:ribbonControl(v.property,liveValues,v.input.value===''?null:v.input.value)},writes=>{for(const w of writes)stage(other(w.key).input,w.input);});host.append(grid);fieldState.help?.describe(grid);return;
          }
          if(!['toggle','segments','gallery','swatches','outputs'].includes(control.form))return;
          input.hidden=true;if(control.form==='toggle')label.classList.add('ll-visually-hidden');
          if(control.form==='outputs'){const visual=ribbonChoiceControl(document,control,{label:name,commit:choice=>stage(input,choice)});host.append(visual);placeValueWord(label,visual);fieldState.help?.describe(visual);return;}
          const commit=role==='linear'?()=>{if(control.locked)return;for(const w of linearInDocument(current!=='flow'))stage(input,w.input);}
            :role==='linked'?choice=>{for(const w of linkedEdit(link.setting,choice,ribbonInput.storedValues)){const row=other(w.key);if(row)stage(row.input,w.input);}}
            :choice=>stage(input,choice);
          if(role==='linked')fieldState.companions=[link.setting.shared,link.setting.presentation,link.setting.document].filter(k=>k&&k!==key).map(other).filter(Boolean);
          const visual=ribbonChoiceControl(document,control,{label:control.label??name,commit,valueWord:['gallery','swatches'].includes(control.form)||['visibility','structure'].includes(key),unsetLabel:ribbonEmptyLabel(p,liveValues)});host.append(visual);placeValueWord(label,visual);fieldState.help?.describe(visual);
        };
      }
      if(p.validation==='length'&&input.tagName==='INPUT'&&!input.placeholder)input.placeholder='e.g. 2em';
      // fill-slide-footer-from-publication: an empty footer text follows the profile or the Template.
      if(/^footer_(left|center|right)$/.test(key)&&input.tagName==='INPUT')input.placeholder=ribbonEmptyLabel(p,liveValues);
      fieldState.help=appendPropertyHelp(row,ribbonHelpProperty(p,liveValues),{value:liveValues[key],control:listControl?.entry??input});
      input.addEventListener('change',()=>{
        try {
          liveValues[p.key]=p.choices?(input.multiple?[...input.selectedOptions].filter(o=>o.value).map(o=>o.value):input.value||undefined):read();
          if(p.key==='date_mode'&&!input.value)liveValues.date_mode=resolvedDateMode({...liveValues,date_mode:undefined});
          if(['text','url','textarea'].includes(input.type))fieldState.help?.update(liveValues[p.key]);else applyConditions();
        } catch { /* Saving reports invalid input; no implicit write occurs. */ }
      });
      const saveStatus=element('span',null,'muted');
      saveStatus.setAttribute('role','status');
      row.append(saveStatus);
      const buttons = element('div', null, 'actions');
      const save = element('button', 'Save'), clear = element('button', p.key==='visibility'?'Reset':'Clear local value');if(p.key==='visibility')clear.setAttribute('aria-label','Reset visibility to default');
      save.dataset.llExplicitCommit=clear.dataset.llExplicitCommit='true';
      const saveValue=async(clearValue,automatic=false)=>{
        const pending=ribbonState.drafts.get(key);
        const baselineNode=structuredClone(node);
        if(pending){if(pending.raw===undefined)delete baselineNode[entityIdent(installed)];else baselineNode[entityIdent(installed)]=pending.raw;}
        if(p.type!=='node'&&(p.choices||p.cardinality!=='many')){
          if(automatic&&!pending?.userEdited)return;
          const inputValue=clearValue?(p.choices&&p.cardinality==='many'?[]:null):completeLength(p,pending?.value??input.value);
          const write=verified=>{
            if(!automatic&&(selection!==renderTarget||selectionToken!==renderToken))throw new Error('Selection changed. Refresh before saving.');
            const baseline=verified?attr(verified.node,entityIdent(installed)):pending?pending.raw:committedRaw;
            if(baseline===undefined)delete baselineNode[entityIdent(installed)];else baselineNode[entityIdent(installed)]=baseline;
            const stored={...storedValues,[key]:verified?verified.stored:pending?pending.stored:committedStored};
            if(isOutputCaption(key)){
              Object.assign(stored,storedValues);
              for(const field of ['figure_caption','presentation_figure_caption','document_figure_caption']){
                const ident=entityIdent(inv.properties.get(field));
                baselineNode[ident]=attr(node,ident);
              }
            }
            return saveRibbonText({gateway,installer,schema,inv,model:{uuid:renderTarget,node:baselineNode,context:contextualModel?.context,storedValues:stored},graph:renderToken,key,input:inputValue,visibilityMigration,defaultSettings:getDefaults(renderToken)});
          };
          const acknowledge=result=>{
            committedInput=inputValue??'';committedRaw=attr(result.node,entityIdent(installed));committedStored=result.stored;
            ribbonInput.storedValues[key]=result.stored;
            if(p.export?.path==='figure.caption'){
              const changes=result.captionChanges??{[key]:result.stored};
              Object.assign(storedValues,changes);
              Object.assign(liveValues,changes);
              for(const field of Object.keys(changes)){
                const ident=entityIdent(inv.properties.get(field));
                node[ident]=attr(result.node,ident);
              }
              for(const row of rows)row.refreshCaption?.();
              applyConditions();
            }
            if(!ribbonState.drafts.has(key))row.dataset.llInvalid='false';
            saveStatus.textContent='Saved';updateDraftStatus();decorator.schedule();outline.schedule();
          };
          if(pending&&!clearValue){
            pending.lineage??={};pending.lineage.started=true;
            if(automatic&&pending.lineage.failed)return;
            saveStatus.textContent='Saving…';
            await ribbonSaves.requestSave(ribbonState.drafts,key,pending,write,acknowledge,automatic);
          }else if(clearValue){
            await ribbonSaves.enqueue(async()=>{
              const result=await write();
              if(ribbonState.drafts.get(key)===pending){
                ribbonState.drafts.delete(key);
                input.value='';
                if(key==='visibility'||key==='slide_type'){
                  liveValues[key]=result.stored;
                  applyConditions();
                }
              }
              acknowledge(result);
            });
          }
        }else await mutateSelected(async(uuid,session)=>{
          const latest=await gateway.block(uuid);
          if(JSON.stringify(attr(latest,entityIdent(installed)))!==JSON.stringify(attr(baselineNode,entityIdent(installed))))throw new Error('This field changed elsewhere. Refresh and review before saving.');
          const known=new Map([...inv.tags].map(([k,e])=>[entityId(e),k]));
          if(!inheritedPropertyKeys(schema,tagKeyClosure(directTagIds(latest),known,await gateway.parentEdges())).includes(key))throw new Error('The node type changed. Refresh before editing.');
          const value=clearValue?null:read();
          await gateway.setValue(uuid,installed,value,{entityId:p.type==='node'});await session.check();
          const after=await gateway.block(uuid),stored=attr(after,entityIdent(installed));
          const normalize=v=>Array.isArray(v)?JSON.stringify([...v].sort()):JSON.stringify(v??null);
          if(normalize(p.type==='node'?(referenceIds(stored).length?referenceIds(stored):null):stored)!==normalize(p.type==='node'?(value==null?null:Array.isArray(value)?value:[value]):value))throw new Error(`Stored ${p.label} failed read-back verification.`);
          if(ribbonState.drafts.get(key)===pending)ribbonState.drafts.delete(key);
        },renderTarget,renderToken);
      };
      fieldState.save=async()=>{
        if(listControl&&save.disabled)return;
        const controls=listControl?[save,...listControl.root.querySelectorAll('input,button')]:[];
        const previous=controls.map(control=>control.disabled);
        controls.forEach(control=>{control.disabled=true;});
        try{await saveValue(false);for(const companion of fieldState.companions??[])if(ribbonState.drafts.has(companion.property.key))await companion.save();}
        catch(error){saveStatus.textContent=error.message;row.dataset.llInvalid='true';updateDetailIndicators(editor);throw error;}
        finally{controls.forEach((control,index)=>{control.disabled=previous[index];});}
      };
      if(!listControl&&p.cardinality==='one')saveTextOnLeave(input,async()=>{
        try{await saveValue(false,true);}
        catch(error){saveStatus.textContent=error.message;row.dataset.llInvalid='true';updateDetailIndicators(editor);report(error.message);}
      },()=>selection===renderTarget&&selectionToken===renderToken);
      save.addEventListener('click',handled(fieldState.save));
      clear.addEventListener('click',handled(()=>saveValue(true)));
      buttons.append(save);if(!listControl)buttons.append(clear);row.append(buttons);groupFor(p).append(row);
    }
    if(liveValues.block_type==='browser'){
      const box=element('details'),project=element('input'),port=element('input');
      const preview=element('p',null,'muted'),apply=element('button','Create live coding pair');
      project.placeholder='Relative project folder';
      const mode=element('select');
      mode.setAttribute('aria-label','Preview source');
      mode.append(new Option('Local preview port','port'),new Option('Presentation service','service'));
      port.placeholder='Preview port';
      for(const field of [project,port])field.setAttribute('aria-label',field.placeholder);
      const describe=()=>{
        try{
          const [a,b]=liveCodingPair(project.value,port.value,mode.value);
          preview.textContent='Locked Editor · '+a.values.project_directory+' | Preview · '+(b.values.browser_service?'Service '+b.values.browser_service+' (select in Composition and enable in the app)':'localhost:'+b.values.port)+'. Starts no services.';
          apply.disabled=false;
        }catch(error){preview.textContent=error.message;apply.disabled=true;}
      };
      mode.onchange=()=>{
        port.placeholder=mode.value==='service'?'Service ID':'Preview port';
        port.setAttribute('aria-label',port.placeholder);
        port.value=mode.value==='service'?'vite':'';
        describe();
      };
      project.oninput=port.oninput=describe;
      describe();
      box.append(element('summary','Live Coding'),project,mode,port,preview,apply);
      editor.append(box);
      apply.onclick=handled(async()=>{
        const pair=liveCodingPair(project.value,port.value,mode.value);
        const guard=async()=>{
          if(selection!==renderTarget||selectionToken!==renderToken||await gateway.graphToken()!==renderToken)
            throw Error('Graph or selection changed.');
          const parent=await gateway.block(renderTarget);
          if(!parent||!directTagIds(parent).includes(entityId(inv.tags.get('browser')))||
              JSON.stringify(attr(parent,'block/parent'))!==JSON.stringify(attr(node,'block/parent')))
            throw Error('Browser changed. Refresh before creating the pair.');
          return parent;
        };
        const write=fn=>installer.exclusive(async()=>{
          const session=await installer.session();
          if(session.token!==renderToken)throw Error('Graph changed.');
          await guard();
          await session.write(fn);
        });
        const read=async()=>{
          const children=await gateway.browserChildren(await guard());
          return Promise.all(children.map(async child=>{
            const model=await outlineModel(child,schema,inv,gateway,edges);
            const values=Object.fromEntries(schema.properties.filter(p=>p.export?.path?.startsWith('browser.'))
              .map(p=>[p.key,model?.storedValues[p.key]]));
            return {title:entityTitle(child),uuid:entityUuid(child),kind:model?.values.block_type,model,values};
          }));
        };
        apply.disabled=true;
        try{
          await applyLiveCodingPreset(pair,{read,
            create:title=>write(()=>gateway.appendBrowserPane(renderTarget,title)),
            tag:uuid=>write(()=>gateway.addBlockTag(uuid,inv.tags.get('browser-pane'))),
            save:async(row,key,input)=>{
              await guard();
              return saveOutlineField({gateway,installer,schema,inv,model:row.model,graph:renderToken,key,input});
            }});
          preview.textContent='Editor and Preview saved and verified.';
          outline.schedule();
        }catch(error){
          const observed=await read().catch(()=>null);
          preview.textContent='Stopped. '+(observed?'Current blocks: '+observed.map(r=>r.title).join(', ')+'. ':'')+error.message;
          apply.disabled=false;
          throw error;
        }
      });
    }
    const presetModel={values:liveValues,types:effective,keys};
    const presets=availablePresets(schema,presetModel);
    if(presets.length){
      const presetRow=element('div',null,'field-group'),select=element('select'),preview=element('p',null,'muted'),stage=element('button','Preview preset'),apply=element('button','Apply preview');
      const baseline=await outlineModel(node,schema,inv,gateway,edges);let pending=[];
      apply.disabled=true;
      select.setAttribute('aria-label','Authoring preset');for(const p of presets)select.append(new Option(p.label,p.key));
      const invalidate=()=>{pending=[];apply.disabled=true;preview.textContent='Settings changed. Preview the preset again before applying it.';};
      select.addEventListener('change',invalidate);
      for(const {input}of rows)input?.addEventListener('input',()=>{if(pending.length)invalidate();});
      stage.addEventListener('click',()=>{try{
        const changes=preparePreset(schema,presetModel,select.value);
        for(const change of changes){const field=rows.find(r=>r.property.key===change.key);if(!field?.input)throw new Error('Install all preset fields first.');}
        for(const change of changes){const field=rows.find(r=>r.property.key===change.key);field.input.value=change.input;field.listControl?.render(field.input.value);const prior=ribbonState.drafts.get(change.key);ribbonState.drafts.set(change.key,{value:change.input,raw:prior?prior.raw:attr(node,entityIdent(inv.properties.get(change.key)))});liveValues[change.key]=change.input;const group=field.row.closest('details');if(group)group.open=true;}
        pending=changes;apply.disabled=!pending.length;
        preview.textContent=`Preview: ${changes.map(c=>`${c.label} → ${c.display}`).join('; ')}. Apply preview to save these settings. No content or tags were changed.`;applyConditions();
      }catch(error){preview.textContent=error.message;}});
      apply.addEventListener('click',handled(async()=>{
        const controls=[...editor.querySelectorAll('input,select,textarea,button')].map(input=>[input,input.disabled]);
        for(const [input]of controls)input.disabled=true;
        let saved=0;
        try{
          while(pending.length){
            if(selection!==renderTarget||selectionToken!==renderToken)throw new Error('Selection changed. Refresh before applying the preset.');
            const change=pending[0];
            await ribbonSaves.enqueue(()=>saveOutlineField({gateway,installer,schema,inv,model:baseline,graph:renderToken,key:change.key,input:change.input,visibilityMigration,defaultSettings:getDefaults(renderToken)}));
            pending.shift();ribbonState.drafts.delete(change.key);saved++;
          }
          decorator.schedule();outline.schedule();await renderInspector();
          report(`Preset applied: ${saved} settings saved and verified.`);
        }catch(error){preview.textContent=`${saved} settings saved; ${pending.length} remaining. ${error.message}`;throw error;}
        finally{for(const [input,disabled]of controls)input.disabled=disabled;apply.disabled=!pending.length;}
      }));
      stage.dataset.ribbonPreview='true';presetRow.append(element('h3','Authoring presets'),select,stage,apply,preview);extraPresets=presetRow;
    }
    applyConditions();
  }

  const keepOff = fn => {
    try {
      const result = fn();
      if (typeof result === 'function') off.push(result);
      else if (result?.catch) result.catch(error => note('Optional hook: ' + errorText(error)));
    } catch (error) { note('Optional hook: ' + errorText(error)); }
  };
  const changes = changeNotice(globalThis.fetch, sdk);
  function closeToolbar(){
    if(outline.menu?.trigger?.matches('.ll-toolbar-trigger'))outline.menu.close(false);
  }
  function toolbarKey(event){
    if(event.target.matches?.('.ll-toolbar-trigger') && ['Enter',' ','ArrowDown'].includes(event.key)){
      event.preventDefault();
      event.stopPropagation();
      void openToolbar();
    }
  }
  outline.doc?.addEventListener('keydown',toolbarKey,true);
  off.push(()=>outline.doc?.removeEventListener('keydown',toolbarKey,true));
  off.push(changes.dispose);
  keepOff(() => sdk.DB.onChanged(event => {
    changes.notify(event);
    const scope = refreshScope(event, outline.inventory?.definitions);
    if (!scope) runtimePromise = null;
    const refresh = outline.dataChanged(scope);
    authoring.notify(event,scope);
    if (!installer.busy) {
      decorator.dataChanged(scope);
      if (refresh) outline.scheduleEdit();
    }
  }));
  // The stylesheet is graph-wide. Navigation only changes the visible hosts.
  keepOff(() => sdk.App.onRouteChanged(() => {
    closeToolbar();
    if (decorator.lastError) decorator.schedule();
    outline.schedule(80,false);
  }));
  keepOff(() => sdk.App.onCurrentGraphChanged(handled(async () => {
    closeToolbar();
    changes.reset();
    hideInstallProgress(); closeReview(); setupResult(''); currentGraph = null; renderSetupStatus();
    authoring.invalidate(); ribbonSaves.invalidate(); installer.graphChanged(); runtimePromise = null; selection = null; selectionToken = null; migrationPreview=null;
    decorator.reset(); outline.graphChanged();
    graphProbe = null; await probeGraph();
    if(document.getElementById('defaults').classList.contains('active'))await defaultsUI.load({discard:true});
  })));
  keepOff(() => sdk.onSettingsChanged((next) => {
    const previous = settings;
    settings = { ...settings, ...next };
    if (previous.enableStyles !== settings.enableStyles || previous.showLabels !== settings.showLabels) {decorator.invalidate();outline.schedule();}
    if(previous.nativeAuthoring!==settings.nativeAuthoring){authoring.invalidate();if(settings.nativeAuthoring)void authoring.prime().catch(e=>append('Start-value tracking paused: '+errorText(e)));}
    if(previous.inlineControls!==settings.inlineControls||previous.showSlideReferences!==settings.showSlideReferences)outline.invalidate();
    if(previous.compactNativeControls!==settings.compactNativeControls||previous.nativeStructuralTags!==settings.nativeStructuralTags)outline.schedule();
    if(previous.nativeStructuralTags!==settings.nativeStructuralTags&&document.activeElement!==$('native-structural-tags'))$('native-structural-tags').value=settings.nativeStructuralTags ?? DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT;
    $('compact-native-controls').checked=settings.compactNativeControls;
    if(previous.outlineMode!==settings.outlineMode)outline.setDefaultMode(settings.outlineMode);
    $('inline-controls').checked=settings.inlineControls;$('outline-mode').value=settings.outlineMode;
    if (previous.tagPrefix !== settings.tagPrefix) $('prefix').value = settings.tagPrefix;
  }));
  async function probeGraph() {
    if (graphProbe) return graphProbe;
    graphProbe = (async () => {
      try {
        await updateGraphLabel();
        if (!disposed) { note('DB graph connection verified.'); decorator.schedule(); await authoring.prime(); }
      } catch (error) {
        if (!disposed) {
          $('graph').textContent = errorText(error); note('Graph check: ' + errorText(error));
          $('setup-status-title').textContent = 'Graph not available'; $('setup-status-text').textContent = 'Open a DB graph in Logseq. Diagnostics can retry the connection.';
        }
      }
    })();
    try { await graphProbe; } finally { graphProbe = null; }
  }
  bind('retry-graph', () => probeGraph());
  renderSettings(); renderSetupStatus();
  $('loaded-build').textContent = `Version ${VERSION} · schema ${schema.version}`;
  $('build-identity').textContent = `Version ${VERSION} / build ${globalThis.__logseqLecturerBuild?.fingerprint || 'source'} / ${globalThis.__logseqLecturerBuild?.entry || 'source entry'}`;
  if (!journal.storageAvailable) append('Local report storage unavailable. History remains readable for this session; use Copy report or Save report before reloading.');
  journal.routine(`Ready. Lecturer ${VERSION}. Loading the extension has not changed the graph.`);
  updateGuards();
  // Deliberately detach the read-only probe from SDK startup. This is plugin
  // lifecycle work, not an automatic schema install. Every rejection is handled.
  const initialProbe = setTimeout(() => { if (!disposed) void probeGraph(); }, 100);
  return { open, close, dispose() {
    ribbonSaves.invalidate();
    disposed = true; clearTimeout(initialProbe); hideInstallProgress();
    for (const fn of off) { try { fn(); } catch {} }
    disposePropertyHelp(document);inspectorPicker?.dispose(); authoring.dispose(); outline.dispose(); decorator.dispose(); theme.dispose();
  } };

}

function formatPlan(p) {
  const lines = [`Graph: ${p.token}`, `Prefix: ${p.prefix}`];
  if (p.conflicts.length) lines.push('\nBLOCKED:', ...p.conflicts);
  lines.push('\nPlanned changes:', ...(p.changes.length ? p.changes.map(c => `${c.action}: ${c.title}`) : ['No new definitions or title changes.']));
  lines.push('Install also ensures configured tag inheritance and field associations.');
  if (p.notes.length) lines.push('\nNotes:', ...p.notes);
  return lines.join('\n');
}
window.__logseqLecturer = launch(window.logseq, main, {
  report,
  diagnostics: text => { $('startup-diagnostics').textContent = text; },
  selectTab: name => {
    for (const tab of document.querySelectorAll('.tab')) tab.classList.toggle('active', tab.id === name);
  }
});
