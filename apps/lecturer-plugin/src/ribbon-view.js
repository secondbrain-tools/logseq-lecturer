import {TONE_ICONS} from '../config/tone-icons.js';
import {GLYPHS} from '../config/glyphs.js';
let serial=0;
export function suggestSiteIcon(input) {
  const list=input.ownerDocument.createElement('datalist');
  list.id='ll-icon-suggestions-'+(++serial);
  const option=input.ownerDocument.createElement('option');
  option.value='favicon';
  option.label='Site favicon';
  list.append(option);
  input.after(list);
  input.placeholder='e.g. ∿ or favicon';
  input.setAttribute('list',list.id);
}
const detailManagers=new WeakMap();
function detailManager(doc){
  let manager=detailManagers.get(doc);if(manager)return manager;
  manager={active:null,close(){if(this.active){const {detail,state}=this.active;this.active=null;state.detail=null;const body=detail.lastElementChild;if(body?.matches(':popover-open'))body.hidePopover();detail.open=false;}},activate(detail,state,place){if(this.active?.detail!==detail)this.close();this.active={detail,state,place};state.detail=detail.dataset.llDetail;}};
  manager.outside=e=>{if(manager.active&&!manager.active.detail.contains(e.target))manager.close();};manager.resize=()=>manager.close();manager.scroll=()=>{if(manager.active?.detail.isConnected)manager.active.place();};
  manager.keydown=e=>{if(e.key==='Escape'&&manager.active){const summary=manager.active.detail.firstElementChild;e.preventDefault();e.stopPropagation();manager.close();if(summary.isConnected)summary.focus();}};
  doc.addEventListener('keydown',manager.keydown,true);doc.addEventListener('pointerdown',manager.outside,true);doc.addEventListener('scroll',manager.scroll,true);doc.defaultView.addEventListener('resize',manager.resize);detailManagers.set(doc,manager);return manager;
}
export function disposeRibbonDetails(doc){const manager=detailManagers.get(doc);if(!manager)return;manager.close();doc.removeEventListener('keydown',manager.keydown,true);doc.removeEventListener('pointerdown',manager.outside,true);doc.removeEventListener('scroll',manager.scroll,true);doc.defaultView.removeEventListener('resize',manager.resize);detailManagers.delete(doc);}

export const RIBBON_STYLE=`
.ll-ribbon{display:flex;flex-wrap:nowrap;overflow:hidden;gap:0 2px;align-items:center;max-width:100%;margin:4px 0 8px;border-bottom:1px solid var(--ll-c-border,var(--ls-border-color,GrayText))}
.ll-ribbon button{font:inherit;color:var(--ll-c-muted,inherit);background:transparent;border:0;border-bottom:2px solid transparent;border-radius:0;padding:5px 9px;margin:0;white-space:normal;overflow-wrap:anywhere;box-shadow:none}
.ll-ribbon button:hover{background:var(--ll-c-hover,var(--ls-menu-hover-color,ButtonFace));color:var(--ll-c-text,inherit)}
.ll-ribbon button[aria-selected=true]{border-bottom-color:var(--ll-c-focus,Highlight);color:var(--ll-c-text,inherit);font-weight:600;background:transparent}
.ll-ribbon button[data-ll-value-state=set]::after,.ll-ribbon button[data-ll-value-state=draft]::after{content:'';display:inline-block;width:5px;height:5px;margin-inline-start:5px;vertical-align:middle;border-radius:50%;background:var(--ll-c-focus,var(--ll-panel-accent,Highlight))}
.ll-ribbon button[data-ll-value-state=draft]::after{background:transparent;outline:1px solid var(--ll-c-focus,var(--ll-panel-accent,Highlight));outline-offset:1px}
.ll-control-field[data-ll-value-state=set] input,.ll-control-field[data-ll-value-state=set] select,.ll-control-field[data-ll-value-state=set] textarea,
.field-row[data-ll-value-state=set]>input,.field-row[data-ll-value-state=set]>select,.field-row[data-ll-value-state=set]>textarea{border-color:color-mix(in srgb,var(--ll-c-focus,Highlight) 35%,var(--ll-c-border,GrayText));background:color-mix(in srgb,var(--ll-c-focus,Highlight) 5%,var(--ll-c-bg,Canvas))}
.ll-control-field[data-ll-value-state=draft] input,.ll-control-field[data-ll-value-state=draft] select,.ll-control-field[data-ll-value-state=draft] textarea,
.field-row[data-ll-value-state=draft]>input,.field-row[data-ll-value-state=draft]>select,.field-row[data-ll-value-state=draft]>textarea{border-style:dashed}
.ll-value-state-description{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(forced-colors:active){.ll-ribbon button[data-ll-value-state=set]::after{background:CanvasText}.ll-ribbon button[data-ll-value-state=draft]::after{outline-color:CanvasText}.ll-control-field[data-ll-value-state=set],.field-row[data-ll-value-state=set]{border-inline-start:2px solid CanvasText}}
.ll-ribbon-actions button{font:inherit;color:inherit;background:transparent;border:1px solid var(--ll-c-border,var(--ls-border-color,GrayText));border-radius:4px;padding:4px 7px;white-space:normal;overflow-wrap:anywhere}
.ll-ribbon button:focus-visible,.ll-ribbon-actions button:focus-visible{outline:2px solid var(--ll-c-focus,Highlight);outline-offset:-2px}
.ll-ribbon button[data-ll-pointer-focus]:focus-visible{outline:none}
.ll-ribbon button{flex:none;white-space:nowrap;overflow-wrap:normal}.ll-ribbon button[hidden]{display:none}.ll-ribbon .ll-tab-overflow{margin-inline-start:auto;font-weight:600;letter-spacing:.1em}
.ll-ribbon-actions{display:flex;flex-wrap:wrap;gap:5px;flex-basis:100%;margin-bottom:5px}
.ll-ribbon-actions:empty{display:none}
.ll-ribbon-panel{min-width:0;max-width:100%}
.ll-ribbon-panel[hidden]{display:none!important}
@media(pointer:coarse){.ll-ribbon button,.ll-ribbon-actions button{min-height:44px}}
.ll-ribbon-panel,.ll-control-grid,.ll-outline-controls .ll-control-grid.ll-ribbon-panel{align-items:flex-end;gap:10px 30px}
/* A group title stands in front of its controls on the same line; groups are separated by space, not rules. */
.ll-task-group{display:flex;flex-wrap:wrap;width:max-content;flex:0 0 auto;flex-direction:row;align-items:flex-end;gap:8px;min-width:0;max-width:100%;margin:0;padding:0;border:0;border-radius:0}
/* Group title leads; field labels stay muted beneath it. Controls of one row share a bottom edge. */
.ll-task-group>legend,.ll-outline-controls .ll-control-group.ll-task-group>legend{float:inline-start;display:flex;align-items:center;gap:4px;flex:none;white-space:nowrap;padding:0;margin:0;font:inherit;font-weight:600;line-height:1.3;min-height:26px;text-transform:none;color:var(--ll-c-text,var(--ll-panel-text,CanvasText))}
.ll-task-group>legend>.ll-output-mark{margin-inline:0;font-weight:400}
.ll-task-group[data-ll-folded]:not(:has(.ll-group-fields>:nth-child(2)))>legend{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ll-group-fields{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 10px;min-width:0;max-width:100%}
.ll-task-group>.ll-group-note{flex-basis:100%;font-size:max(.92em,12px);line-height:1.35;color:var(--ll-c-muted,var(--ll-panel-muted,GrayText))}
.ll-group-fields:has([data-ll-form=swatches]){align-items:flex-start}
.ll-task-group:has([data-ll-form=swatches])>legend{align-self:center}
.ll-task-group .ll-field-label,.ll-task-group .field-row>label{font-size:max(.92em,12px);line-height:1.3;color:var(--ll-c-muted,var(--ll-panel-muted,GrayText))}
.ll-task-group .ll-field-label>.ll-property-glyph,.ll-task-group .field-row>label>.ll-property-glyph{display:none}
.ll-task-group [data-ll-repeats-group]>span:not(.ll-choice-value):not(.ll-output-mark){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ll-task-group [data-ll-repeats-group]:not(:has(.ll-choice-value,.ll-output-mark)){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ll-task-group [data-ll-repeats-group] .ll-choice-value.ll-label-value{margin:0}.ll-task-group [data-ll-repeats-group] .ll-choice-value.ll-label-value::before{content:none}
.ll-task-group [data-ll-size=code] input:not([type=checkbox]),.ll-task-group .field-row[data-ll-size=code]>input{width:7ch;min-width:0}
.ll-task-group [data-ll-size=short] input:not([type=checkbox]),.ll-task-group .field-row[data-ll-size=short]>input{width:12ch;min-width:0}
.ll-task-group [data-ll-size=name] input:not([type=checkbox]),.ll-task-group .field-row[data-ll-size=name]>input{width:24ch;min-width:0;max-width:100%}
/* A line of prose grows with the free width of its row up to its useful length. */
.ll-task-group:has([data-ll-size=prose]),.ll-outline-controls .ll-control-group.ll-task-group:has([data-ll-size=prose]){flex:1 1 auto;width:auto}
.ll-task-group:has([data-ll-size=prose]) .ll-group-fields{flex:1 1 auto}
.ll-task-group [data-ll-size=prose],.ll-task-group .ll-control-field[data-ll-size=prose],.ll-outline-controls .ll-task-group .ll-control-field[data-ll-size=prose],.ll-task-group .field-row[data-ll-size=prose]{flex:1 1 auto;min-width:16ch;max-width:62ch}
.ll-task-group [data-ll-size=prose] input:not([type=checkbox]),.ll-task-group .field-row[data-ll-size=prose]>input{width:100%;min-width:16ch;max-width:60ch;box-sizing:border-box}
.ll-outline-controls .ll-control-group.ll-task-group{display:flex;flex-wrap:wrap;align-items:flex-end;padding:0;border:0;border-radius:0;gap:8px}
.ll-task-group .ll-control-field{min-width:0;flex:0 0 auto}
.ll-outline-controls .ll-task-group .ll-control-field{min-width:0}
.ll-outline-controls .ll-task-group .ll-control-field input[type=number],.ll-task-group .field-row>input[type=number]{width:9ch;min-width:0}
.ll-task-group .ll-field-label{white-space:normal;overflow-wrap:anywhere}
.ll-ribbon-detail{align-self:flex-end;min-width:0}
.ll-ribbon-detail>summary{cursor:pointer;white-space:nowrap;list-style:none;padding:3px 6px;min-height:24px;border-radius:3px;color:var(--ll-c-text,var(--ll-panel-text,CanvasText));background:var(--ll-c-hover,var(--ll-panel-hover,ButtonFace));font:inherit}
.ll-ribbon-detail>summary::after{content:'';display:inline-block;width:.42em;height:.42em;margin-inline-start:.55em;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-.18em) rotate(45deg)}
.ll-ribbon-detail>summary::-webkit-details-marker{display:none}
.ll-detail-body{position:fixed;inset:auto;margin:0;z-index:2147482900;display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;width:max-content;min-width:min(300px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:65vh;overflow:auto;padding:14px;background:var(--ll-c-popover,var(--ll-panel-surface,Canvas));color:var(--ll-c-text,var(--ll-panel-text,CanvasText));border:1px solid var(--ll-c-border,var(--ll-panel-border,GrayText));border-radius:5px;box-shadow:0 5px 18px #0002}
.ll-detail-body[popover]:not(:popover-open){display:none}
.ll-detail-body textarea{width:30ch;min-height:7em;max-width:100%;font:inherit}
.ll-detail-body .ll-control-field{max-width:100%}
.ll-task-group .field-row{padding:0;border:0;display:flex;flex-direction:column;gap:4px;flex:0 0 auto;min-width:0;max-width:100%}
.ll-task-group .field-row>label{margin:0;font-size:max(.9em,12px);font-weight:400;white-space:nowrap}
.ll-task-group .field-row>input,.ll-task-group .field-row>select{width:auto;max-width:22ch;padding:3px 5px;min-height:26px}
.ll-task-group .field-row .actions{gap:4px;margin:0}.ll-task-group .field-row .actions button{padding:2px 5px;font-size:max(.85em,12px);min-height:24px}
.ll-task-group .field-row textarea{min-height:6em;max-width:100%}
.ll-inspector-ribbon{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:stretch}
.ll-header-tools{display:flex;gap:5px;margin-inline-start:auto}.ll-header-tools button{padding:3px 6px}.ll-ribbon-header{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:8px 0}
.ll-ribbon-header .field-row{padding:0;border:0;display:flex;align-items:center;gap:5px;flex-wrap:wrap}.ll-ribbon-header .field-row>select{width:auto;padding:3px 6px}.ll-ribbon-header .field-row .actions{display:flex;gap:4px;margin:0}.ll-ribbon-header .field-row .actions button{padding:3px 6px}.ll-ribbon-header .field-row>label{margin:0;font-size:max(.85em,12px)}
.ll-ribbon-header .type-selector{padding:0;border:0;background:transparent;display:flex;gap:5px;align-items:center}
.ll-ribbon-header .type-selector p.muted{display:none}.ll-ribbon-header .type-selector .note{flex-basis:100%;margin:0}.ll-ribbon-header .type-selector label{margin:0}
.ll-ribbon-header .type-selector button{margin:0;padding:3px 6px}.ll-ribbon-header .type-selector select{width:auto;padding:3px 6px}
.ll-type-label[data-ll-heading]::before{content:none!important}.ll-topline>.ll-control-field .ll-field-label{display:none}
.ll-topline>.ll-control-field{flex-direction:row;align-items:center;gap:6px}
/* Visibility is its own unit in the header: a rule separates it from the type, and its name and current value are words. */
.ll-topline>[data-ll-field=visibility]{margin-inline-start:4px;padding-inline-start:12px;border-inline-start:1px solid var(--ll-c-border,GrayText)}
.ll-topline>[data-ll-field=visibility] .ll-field-label{display:flex;align-items:center;gap:4px;color:var(--ll-c-muted,GrayText)}.ll-topline>[data-ll-field=visibility] .ll-property-glyph{width:14px;height:14px;min-width:14px}
.ll-topline .ll-choice{flex-wrap:nowrap}
/* Compact header: 24 px controls with 14 px pictograms, never below the 24 x 24 px target. */
.ll-topline .ll-choice button,.ll-ribbon-header .ll-choice button{min-height:24px;height:24px;min-width:24px;padding:0 6px}.ll-topline .ll-choice button svg,.ll-ribbon-header .ll-choice button svg{width:14px;height:14px}.ll-topline .ll-choice>.ll-choice-value{flex-basis:auto;contain:none;overflow:visible;margin:0 0 0 8px;font-size:max(.95em,12px)}
.ll-slide-reference{flex:none;font-size:max(.75em,12px);font-weight:600;line-height:1.4;padding:0 5px;border-radius:999px;border:1px solid currentColor;opacity:.7;font-variant-numeric:tabular-nums}
.ll-visibility-reset{font:inherit;font-size:max(.85em,12px);background:transparent;color:inherit;border:0;text-decoration:underline;cursor:pointer}
.ll-publication-restriction{font-size:max(.9em,12px);max-width:100%;margin:5px 0}
.ll-task-group .ll-ribbon-detail[data-ll-value-state=draft]>summary{border:1px dashed currentColor}
.ll-task-group .ll-ribbon-detail[data-ll-value-state=set]>summary{box-shadow:inset 0 -2px var(--ll-c-focus,var(--ll-panel-accent,Highlight))}
@media(max-width:540px){.ll-group-fields{flex-wrap:wrap}.ll-task-group .ll-field-label,.ll-task-group .field-row>label{white-space:normal}.ll-task-group{flex-shrink:1}}
/* Rows defined per tab; a column (such as Align) stands beside the rows and moves below them as a whole when it does not fit. */
.ll-ribbon-arranged{display:flex;flex-wrap:wrap;align-items:flex-start;gap:10px 30px;flex-basis:100%;min-width:0;max-width:100%}
.ll-ribbon-rows{display:flex;flex-direction:column;gap:10px;flex:1 1 auto;min-width:0;max-width:100%}
.ll-ribbon-row{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 30px;min-width:0;max-width:100%}
.ll-ribbon-arranged:has(>.ll-ribbon-column)>.ll-ribbon-rows{flex:0 1 auto}
.ll-ribbon-column{display:flex;flex-direction:column;gap:10px;flex:none;max-width:100%}
.ll-ribbon-column>.ll-task-group,.ll-outline-controls .ll-ribbon-column>.ll-control-group.ll-task-group{align-items:flex-start}
`;
/** Whether the last tab activation came from a pointer: the re-rendered tab then keeps
 * focus without a ring, which appears again after the next key press. */
let pointerSelect=false;
/** Navigation owns no graph access. Selection is an entirely local operation. */
export function ribbonNavigation(doc,model,panel,onSelect) {
  const nav=doc.createElement('div');nav.className='ll-ribbon';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Lecturer settings');
  const style=doc.createElement('style');style.textContent=RIBBON_STYLE+RIBBON_CONTROL_STYLE;nav.append(style);
  const id='ll-ribbon-'+ ++serial;panel.id=id+'-panel';panel.setAttribute('role','tabpanel');panel.classList.add('ll-ribbon-panel');
  for(const tab of model.tabs){
    const button=doc.createElement('button');button.type='button';button.textContent=tab.label;button.dataset.llTab=tab.key;button.id=id+'-'+tab.key;
    updateTabIndicator(button,tab);
    button.setAttribute('role','tab');button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-selected',String(tab.key===model.active));button.tabIndex=tab.key===model.active?0:-1;
    if(tab.key===model.active){panel.setAttribute('aria-labelledby',button.id);if(pointerSelect)button.dataset.llPointerFocus='true';}
    button.addEventListener('click',e=>{pointerSelect=e.detail>0;onSelect(tab.key);});nav.append(button);
  }
  // Tabs that do not fit stay reachable through one overflow control at the end of the bar.
  const overflow=doc.createElement('button');overflow.type='button';overflow.className='ll-tab-overflow';overflow.textContent='…';overflow.hidden=true;
  overflow.setAttribute('aria-label','More tabs');overflow.setAttribute('aria-haspopup','menu');overflow.title='More tabs';
  overflow.addEventListener('click',()=>{const hidden=[...nav.querySelectorAll('button[role=tab][hidden]')];
    openExplicitMenu(doc,overflow,hidden.map(b=>({input:b.dataset.llTab,label:b.textContent})),key=>{pointerSelect=false;onSelect(key);});});
  nav.append(overflow);
  const fit=()=>{
    const tabs=[...nav.querySelectorAll('button[role=tab]')];for(const b of tabs)b.hidden=false;overflow.hidden=true;
    if(!nav.isConnected||nav.scrollWidth<=nav.clientWidth+1)return;
    overflow.hidden=false;
    for(const b of [...tabs].reverse()){if(nav.scrollWidth<=nav.clientWidth+1)break;if(b.getAttribute('aria-selected')!=='true')b.hidden=true;}
  };
  nav._llFit=fit;
  if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(()=>fit());observer.observe(nav);}
  nav.addEventListener('keydown',e=>{
    pointerSelect=false;for(const b of nav.querySelectorAll('[data-ll-pointer-focus]'))delete b.dataset.llPointerFocus;
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    const buttons=[...nav.querySelectorAll('button[role=tab]:not([hidden])')],index=buttons.indexOf(doc.activeElement);if(index<0)return;
    e.preventDefault();e.stopPropagation();const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
    buttons[next].click();
  });
  return nav;
}

export function updateTabIndicator(button,tab) {
  const state=tab.draftCount?'draft':tab.setCount?'set':'unset';button.dataset.llValueState=state;
  const description=[tab.setCount?`${tab.setCount} locally set field${tab.setCount===1?'':'s'}`:'',tab.draftCount?`${tab.draftCount} unsaved change${tab.draftCount===1?'':'s'}`:''].filter(Boolean).join('; ');
  if(description){button.setAttribute('aria-description',description);button.title=description;}else{button.removeAttribute('aria-description');button.removeAttribute('title');}
}
export function markFieldValue(field,state) {
  field.dataset.llValueState=state;
  let description=field.querySelector('.ll-value-state-description');
  if(!description){description=field.ownerDocument.createElement('span');description.className='ll-value-state-description';description.id='ll-value-state-'+ ++serial;field.append(description);}
  description.textContent=state==='set'?'Locally set value':state==='draft'?'Unsaved change':'';
  for(const control of field.querySelectorAll('input,select,textarea,.ll-choice button')){
    const ids=new Set((control.getAttribute('aria-describedby')??'').split(/\s+/).filter(Boolean));ids.add(description.id);control.setAttribute('aria-describedby',[...ids].join(' '));
  }
}

/** Group construction is shared by both driving adapters; no host capabilities. */
export function ribbonGroup(doc,info){
  const group=doc.createElement('fieldset');group.className='ll-control-group ll-task-group';group.dataset.llGroup=info.key;group.dataset.ribbonTab=info.tab;
  const legend=doc.createElement('legend');legend.textContent=info.label;
  const fields=doc.createElement('div');fields.className='ll-group-fields';group.append(legend,fields);
  if(info.note){
    const note=doc.createElement('small');note.className='ll-group-note';note.textContent=info.note;
    group.append(note);
  }
  return group;
}
export function ribbonFieldContainer(doc,group,info,state){
  let fields=group.querySelector('.ll-group-fields');
  if(info.row){
    let row=[...fields.children].find(n=>n.dataset.llRow===info.row);
    if(!row){row=doc.createElement('div');row.className='ll-group-row';row.dataset.llRow=info.row;if(info.target!=='shared'||info.row)row.append(outputMark(doc,info.row));
      const rows=[...fields.querySelectorAll(':scope>.ll-group-row')];if(info.row==='presentation'&&rows.length)fields.insertBefore(row,rows[0]);else fields.append(row);}
    fields=row;
  }
  if(!info.detail)return fields;
  // A detail named like its group stands for the group; the title is then shown once, on the detail.
  if(info.detail===info.label)group.dataset.llFolded='true';
  const id=info.key+':'+info.detail;
  let detail=[...fields.children].find(n=>n.dataset.llDetail===id);
  if(!detail){
    detail=doc.createElement('details');detail.className='ll-ribbon-detail';detail.dataset.llDetail=id;detail.open=state.detail===id;
    const summary=doc.createElement('summary');summary.textContent=info.detail;summary.dataset.llDetailLabel=info.detail;
    const body=doc.createElement('div');body.className='ll-detail-body';if(typeof body.showPopover==='function')body.setAttribute('popover','manual');body.setAttribute('role','group');body.setAttribute('aria-label',info.detail===info.label?info.label:info.label+' · '+info.detail);detail.append(summary,body);fields.append(detail);
    const place=()=>{const r=summary.getBoundingClientRect(),view=doc.defaultView,w=view.innerWidth,h=view.innerHeight;body.style.left=Math.max(12,Math.min(r.left,w-body.offsetWidth-12))+'px';body.style.top=Math.max(12,Math.min(r.bottom+5,h-body.offsetHeight-12))+'px';};
    const open=()=>{
      if(!detail.isConnected||!detail.open)return;
      detailManager(doc).activate(detail,state,place);
      // The top layer escapes Logseq's transformed/clipped block ancestors while
      // retaining DOM ownership for field search, draft state and host guards.
      if(body.hasAttribute('popover')&&!body.matches(':popover-open'))body.showPopover();
      place();
    };
    detail._lpOpen=open;
    detail.addEventListener('toggle',()=>{if(!detail.isConnected)return;const manager=detailManager(doc);if(detail.open)open();else if(manager.active?.detail===detail)manager.close();});
    detail.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();detailManager(doc).close();detail.open=false;state.detail=null;summary.focus();}});
    if(detail.open)doc.defaultView.requestAnimationFrame(open);
  }
  return detail.lastElementChild;
}
export function updateDetailIndicators(root,errorField){
  for(const detail of root.querySelectorAll('.ll-ribbon-detail[open]'))detail._lpOpen?.();
  for(const detail of root.querySelectorAll('.ll-ribbon-detail')){
    const fields=[...detail.querySelectorAll('[data-ll-field]')],set=fields.filter(f=>f.dataset.llValueState==='set').length,draft=fields.filter(f=>f.dataset.llValueState==='draft').length;
    const invalid=fields.some(f=>f.dataset.llInvalid==='true'||f.dataset.llField===errorField);detail.dataset.llValueState=invalid?'error':draft?'draft':set?'set':'unset';const summary=detail.firstElementChild;
    summary.textContent=summary.dataset.llDetailLabel+(invalid?' · Review error':draft?' · '+draft+' unsaved':set?' · '+set+' set':'');summary.setAttribute('aria-description',draft?draft+' unsaved fields':set?set+' locally set fields':'No local overrides');
  }
}

/* streamline-content-ribbons: shared control forms. Both editors pass a commit callback
 * that submits through their own guarded save or draft path; these views own no I/O. */
export const RIBBON_CONTROL_STYLE=`
.ll-choice{display:inline-flex;flex-wrap:wrap;align-items:center;gap:3px;max-width:100%}
.ll-choice button{font:inherit;font-size:max(.9em,12px);line-height:1.2;min-height:26px;min-width:26px;padding:2px 7px;margin:0;border:1px solid var(--ll-c-border,GrayText);border-radius:4px;background:transparent;color:var(--ll-c-muted,inherit);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;box-shadow:none}
.ll-choice button:hover{color:var(--ll-c-text,inherit);background:var(--ll-c-hover,ButtonFace)}
.ll-choice button:focus-visible{outline:2px solid var(--ll-c-focus,Highlight);outline-offset:1px}
.ll-choice[role=radiogroup]{gap:0}
.ll-choice[role=radiogroup]>button{border-radius:0;margin-inline-start:-1px}
.ll-choice[role=radiogroup]>button:first-of-type{border-start-start-radius:4px;border-end-start-radius:4px;margin-inline-start:0}
.ll-choice[role=radiogroup]>button:last-of-type{border-start-end-radius:4px;border-end-end-radius:4px}
.ll-choice button[data-ll-state^=fallback-on],.ll-choice [role=radio][data-ll-state=fallback]{background:var(--ll-c-hover,ButtonFace);color:var(--ll-c-text,inherit);border-style:dashed}
.ll-choice button[data-ll-state^=fallback-off],.ll-choice button[data-ll-state=fallback-mixed]{border-style:dotted}
.ll-choice button[data-ll-state=local-on],.ll-choice [role=radio][data-ll-state=local]{position:relative;z-index:1;border:2px solid var(--ll-c-focus,Highlight);background:color-mix(in srgb,var(--ll-c-focus,Highlight) 14%,transparent);color:var(--ll-c-text,inherit);font-weight:600}
.ll-choice button[data-ll-state=local-off],.ll-choice button[data-ll-state=local-unknown]{border:2px solid var(--ll-c-focus,Highlight);color:var(--ll-c-text,inherit)}
.ll-choice button[data-ll-state=local-off]>span:not(.ll-visually-hidden){text-decoration:line-through}
.ll-choice button[data-ll-state$=-off] svg{opacity:.5}
.ll-choice button[data-ll-state$=-off]:has(svg)::after{content:'';position:absolute;width:18px;border-top:1.5px solid currentColor;transform:rotate(-45deg);pointer-events:none}
.ll-choice button{position:relative}
.ll-choice[data-ll-form=swatches][role=radiogroup]{display:inline-grid;grid-template-columns:repeat(7,28px);gap:2px;overflow-x:auto;padding:3px;box-sizing:border-box;vertical-align:middle}
.ll-choice[data-ll-form=swatches][role=radiogroup]>button{border-radius:5px;margin:0;height:28px;border-color:transparent}
.ll-choice[data-ll-form=swatches] svg{width:19px;height:19px;stroke-width:2;color:color-mix(in srgb,var(--tone-color) 85%,var(--ll-c-text,CanvasText))}
.ll-choice[data-ll-form=swatches][role=radiogroup]>button:hover{background:color-mix(in srgb,var(--tone-color) 12%,transparent)}
.ll-choice[data-ll-form=swatches][role=radiogroup]>button[aria-checked=true]{border-color:var(--ll-c-text,CanvasText);background:color-mix(in srgb,var(--tone-color) 20%,transparent)}
.ll-choice[data-ll-form=swatches] :is(.ll-choice-value,.ll-choice-unknown){grid-column:1/-1}
html:is([data-theme=dark],[data-ll-theme=dark],.dark,.dark-theme) .ll-choice[data-ll-form=swatches] svg{color:color-mix(in srgb,var(--tone-color) 50%,white)}
@media(forced-colors:active){.ll-choice[data-ll-form=swatches] svg{color:ButtonText}}
.ll-choice[data-ll-form=gallery] svg{width:18px;height:18px}
.ll-toggle[data-ll-locked]{opacity:.6;cursor:default}
.ll-choice [data-ll-scope=presentation]{background-image:linear-gradient(225deg,currentColor 0 4px,transparent 4px)}
.ll-choice[data-ll-form=gallery] button,.ll-choice[data-ll-form=swatches] button{padding:2px 3px}
.ll-choice[data-ll-form=segments] button:has(>svg){padding:2px 7px}
.ll-choice .ll-stretch button[data-ll-state]{padding:2px 3px}.ll-choice .ll-stretch button[data-ll-state] svg{width:14px;height:14px;opacity:1}.ll-choice .ll-stretch button[data-ll-state]::after{content:none}
.ll-choice-value{flex-basis:100%;contain:inline-size;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:max(.8em,12px);color:var(--ll-c-muted,GrayText);margin-top:2px}
.ll-choice-value.ll-label-value{flex-basis:auto;contain:none;margin:0 0 0 .45em;font-size:inherit;display:inline}
.ll-choice-value.ll-label-value::before{content:'· '}
.ll-choice-unknown{font-style:italic}
.ll-retired-notice{margin:4px 0 6px;font-size:max(.92em,12px);color:var(--ll-c-text,CanvasText)}
.ll-retired-notice>summary{cursor:pointer;min-height:24px;display:inline-flex;align-items:center;gap:6px}
.ll-retired-notice>summary::before{content:'!';display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;border:1.5px solid currentColor;font-weight:700;font-size:11px;line-height:1}
.ll-retired-body p{margin:4px 0;color:var(--ll-c-muted,GrayText)}.ll-retired-body ul{margin:0;padding-inline-start:1.2em}.ll-retired-body code{font-size:inherit;overflow-wrap:anywhere}
.ll-reference-line{display:inline-flex;align-items:center;gap:6px}.ll-reference-chip{display:inline-flex;align-items:center;min-height:24px;padding:0 8px;border:1px solid var(--ll-c-border,GrayText);border-radius:999px;max-width:24ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ll-reference-chip[data-ll-empty=true]{color:var(--ll-c-muted,GrayText);border-style:dashed}
/* A text toggle leads with a state mark: filled with a check when on, empty when off, dashed when unknown. */
.ll-state-mark{position:relative;display:inline-block;flex:none;width:12px;height:12px;box-sizing:border-box;border:1.5px solid currentColor;border-radius:3px}
.ll-choice button[data-ll-state$=-on]>.ll-state-mark{background:currentColor}
.ll-choice button[data-ll-state$=-on]>.ll-state-mark::after{content:'';position:absolute;left:3px;top:0;width:3px;height:6px;border:solid var(--ll-c-bg,Canvas);border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}
.ll-choice button[data-ll-state$=-mixed]>.ll-state-mark,.ll-choice button[data-ll-state=local-unknown]>.ll-state-mark{border-style:dashed}
.ll-choice button[data-ll-state=local-off]>.ll-state-mark{text-decoration:none}
.ll-choice[data-ll-form=outputs]{gap:3px}
.ll-stored-notice{flex-basis:100%;font-size:max(.85em,12px);color:var(--ll-c-text,CanvasText)}
@media(forced-colors:active){.ll-state-mark{forced-color-adjust:none;border-color:currentColor;background:transparent}.ll-choice button[data-ll-state$=-on]>.ll-state-mark{background:currentColor}.ll-choice button[data-ll-state$=-on]>.ll-state-mark::after{border-color:Canvas}.ll-choice button[data-ll-state=local-on]>.ll-state-mark::after{border-color:Highlight}}
.ll-visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ll-align-grid{display:grid;grid-template-columns:repeat(3,24px);grid-template-rows:repeat(3,24px);gap:2px}
.ll-choice[data-ll-form=grid]{align-items:flex-end;gap:6px}
.ll-choice[data-ll-form=grid] .ll-align-grid>button{min-width:0;min-height:0;width:24px;height:24px;padding:0;border-radius:3px}
.ll-choice[data-ll-form=grid] .ll-align-grid>button::before{content:'';width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.45}
.ll-choice[data-ll-form=grid] .ll-align-grid>button[aria-checked=true]::before{opacity:1;width:7px;height:7px}
.ll-choice[data-ll-form=grid] .ll-align-grid>button[data-ll-axis]{border-style:solid;border-width:2px}
.ll-stretch{display:flex;flex-direction:column;gap:2px}.ll-choice .ll-stretch button[data-ll-state]{min-width:24px;min-height:24px}
.ll-output-mark{display:inline-flex;align-items:center;color:var(--ll-c-muted,GrayText);margin-inline-end:3px;vertical-align:middle}
.ll-output-mark svg{width:13px;height:13px}
.ll-link-tool{font:inherit;font-weight:400;font-size:max(.8em,12px);display:inline-flex;align-items:center;justify-content:center;gap:3px;padding:1px 5px;min-height:24px;min-width:24px;border:1px solid transparent;border-radius:3px;background:transparent;color:var(--ll-c-muted,GrayText);cursor:pointer}
.ll-link-tool:hover,.ll-link-tool:focus-visible{border-color:var(--ll-c-border,GrayText);color:var(--ll-c-text,inherit)}
.ll-link-tool svg{width:13px;height:13px}
.ll-group-row{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px;flex-basis:100%}
.ll-group-row>.ll-output-mark{align-self:center}
.ll-group-fields:has(>.ll-group-row){flex-direction:column;align-items:stretch;flex-wrap:nowrap}
.ll-group-column{display:flex;flex-direction:column;gap:10px;min-width:min(100%,24rem);flex:1 1 0;max-width:100%}
/* The panel aligns its groups at the bottom; on a media tab the Size group starts at the top, level with the column beside it. */
.ll-ribbon-panel>.ll-task-group:has(~.ll-group-column){align-self:flex-start}
.ll-group-line{display:flex;flex-wrap:wrap;align-items:stretch;gap:10px 14px;min-width:0}
.ll-group-line>.ll-task-group:last-child{border-inline-end:0}
.ll-group-line[data-ll-line="2"]>.ll-task-group,.ll-outline-controls .ll-group-line[data-ll-line="2"]>.ll-control-group.ll-task-group{flex:1 1 auto;width:auto}
.ll-group-line[data-ll-line="2"] .ll-group-fields{flex-wrap:nowrap;align-items:flex-end;width:100%}
.ll-group-line[data-ll-line="2"] .ll-control-field[data-ll-field$=figure_caption]{flex:1 1 auto;min-width:16ch;max-width:52ch}
.ll-group-line[data-ll-line="2"] .ll-control-field[data-ll-field$=figure_caption] input,.ll-task-group .field-row[data-ll-field$=figure_caption]>input{width:100%;max-width:50ch;min-width:16ch;box-sizing:border-box}
.ll-explicit-menu{position:fixed;z-index:2147483000;display:flex;flex-direction:column;min-width:160px;padding:4px;background:var(--ll-c-popover,Canvas);color:var(--ll-c-text,CanvasText);border:1px solid var(--ll-c-border,GrayText);border-radius:5px;box-shadow:0 5px 18px #0002}
.ll-explicit-menu button{font:inherit;text-align:start;padding:4px 8px;border:0;background:transparent;color:inherit;border-radius:3px;cursor:pointer}
.ll-explicit-menu button:hover,.ll-explicit-menu button:focus-visible{background:var(--ll-c-hover,Highlight);outline:none}
@media(forced-colors:active){.ll-choice button[data-ll-state=local-on],.ll-choice [role=radio][data-ll-state=local]{border:2px solid CanvasText;forced-color-adjust:none;background:Highlight;color:HighlightText}.ll-choice button[data-ll-state=local-off]{border:2px solid CanvasText}}
@media(pointer:coarse){.ll-choice button,.ll-link-tool{min-height:44px;min-width:44px}}
`;
const svg=(doc,name,g=GLYPHS[name]??GLYPHS.property)=>{
  const el=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  for(const [k,v]of Object.entries({viewBox:'0 0 24 24',width:'16',height:'16',fill:'none',stroke:'currentColor','stroke-width':'1.6','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false','data-ll-glyph':name}))el.setAttribute(k,v);
  for(const d of g){const p=doc.createElementNS(el.namespaceURI,'path');p.setAttribute('d',d);el.append(p);}return el;
};
const hiddenText=(doc,text)=>{const span=doc.createElement('span');span.className='ll-visually-hidden';span.textContent=text;return span;};
const visibleText=(doc,text)=>{const span=doc.createElement('span');span.textContent=text;return span;};
let openMenu=null;
function closeExplicitMenu(){if(!openMenu)return;const {menu,doc,outside,trigger}=openMenu;openMenu=null;menu.remove();doc.removeEventListener('pointerdown',outside,true);if(trigger.isConnected)trigger.focus({preventScroll:true});}
/** Keyboard- and pointer-reachable route to store an explicit value or reset it. */
export function openExplicitMenu(doc,trigger,items,commit){
  closeExplicitMenu();
  const menu=doc.createElement('div');menu.className='ll-explicit-menu';menu.setAttribute('role','menu');menu.setAttribute('aria-label',(trigger.dataset.llName??'Value')+' options');
  for(const item of items){const b=doc.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.textContent=item.label;b.addEventListener('click',()=>{closeExplicitMenu();commit(item.input);});menu.append(b);}
  menu.addEventListener('keydown',e=>{const all=[...menu.querySelectorAll('button')],i=all.indexOf(doc.activeElement);
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeExplicitMenu();}
    else if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();all[(i+(e.key==='ArrowDown'?1:-1)+all.length)%all.length]?.focus();}});
  const outside=e=>{if(!menu.contains(e.target))closeExplicitMenu();};
  doc.body.append(menu);const r=trigger.getBoundingClientRect(),w=doc.defaultView;
  menu.style.left=Math.max(8,Math.min(r.left,w.innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(8,Math.min(r.bottom+4,w.innerHeight-menu.offsetHeight-8))+'px';
  openMenu={menu,doc,outside,trigger};doc.addEventListener('pointerdown',outside,true);menu.querySelector('button')?.focus({preventScroll:true});
  return menu;
}
function roving(doc,root,selector){
  root.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    const items=[...root.querySelectorAll(selector)],i=items.indexOf(doc.activeElement);if(i<0)return;
    e.preventDefault();e.stopPropagation();
    const step=root.dataset.llColumns&&['ArrowUp','ArrowDown'].includes(e.key)?Number(root.dataset.llColumns):1;
    const vertical=root.dataset.llForm==='swatches'&&step>1;
    const next=vertical?(i>=step?i-step:Math.min(i+step,items.length-1)):
      e.key==='Home'?0:e.key==='End'?items.length-1:(i+(['ArrowRight','ArrowDown'].includes(e.key)?step:-step)+items.length)%items.length;
    for(const item of items)item.tabIndex=-1;items[next].tabIndex=0;items[next].focus();
  });
}
/** Toggle, segmented control, gallery or swatch row for one field. */
export function ribbonChoiceControl(doc,control,{label,commit:apply,valueWord=false,unsetLabel='Use defaults'}){
  // An activation that changes nothing (undefined) writes nothing.
  const commit=input=>input===undefined?undefined:apply(input);
  const root=doc.createElement('div');root.className='ll-choice';root.dataset.llForm=control.form;
  if(control.form==='outputs'){
    root.setAttribute('role','group');root.setAttribute('aria-label',label);
    for(const option of control.options){
      const b=doc.createElement('button');b.type='button';b.className='ll-toggle';b.dataset.llOption=option.key;b.dataset.llName=option.label;b.dataset.llHelpTarget='option';
      b.setAttribute('aria-pressed',String(option.on));b.dataset.llState=(control.local&&!control.none?'local':'fallback')+'-'+(option.on?'on':'off');
      b.append(svg(doc,option.icon),hiddenText(doc,option.label));
      if(option.locked){b.setAttribute('aria-disabled','true');b.dataset.llLocked='true';b.setAttribute('aria-description',option.locked);}
      else b.addEventListener('click',()=>commit(control.activate(option.key)));
      root.append(b);
    }
    const word=doc.createElement('span');word.className='ll-choice-value';word.setAttribute('aria-hidden','true');word.textContent=control.word;root.append(word);
    if(control.none||control.unknown?.length){
      const notice=doc.createElement('span');notice.className='ll-stored-notice';notice.setAttribute('role','note');
      notice.textContent=control.none?'Stored: No outputs. ':'Stored: '+control.unknown.join(', ')+'. ';
      const reset=doc.createElement('button');reset.type='button';reset.className='ll-visibility-reset';reset.textContent='Reset';reset.setAttribute('aria-label','Reset Outputs to the default of both outputs');
      // Outputs holds a list; an empty list removes the stored value.
      reset.addEventListener('click',()=>commit([]));notice.append(reset);root.append(notice);
    }
    return root;
  }
  if(control.form==='toggle'){
    const button=doc.createElement('button');button.type='button';button.className='ll-toggle';button.dataset.llName=label;button.dataset.llHelpTarget='control';
    button.setAttribute('aria-pressed',control.on==null?'mixed':String(control.on));
    button.dataset.llState=control.unknown?'local-unknown':(control.local?'local':'fallback')+'-'+(control.on==null?'mixed':control.on?'on':'off');
    if(control.icon){button.append(svg(doc,control.icon),hiddenText(doc,label));}
    else{const mark=doc.createElement('span');mark.className='ll-state-mark';mark.setAttribute('aria-hidden','true');button.append(mark,visibleText(doc,label));}
    // The help manager shows the name on hover; a native title would duplicate it.
    if(control.on==null&&!control.local)button.setAttribute('aria-description',unsetLabel);
    // A locked toggle shows a state the current values determine; it explains why and writes nothing.
    if(control.locked){button.setAttribute('aria-disabled','true');button.dataset.llLocked='true';button.setAttribute('aria-description',control.locked);root.append(button);return root;}
    button.setAttribute('aria-keyshortcuts','Shift+F10');
    button.addEventListener('click',()=>commit(control.activate()));
    const menu=()=>openExplicitMenu(doc,button,[...control.explicit,...control.local?[{input:null,label:'Reset to default'}]:[]],commit);
    button.addEventListener('contextmenu',e=>{e.preventDefault();menu();});
    button.addEventListener('keydown',e=>{if(e.key==='ContextMenu'||(e.key==='F10'&&e.shiftKey)){e.preventDefault();e.stopPropagation();menu();}});
    root.append(button);return root;
  }
  root.setAttribute('role','radiogroup');root.setAttribute('aria-label',label);
  const current=control.value??control.fallback;
  for(const option of control.options){
    const b=doc.createElement('button');b.type='button';b.setAttribute('role','radio');b.dataset.llOption=option.key;b.dataset.llName=option.label;b.dataset.llHelpTarget='option';
    const checked=current===option.key;b.setAttribute('aria-checked',String(checked));
    b.dataset.llState=checked?(control.value===option.key?'local':'fallback'):'';
    if(control.form==='gallery'){b.append(svg(doc,'layout-'+option.key),hiddenText(doc,option.label));}
    else if(control.form==='swatches'){
      const icon=TONE_ICONS[option.key];
      root.dataset.llColumns='7';
      b.style.setProperty('--tone-color',icon.color);
      b.append(svg(doc,'tone-'+option.key,icon.paths),hiddenText(doc,option.label));
    }
    else if(option.icon){b.append(svg(doc,option.icon),hiddenText(doc,option.label));}
    else b.append(visibleText(doc,option.label));
    if(option.scope){b.dataset.llScope=option.scope;b.setAttribute('aria-description','Presentation only');}
    if(checked&&control.value!==option.key)b.setAttribute('aria-description',[b.getAttribute('aria-description'),'Normal default'].filter(Boolean).join('. '));
    b.addEventListener('click',()=>commit(control.activate(option.key)));
    root.append(b);
  }
  const radios=[...root.querySelectorAll('[role=radio]')];
  for(const b of radios)b.tabIndex=-1;(radios.find(b=>b.getAttribute('aria-checked')==='true')??radios[0]).tabIndex=0;
  roving(doc,root,'[role=radio]');
  if(control.unknown){const b=doc.createElement('button');b.type='button';b.className='ll-choice-unknown';b.dataset.llState='local-unknown';b.dataset.llName=unsetLabel;b.dataset.llHelpTarget='control';
    b.append(visibleText(doc,unsetLabel));b.setAttribute('aria-label',unsetLabel+', locally stored. Activate to reset.');b.addEventListener('click',()=>commit(null));root.append(b);}
  if(valueWord){const word=doc.createElement('span');word.className='ll-choice-value';word.setAttribute('aria-hidden','true');
    const chosen=control.options.find(o=>o.key===current);word.textContent=chosen?chosen.label+(control.value===current?'':' · default'):control.unknown?unsetLabel:unsetLabel;root.append(word);}
  return root;
}
const AXES={x:['left','center','right'],y:['top','center','bottom']};
const AXIS_NAMES={left:'left',center:'center',right:'right',top:'Top',bottom:'Bottom'};
/** Shows the current value word beside the field label so that control rows stay aligned. */
export function placeValueWord(label,control){
  const word=control.querySelector(':scope>.ll-choice-value');if(!word||!label)return;
  label.querySelector('.ll-choice-value')?.remove();word.classList.add('ll-label-value');label.append(word);
}
/** One alignment grid for horizontal and vertical placement; a position stores both axes. */
export function ribbonAlignGrid(doc,{h,v},commit){
  const root=doc.createElement('div');root.className='ll-choice';root.dataset.llForm='grid';root.setAttribute('role','group');root.setAttribute('aria-label','Align');
  const grid=doc.createElement('div');grid.className='ll-align-grid';grid.setAttribute('role','radiogroup');grid.setAttribute('aria-label','Position');grid.dataset.llColumns='3';
  const hx=h.value??h.fallback,vy=v.value??v.fallback;
  for(const y of AXES.y)for(const x of AXES.x){
    const name=y==='center'&&x==='center'?'Center':y==='center'?`Center ${AXIS_NAMES[x]}`:`${AXIS_NAMES[y]} ${AXIS_NAMES[x]}`;
    const b=doc.createElement('button');b.type='button';b.setAttribute('role','radio');b.dataset.llOption=x+'-'+y;b.dataset.llName=name;b.dataset.llHelpTarget='option';b.setAttribute('aria-label',name);
    const checked=hx===x&&vy===y;b.setAttribute('aria-checked',String(checked));
    const axis=(h.local&&h.value===x?'x':'')+(v.local&&v.value===y?'y':'');if(axis)b.dataset.llAxis=axis;
    b.dataset.llState=checked&&h.local&&v.local?'local':'';
    b.addEventListener('click',()=>commit(h.value===x&&v.value===y?[{key:'halign',input:null},{key:'valign',input:null}]:[{key:'halign',input:x},{key:'valign',input:y}]));
    grid.append(b);
  }
  const radios=[...grid.children];for(const b of radios)b.tabIndex=-1;(radios.find(b=>b.getAttribute('aria-checked')==='true')??radios[4]).tabIndex=0;roving(doc,grid,'[role=radio]');
  const stretch=doc.createElement('div');stretch.className='ll-stretch';
  for(const [axis,key,label]of [['x','halign','Stretch width'],['y','valign','Stretch height']]){
    const c=axis==='x'?h:v,on=(c.value??c.fallback)==='stretch',b=doc.createElement('button');b.type='button';b.dataset.llName=label;b.dataset.llHelpTarget='control';
    b.setAttribute('aria-pressed',String(on));b.dataset.llState=(c.value==='stretch'?'local':'fallback')+'-'+(on?'on':'off');b.append(svg(doc,axis==='x'?'stretch-x':'stretch-y'),hiddenText(doc,label));
    b.addEventListener('click',()=>commit([{key,input:c.value==='stretch'?null:'stretch'}]));stretch.append(b);
  }
  root.append(grid,stretch);return root;
}
/** Read-only notice of stored retired values. It offers no editing or removal action and writes nothing. */
export function retiredValuesNotice(doc,items){
  if(!items?.length)return null;
  const details=doc.createElement('details');details.className='ll-retired-notice';
  const summary=doc.createElement('summary');summary.textContent=items.length===1?'1 retired value stored':items.length+' retired values stored';
  const body=doc.createElement('div');body.className='ll-retired-body';
  const note=doc.createElement('p');note.textContent='These values are kept in the graph and ignored on export. Remove them in Logseq\u2019s own property editor if you no longer need them.';
  const list=doc.createElement('ul');
  for(const item of items){const li=doc.createElement('li'),name=doc.createElement('span'),value=doc.createElement('code');name.textContent=item.label+(item.kind==='choice'?' (retired choice)':'');value.textContent=item.value;li.append(name,doc.createTextNode(': '),value);list.append(li);}
  body.append(note,list);details.append(summary,body);return details;
}
/** Output mark: names the only output that a group, row or control applies to. */
export function outputMark(doc,target){
  const span=doc.createElement('span');span.className='ll-output-mark';span.dataset.llOutput=target;
  const name=target==='presentation'?'Presentation':'Document';span.setAttribute('role','img');span.setAttribute('aria-label',name);span.title=name;
  span.append(svg(doc,'output-'+target));return span;
}
/** Set per output on a linked setting, Join on a split one. Both are local or explicit operations. */
export function linkTool(doc,{state,label,joinLabel,named=false},{onSplit,onJoin}){
  const b=doc.createElement('button');b.type='button';b.className='ll-link-tool';b.dataset.llExplicitCommit='true';b.dataset.llSetting=label;
  if(state==='linked'){b.dataset.llLink='split';b.append(svg(doc,'split'));if(named)b.append(visibleText(doc,label));b.setAttribute('aria-label',`Set ${label} per output`);b.title=`Set ${label} per output`;b.addEventListener('click',onSplit);}
  else{b.dataset.llLink='join';b.append(svg(doc,'join'),visibleText(doc,named?'Join '+label:'Join'));b.setAttribute('aria-label',`${joinLabel} (${label})`);b.title=joinLabel;b.addEventListener('click',onJoin);}
  return b;
}
/** Output mark on a group legend where every control applies to the same single output. */
export function decorateRibbonGroup(doc,group,info){
  const legend=group.querySelector(':scope>legend');if(!legend)return;
  legend.querySelector('.ll-output-mark')?.remove();
  // The mark follows the title so that group titles share one left edge.
  if(['presentation','document'].includes(info.target)){const mark=outputMark(doc,info.target);if(legend.firstChild)legend.firstChild.after(mark);else legend.append(mark);}
}
/** Field-level output mark inside a group whose controls apply to different outputs. */
export function markFieldScope(doc,field,scope,groupTarget){
  for(const mark of field.querySelectorAll(':scope>.ll-output-mark,:scope>.ll-field-label>.ll-output-mark,:scope>label>.ll-output-mark'))mark.remove();
  if(groupTarget!=='mixed'||!['presentation','document'].includes(scope))return;
  // The mark leads the field label so that it does not open a line of its own.
  const label=field.querySelector(':scope>.ll-field-label,:scope>label');
  (label??field).prepend(outputMark(doc,scope));
}
/** Tabs with an arrangement place their groups in numbered rows and an optional column beside
 * the rows. Media tabs keep their size group first and stack the other groups in two lines beside it. */
export function arrangeRibbonGroups(doc,panel,entries){
  for(const column of panel.querySelectorAll(':scope>.ll-group-column,:scope>.ll-ribbon-arranged'))column.remove();
  const rowed=entries.filter(e=>e.info.arrangedRow||e.info.column);
  if(rowed.length){
    for(const e of entries)if(!rowed.includes(e))panel.append(e.element);
    const arranged=doc.createElement('div');arranged.className='ll-ribbon-arranged';
    const rows=doc.createElement('div');rows.className='ll-ribbon-rows';arranged.append(rows);
    for(const e of rowed.filter(e=>e.info.arrangedRow)){
      let row=[...rows.children].find(r=>r.dataset.llArrangedRow===String(e.info.arrangedRow));
      if(!row){row=doc.createElement('div');row.className='ll-ribbon-row';row.dataset.llArrangedRow=String(e.info.arrangedRow);rows.append(row);}
      row.append(e.element);
    }
    const column=rowed.filter(e=>e.info.column);
    if(column.length){const box=doc.createElement('div');box.className='ll-ribbon-column';for(const e of column)box.append(e.element);arranged.append(box);}
    panel.append(arranged);return;
  }
  const lined=entries.filter(e=>e.info.line);
  for(const e of entries)if(!e.info.line)panel.append(e.element);
  if(!lined.length)return;
  const column=doc.createElement('div');column.className='ll-group-column';
  for(const n of [1,2]){const groups=lined.filter(e=>e.info.line===n);if(!groups.length)continue;const line=doc.createElement('div');line.className='ll-group-line';line.dataset.llLine=String(n);for(const e of groups)line.append(e.element);column.append(line);}
  panel.append(column);
}
