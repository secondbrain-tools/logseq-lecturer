import {RibbonSaves} from './ribbon-saves.js';
import {structureAction} from './structure-actions.js';
import {saveTextOnLeave} from './ribbon-text-input.js';
import {formattingEntry,codeDetail} from './formatting-presentation.js';
import {ribbonModel,ribbonPosition,fieldValueState,ribbonPlacement,ribbonFieldLabel,ribbonFieldSize,ribbonChoiceLabel,ribbonHelpProperty,ribbonSelectState,ribbonFieldUsesNativeEditor,ribbonControl,ribbonFieldScope,ribbonRetiredValues,ribbonEmptyLabel} from './ribbon-model.js';
import {ribbonNavigation,markFieldValue,updateTabIndicator,ribbonGroup,ribbonFieldContainer,updateDetailIndicators,disposeRibbonDetails,ribbonChoiceControl,placeValueWord,ribbonAlignGrid,linkTool,decorateRibbonGroup,markFieldScope,arrangeRibbonGroups,retiredValuesNotice,suggestSiteIcon} from './ribbon-view.js';
import {linkedEdit,linearInDocument,linearControl,joinPlan,joinDescription,captionDraftOpen} from './ribbon-linking.js';
import {completeLength} from './authoring-contract.js';
import {retiredInputDiagnostics} from './authoring-scope.js';
import {createFirstSlideResolver} from './structure-context.js';
import {formatSlideReference} from './slide-reference.js';
import {plainParagraph,parentFacts,changedDependencies,sameParent} from './refresh-scope.js';
import {outlineReadSnapshot,OutlineWorkQueue,trackOutlineReads,taggedBaseline} from './outline-snapshot.js';
import {StructuralTagResolver} from './native-structural-tags.js';
/** Desktop outline adapter. Only plugin-owned controls are inserted. No graph
 * writes during rendering. Native rows are hidden only on a known node, with an
 * unambiguous property label and a working replacement; reversible on unload.
 * DOM selectors are a compatibility boundary, not a stable Logseq SDK contract.
 */
import {UUID_RE,entityIdent,entityId,entityTitle,authoredTitle,entityUuid,referenceIds,attr} from './model.js';
import {outlineModel,saveOutlineField,saveRibbonText,isOutputCaption} from './outline-fields.js';
import {compactValues,displayStoredValue} from './compact-values.js';
import {artifactListControl,showAppIdSuggestions} from './artifact-list-control.js';
import {appComponentTitle,documentFallbackHint} from './app-component-display.js';
import {blockMenuItems,OutlineMenu,icon} from './outline-menu.js';
import {initialOutlineMode,mayAutoCollapse} from './auto-editor.js';
import {NATIVE_TOGGLE,nativeToggle,nativeAddControl,nativeDisclosure,nativeFieldsVisible,lecturerOnlyNode,assessLecturerOnlyNode,hideNativeControls} from './native-properties.js';
import {diagnosticLabels,inspectNativeSurface,enrichIdentityReasons} from './native-diagnostics.js';
import {PropertyPicker} from './property-picker.js';
import {propertyGlyph,labelWithGlyph} from './property-glyph.js';
import {inactiveHint} from './additional-fields.js';
import {availableChoices,fieldIsVisible,editorGroup} from './field-ui.js';
import {appendPropertyHelp,disposePropertyHelp} from './property-help.js';
import {LayoutGuides} from './layout-guides.js';
import {OUTLINE_HOST as HOST,isReferenceSurface,headerPlaced,placedBefore} from './outline-host.js';
import {isTimeoutError} from './async.js';
import {availablePresets,preparePreset} from './authoring-presets.js';
import {DEFAULT_OUTLINE_MODE} from '../config/appearance.js';
const ROW='.property-pair,.bottom-property-pill';
// Delays before a block read that timed out while Logseq was busy is repeated (todo.md P7).
const BUSY_READ_RETRY_DELAYS_MS=[2000,5000,10000,20000];
export const OUTLINE_STYLE=`
/* Contextual tools belong to the exact active block, never all descendants. */
.ll-outline-controls[data-ll-contextual=true] .ll-type-label{display:none}
.ll-outline-controls[data-ll-contextual=true][data-ll-mode=minimal][data-ll-active=false][data-ll-has-values=false]{display:none}
.ll-outline-controls[data-ll-contextual=true][data-ll-mode=minimal][data-ll-active=false] .ll-inline-actions{display:none}
.ll-outline-controls[data-ll-mode=minimal] .ll-inline-actions button.ll-formatting-entry{width:auto;height:auto;max-width:100%;text-align:start;min-height:29px;gap:5px;padding:4px 7px;white-space:normal;overflow-wrap:anywhere}
.ll-outline-controls .ll-formatting-scope{margin:4px 0 10px;color:var(--ll-c-muted);font-size:12px}
.ll-outline-controls details[data-ll-code-detail]{flex-basis:100%;margin-top:8px}
.ll-outline-controls details[data-ll-code-detail]>summary{cursor:pointer;padding:4px 0;color:var(--ll-c-text);font-weight:500}
.ll-outline-controls,.ll-tag-action,.ll-type-toggle,.ll-toolbar-trigger{
 --ll-c-bg:var(--lx-gray-01,var(--ls-primary-background-color,hsl(var(--background,0 0% 100%))));
 --ll-c-text:var(--lx-gray-12,var(--ls-primary-text-color,hsl(var(--foreground,220 15% 15%))));
 --ll-c-muted:var(--lx-gray-11,var(--ls-secondary-text-color,hsl(var(--muted-foreground,220 8% 45%))));
 --ll-c-border:var(--lx-gray-06,var(--ls-border-color,hsl(var(--border,220 10% 85%))));
 --ll-c-hover:var(--lx-gray-04,var(--ls-menu-hover-color,hsl(var(--muted,220 10% 95%))));
 --ll-c-focus:var(--ls-focus-ring-color,var(--lx-accent-08,var(--ls-link-text-color,Highlight)));
 --ll-c-popover:var(--ls-secondary-background-color,var(--lx-gray-02,hsl(var(--popover,0 0% 100%))));
 --ll-c-popover-text:var(--lx-gray-12,var(--ls-primary-text-color,hsl(var(--popover-foreground,220 15% 15%))));
 --ll-c-radius:var(--ls-border-radius-low,var(--radius,5px));
}
.block-main-container > button:is(.ll-tag-action,.ll-type-toggle){
 display:inline-flex;align-self:flex-start;align-items:center;gap:4px;flex:none;margin:0 0 0 auto;
 font:inherit;font-size:.81em;line-height:1.5;min-height:1.85em;white-space:nowrap;cursor:pointer;
 padding:0 2px 0 8px;border:0;background:transparent;box-shadow:none;color:var(--ll-c-muted);opacity:0;
}
.ll-tag-action svg{width:14px;height:14px}
.block-main-container:hover > button:is(.ll-tag-action,.ll-type-toggle),.block-main-container:focus-within > button:is(.ll-tag-action,.ll-type-toggle),
body:not(:has(.block-main-container:hover,.block-main-container:focus-within)) button:is(.ll-tag-action,.ll-type-toggle)[data-hint]{opacity:1}
.block-main-container > button:is(.ll-tag-action,.ll-type-toggle):enabled:is(:hover,:focus-visible){
 color:var(--lx-accent-11,var(--ls-link-text-color,hsl(var(--primary,210 70% 45%))));
}
.block-main-container > button.ll-tag-action:disabled{opacity:1;cursor:progress}
.ll-tag-action:disabled svg{display:none}
.ll-tag-action:disabled::before{content:"…";width:14px;text-align:center}
.ll-tag-action:disabled:not([data-slow])::before{
 content:"";height:14px;box-sizing:border-box;border:1.5px solid currentColor;border-right-color:transparent;border-radius:50%;
}
@keyframes ll-tag-spin{to{transform:rotate(1turn)}}
@media(prefers-reduced-motion:no-preference){.ll-tag-action:disabled:not([data-slow])::before{animation:ll-tag-spin .8s linear infinite}}
.block-main-container > button.ll-type-toggle{margin:0;padding:0 4px;justify-content:center;min-width:1.55em}
.block-main-container > button.ll-type-toggle svg{width:12px;height:12px}
.block-main-container > button.ll-type-toggle:disabled{visibility:hidden}
.block-main-container:has(> [aria-expanded=true].ll-type-toggle) > button:is(.ll-tag-action,.ll-type-toggle),
.block-main-container > button.ll-tag-action[aria-expanded=true]{opacity:1}
.ll-tag-action:focus-visible,.ll-type-toggle:focus-visible{outline:2px solid var(--ll-c-focus);outline-offset:2px}
@media(hover:none){.block-main-container > button:is(.ll-tag-action,.ll-type-toggle){opacity:1}}
.ll-outline-controls{
 font:inherit;font-size:max(.78em,12px);line-height:1.45;margin:0 0 .35rem;padding:0;max-width:100%;color:var(--ll-c-text);color-scheme:inherit
}
.ll-outline-controls *,.ll-outline-menu *{box-sizing:border-box}
/* Logseq can reset host classes during editing. Derive fallback visibility
   from the actual header; descendant block headers must not hide a parent's label. */
.ls-block:has(> .ll-outline-controls)::before{content:none!important;display:none!important}
.ll-outline-controls .ll-topline{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0}
.ll-outline-controls .ll-type-label{display:var(--ll-outline-label-display,none);flex:0 1 auto;min-width:0;max-width:45%;overflow-wrap:anywhere}
.ll-outline-controls .ll-type-label::before{content:var(--ll-outline-label,none)}
.ll-document-fallback{margin:6px 0;font:inherit;font-size:12px;line-height:1.5;color:var(--ll-c-muted,var(--ls-primary-text-color,CanvasText));overflow-wrap:anywhere}
.ll-document-fallback strong{display:block;color:var(--ll-c-text,var(--ls-primary-text-color,CanvasText))}
.ll-outline-controls .ll-control-grid{margin-top:5px}
.ll-outline-controls[data-ll-mode=minimal] button.ll-icon-button{width:24px;height:24px;min-width:24px;min-height:24px;padding:4px}
.ll-outline-controls[data-ll-mode=minimal] .ll-topline{align-items:center}
.ll-outline-controls .ll-control-grid{display:flex;flex:1;min-width:0;flex-wrap:wrap;gap:6px 8px;align-items:flex-start}
.ll-outline-controls .ll-control-group{display:flex;flex-wrap:wrap;align-items:flex-start;gap:6px 8px;min-width:0;max-width:100%;margin:0;padding:4px 7px 6px;border:1px solid var(--ll-c-border);border-radius:var(--ll-c-radius)}
.ll-outline-controls .ll-control-group legend{font:inherit;font-size:max(.9em,12px);color:var(--ll-c-muted);padding:0 4px;margin:0;text-transform:capitalize}
.ll-outline-controls .ll-control-field{position:relative}
.ll-layout-cell{outline:1px dashed var(--ls-border-color,#a2adb4);outline-offset:3px}
.ll-layout-guide{display:block;width:fit-content;max-width:100%;margin:2px 0 5px;padding:1px 6px;border-radius:3px;background:var(--ls-secondary-background-color,#edf2f4);color:var(--ls-secondary-text-color,#526470);font:500 11px/1.5 system-ui;pointer-events:none}
.ll-layout-guide[hidden]{display:none!important}
.ll-outline-controls .ll-control-field{display:flex;flex-direction:column;gap:3px;margin:0;min-width:min(100px,100%);max-width:100%;font-size:inherit;font-weight:400}
.ll-outline-controls .ll-field-label{color:var(--ll-c-muted);font-size:max(.95em,12px)}
.ll-outline-controls select,.ll-outline-controls input:not([type=checkbox]),.ll-outline-controls textarea{appearance:auto;background:var(--ll-c-bg);color:var(--ll-c-text);border:1px solid var(--ll-c-border);border-radius:var(--ll-c-radius);padding:2px 5px;min-height:24px;max-width:100%;font:inherit;box-shadow:none}
.ll-outline-controls .ll-control-field input:not([type=checkbox]){width:16ch;min-width:0}
.ll-outline-controls .ll-inline-actions{display:flex;flex:none;gap:2px;align-items:center;margin-inline-start:auto;padding-top:1px}
.ll-outline-controls .ll-inline-actions{padding-top:0}
.ll-outline-controls button.ll-icon-button{background:transparent;border:0;box-shadow:none;border-radius:var(--ll-c-radius);color:var(--ll-c-muted);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:5px;width:24px;height:24px;min-width:24px;min-height:24px;font:inherit}
.ll-outline-controls button.ll-icon-button svg{width:14px;height:14px}
.ll-outline-controls button.ll-icon-button:hover,.ll-outline-controls button.ll-icon-button[aria-expanded=true]{background:var(--ll-c-hover);color:var(--ll-c-text)}
.ll-outline-controls button svg{display:block;flex:none;pointer-events:none}
.ll-outline-controls :disabled{opacity:.6;cursor:wait}
/* An open ribbon closes with a full-width rule and a gap before the element's own content. */
.ll-outline-controls:has(>.ll-control-grid){padding-bottom:10px;margin-bottom:16px;border-bottom:1px solid var(--ll-c-border)}
.ll-outline-controls .ll-status{display:block;font-size:max(.92em,12px);color:var(--ll-c-muted);overflow-wrap:anywhere;margin-top:4px}
.ll-outline-controls .ll-status:empty{display:none}.ll-outline-controls .ll-error{color:var(--rx-red-11,var(--ls-error-text-color,FireBrick))}
.ll-outline-controls .ll-multi{display:flex;gap:8px;flex-wrap:wrap;min-height:27px;align-items:center}
.ll-outline-controls .ll-multi label{display:flex;flex-direction:row;align-items:center;gap:4px;margin:0;min-width:0;font:inherit}
.ll-outline-controls input[type=checkbox]{accent-color:var(--lx-accent-09,var(--ls-link-text-color,Highlight));margin:0;min-height:0}
.ll-outline-controls .ll-value-summary{display:flex;flex:1;flex-wrap:wrap;justify-content:flex-end;align-items:center;column-gap:7px;row-gap:2px;min-width:0;color:var(--ll-c-muted)}
.ll-outline-controls .ll-value-item{max-width:24em;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:default}
.ll-outline-controls .ll-value-separator{opacity:.5;user-select:none}
.ll-outline-controls [hidden]{display:none!important}.ll-outline-native-duplicate,.ll-outline-native-redundant{display:none!important}
.ll-outline-controls :focus-visible,.ll-outline-menu :focus-visible{outline:2px solid var(--ll-c-focus,Highlight);outline-offset:2px}
.ll-outline-menu{position:fixed;z-index:2147483000;min-width:180px;max-width:calc(100vw - 12px);max-height:calc(100vh - 12px);overflow:auto;box-sizing:border-box;line-height:1.45;padding:4px;border:1px solid var(--ll-c-border,GrayText);border-radius:var(--ll-c-radius,5px);background:var(--ll-c-popover,Canvas);color:var(--ll-c-popover-text,CanvasText);box-shadow:0 6px 24px color-mix(in srgb,var(--ll-c-text,CanvasText) 18%,transparent)}
.ll-outline-menu button{font:inherit;color:inherit;display:block;width:100%;text-align:start;white-space:normal;background:transparent;border:0;box-shadow:none;cursor:pointer;padding:6px 10px;border-radius:var(--ll-c-radius,4px);min-height:29px;margin:0}
.ll-outline-menu.ll-type-menu{width:18em;min-width:0}
.ll-type-menu button{display:grid;grid-template-columns:16px minmax(0,1fr);align-items:center;column-gap:9px;overflow-wrap:anywhere}
.ll-type-menu button small{grid-column:2;font-size:.85em;color:var(--ll-c-muted);line-height:1.35}
.ll-outline-menu button:hover,.ll-outline-menu button:focus{background:var(--ll-c-hover,ButtonFace)}
.ll-outline-menu button:disabled{opacity:.5;cursor:default}.ll-outline-menu [role=separator]{height:1px;background:var(--ll-c-border,GrayText);margin:4px}
html[data-theme=dark] .ll-outline-controls{color-scheme:dark}html[data-theme=light] .ll-outline-controls{color-scheme:light}
.ll-outline-controls .ll-property-glyph,.ll-property-picker .ll-property-glyph{width:1em;height:1em;min-width:1em;flex:none;color:inherit;pointer-events:none}
.ll-outline-controls .ll-property-label,.ll-property-picker .ll-property-label{display:flex;align-items:center;gap:5px}
.ll-outline-controls .ll-value-item{display:inline-flex;align-items:center;gap:4px}
.ll-outline-controls .ll-value-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ll-outline-controls .ll-inactive-note{max-width:23em;font-size:max(.88em,12px);line-height:1.35;color:var(--ll-c-muted)}
.ll-outline-controls button.ll-delegated-field{font:inherit;border:1px solid var(--ll-c-border);border-radius:var(--ll-c-radius);background:var(--ll-c-bg);color:var(--ll-c-text);cursor:pointer;padding:3px 6px;min-height:27px}
.ll-property-picker{width:310px;padding:7px;max-height:min(460px,calc(100vh - 12px));overflow:auto}
.ll-property-picker .ll-picker-intro{padding:3px 6px 6px;font-weight:600}
.ll-property-picker input{display:block;width:100%;box-sizing:border-box;min-width:0;background:var(--ll-c-bg);color:var(--ll-c-text);border:1px solid var(--ll-c-border);border-radius:var(--ll-c-radius);padding:6px 8px;margin:0 0 5px;font:inherit;min-height:30px}
.ll-property-picker .ll-picker-group{font-size:max(.88em,12px);padding:7px 8px 3px;color:var(--ll-c-muted)}
.ll-property-picker .ll-picker-hint{display:block;line-height:1.35;font-size:max(.85em,12px);color:var(--ll-c-muted);margin:2px 0 0 20px}
.ll-property-picker .ll-picker-status{font-size:max(.85em,12px);color:var(--ll-c-muted);padding:7px 8px 3px}
@media(forced-colors:active){.ll-outline-menu{border:1px solid CanvasText}.ll-outline-controls button.ll-icon-button{color:ButtonText}}
`;
/** Suite foundation Slide reference (S1, S2, ...): display only, never written to the graph. */
export function slideReferenceBadge(doc,model,settings){
  if(settings?.showSlideReferences===false)return null;
  if(model.types?.includes('chapter')){
    const chapter=model.values?.$chapterStartReference;
    if(!chapter||chapter.state==='absent')return null;
    const label='Chapter-start slide';
    const reference=chapter.state==='established'?formatSlideReference(chapter.reference):null;
    const badge=el(doc,'span',reference?label+' · '+reference:label);
    badge.className='ll-slide-reference';
    badge.setAttribute('aria-label',reference?label+' reference '+chapter.reference:label);
    if(!reference){
      badge.title='Reference unavailable. Check '+chapter.reason+'.';
      badge.setAttribute('aria-description',badge.title);
    }
    return badge;
  }
  const n=model.values?.$slideReference;
  if(!model.types?.includes('slide')||!Number.isInteger(n)||n<1)return null;
  const badge=el(doc,'span',formatSlideReference(n));badge.className='ll-slide-reference';
  badge.setAttribute('aria-label','Slide reference '+n);badge.title='Slide reference '+n+'. Lecturer problem reports use the same number.';
  return badge;
}
function el(doc,tag,text){const n=doc.createElement(tag);if(text!=null)n.textContent=text;return n;}
function hostUuid(host){const u=host.getAttribute('originalblockid')||host.getAttribute('blockid');return UUID_RE.test(u??'')?u:null;}
function tagTarget({graph,uuid}){return JSON.stringify([graph,uuid]);}
function showTagStatus(button,pending){
  const label=pending?.action.label??button.defaultLabel;
  if(button.lastChild && button.textContent!==label)button.lastChild.nodeValue=label;
  if(button.disclosure)button.disclosure.disabled=Boolean(pending);
  button.disabled=Boolean(pending);
  button.toggleAttribute('data-slow',Boolean(pending?.slow));
  button.setAttribute('aria-busy',String(button.disabled));
  button.title=pending?'Setting as '+label+'…':button.action.key?'Set as '+label:'Choose type';
  if(pending?.slow)button.title='Still waiting for Logseq to set this block as '+label+'…';
  button.setAttribute('aria-label',button.title);
}
function owned(host,node){return node.closest(HOST)===host;}
function modelSignature(model,inv){return JSON.stringify([model.types,model.context,model.values,model.storedValues,model.suggestedAppIds,model.conflict,model.all.map(p=>[p.key,entityTitle(inv.properties.get(p.key))])]);}
export class OutlineControls {
  constructor({ribbonSaves=new RibbonSaves(),sdk,gateway,installer,schema,getRuntime,settings,openInspector,visibilityMigration,onMessage=()=>{},hostDocument,getDefaultSettings=()=>({}),onDiagnostics=()=>{},assignTag}) {
    this.assignTag=assignTag;
    this.tagButtons=new Map();
    this.pendingTags=new Map();
    Object.assign(this,{ribbonSaves,sdk,gateway,installer,schema,getRuntime,settings,openInspector,visibilityMigration,onMessage,getDefaultSettings,onDiagnostics});
    this.revision=0;this.snapshot=null;this.modelCache=new Map();this.jobs=new Map();this.pendingHosts=new Set();this.commitQueue=[];this.activeRefreshes=0;this.domTimer=null;this.states=new Map();this.detachedDrafts=new Map();this.timer=null;this.running=false;this.again=false;this.generation=0;this.disposed=false;this.inv=null;this.pendingAuto=new Map();this.activity=null;this.activityTimer=null;this.nativeRequests=new WeakMap();this.busyRetries=0;
    try{this.doc=hostDocument??window.parent.document;}catch{this.doc=null;}
  }
  start() {
    if(!this.doc){this.onMessage('Inline controls unavailable: host DOM is inaccessible. Use the Lecturer panel.');return;}
    this.menu=new OutlineMenu(this.doc);this.picker=new PropertyPicker(this.doc);
    this.onActivity=e=>this.trackActivity(e.target);
    this.onNativeToggle=e=>{
      const toggle=nativeToggle(e.target),host=toggle?.closest(HOST);if(!host)return;
      const current=nativeDisclosure(host,HOST);
      const next=typeof current==='boolean'?!current:!this.nativeRequests.get(host);
      this.nativeRequests.set(host,next);
      if(next)for(const row of host.querySelectorAll('.ll-outline-native-duplicate'))if(owned(host,row))row.classList.remove('ll-outline-native-duplicate');
      // Observe only; the original Logseq click/keyboard handler must run.
      this.schedule();
    };
    this.onScroll=()=>{this.lastScroll=Date.now();};
    this.doc.addEventListener('scroll',this.onScroll,{capture:true,passive:true});
    this.doc.addEventListener('click',this.onNativeToggle,true);
    this.onFocusOut=e=>{if(e.relatedTarget?.nodeType===1)this.trackActivity(e.relatedTarget);if(nativeToggle(e.target)||e.target.closest?.('.ls-new-property'))this.schedule();};
    this.doc.addEventListener('pointerdown',this.onActivity,true);
    this.doc.addEventListener('focusin',this.onActivity,true);
    this.doc.addEventListener('focusout',this.onFocusOut,true);
    this.style=el(this.doc,'style',OUTLINE_STYLE);this.style.dataset.llOutlineStyle='true';this.doc.head.append(this.style);
    const Observer=this.doc.defaultView.MutationObserver;
    this.observer=new Observer(records=>{
      if(!this.settings().inlineControls||this.inventory?.inv.tags.size===0&&!this.states.size)return;
      if(this.deferScrollingWindow())return;
      const hosts=new Set();
      const add=node=>{
        if(node?.nodeType!==1)return;
        const host=node.closest?.(HOST);if(host)hosts.add(host);
        for(const child of node.querySelectorAll?.(HOST)??[])hosts.add(child);
      };
      for(const record of records){
        const target=record.target.nodeType===1?record.target:record.target.parentElement;
        if(!target||target.closest?.('.ll-outline-controls,.ll-outline-menu,.ll-layout-guide,.ll-document-fallback'))continue;
        if(record.type==='characterData'){
          if(target.closest?.('.property-k')){const host=target.closest(HOST);if(host)hosts.add(host);}
        }else if(record.type==='attributes'){
          if(record.attributeName==='class'&&target.matches(HOST)){
            if(target.classList.contains('selected'))this.trackActivity(target);
            if((this.states.has(target)||this.tagButtons.has(target))&&isReferenceSurface(target))hosts.add(target);
          }
          if(['blockid','originalblockid','data-property-title'].includes(record.attributeName)||nativeToggle(target)){const host=target.closest(HOST);if(host)hosts.add(host);}
        }else{
          // Text-only updates matter only on native property labels.
          if(target.closest?.('.property-k')){const host=target.closest(HOST);if(host)hosts.add(host);}
          for(const node of [...record.addedNodes,...record.removedNodes]){
            if(node.nodeType!==1||node.matches?.('.ll-layout-guide,.ll-outline-menu,.ll-document-fallback'))continue;
            if(node.matches?.('.ll-outline-controls,.ll-tag-action,.ll-type-toggle')&&!record.removedNodes.length)continue;
            const host=target.closest?.(HOST);if(host)hosts.add(host);
            if(node.isConnected)add(node);
            else for(const removed of [node,...(node.querySelectorAll?.(HOST)??[])]){
              this.removeTagButton(removed);
              const state=this.states.get(removed);if(state){this.remove(state);this.states.delete(removed);}
            }
          }
        }
      }
      if(hosts.size)this.scheduleDOM(hosts);
    });
    this.observer.observe(this.doc.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['blockid','originalblockid','data-property-title','aria-expanded','data-state','class']});this.schedule();
  }

  automatic(){return (this.settings().outlineMode||DEFAULT_OUTLINE_MODE)==='auto';}
  auxiliaryTarget(target){
    // Our portalled action menu belongs to its trigger, not the document body.
    if(this.menu?.menu?.contains(target)||this.picker?.menu?.contains(target))return true;
    // Native tag/choice pickers and calendar dialogs may live outside the block.
    return Boolean(target?.closest?.('.ll-help-popover,[role="listbox"],[role="dialog"],[role="menu"],.tippy-box,.ui__modal,.ui__dropdown-menu'));
  }
  trackActivity(target){
    if(this.disposed||!target?.closest)return;
    if(this.auxiliaryTarget(target))return;
    const host=target.closest(HOST);
    // An iframe is the configuration panel or another tool, not another block.
    // Window blur/OS pickers do not produce a reliable new authoring target.
    if(target.tagName==='IFRAME')return;
    this.activity=host&&hostUuid(host)&&!isReferenceSurface(host)?{host,uuid:hostUuid(host)}:{host:null,uuid:null};
    for(const [uuid]of this.pendingAuto)if(uuid!==this.activity.uuid)this.pendingAuto.delete(uuid);
    for(const state of this.states.values()){state.leaveRequested=state.host!==host;this.updateContextActivity(state);}
    clearTimeout(this.activityTimer);if(this.automatic())this.activityTimer=setTimeout(()=>{this.activityTimer=null;this.collapseInactive();},100);
  }
  updateContextActivity(state){
    const focused=this.doc.activeElement?.closest?.(HOST);
    const active=this.activity?this.activity.host===state.host:focused===state.host||!focused&&state.host.classList?.contains('selected');
    const value=String(Boolean(active));
    if(state.root.dataset.llActive!==value)state.root.dataset.llActive=value;
  }
  collapseInactive(){
    if(!this.automatic()||!this.activity||this.disposed)return;
    for(const state of this.states.values()) {
      const menuInside=Boolean(this.menu?.menu&&state.root.contains(this.menu?.trigger)||this.picker?.menu&&state.root.contains(this.picker?.trigger));
      const inside=state.host===this.activity.host;
      if(mayAutoCollapse(state,{inside,auxiliary:menuInside})) {
        state.mode='minimal';state.autoOpened=false;state.leaveRequested=false;this.render(state,this.inv);
      }
    }
  }
  tagAssigned(action){
    // The verified tag can precede both Start values and the next outline refresh.
    const target=tagTarget(action);
    const pending=this.pendingTags.get(target);
    if(pending){
      pending.verified=true;
      clearTimeout(pending.timer);
      for(const [host,button] of this.tagButtons)if(button.targetKey===target)this.removeTagButton(host);
    }
    if(action.key==='publication'){
      this.hintLecture=action.uuid;
      this.activity=null;
    }else if(action.key==='slide'||action.choices)this.hintLecture=null;
    this.requestAutoEdit(action);
  }
  removeTagButton(host){
    const button=this.tagButtons.get(host);
    if(!button)return;
    if(this.menu?.trigger===button || (button.disclosure && this.menu?.trigger===button.disclosure))this.menu.close(false);
    button.disclosure?.remove();
    button.remove();
    this.tagButtons.delete(host);
  }
  clearTagButtons(){
    this.hintLecture=null;
    for(const host of this.tagButtons.keys())this.removeTagButton(host);
  }
  async startTagAssignment(action){
    const target=tagTarget(action);
    if(this.pendingTags.has(target))return;
    const pending={action,slow:false};
    const update=()=>{
      for(const button of this.tagButtons.values()){
        if(button.targetKey===target)showTagStatus(button,this.pendingTags.get(target));
      }
    };
    this.pendingTags.set(target,pending);
    update();
    pending.timer=setTimeout(()=>{pending.slow=true;update();},30_000);
    try{
      const result=await this.assignTag(action);
      if(result===false){
        // The SDK may have saved the tag before a verification error.
        // Wait for rediscovery instead of enabling a stale retry.
        for(const [host,button] of this.tagButtons)if(button.targetKey===target)this.removeTagButton(host);
      }
    }
    finally{
      clearTimeout(pending.timer);
      this.pendingTags.delete(target);
      update();
    }
  }
  syncTagButton(host,entry,graph){
    const previous=this.tagButtons.get(host);
    // Keep keyboard focus while a text edit refreshes the same suggestion.
    const prior=previous?.action;
    if(previous?.isConnected && entry.action && prior.graph===graph && prior.uuid===entry.uuid &&
       (!previous.disclosure || previous.disclosure.isConnected) &&
       prior.key===entry.action.key && prior.parent===entry.action.parent && prior.lecture===entry.action.lecture &&
       prior.scope===entry.action.scope && JSON.stringify(prior.choices)===JSON.stringify(entry.action.choices))return;
    this.removeTagButton(host);
    if(!entry.action)return;
    const row=host.querySelector(':scope > .block-main-container');
    if(!row || row.isContentEditable)return;
    const action={...entry.action,graph};
    const target=tagTarget(action);
    const pending=this.pendingTags.get(target);
    if(pending?.verified)return;
    const create=className=>{
      const control=el(this.doc,'button');
      control.className=className;
      control.type='button';
      for(const event of ['pointerdown','mousedown','keydown','keyup','keypress'])
        control.addEventListener(event,e=>e.stopPropagation());
      return control;
    };
    const button=create('ll-tag-action');
    button.action=action;
    button.targetKey=target;
    const label=key=>({chapter:'Chapter',slide:'Slide',block:'Block'})[key]??
      action.choices?.find(choice=>choice.key===key)?.label??'Choose type';
    button.defaultLabel=label(action.key);
    button.append(icon(this.doc,'tag'),button.defaultLabel);
    const live=()=>!button.disabled && button.isConnected && this.tagButtons.get(host)===button &&
      this.validHost(host) && hostUuid(host)===action.uuid && this.settings().inlineControls;
    const choose=key=>{
      if(!live())return;
      return this.startTagAssignment({...action,key,label:label(key)});
    };
    if(action.key)button.addEventListener('click',e=>{
      e.stopPropagation();
      return choose(action.key);
    });
    if(action.choices && (!action.key || action.choices.length>1)){
      const trigger=action.key?create('ll-type-toggle'):button;
      if(trigger!==button){
        button.disclosure=trigger;
        trigger.title='Choose Block type';
        trigger.setAttribute('aria-label',trigger.title);
        trigger.append(icon(this.doc,'chevron-down'));
      }
      trigger.setAttribute('aria-haspopup','menu');
      trigger.setAttribute('aria-expanded','false');
      const open=e=>{
        e.stopPropagation();
        if(!live())return;
        if(this.menu.trigger===trigger)return this.menu.close();
        this.menu.open(trigger,blockMenuItems(action.choices,choose),button,this.doc.body);
      };
      trigger.addEventListener('click',open);
      trigger.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();open(e);}});
    }
    showTagStatus(button,pending);
    row.append(button);
    if(button.disclosure)row.append(button.disclosure);
    this.tagButtons.set(host,button);
  }
  requestAutoEdit({uuid,graph}){
    if(this.disposed||!this.automatic()||!this.settings().inlineControls||!UUID_RE.test(uuid))return;
    if(this.activity&&this.activity.uuid!==uuid)return; // user already moved away
    this.pendingAuto.set(uuid,{graph,expires:Date.now()+15000});this.schedule();
  }
  consumeAuto(state){
    const ticket=this.pendingAuto.get(state.uuid);if(!ticket)return false;
    if(!this.automatic()||ticket.graph!==state.graph||ticket.expires<Date.now()||this.activity&&this.activity.uuid!==state.uuid){this.pendingAuto.delete(state.uuid);return false;}
    if(this.activity?.host&&this.activity.host!==state.host)return false;
    this.pendingAuto.delete(state.uuid);state.mode='edit';state.autoOpened=true;state.leaveRequested=false;return true;
  }
  headerPlaced(host,root){return headerPlaced(host,root,'ll-layout-guide');}
  validHost(host){return host.isConnected&&hostUuid(host)&&!isReferenceSurface(host)&&!host.closest('.ll-outline-controls,[contenteditable=true]');}
  beginBaseline(){
    const pending=this.baselineRead=new Map();
    return (graph,tags,nodes)=>{
      if(this.baselineRead!==pending)return;
      this.baselineRead=null;
      if(this.disposed||!this.settings().inlineControls)return;
      const result=taggedBaseline(graph,tags,nodes);
      if(result&&[...pending].some(([id,uuid])=>result.byId.has(id)||result.byUuid.has(uuid)))return;
      this.baseline=result;
      const current=this.snapshot?.value;
      if(current?.graph===graph)current.reads.baseline=this.baseline;
    };
  }
  dataChanged(scope){
    // With no installed tags there are no block models or style hosts to age.
    // Unknown events, installation and graph changes still drop discovery.
    if(scope?.plain && this.snapshot?.value?.inv.tags.size===0 && !this.states.size)return false;
    // A native reference view is hidden metadata, not its viewFor target.
    // Avoid cancelling slow, independent Slide discovery on page entry.
    if(scope?.nativeView && ![...this.modelCache.values()].some(entry=>
        scope.uuids.has(entry.uuid)||[...scope.ids].some(id=>entry.references.has(id)||entry.parents.has(id)||entry.structure?.has(id))))return false;
    // A native Journal can appear while the initial tagged read is in flight.
    // Accept that read only if every intervening ordinary identity is disjoint.
    if(this.baselineRead){
      if(!scope?.plain||this.baselineRead.size+scope.rows.length>1000)this.baselineRead=null;
      else for(const row of scope.rows){
        if(this.baselineRead.has(row.id)&&this.baselineRead.get(row.id)!==row.uuid){this.baselineRead=null;break;}
        this.baselineRead.set(row.id,row.uuid);
      }
    }
    if(this.baseline&&(!scope||scope.rows.some(row=>{
      const prior=this.baseline.byId.get(row.id);
      if(!scope.tagged?.has(row.uuid))return prior||this.baseline.byUuid.has(row.uuid);
      // A reported Slide parent may be unchanged. Only keep its initial
      // row behind the same full native verification as the loaded model.
      return !prior||!this.inventory||scope.rows.length===scope.tagged.size||
        prior!==this.modelCache.get(row.uuid)?.model?.node;
    })))this.baseline=null;
    const settled=!this.running&&!this.jobs.size&&!this.pendingParents&&!this.commitQueue.length;
    this.revision++;
    this.snapshot=null;
    this.jobs.clear();
    this.busyRetries=0;
    if(!scope){this.inventory=null;this.inventoryRead=null;}
    if(!scope || !this.inventory){
      this.pendingParents=null;
      this.modelCache.clear();
      return true;
    }
    if(scope.tagged){
      // A move under a Slide reports the Slide alongside its children. Delay
      // reuse until the independent native parent read confirms its inputs.
      for(const uuid of scope.tagged){
        const node=this.modelCache.get(uuid)?.model?.node;
        if(!node || scope.rows.length===scope.tagged.size){
          this.pendingParents=null;
          this.modelCache.clear();
          return true;
        }
        (this.pendingParents??=new Map()).set(uuid,node);
      }
    }
    const dependencies=changedDependencies(scope,this.modelCache);
    const changed=scope.rows.filter(row=>!scope.tagged?.has(row.uuid));
    const ids=changed.map(row=>row.id),uuids=new Set(changed.map(row=>row.uuid));
    // If plain text cannot produce controls, keep a negative result without
    // sending it back over the bridge. Do not mask changes to dependants.
    // The classifier has already separated any tagged parents. Their
    // verification must still run even if every other row is plain.
    const plain=settled&&(scope.plain||scope.tagged?.size)&&!this.installer.busy&&!this.lastError&&
      ![...this.states.values()].some(state=>uuids.has(state.uuid))&&
      changed.every(row=>{
        const old=this.modelCache.get(row.uuid);
        if(old?.model||old?.action||old?.facts&&old.facts.id!==row.id)return false;
        if(this.assignTag && row.parent && this.inventory.inv.properties.has('structure')){
          const owner=this.modelCache.get(row.parent.uuid);
          if(owner?.model?.types.some(t=>['publication','chapter','slide','group','browser'].includes(t)) || (!owner && old?.facts?.parent!==row.parent.id))return false;
        }
        if(!row.parent)return !dependencies.has(row.id);
        return plainParagraph(row) && (old?.facts||this.modelCache.get(row.parent.uuid)?.facts?.id===row.parent.id);
      });
    let affected=Boolean(scope.tagged?.size);
    // Every revision gets fresh native reads. Only finished models whose actual
    // inputs survived the entire batch can be retained across revisions.
    for(const [uuid,entry] of this.modelCache){
      if(uuids.has(uuid)){
        if(!plain)this.modelCache.delete(uuid);
      }else if(ids.includes(entry.facts?.id)||
          ids.some(id=>entry.references.has(id)||entry.structure?.has(id))||
          ids.some(id=>dependencies.has(id)&&entry.parents.has(id))){
        this.modelCache.delete(uuid);
        affected=true;
      }
    }
    if(!plain)return true;
    for(const row of changed){
      if(!row.parent)continue;
      if(this.modelCache.size>=1000&&!this.modelCache.has(row.uuid))
        this.modelCache.delete(this.modelCache.keys().next().value);
      this.modelCache.set(row.uuid,{uuid:row.uuid,model:null,facts:parentFacts(row),
        parents:new Set(),references:new Set()});
    }
    return affected;
  }
  // Logseq replaces entire windows of blocks while scrolling. When nothing
  // is mounted, discover the surviving window once after the burst. Bound
  // the delay for a continuous scroll and never postpone active controls.
  deferScrollingWindow(){
    if(this.lastScroll==null||this.states.size||this.pendingAuto.size||this.pendingTags.size||!this.snapshot?.value)return false;
    const now=Date.now();
    // A scroll event can arrive between a mutation and the next paint.
    // Recheck the latest scroll time before reading a window that may be gone.
    const remaining=this.lastScroll+300-now;
    if(remaining<=0)return false;
    if(this.scrollTimer!=null)return true;
    this.scrollDeadline??=now+750;
    this.scrollTimer=setTimeout(()=>{
      this.scrollTimer=null;
      if(Date.now()<this.scrollDeadline&&this.deferScrollingWindow())return;
      this.scrollDeadline=null;
      void this.refresh();
    },Math.max(0,Math.min(remaining,this.scrollDeadline-now)));
    return true;
  }
  scheduleDOM(hosts){
    if(this.disposed||!this.doc||!this.settings().inlineControls)return;
    if(this.snapshot?.value?.inv?.tags.size===0&&!this.states.size)return;
    const targets=hosts??new Set([...this.doc.querySelectorAll(HOST)]);
    for(const host of targets){
      const uuid=hostUuid(host),cached=this.modelCache.get(uuid),button=this.tagButtons.get(host);
      if(button && (!this.validHost(host)||button.action.uuid!==uuid))this.removeTagButton(host);
      // The write lock blocks normal discovery. Restore only a disabled
      // indicator from the current graph, even if a DB event cleared the cache.
      if(this.pendingTags.size && this.lastGraph && this.validHost(host)){
        const pending=this.pendingTags.get(tagTarget({graph:this.lastGraph,uuid}));
        if(pending&&!pending.verified){
          this.syncTagButton(host,{uuid,action:pending.action},this.lastGraph);
          continue;
        }
      }
      // Logseq can replace a row without a DB event. A row without a ribbon
      // may still own a structural action that needs to be mounted again.
      if(!this.states.has(host)&&cached?.model===null&&!cached.action&&!button)continue;
      if(!this.validHost(host)){
        if(this.states.has(host)&&isReferenceSurface(host))this.pendingHosts.add(host);
        continue;
      }
      let state=this.states.get(host);const snapshot=this.snapshot?.value;
      if(state&&state.uuid!==hostUuid(host)){this.remove(state);this.states.delete(host);state=null;}
      if(state&&state.uuid===hostUuid(host)&&state.revision===this.revision&&snapshot&&state.graph===snapshot.graph&&!this.installer.busy){
        if(cached?.action && (!button?.isConnected || button.disclosure?.isConnected===false))this.syncTagButton(host,cached,snapshot.graph);
        if(!this.headerPlaced(host,state.root))this.attachRoot(host,state.root);
        this.hideDuplicates(state,snapshot.labels);
      }else if(!snapshot||state||!cached||cached.model||cached.action||button)this.pendingHosts.add(host);
    }
    if(this.pendingHosts.size&&!this.domTimer&&this.editDeadline==null)this.domTimer=setTimeout(()=>{this.domTimer=null;if(!this.deferScrollingWindow())void this.refresh(false);},16);
  }
  // A new block can produce several DB events and DOM mutations. Keep the
  // revision invalidation immediate, but share one read after the burst.
  scheduleEdit(){
    if(this.disposed||!this.doc||!this.settings().inlineControls)return;
    const now=Date.now();
    this.editDeadline??=now+1500;
    clearTimeout(this.domTimer);this.domTimer=null;
    clearTimeout(this.timer);this.timer=null;
    this.schedule(Math.max(0,Math.min(500,this.editDeadline-now)),false);
  }
  schedule(delay=220,data=true){
    if(this.disposed||!this.doc)return;
    if(data)this.dataChanged();
    const due=Date.now()+delay;
    if(this.timer&&this.timerDue<=due)return;
    clearTimeout(this.timer);this.timerDue=due;
    this.timer=setTimeout(()=>{this.timer=null;this.editDeadline=null;void this.refresh();},delay);
  }
  invalidate(){this.clearTagButtons();clearTimeout(this.scrollTimer);this.scrollTimer=this.scrollDeadline=this.lastScroll=null;this.dataChanged();this.guides?.clear();this.pendingHosts.clear();this.pendingAuto.clear();this.activity=null;clearTimeout(this.activityTimer);this.menu?.close(false);this.picker?.close(false);this.generation++;this.lastError=null;for(const s of this.states.values())this.remove(s);this.states.clear();this.schedule(220,false);}
  graphChanged(){this.lastGraph=null;this.invalidate();}
  remove(state){
    if(state.drafts?.size)this.detachedDrafts.set(JSON.stringify([state.graph,state.uuid]),state.drafts);
    if(state.root.contains(this.menu?.trigger))this.menu.close(false);if(state.root.contains(this.picker?.trigger))this.picker.close(false);state.host.querySelectorAll('.ll-outline-native-duplicate,.ll-outline-native-redundant').forEach(n=>{if(owned(state.host,n))n.classList.remove('ll-outline-native-duplicate','ll-outline-native-redundant');});state.documentFallback?.remove();state.root.remove();state.host.classList.remove('ll-outline-header-host');}
  async readInventory(graph,reads){
      const runtime=await this.getRuntime();
      const [edges,allProperties,freshTags]=runtime.tags.size?await Promise.all([
        reads.parentEdges(),reads.allProperties(),reads.pullMany([...runtime.tags.values()].map(entityId))
      ]):[[],[],[]];
      const propertiesById=new Map(allProperties.map(p=>[entityId(p),p]));
      const inv={...runtime,properties:new Map([...runtime.properties].map(([key,p])=>{
        const fresh=propertiesById.get(entityId(p));return [key,fresh&&entityUuid(fresh)===entityUuid(p)?{...p,...fresh}:p];
      }))};
      const freshById=new Map(freshTags.map(t=>[entityId(t),t]));
      const nativeInv={...inv,tags:new Map([...inv.tags].flatMap(([key,t])=>{
        const fresh=freshById.get(entityId(t));return fresh&&entityUuid(fresh)===entityUuid(t)?[[key,fresh]]:[];
      }))};
      const counts=new Map();for(const p of allProperties)counts.set(entityTitle(p),(counts.get(entityTitle(p))??0)+1);
      const labels=new Map([...inv.properties].filter(([,p])=>counts.get(entityTitle(p))===1).map(([key,p])=>[entityTitle(p),key]));
      const definitions=new Set([...inv.tags.values(),...inv.properties.values(),...inv.choices.values()].map(entityUuid));
      return {graph,inv,nativeInv,edges,labels,definitions};
  }
  async definitionsFor(graph,reads){
    if(this.inventory?.graph===graph)return this.inventory;
    if(this.inventoryRead?.graph===graph)return this.inventoryRead.promise;
    this.inventory=null;
    this.modelCache.clear();
    const slot={graph};
    this.inventoryRead=slot;
    slot.promise=this.readInventory(graph,reads).then(value=>{
      if(!this.disposed&&this.inventoryRead===slot)this.inventory=value;
      return value;
    }).finally(()=>{if(this.inventoryRead===slot)this.inventoryRead=null;});
    return slot.promise;
  }
  async readSnapshot(){
    if(this.snapshot)return this.snapshot.promise;
    const revision=this.revision,generation=this.generation,slot={};this.snapshot=slot;
    slot.promise=(async()=>{
      const graph=await this.gateway.graphToken();
      if(this.disposed||revision!==this.revision||generation!==this.generation)return null;
      const reads=outlineReadSnapshot(this.gateway);
      const inventory=await this.definitionsFor(graph,reads);
      if(this.disposed||revision!==this.revision||generation!==this.generation)return null;
      if(this.pendingParents){
        const pending=this.pendingParents;
        const rows=await this.gateway.blocks([...pending.keys()]);
        if(this.disposed||revision!==this.revision||generation!==this.generation)return null;
        const current=new Map(rows.map(node=>[entityUuid(node),node]));
        if([...pending].some(([uuid,node])=>!sameParent(node,current.get(uuid)))){
          this.modelCache.clear();
          this.baseline=null;
        }
        this.pendingParents=null;
      }
      if(this.baseline?.graph===graph)reads.baseline=this.baseline;
      const {inv,edges}=inventory;
      const structure=new Set();
      reads.firstSlideContext=createFirstSlideResolver(inv,trackOutlineReads(reads,structure),{schema:this.schema,edges});
      const value={...inventory,revision,generation,reads,structure,work:new OutlineWorkQueue()};
      if(this.disposed||revision!==this.revision||generation!==this.generation)return null;
      slot.value=value;this.inv=inv;this.lastGraph=graph;return value;
    })().catch(error=>{if(this.snapshot===slot)this.snapshot=null;throw error;});
    return slot.promise;
  }
  current(snapshot){
    if(this.disposed||snapshot.revision!==this.revision||snapshot.generation!==this.generation||!this.settings().inlineControls)return false;
    // A native read-back can acquire the installer lock after discovery
    // starts. It need not write anything or emit another DB notification.
    if(this.installer.busy){this.schedule(220,false);return false;}
    return true;
  }
  queueCommit(host,entry,snapshot){
    return new Promise(resolve=>{
      this.commitQueue.push({host,entry,snapshot,resolve});
      if(!this.commitTimer&&!this.committing)this.commitTimer=setTimeout(()=>{this.commitTimer=null;void this.flushCommits();},0);
    });
  }
  async flushCommits(){
    if(this.committing)return;this.committing=true;
    try{
      const graph=await this.gateway.graphToken();
      const batch=this.commitQueue.splice(0);
      if(this.installer.busy&&!this.disposed)this.schedule(220,false);
      if(!this.disposed&&batch.some(item=>this.current(item.snapshot)&&item.snapshot.graph!==graph))this.invalidate();
      for(const item of batch){
        const {host,entry,snapshot,resolve}=item;
        try{
          if(!this.current(snapshot)||graph!==snapshot.graph||!this.validHost(host)||hostUuid(host)!==entry.uuid){resolve(false);continue;}
          let state=this.states.get(host);
          this.syncTagButton(host,entry,graph);
          if(state&&(state.uuid!==entry.uuid||state.graph!==graph)){this.remove(state);this.states.delete(host);state=null;}
          if(!entry.model){if(state){this.remove(state);this.states.delete(host);}resolve(true);continue;}
          if(!state){state=this.mount(host,entry.model,graph);if(!state){resolve(false);continue;}this.states.set(host,state);}
          if(!this.headerPlaced(host,state.root))this.attachRoot(host,state.root);
          const signature=modelSignature(entry.model,snapshot.inv),opened=this.consumeAuto(state);
          if((opened||signature!==state.signature||state.viewStale)&&!state.saving&&!state.dirty&&!(this.doc.activeElement?.matches?.('input[type=text],input[type=url],textarea')&&state.root.contains(this.doc.activeElement))){state.model=entry.model;state.signature=signature;this.render(state,snapshot.inv);}
          state.entry=state.signature===signature?entry:null;state.nativeLecturerOnly=entry.lecturerOnly;state.revision=snapshot.revision;
          this.hideDuplicates(state,snapshot.labels);resolve(true);
        }catch(error){resolve(false);this.reportRefreshError(error,snapshot.generation);}
      }
      if(this.hintLecture){
        const first=[...this.doc.querySelectorAll('.ll-tag-action')].find(button=>button.action?.lecture===this.hintLecture);
        for(const button of this.tagButtons.values())button.toggleAttribute('data-hint',button===first);
      }
      this.guides??=new LayoutGuides(this.doc);this.refreshGuides();
    }catch(error){for(const item of this.commitQueue.splice(0))item.resolve(false);this.reportRefreshError(error,this.generation);}
    finally{
      this.committing=false;
      if(this.commitQueue.length&&!this.commitTimer)this.commitTimer=setTimeout(()=>{this.commitTimer=null;void this.flushCommits();},0);
    }
  }
  reportRefreshError(error,generation){if(!this.disposed&&generation===this.generation&&this.lastError!==error.message){this.lastError=error.message;this.onMessage('Inline controls paused: '+error.message);}}
  /** A read that timed out while Logseq was busy is repeated with a growing delay; any other error is not. */
  retryBusyRead(error,generation,revision,attempt){
    // Concurrent DOM waves can await the same native request. Only the first
    // timeout of a round schedules its retry and advances the backoff.
    if(this.disposed||generation!==this.generation||revision!==this.revision||
        attempt!==this.busyRetries||!isTimeoutError(error))return false;
    const delay=BUSY_READ_RETRY_DELAYS_MS[this.busyRetries];if(delay==null)return false;
    this.busyRetries++;this.schedule(delay,false);return true;
  }
  async refresh(all=true) {
    if(this.disposed||!this.doc)return;
    if(!this.settings().inlineControls){this.clearTagButtons();this.guides?.clear();for(const s of this.states.values())this.remove(s);this.states.clear();return;}
    if(this.installer.busy){this.schedule(220,false);return;}
    const hosts=all?[...this.doc.querySelectorAll(HOST)]:[...this.pendingHosts];
    this.pendingHosts.clear();
    const candidates=hosts.filter(h=>this.validHost(h));
    for(const [host,button] of this.tagButtons)if(!this.validHost(host)||hostUuid(host)!==button.action.uuid)this.removeTagButton(host);
    for(const [host,state]of this.states)if(!host.isConnected||isReferenceSurface(host)){this.remove(state);this.states.delete(host);}
    if(!candidates.length){this.refreshGuides();return;}
    this.activeRefreshes++;this.running=true;
    const generation=this.generation,revision=this.revision,attempt=this.busyRetries;
    try{
      const snapshot=await this.readSnapshot();if(!snapshot||!this.current(snapshot))return;
      if(!snapshot.inv.tags.size){
        this.clearTagButtons();
        this.guides?.clear();
        for(const state of this.states.values())this.remove(state);
        this.states.clear();
        return;
      }
      const targets=candidates.filter(host=>{
        const uuid=hostUuid(host);
        if(snapshot.definitions.has(uuid))return false;
        const entry=this.modelCache.get(uuid),state=this.states.get(host);
        if(!entry)return true;
        if(!entry.model&&!state&&!entry.action&&!this.tagButtons.has(host))return false;
        if(state?.entry===entry && state.signature && state.uuid===uuid && state.graph===snapshot.graph &&
            !state.viewStale&&!state.saving&&!state.dirty&&!this.pendingAuto.has(uuid)&&
            this.headerPlaced(host,state.root)){
          if(entry.action)this.syncTagButton(host,entry,snapshot.graph);
          state.revision=snapshot.revision;
          return false;
        }
        return true;
      });
      const uuids=[...new Set(targets.map(hostUuid))];
      const missing=uuids.filter(uuid=>!this.modelCache.has(uuid)&&!this.jobs.has(uuid));
      // Publish job promises before awaiting the batch, so another DOM wave
      // can join existing reads while independently loading its new children.
      if(missing.length){
        // Let confirmed tagged hosts render immediately. A slow read for
        // ordinary siblings must not delay the visible Slide controls.
        const known=snapshot.reads.baseline?.byUuid;
        const unknown=known?missing.filter(uuid=>!known.has(uuid)):missing;
        const raw=unknown.length?this.gateway.blocks(unknown).then(nodes=>{
          snapshot.reads.rememberBlocks(nodes);
          return new Map(nodes.map(n=>[entityUuid(n),n]));
        }):null;
        for(const uuid of missing){
          const batch=known?.has(uuid)?Promise.resolve(known):raw;
          const job=batch.then(nodes=>snapshot.work.run(async()=>{
            if(!this.current(snapshot))return null;
            const node=nodes.get(uuid),references=new Set(),parents=new Set();
            const reads=trackOutlineReads(snapshot.reads,references,parents);
            const model=node?await outlineModel(node,this.schema,snapshot.inv,reads,snapshot.edges):null;
            const structural=new StructuralTagResolver(reads,snapshot.nativeInv.tags,this.settings().nativeStructuralTags);
            const context=model?await structural.resolveForNode(model.node):null;
            const structure=model?.types.some(type=>type==='slide'||type==='chapter')?snapshot.structure:null;
            const action=this.assignTag && node && (!model || model.context?.kind==='contextual')?await structureAction(node,this.schema,snapshot.nativeInv,snapshot.edges,reads):null;
            const entry={uuid,model,action,facts:parentFacts(node),parents,references,structure,lecturerOnly:model?lecturerOnlyNode(model.node,{...snapshot.nativeInv,structuralContext:context}):false};
            if(this.current(snapshot)){
              if(this.modelCache.size>=1000)this.modelCache.delete(this.modelCache.keys().next().value);
              this.modelCache.set(uuid,entry);
            }
            return entry;
          },['slide','chapter'].some(kind=>referenceIds(attr(nodes.get(uuid),'block/tags')).includes(entityId(snapshot.inv.tags.get(kind)))))).finally(()=>{if(this.jobs.get(uuid)===job)this.jobs.delete(uuid);});
          this.jobs.set(uuid,job);
        }
      }
      const commits=[];let failed=null;
      await Promise.all(targets.map(async host=>{
        try{
          const entry=await (this.modelCache.get(hostUuid(host))??this.jobs.get(hostUuid(host)));
          if(entry&&this.current(snapshot))commits.push(this.queueCommit(host,entry,snapshot));
        }catch(error){failed??=error;this.reportRefreshError(error,generation);}
      }));
      await Promise.all(commits);
      if(!commits.length&&this.current(snapshot))this.refreshGuides();
      if(failed)this.retryBusyRead(failed,generation,revision,attempt);
      else if(all&&this.current(snapshot)&&this.busyRetries===attempt)this.busyRetries=0;
    }catch(error){this.reportRefreshError(error,generation);this.retryBusyRead(error,generation,revision,attempt);}
    finally{this.activeRefreshes--;this.running=this.activeRefreshes>0;}
  }
  refreshGuides(){
    this.guides?.refresh(this.states.values(),{enabled:this.settings().enableStyles!==false,showLabels:this.settings().showLabels!==false});
  }
  mount(host,model,graph){
    const root=el(this.doc,'section');root.className='ll-outline-controls';root.dataset.llNode=model.uuid;root.setAttribute('aria-label','Lecturer controls');
    this.attachRoot(host,root);
    for(const event of ['keydown','keyup','keypress','pointerdown','click'])root.addEventListener(event,e=>e.stopPropagation());
    const draftKey=JSON.stringify([graph,model.uuid]);
    const drafts=this.detachedDrafts.get(draftKey)??new Map();
    this.detachedDrafts.delete(draftKey);
    return {host,root,uuid:model.uuid,graph,model,signature:null,native:false,saving:false,dirty:drafts.size>0,drafts,revealed:new Set(),activeTab:formattingEntry(model).tab,mode:model.context?.kind==='contextual'?'minimal':initialOutlineMode(this.settings().outlineMode||DEFAULT_OUTLINE_MODE),pinned:false,leaveRequested:false};
  }
  attachRoot(host,root){
    // A sibling above the native block content shares the existing style-label
    // row. Never insert controls into editable text or a descendant block.
    const focused=root.contains(this.doc.activeElement)?this.doc.activeElement:null;
    host.classList.add('ll-outline-header-host');
    host.prepend(root);
    focused?.focus({preventScroll:true});
  }

  hideDuplicates(state,labels){
    this.placeDocumentFallback(state);
    const fields=new Set(state.model.context?.kind==='contextual'?[]:state.model.all.map(p=>p.key));
    const disclosure=nativeDisclosure(state.host,HOST);
    if(typeof disclosure==='boolean')this.nativeRequests.set(state.host,disclosure);
    const requested=this.nativeRequests.get(state.host);
    const showNative=nativeFieldsVisible({manual:state.native,disclosure,requested});
    let foreignRows=false;
    for(const row of state.host.querySelectorAll(ROW)){
      if(!owned(state.host,row)||row.closest('.ll-outline-controls'))continue;
      if(row.matches('.hidden-properties-toggle-row,'+NATIVE_TOGGLE)){
        // toggle(name,false) changes nothing when the class is absent; remove() would record a class
        // mutation on a native toggle, which the observer answers with this method again (todo.md P2).
        row.classList.toggle('ll-outline-native-duplicate',false);continue;
      }
      const title=row.getAttribute('data-property-title')||row.querySelector('.property-key-inner .property-k,.property-k')?.textContent?.trim();
      const matched=labels.get(title);
      const managed=fields.has(matched);
      if(!managed)foreignRows=true;
      row.classList.toggle('ll-outline-native-duplicate',!showNative&&managed);
    }
    const hide=hideNativeControls({enabled:this.settings().compactNativeControls!==false,
      lecturerOnly:state.nativeLecturerOnly===true,
      manual:state.native,disclosure,requested,foreignRows});
    // Only the native control itself is hidden, never its surrounding properties
    // area. No translated strings, synthetic click handlers or data writes.
    const controls=[...state.host.querySelectorAll('.hidden-properties-toggle-row,'+NATIVE_TOGGLE+',.ls-new-property')];
    for(const control of controls){
      if(!owned(state.host,control)||control.closest('.ll-outline-controls'))continue;
      const add=control.matches('.ls-new-property');
      const recognized=!add||nativeAddControl(control)||Boolean(nativeToggle(control.querySelector('button')));
      const editable=Boolean(control.querySelector('input,textarea,[contenteditable=true],.property-pair'));
      const focused=control.contains(this.doc.activeElement);
      control.classList.toggle('ll-outline-native-redundant',hide&&recognized&&!editable&&!focused);
    }
  }
  placeDocumentFallback(state){
    if(!state.model.types.includes('app-component')){
      state.documentFallback?.remove();
      return;
    }
    const hint=state.documentFallback??=documentFallbackHint(this.doc);
    const area=[...state.host.querySelectorAll('.block-children-container')].find(node=>owned(state.host,node));
    if(area){
      if(!placedBefore(hint,area))area.before(hint);
    }else if(hint.parentElement!==state.root){
      state.root.append(hint);
    }
  }
  /** Explicit, bounded diagnostics. Do not call refresh/hideDuplicates/render:
   * those change DOM state. Read the stored schema afresh, inspect, then return.
   */
  async diagnoseNativeControls(target=null){
    const result={capturedAt:new Date().toISOString(),nodes:[],notes:[]};
    if(this.disposed){result.notes.push('Outline adapter is disposed.');return result;}
    if(!this.doc){result.notes.push('Host document is inaccessible; use native Logseq controls.');return result;}
    if(!this.settings().inlineControls){result.notes.push('Inline Lecturer controls are disabled. No mounted replacement UI is available.');return result;}
    if(this.installer.busy){result.notes.push('A Lecturer operation is in progress. Retry after it finishes. No inspection was started.');return result;}
    const all=[...this.states.values()].filter(s=>s.host.isConnected&&s.root.isConnected&&(!target||s===target));
    const selected=all.slice(0,25);
    if(all.length>selected.length)result.notes.push(`Inspected the first ${selected.length} of ${all.length} mounted surfaces. Use the block menu for a specific surface.`);
    if(!selected.length){result.notes.push(target?'Selected surface is no longer mounted. Open its menu again.':'No mounted Lecturer controls found. Navigate to a tagged page and retry.');return result;}
    const generation=this.generation,graph=await this.gateway.graphToken();
    const guard=async()=>{
      if(this.disposed||generation!==this.generation||graph!==await this.gateway.graphToken())throw new Error('Graph or outline context changed during diagnostics. No snapshot was published; run diagnostics again.');
      if(this.installer.busy)throw new Error('Lecturer operation started during diagnostics. Retry when idle.');
    };
    const inv=await this.getRuntime(),allProperties=await this.gateway.allProperties();await guard();
    const fresh=await this.gateway.pullMany([...inv.tags.values()].map(entityId));await guard();
    const entities=new Map([...fresh,...allProperties].map(e=>[entityId(e),e]));
    const nativeInv={...inv,tags:new Map([...inv.tags].flatMap(([key,t])=>{
      const e=entities.get(entityId(t));return e&&entityUuid(e)===entityUuid(t)?[[key,e]]:[];
    }))};
    const structural=new StructuralTagResolver(this.gateway,nativeInv.tags,this.settings().nativeStructuralTags);
    const labels=diagnosticLabels(inv,allProperties),scopes=new Map(),missing=new Set();
    for(const state of selected){
      if(state.graph!==graph)throw new Error('Mounted controls belong to a different graph. Wait for refresh and retry.');
      const node=await this.gateway.block(state.uuid);await guard();
      nativeInv.structuralContext=await structural.resolveForNode(node);await guard();
      for(const [id,e] of structural.entities)entities.set(id,e);
      const scope=assessLecturerOnlyNode(node,nativeInv);scopes.set(state,scope);
      for(const r of scope.reasons)for(const id of [r.entityId,r.ownerId])if(Number.isInteger(id)&&!entities.has(id))missing.add(id);
    }
    // Read identifiers for evidence only; a lookup failure must never relax the guard.
    if(missing.size){
      const ids=[...missing].slice(0,200);
      if(ids.length<missing.size)result.notes.push('Identifier lookup limited to 200 referenced definitions; remaining evidence uses graph-local entity IDs.');
      try{for(const e of await this.gateway.pullMany(ids))entities.set(entityId(e),e);}
      catch{result.notes.push('Some identifier lookups failed. Unresolved definitions remain blocked and are reported by entity ID.');}
      await guard();
    }
    for(const state of selected){
      if(!state.host.isConnected||!state.root.isConnected||this.states.get(state.host)!==state||hostUuid(state.host)!==state.uuid){
        result.notes.push('A surface was replaced during inspection and was skipped. Retry from its current menu.');continue;
      }
      const scope=scopes.get(state);scope.reasons=enrichIdentityReasons(scope.reasons,entities);
      if(scope.structural)scope.structural.recognized=enrichIdentityReasons(scope.structural.recognized,entities);
      const surface=inspectNativeSurface({...state,scope,requested:this.nativeRequests.get(state.host)},labels,this.settings());
      result.nodes.push(surface);
    }
    await guard();return result;
  }
  setDefaultMode(mode){
    if(!['auto','minimal','edit'].includes(mode))return;
    this.pendingAuto.clear();
    for(const state of this.states.values())if(!state.saving&&!state.dirty&&!state.error){state.mode=state.model.context?.kind==='contextual'?'minimal':initialOutlineMode(mode);state.pinned=false;this.render(state,this.inv);}
  }
  render(state,inv){
    const {root,model}=state;state.viewStale=false;
    const displayValues={...model.values,...Object.fromEntries([...state.drafts].map(([key,draft])=>[key,draft.input]))};
    const displayModel={...model,values:displayValues,visible:model.all.filter(p=>fieldIsVisible(p,displayValues))};
    // A post-save rerender already reflects this model. Do not close a new
    // picker merely because the debounced observer reads the same state later.
    state.signature=modelSignature(model,inv);
    if(root.contains(this.menu?.trigger))this.menu.close(false);if(root.contains(this.picker?.trigger))this.picker.close(false);
    const contentFormatting=model.context?.kind==='contextual';
    const appComponent=model.types.includes('app-component');
    const values=compactValues(model,inv).filter(value=>!ribbonFieldUsesNativeEditor(value.key)&&(!appComponent||value.key!=='app_component_id'));
    const renderId=(state.renderId??0)+1;state.renderId=renderId;root.replaceChildren();root.dataset.llMode=state.mode;root.dataset.llContextual=String(model.context?.kind==='contextual');root.dataset.llHasValues=String(values.length>0);this.updateContextActivity(state);
    const line=el(this.doc,'div');line.className='ll-topline';root.append(line);
    const typeLabel=appComponent?appComponentTitle(this.doc,displayValues.app_component_id):el(this.doc,'span');
    if(!appComponent)typeLabel.className='ll-type-label';
    const reference=slideReferenceBadge(this.doc,model,this.settings());if(reference)line.append(reference);
    line.append(typeLabel);
    const grid=el(this.doc,'div');grid.className=state.mode==='minimal'?'ll-value-summary':'ll-control-grid';
    if(state.mode!=='minimal'){const notice=retiredValuesNotice(this.doc,ribbonRetiredValues(this.schema,retiredInputDiagnostics(this.schema,model.types,model.storedValues),model.storedValues));if(notice)root.append(notice);}
    if(state.mode==='minimal')line.append(grid);else {root.append(grid);if(contentFormatting){const scope=el(this.doc,'p','Settings apply to matching content in this whole Logseq block.');scope.className='ll-formatting-scope';root.insertBefore(scope,grid);}}
    const retirement='';
    const status=el(this.doc,'span',state.feedback||model.conflict||retirement);status.className='ll-status';status.setAttribute('aria-live','polite');
    if(state.error||model.conflict)status.classList.add('ll-error');
    const feedback=(text,error=false)=>{state.feedback=text;state.error=error;status.textContent=text;status.classList.toggle('ll-error',error);};
    const focusAction=()=>root.querySelector('.ll-mode-button')?.focus({preventScroll:true});
    const save=async(spec,input,baseline=state.model)=>{
      if(state.saving||!root.isConnected||this.disposed)return false;
      state.saving=true;state.errorField=null;feedback('Saving...');root.querySelectorAll('input,textarea,select,button').forEach(n=>n.disabled=true);
      let phase='Preparing property';
      const waiting=setTimeout(()=>{if(state.saving&&!this.disposed){feedback(`Still waiting: ${phase}. The write is not retried; check Diagnostics if this persists.`);this.onMessage(`Inline edit pending for ${spec.label}: ${phase}. No automatic retry.`);}},8000);
      try {
        const stored=await this.ribbonSaves.enqueue(async()=>saveOutlineField({gateway:this.gateway,installer:this.installer,schema:this.schema,inv,model:baseline,graph:state.graph,key:spec.key,input,visibilityMigration:this.visibilityMigration,defaultSettings:await this.getDefaultSettings(state.graph),onProgress:next=>{phase=next;feedback(next+'...');}}));
        if(this.disposed||!root.isConnected)return false;
        phase='Updating controls';feedback('Updating controls...');
        // Keep the current display until the scheduled revision refresh recomputes
        // the Lecture references from native read-back.
        const reads=outlineReadSnapshot(this.gateway);
        reads.firstSlideContext=async()=>({firstSlide:state.model.values.$firstSlide??null,reference:state.model.values.$slideReference??null,chapter:state.model.values.$chapterStartReference});
        const refreshed=await outlineModel(stored.node,this.schema,inv,reads,stored.edges);
        if(state.graph!==await this.gateway.graphToken())throw new Error('Graph changed after saving.');
        if(refreshed)state.model=refreshed;
        state.drafts.delete(spec.key);state.dirty=state.drafts.size>0;state.signature=null;
        feedback(state.dirty?'Unsaved changes':'');return true;
      }catch(e){state.errorField=spec.key;feedback(e.message,true);this.onMessage('Inline edit: '+e.message);return false;}
      finally{clearTimeout(waiting);state.saving=false;if(!this.disposed&&root.isConnected)root.querySelectorAll('input,textarea,select,button').forEach(n=>n.disabled=false);this.schedule();}
    };
    const saveText=async(spec,draft,automatic=false)=>{
      if(!draft||automatic&&(!draft.userEdited||draft.lineage?.failed))return false;
      draft.lineage??={};
      draft.lineage.started=true;
      feedback('Saving...');
      try {
        return await this.ribbonSaves.requestSave(state.drafts,spec.key,draft,verified=>{
          const baseline=isOutputCaption(spec.key)?state.model:verified?{...draft.model,node:verified.node,storedValues:{...draft.model.storedValues,[spec.key]:verified.stored}}:draft.model;
          return Promise.resolve(this.getDefaultSettings(state.graph)).then(defaultSettings=>saveRibbonText({
            gateway:this.gateway,installer:this.installer,schema:this.schema,inv,model:baseline,graph:state.graph,
            key:spec.key,input:completeLength(spec,draft.input),visibilityMigration:this.visibilityMigration,defaultSettings
          }));
        },verified=>{
          const changes=verified.captionChanges??{[spec.key]:verified.stored};
          const node={...state.model.node};
          for(const key of Object.keys(changes)){
            const ident=entityIdent(inv.properties.get(key)),raw=attr(verified.node,ident);
            if(raw===undefined)delete node[ident];else node[ident]=raw;
          }
          state.model={...state.model,node,storedValues:{...state.model.storedValues,...changes},
            values:{...state.model.values,...changes}};
          state.dirty=state.drafts.size>0;
          state.signature=modelSignature(state.model,inv);
          if(state.errorField===spec.key)state.errorField=null;
          state.updateIndicators?.();state.feedback=state.dirty?'Unsaved changes':'Saved';
          if(state.renderId===renderId){
            // A completed length is shown at once, even while focus is in the next control and no re-render runs.
            const completed=completeLength(spec,draft.input),field=root.querySelector(`[data-ll-field="${spec.key}"] input`);
            if(completed!==draft.input&&field&&field!==this.doc.activeElement&&field.value===draft.input)field.value=completed;
            feedback(state.feedback);
            modeButton.setAttribute('aria-label',state.dirty?'Save changes and close':'Finish editing');
            modeButton.title=modeButton.getAttribute('aria-label');
            // A saved value can make fields appear or disappear (for example Crop to fill beside a fixed
            // width and height). Re-render then, keeping focus where the author moved it, unless other
            // drafts are open; in that case the next refresh renders once focus leaves the text field.
            const values={...state.model.values,...pendingValues()};
            const fresh=ribbonModel(this.schema,{...state.model,values,visible:state.model.all.filter(p=>fieldIsVisible(p,values))},{active:state.activeTab,revealed:state.revealed,pending:pendingValues(),split:state.split});
            if(fresh.fields.map(p=>p.key).join()!==ribbon.fields.map(p=>p.key).join()){
              const activeKey=root.contains(this.doc.activeElement)?this.doc.activeElement.closest('[data-ll-field]')?.dataset.llField:null;
              if(!state.dirty&&!state.saving&&!this.disposed&&root.isConnected){this.render(state,inv);if(activeKey)focusField(activeKey);}
              else state.viewStale=true;
            }
          }
          this.schedule();
        },automatic);
      }catch(error){
        state.errorField=spec.key;
        feedback(error.message,true);
        this.onMessage('Inline edit: '+error.message);
        return false;
      }
    };
    const saveDrafts=async(close=false)=>{
      if(state.renderId!==renderId||state.saving)return;
      let savedCount=0;
      for(const [key,draft]of [...state.drafts]){
        const spec=model.all.find(p=>p.key===key);if(!spec){feedback('Field is no longer editable; refresh and review.',true);return;}
        if(!await (draft.userEdited?saveText(spec,draft):save(spec,draft.input,draft.model))){state.feedback=`${savedCount} saved; ${state.drafts.size} remaining. ${state.feedback}`;this.render(state,inv);return;}savedCount++;
      }
      if(this.disposed||!root.isConnected)return;
      state.presetDraft=false;
      if(close){state.mode='minimal';state.pinned=false;}this.render(state,inv);if(!this.automatic()||!state.leaveRequested)focusAction();this.collapseInactive();
    };
    const immediate=async(spec,input)=>{
      if(state.renderId!==renderId||state.saving)return;
      if(state.presetDraft){const prior=state.drafts.get(spec.key);state.drafts.set(spec.key,{input,model:prior?.model??state.model});state.dirty=true;this.render(state,inv);return;}

      await save(spec,input);
      if(this.disposed||!root.isConnected)return;
      this.render(state,inv);
      if(!this.automatic()||!state.leaveRequested)focusField(spec.key);
      this.collapseInactive();
    };
    // Linked, alignment and Join edits write several existing fields in order; a failure stops and reports.
    const immediateMany=async(writes,after)=>{
      if(state.renderId!==renderId||state.saving||!writes.length)return;
      if(state.presetDraft){for(const w of writes){const prior=state.drafts.get(w.key);state.drafts.set(w.key,{input:w.input,model:prior?.model??state.model});}state.dirty=true;after?.();this.render(state,inv);return;}
      let done=0;
      for(const w of writes){const spec=model.all.find(p=>p.key===w.key);if(!spec||!await save(spec,w.input)){if(done)state.feedback=`${done} of ${writes.length} changes saved. ${state.feedback}`;break;}done++;}
      if(done===writes.length)after?.();
      if(this.disposed||!root.isConnected)return;
      this.render(state,inv);this.collapseInactive();
    };
    const pendingValues=()=>Object.fromEntries([...state.drafts].map(([key,draft])=>[key,draft.input]));
    state.split??=new Set();
    const ribbon=ribbonModel(this.schema,displayModel,{active:state.activeTab,revealed:state.revealed,pending:pendingValues(),split:state.split});
    const updateIndicators=()=>{const pending=pendingValues(),fresh=ribbonModel(this.schema,{...displayModel,storedValues:state.model.storedValues},{active:state.activeTab,revealed:state.revealed,pending,split:state.split});for(const tab of fresh.tabs){const button=root.querySelector(`[data-ll-tab="${tab.key}"]`);if(button)updateTabIndicator(button,tab);}for(const field of root.querySelectorAll('[data-ll-field]'))markFieldValue(field,fieldValueState(state.model,field.dataset.llField,pending));updateDetailIndicators(root,state.errorField);};
    state.updateIndicators=updateIndicators;
    state.activeTab=ribbon.active;
    if(!appComponent&&state.mode==='edit'){typeLabel.textContent=contentFormatting?formattingEntry(model).label:ribbon.label;typeLabel.dataset.llHeading='true';typeLabel.style.display='inline';}
    const focusTarget=key=>{const field=root.querySelector(`[data-ll-field="${key}"]:not([hidden])`)??root.querySelector(`[data-ll-also~="${key}"]`);return field?.querySelector('.ll-choice button[tabindex="0"],.ll-choice button,input:not([hidden]),select:not([hidden]),textarea,button')??null;};
    const focusField=key=>focusTarget(key)?.focus({preventScroll:true});
    const revealField=key=>{const spec=model.all.find(p=>p.key===key);if(!spec)return;state.revealed.add(key);const tab=ribbonPosition(spec,displayValues,model.types);if(!['header','visibility'].includes(tab))state.activeTab=tab;state.leaveRequested=false;this.render(state,inv);const field=root.querySelector(`[data-ll-field="${key}"]`);for(let p=field?.parentElement;p&&p!==root;p=p.parentElement)if(p.tagName==='DETAILS'){p.open=true;state.detail=p.dataset.llDetail;}focusField(key);};
    if(state.mode!=='minimal'){
      const nav=ribbonNavigation(this.doc,ribbon,grid,key=>{state.activeTab=key;this.render(state,inv);root.querySelector(`[data-ll-tab="${key}"]`)?.focus({preventScroll:true});});
      root.insertBefore(nav,grid);
      if(state.dirty){const pending=el(this.doc,'span',`Unsaved changes: ${state.drafts.size}`);pending.className='ll-draft-status';pending.setAttribute('role','status');line.append(pending);
        const commit=el(this.doc,'button','Save changes'),discard=el(this.doc,'button','Discard drafts');commit.type=discard.type='button';commit.dataset.llExplicitCommit=discard.dataset.llExplicitCommit='true';
        commit.addEventListener('click',()=>void saveDrafts());discard.addEventListener('click',()=>{state.drafts.clear();state.dirty=false;state.presetDraft=false;state.feedback='';state.error=false;this.render(state,inv);});line.append(commit,discard);
      }
    }
    const groups=new Map(),wrapTarget=new Map();
    const fieldContainer=spec=>{
      const info=ribbonPlacement(spec,displayValues,model.types);
      if(['header','visibility'].includes(info.tab))return line;
      if(!groups.has(info.key)){const group=ribbonGroup(this.doc,info);grid.append(group);groups.set(info.key,group);}
      wrapTarget.set(spec.key,ribbon.groups.find(g=>g.key===info.key)?.target??null);
      return ribbonFieldContainer(this.doc,groups.get(info.key),info,state);
    };
    const help=(wrap,spec,control)=>appendPropertyHelp(wrap,ribbonHelpProperty(spec,displayValues),{value:displayValues[spec.key],control});
    if(state.mode==='minimal'){
      grid.hidden=values.length===0;
      for(const [i,p]of values.entries()){
        if(i){const dot=el(this.doc,'span',String.fromCharCode(183));dot.className='ll-value-separator';dot.setAttribute('aria-hidden','true');grid.append(dot);}
        const value=el(this.doc,'span');value.className='ll-value-item';const glyph=propertyGlyph(this.doc,model.all.find(spec=>spec.key===p.key));if(glyph)value.append(glyph);const text=el(this.doc,'span',model.context?.kind==='contextual'?`${model.all.find(spec=>spec.key===p.key)?.label}: ${p.text}`:p.text);text.className='ll-value-text';value.append(text);value.dataset.llValue=p.key;value.title=`${p.label}: ${p.text}`;value.setAttribute('role','group');value.setAttribute('aria-label',value.title);grid.append(value);
      }
      grid.setAttribute('aria-label','Stored Lecturer values');
    } else for(const spec of [...ribbon.fields,...ribbon.header]){
      const wrap=el(this.doc,'div');wrap.className='ll-control-field';wrap.dataset.llField=spec.key;fieldContainer(spec).append(wrap);
      const role=ribbon.roles?.get(spec.key),link=role?ribbon.links.get(role.link):null;
      if(spec.key==='valign'&&ribbon.fields.some(p=>p.key==='halign')){wrap.hidden=true;continue;}
      const fieldName=role?.role==='linked'&&!link.setting.shared?link.setting.label:role?.role==='linear'?'Linear in document':ribbonFieldLabel(spec,authoredTitle(spec,inv.properties.get(spec.key))||spec.label);
      const label=el(this.doc,'span');labelWithGlyph(label,spec,fieldName);label.classList.add('ll-field-label');wrap.append(label);
      // A field named like its group shows the group title only; the label keeps the value word.
      const placed=ribbonPlacement(spec,displayValues,model.types);if(!placed.detail&&fieldName===placed.label)label.dataset.llRepeatsGroup='true';
      // The date or text input follows the Date segments on the same line; the segments name it.
      if(placed.label==='Date'&&['publication_date','date_label'].includes(spec.key))label.classList.add('ll-visually-hidden');
      const size=ribbonFieldSize(spec);if(size)wrap.dataset.llSize=size;
      if(wrapTarget.has(spec.key))markFieldScope(this.doc,wrap,ribbonFieldScope(ribbon,spec),wrapTarget.get(spec.key));
      const hint=inactiveHint(spec,this.schema,displayValues);if(hint){wrap.dataset.llInactive='true';const note=el(this.doc,'small',hint);note.className='ll-inactive-note';wrap.append(note);}
      if(spec.type==='node'){
        // A reference shows the referenced title, or None, and Choose opens the existing reference editing.
        const title=displayStoredValue(spec,model.storedValues?.[spec.key],inv)||'None';
        const chip=el(this.doc,'span',title);chip.className='ll-reference-chip';chip.dataset.llEmpty=String(title==='None');
        const choose=el(this.doc,'button','Choose');choose.type='button';choose.className='ll-delegated-field';choose.setAttribute('aria-label','Choose '+fieldName+', currently '+title);
        choose.addEventListener('click',()=>{void(async()=>{if(state.graph!==await this.gateway.graphToken())throw new Error('Graph changed. Refresh the controls.');await this.openInspector(state.uuid,spec.key);})().catch(e=>feedback(e.message,true));});
        const line=el(this.doc,'span');line.className='ll-reference-line';line.append(chip,choose);wrap.append(line);help(wrap,spec);continue;
      }
      if(!spec.choices&&spec.cardinality==='many'){const native=el(this.doc,'button','Edit in More settings');native.type='button';native.className='ll-delegated-field';if(model.values[spec.key]!=null){const stored=el(this.doc,'span',String(model.values[spec.key]));stored.className='ll-delegated-value';wrap.append(stored);}native.addEventListener('click',()=>{void(async()=>{if(state.graph!==await this.gateway.graphToken())throw new Error('Graph changed. Refresh the controls.');await this.openInspector(state.uuid,spec.key);})().catch(e=>feedback(e.message,true));});wrap.append(native);help(wrap,spec);continue;}
      const value=displayValues[spec.key]??(isOutputCaption(spec.key)?displayValues.figure_caption:undefined);
      const rememberDraft=(input,userEdited=false,initial)=>{
        const prior=state.drafts.get(spec.key);
        if(userEdited&&input===initial&&!prior?.lineage?.started)state.drafts.delete(spec.key);
        else state.drafts.set(spec.key,{input,model:prior?.model??state.model,lineage:prior?.lineage??{},userEdited});
        state.dirty=state.drafts.size>0;
        updateIndicators();feedback(state.dirty?'Unsaved changes':'');
        modeButton.title=state.dirty?'Save changes and close':'Finish editing';
        modeButton.setAttribute('aria-label',modeButton.title);
      };
      if(spec.validation==='json-artifact-list'){
        const control=artifactListControl(this.doc,spec,value,raw=>{rememberDraft(raw);commit.hidden=false;});
        const commit=el(this.doc,'button','Save');commit.type='button';commit.hidden=!state.drafts.has(spec.key);
        commit.addEventListener('click',async()=>{
          const draft=state.drafts.get(spec.key);if(!draft)return;
          await save(spec,draft.input,draft.model);
          if(!this.disposed&&root.isConnected){this.render(state,inv);focusField(spec.key);}
        });
        wrap.append(control.root,commit);
        help(wrap,spec,control.entry);
        continue;
      }
      const numberControl=spec.type==='number'?ribbonControl(spec,displayValues,value):null;
      if(spec.key==='outputs'||numberControl?.form==='segments'){
        const control=numberControl??ribbonControl(spec,displayValues,value);
        const visual=ribbonChoiceControl(this.doc,control,{label:fieldName,commit:input=>immediate(spec,input),unsetLabel:'Use defaults',valueWord:spec.key==='outputs'});
        wrap.append(visual);placeValueWord(label,visual);
      }else if(spec.choices&&spec.cardinality==='many'){
        const box=el(this.doc,'span');box.className='ll-multi';wrap.append(box);box.setAttribute('role','group');box.setAttribute('aria-label',label.textContent);
        const current=new Set(Array.isArray(value)?value:[]);
        if([...current].some(v=>!spec.choices.some(c=>c.key===v))){wrap.append(el(this.doc,'span','Custom values: edit in Native fields'));continue;}
        for(const c of availableChoices(spec,displayValues,value)){const item=el(this.doc,'label'),input=el(this.doc,'input');input.type='checkbox';input.checked=current.has(c.key);input.value=c.key;input.setAttribute('aria-label',c.label);item.append(input,this.doc.createTextNode(entityTitle(inv.choices.get(c.uuid))||c.label));box.append(item);input.addEventListener('change',()=>immediate(spec,[...box.querySelectorAll('input:checked')].map(n=>n.value)));}
      }else if(spec.choices||spec.type==='checkbox'){
        const select=el(this.doc,'select');select.setAttribute('aria-label',spec.label);wrap.append(select);
        const menu=ribbonSelectState(spec,value,displayValues),options=menu.choices;
        if(menu.empty){const empty=el(this.doc,'option',menu.empty.label);empty.value=menu.empty.key;select.append(empty);}
        for(const c of options){const option=el(this.doc,'option',ribbonChoiceLabel(spec,c.key,spec.choices?entityTitle(inv.choices.get(c.uuid))||c.label:c.label,value,displayValues));option.value=c.key;option.disabled=Boolean(spec.choices&&!inv.choices.has(c.uuid));select.append(option);}
        if(value!=null&&!options.some(c=>c.key===String(value))){const unknown=el(this.doc,'option','Unknown / conflicting value');unknown.value=String(value);unknown.disabled=true;select.append(unknown);}
        select.value=menu.value;select.addEventListener('change',()=>immediate(spec,select.value));
        // A linked Layout that holds a presentation-only layout shows it as the linked value.
        const shown=role?.role==='linked'&&spec.key===link?.setting.shared&&link.presentationOnly?link.presentationOnly:value;
        const control=role?.role==='linear'?linearControl(link,value):ribbonControl(spec,displayValues,shown);
        const commitChoice=input=>{if(role?.role==='linear')return control.locked?undefined:immediateMany(linearInDocument(value!=='flow'));if(role?.role!=='linked')return immediate(spec,input);const plan=linkedEdit(link.setting,input,state.model.storedValues);return plan.length===1&&plan[0].key===spec.key?immediate(spec,input):immediateMany(plan);};
        if(control.form==='grid'&&spec.key==='halign'){
          const v=model.all.find(p=>p.key==='valign');
          if(v&&ribbon.fields.some(p=>p.key==='valign')){wrap.dataset.llAlso='valign';label.classList.add('ll-visually-hidden');select.hidden=true;
            wrap.insertBefore(ribbonAlignGrid(this.doc,{h:control,v:ribbonControl(v,displayValues,displayValues.valign)},writes=>immediateMany(writes)),select);}
        }else if(['toggle','segments','gallery','swatches'].includes(control.form)){
          select.hidden=true;if(control.form==='toggle')label.classList.add('ll-visually-hidden');
          const visual=ribbonChoiceControl(this.doc,control,{label:control.label??fieldName,commit:commitChoice,valueWord:['gallery','swatches'].includes(control.form)||['visibility','structure'].includes(spec.key),unsetLabel:menu.empty?.label??'Use defaults'});wrap.insertBefore(visual,select);if(spec.key!=='visibility')placeValueWord(label,visual);
        }
        if(!select.hidden&&(['visibility','slide_type'].includes(spec.key)||value==='inherit')&&model.storedValues?.[spec.key]!=null){const reset=el(this.doc,'button','Reset');reset.type='button';reset.className='ll-visibility-reset';reset.setAttribute('aria-label',spec.key==='visibility'?'Reset visibility to default':spec.key==='slide_type'?'Reset Slide type to normal default':`Reset ${spec.label} to defaults`);reset.addEventListener('click',()=>immediate(spec,null));wrap.append(reset);}
      }else{
        const input=el(this.doc,spec.ui?.multiline||spec.validation==='json-object'?'textarea':'input');if(input.tagName!=='TEXTAREA')input.type=spec.type==='date'?'date':spec.type==='number'?'number':spec.type==='url'?'url':'text';if(spec.type==='number')input.step=spec.integer?'1':'any';input.value=state.drafts.get(spec.key)?.input??value??'';input.setAttribute('aria-label',spec.label);if(spec.min!=null)input.min=spec.min;if(spec.max!=null)input.max=spec.max;if(spec.validation==='length'&&!input.placeholder)input.placeholder='e.g. 2em';wrap.append(input);
        // fill-slide-footer-from-publication: an empty footer text follows the profile or the Template.
        if(/^footer_(left|center|right)$/.test(spec.key))input.placeholder=ribbonEmptyLabel(spec);
        if(spec.key==='icon')suggestSiteIcon(input);
        if(spec.key==='app_component_app_id')showAppIdSuggestions(input,model.suggestedAppIds??[]);
        if(spec.type==='date')input.addEventListener('change',()=>immediate(spec,input.value));
        else {
          input.setAttribute('aria-keyshortcuts',input.tagName==='TEXTAREA'?'Control+Enter Meta+Enter':'Enter');
          const text=['text','url','textarea'].includes(input.type);
          input.addEventListener('input',()=>rememberDraft(input.value,text,String(state.model.values[spec.key]??(isOutputCaption(spec.key)?state.model.values.figure_caption:null)??'')));
          saveTextOnLeave(input,()=>saveText(spec,state.drafts.get(spec.key),true),()=>state.renderId===renderId&&!this.disposed);
          input.addEventListener('blur',()=>this.schedule());
          input.addEventListener('keydown',async e=>{if(e.key==='Enter'&&(input.tagName!=='TEXTAREA'||e.ctrlKey||e.metaKey)){e.preventDefault();const draft=state.drafts.get(spec.key);if(text){
            if(await saveText(spec,draft)&&this.doc.activeElement===input&&!state.drafts.size&&root.isConnected){
              this.render(state,inv);
              focusField(spec.key);
            }
            return;
          }await save(spec,completeLength(spec,input.value),draft?.model??state.model);if(!this.disposed&&root.isConnected){this.render(state,inv);if(!this.automatic()||!state.leaveRequested)root.querySelector(`[data-ll-field="${spec.key}"] input,[data-ll-field="${spec.key}"] textarea`)?.focus({preventScroll:true});this.collapseInactive();}}});
        }
      }
      if(wrap.querySelector('textarea')){const commit=el(this.doc,'button','Save');commit.type='button';commit.dataset.llExplicitCommit='true';commit.addEventListener('click',()=>wrap.querySelector('textarea').dispatchEvent(new this.doc.defaultView.KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true})));wrap.append(commit);}
      help(wrap,spec,wrap.querySelector('.ll-choice button,select:not([hidden]),input:not([type=checkbox]),textarea'));
    }
    if(state.mode!=='minimal'){
      const entries=[];
      for(const info of ribbon.groups){const element=groups.get(info.key);if(!element)continue;decorateRibbonGroup(this.doc,element,info);entries.push({info,element});
        const legend=element.querySelector(':scope>legend');
        for(const {key}of info.links??[]){const link=ribbon.links.get(key);
        const valueLabel=v=>{const p=model.all.find(q=>q.key===(link.setting.shared??link.setting.presentation));const c=p?.choices?.find(c=>c.key===String(v));return ribbonChoiceLabel(p,String(v),c?.label??String(v));};
        legend.append(linkTool(this.doc,{state:link.state,label:link.setting.label,joinLabel:joinDescription(link,valueLabel),named:info.links.length>1},{
          onSplit:()=>{if(captionDraftOpen(link,state.drafts))return feedback('Save the caption before splitting.',true);state.split.add(link.setting.key);this.render(state,inv);focusField(link.setting.presentation);},
          onJoin:()=>{if(captionDraftOpen(link,state.drafts))return feedback('Save the caption before joining.',true);const plan=joinPlan(link,state.model.storedValues);const close=()=>state.split.delete(link.setting.key);if(plan.length)void immediateMany(plan,close);else{close();this.render(state,inv);}}}));
        }
      }
      arrangeRibbonGroups(this.doc,grid,entries);
    }
    const actions=el(this.doc,'div');actions.className='ll-inline-actions';line.append(actions);root.append(status);
    const modeButton=el(this.doc,'button');modeButton.type='button';modeButton.dataset.llExplicitCommit='true';modeButton.className='ll-icon-button ll-mode-button';
    const modeLabel=state.mode==='minimal'?(contentFormatting?formattingEntry(model).label:'Edit properties'):state.dirty?'Save changes and close':'Finish editing';
    modeButton.setAttribute('aria-label',modeLabel);modeButton.title=modeLabel;modeButton.append(icon(this.doc,state.mode==='minimal'?'edit':'done'));if(contentFormatting&&state.mode==='minimal'){modeButton.classList.add('ll-formatting-entry');modeButton.append(this.doc.createTextNode(modeLabel));}
    modeButton.addEventListener('click',()=>{if(state.saving)return;if(state.mode==='minimal'){state.mode='edit';state.leaveRequested=false;state.feedback='';this.render(state,inv);root.querySelector('.ll-ribbon [aria-selected=true]')?.focus({preventScroll:true});}else void saveDrafts(true);});
    const menuButton=el(this.doc,'button');menuButton.type='button';menuButton.className='ll-icon-button ll-menu-button';menuButton.setAttribute('aria-label','Property actions');menuButton.title='Property actions';menuButton.setAttribute('aria-haspopup','menu');menuButton.setAttribute('aria-expanded','false');menuButton.append(icon(this.doc,'more'));
    const openMenu=()=>{
      if(state.saving)return;this.picker.close(false);if(this.menu.trigger===menuButton){this.menu.close(true);return;}
      const items=[];
      if(state.dirty)items.push({label:'Save changes',run:()=>void saveDrafts()},{label:'Discard drafts and reload',run:()=>{state.drafts.clear();state.dirty=false;state.presetDraft=false;state.feedback='';state.error=false;state.signature=null;this.schedule();menuButton.focus();}},{separator:true});
      if(!state.dirty)for(const preset of availablePresets(this.schema,model))items.push({label:`Preview preset: ${preset.label}`,run:()=>{
        const changes=preparePreset(this.schema,model,preset.key);
        for(const change of changes){state.revealed.add(change.key);state.drafts.set(change.key,{input:change.input,model:state.model});}
        state.activeTab=ribbonPosition(model.all.find(p=>p.key===changes[0].key),displayValues,model.types);state.dirty=true;state.presetDraft=true;state.mode='edit';state.feedback=`Preset preview: ${changes.map(c=>`${c.label} → ${c.display}`).join('; ')}. Save changes to apply.`;this.render(state,inv);
      }});
      items.push({label:state.mode==='minimal'?'Edit properties':state.dirty?'Save changes and close':'Minimal view',run:()=>modeButton.click()});
      if(this.automatic()&&state.mode==='edit')items.push({label:'Keep editor open',checked:Boolean(state.pinned),run:()=>{state.pinned=!state.pinned;menuButton.focus({preventScroll:true});}});
      items.push({label:'More settings',run:()=>{menuButton.focus();void(async()=>{if(state.graph!==await this.gateway.graphToken())throw new Error('Graph changed. Refresh the controls.');await this.openInspector(state.uuid);})().catch(e=>feedback(e.message,true));}});
      items.push({label:state.native?'Hide native fields':'Native fields',checked:state.native,run:()=>{state.native=!state.native;if(state.native)for(const n of state.host.querySelectorAll('.ll-outline-native-duplicate,.ll-outline-native-redundant'))if(owned(state.host,n))n.classList.remove('ll-outline-native-duplicate','ll-outline-native-redundant');this.schedule();menuButton.focus();}});
      if(!state.dirty)items.push({label:'Refresh',run:()=>{state.feedback='';state.error=false;state.signature=null;this.schedule();menuButton.focus();}});
      items.push({separator:true},{label:'Diagnose native controls',run:()=>{menuButton.focus({preventScroll:true});void this.diagnoseNativeControls(state).then(result=>this.onDiagnostics(result)).catch(e=>feedback(e.message,true));}});
      this.menu.open(menuButton,items,root);
    };
    menuButton.addEventListener('click',openMenu);menuButton.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();openMenu();}});
    if(state.mode==='edit'){
      const addButton=el(this.doc,'button');addButton.type='button';addButton.className='ll-icon-button ll-add-property';addButton.setAttribute('aria-label','Find a field…');addButton.title='Find a field…';addButton.setAttribute('aria-haspopup','dialog');addButton.setAttribute('aria-expanded','false');addButton.append(icon(this.doc,'plus'));
      const openPicker=()=>{
        if(state.saving)return;if(this.picker.trigger===addButton){this.picker.close(true);return;}this.menu.close(false);
        const items=ribbon.search.map(item=>({...item,label:authoredTitle(item.property,inv.properties.get(item.property.key))||item.property.label}));
        this.picker.open(addButton,items,root,spec=>{
          if(this.disposed||!root.isConnected||state.renderId!==renderId)return;
          revealField(spec.key);
          root.querySelector(`[data-ll-field="${spec.key}"] input,[data-ll-field="${spec.key}"] textarea,[data-ll-field="${spec.key}"] select,[data-ll-field="${spec.key}"] button`)?.focus({preventScroll:true});
        });
      };
      addButton.addEventListener('click',openPicker);addButton.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();openPicker();}});actions.append(addButton);
    }
    if(model.types?.includes('publication')&&model.storedValues?.visibility!=null&&model.storedValues.visibility!=='show'){
      const notice=el(this.doc,'p','Existing Lecture visibility restricts export: '+String(model.storedValues.visibility)+'. ');notice.className='ll-publication-restriction';
      const recover=el(this.doc,'button','Inspect native fields');recover.type='button';recover.addEventListener('click',()=>{state.native=true;for(const n of state.host.querySelectorAll('.ll-outline-native-duplicate,.ll-outline-native-redundant'))if(owned(state.host,n))n.classList.remove('ll-outline-native-duplicate','ll-outline-native-redundant');this.schedule();});notice.append(recover);root.append(notice);
    }
    actions.append(modeButton,menuButton);
    if(state.mode==='edit')updateIndicators();
    this.placeDocumentFallback(state);
  }
  dispose(){
    for(const pending of this.pendingTags.values())clearTimeout(pending.timer);
    this.pendingTags.clear();
    this.clearTagButtons();clearTimeout(this.scrollTimer);this.doc?.removeEventListener('scroll',this.onScroll,true);disposeRibbonDetails(this.doc);disposePropertyHelp(this.doc);this.guides?.clear();clearTimeout(this.activityTimer);this.pendingAuto.clear();this.doc?.removeEventListener('click',this.onNativeToggle,true);this.doc?.removeEventListener('pointerdown',this.onActivity,true);this.doc?.removeEventListener('focusin',this.onActivity,true);this.doc?.removeEventListener('focusout',this.onFocusOut,true);this.menu?.dispose();this.picker?.dispose();this.disposed=true;this.generation++;clearTimeout(this.timer);clearTimeout(this.domTimer);clearTimeout(this.commitTimer);for(const item of this.commitQueue.splice(0))item.resolve(false);this.baseline=null;this.inventory=null;this.inventoryRead=null;this.modelCache.clear();this.jobs.clear();this.snapshot=null;this.observer?.disconnect();for(const s of this.states.values())this.remove(s);this.states.clear();this.style?.remove();}
}
