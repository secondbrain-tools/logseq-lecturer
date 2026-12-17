let serial=0;
const managers=new WeakMap();
export function selectedHelp(spec,value) {
  if(value===undefined||value===null||value==='')return spec.ui?.emptyLabel??'No local override. Follow the applicable design or template default.';
  if(spec.choices)return (Array.isArray(value)?value:[value]).map(v=>spec.choices.find(c=>c.key===v)?.help??'Custom value retained from the native property.').join(' ');
  if(spec.type==='checkbox')return value===true||value==='true'?'Enabled. '+spec.ui.help:'Disabled explicitly; overrides an enabled default.';
  return '';
}
/** Input instructions derive from the same constraints used by typed saves. */
export function inputConstraintHelp(spec) {
  if(spec.type==='number'){
    const kind=spec.integer?'Whole number':'Decimal number';
    const range=spec.min!=null&&spec.max!=null?` from ${spec.min} to ${spec.max} (inclusive)`:spec.min!=null?` of at least ${spec.min}`:spec.max!=null?` of at most ${spec.max}`:'';
    const unit=/\(ms\)/.test(spec.label)?' Unit: milliseconds.':/\(%\)/.test(spec.label)?' Unit: percent.':'';
    return `${kind}${range}.${unit}`;
  }
  if(spec.validation==='length')return 'Enter a length such as 2em, 80% or 12px. A plain number is read as em.';
  if(spec.validation==='json-object')return 'Enter a JSON object, for example {"token":"value"}.';
  if(spec.validation==='json-artifact-list')return 'Add one exact artifact ID at a time. “Use an empty list” explicitly selects an empty list. “Inherit” clears the local value.';
  if(spec.validation==='line-ranges')return 'Enter line numbers and ranges, for example 1,3-5; use | between reveal steps, for example 1-3|5-8.';
  if(spec.type==='url')return 'Enter an absolute HTTP or HTTPS URL, for example https://example.com/page.';
  if(spec.type==='date')return 'Enter a date in YYYY-MM-DD format.';
  return '';
}
/** Choose a readable rectangle wholly outside the editable control. `anchor` is the area to keep
 * visible (control, field label and group title); help never extends above `ceiling`, the bottom
 * of the tab bar, so that the tab bar stays uncovered. Below is preferred. */
export function placePropertyHelp(anchor,viewport,size,ceiling=0) {
  const margin=8,gap=8,width=Math.min(size.width??400,viewport.width-2*margin),height=size.height,top=Math.max(margin,ceiling>0?ceiling+gap:margin);
  const spaces=[
    {side:'below',width,height:viewport.height-anchor.bottom-gap-margin},
    {side:'above',width,height:anchor.top-gap-top},
    {side:'right',width:viewport.width-anchor.right-gap-margin,height:viewport.height-top-margin},
    {side:'left',width:anchor.left-gap-margin,height:viewport.height-top-margin}
  ].filter(s=>s.width>=Math.min(200,width)&&s.height>=60);
  if(!spaces.length)return null;
  const choice=spaces.find(s=>s.width>=width&&s.height>=height)??spaces.sort((a,b)=>Math.min(width,b.width)*Math.min(height,b.height)-Math.min(width,a.width)*Math.min(height,a.height))[0];
  const w=Math.min(width,choice.width),h=Math.min(height,choice.height);
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  return {side:choice.side,width:w,maxHeight:choice.height,
    left:choice.side==='right'?anchor.right+gap:choice.side==='left'?anchor.left-gap-w:clamp(size.centerX==null?anchor.left:size.centerX-w/2,margin,viewport.width-w-margin),
    top:choice.side==='above'?anchor.top-gap-h:choice.side==='below'?anchor.bottom+gap:clamp(anchor.top,top,viewport.height-h-margin)};
}
const HELP_STYLE=`
.ll-help-popover{position:fixed;z-index:2147483001;box-sizing:border-box;width:min(400px,calc(100vw - 16px));padding:12px 14px;overflow:auto;overscroll-behavior:contain;border:1px solid var(--ll-c-border,GrayText);border-radius:6px;background:var(--ll-c-popover,Canvas);color:var(--ll-c-popover-text,CanvasText);box-shadow:0 4px 18px color-mix(in srgb,CanvasText 15%,transparent);font:14px/1.5 system-ui,sans-serif;white-space:normal;overflow-wrap:anywhere}
.ll-help-popover h3{font:600 14px/1.4 system-ui,sans-serif;margin:0 0 6px;color:inherit}
.ll-help-popover p{margin:0 0 8px;font:inherit;color:inherit}
.ll-help-popover dl{margin:0}.ll-help-popover dt{font:600 13px/1.5 system-ui,sans-serif;margin:8px 0 0}.ll-help-popover dd{margin:2px 0 0;font:inherit}
.ll-help-popover.ll-help-name{width:max-content!important;max-width:min(260px,calc(100vw - 16px));padding:4px 8px;font-size:13px}
.ll-help-popover.ll-help-name h3{margin:0;font-size:13px}
.ll-help-popover .ll-help-field{font-size:12px;opacity:.8}
.ll-help-popover .ll-help-current{padding-bottom:8px;border-bottom:1px solid var(--ll-c-border,GrayText)}
`;
/** The area that help must leave uncovered: the control, its field (with the label) and its group
 * title; and the bottom of the ribbon's tab bar as the upper limit. */
function keepVisible(anchor,container){
  const rects=[anchor.getBoundingClientRect()];
  if(container?.isConnected&&container.getClientRects().length)rects.push(container.getBoundingClientRect());
  const group=(container??anchor).closest?.('.ll-task-group'),legend=group?.querySelector(':scope>legend');
  if(legend?.getClientRects().length&&group.contains(anchor))rects.push(legend.getBoundingClientRect());
  const panel=(container??anchor).closest?.('[role=tabpanel]'),doc=anchor.ownerDocument;
  const tab=panel?.id?doc.querySelector(`[role=tab][aria-controls="${panel.id}"]`)?.closest('[role=tablist]'):null;
  const ceiling=tab?.getClientRects().length?tab.getBoundingClientRect().bottom:0;
  const rect={left:Math.min(...rects.map(r=>r.left)),top:Math.min(...rects.map(r=>r.top)),right:Math.max(...rects.map(r=>r.right)),bottom:Math.max(...rects.map(r=>r.bottom))};
  rect.width=rect.right-rect.left;rect.height=rect.bottom-rect.top;
  return {rect,ceiling:ceiling<rect.top?ceiling:0};
}
/** Whether a control shows its own name as visible text; then no separate name stage is shown. */
function showsText(target){
  for(const node of target.childNodes){
    if(node.nodeType===3&&node.textContent.trim())return true;
    if(node.nodeType===1&&!node.classList.contains('ll-visually-hidden')&&!node.classList.contains('ll-state-mark')&&node.tagName.toLowerCase()!=='svg'&&node.textContent.trim())return true;
  }
  return false;
}
function managerFor(doc) {
  if(managers.has(doc))return managers.get(doc);
  const win=doc.defaultView,entries=new WeakMap();let current=null,popover=null,showTimer,hideTimer,observer;
  const style=doc.createElement('style');style.dataset.llPropertyHelp='true';style.textContent=HELP_STYLE;doc.head.append(style);
  const find=target=>{for(let node=target?.nodeType===1?target:target?.parentElement;node;node=node.parentElement)if(entries.has(node))return entries.get(node);return null;};
  const hide=()=>{win.clearTimeout(showTimer);win.clearTimeout(hideTimer);observer?.disconnect();observer=null;popover?.remove();popover=null;current=null;win.removeEventListener('resize',position);doc.removeEventListener('scroll',position,true);};
  const position=event=>{
    if(event?.type==='scroll'&&popover?.contains(event.target))return;
    if(!current||!popover)return;
    const anchor=current.anchor??current.control??current.container,own=anchor.getBoundingClientRect();
    if(!anchor.isConnected||!own.width||!own.height||own.bottom<0||own.top>win.innerHeight){hide();return;}
    const {rect,ceiling}=keepVisible(anchor,current.container);
    popover.style.width=Math.min(400,win.innerWidth-16)+'px';popover.style.maxHeight=Math.min(420,win.innerHeight-16)+'px';
    // Keep the entire field clear, but align both stages of Tone help with the hovered icon.
    const {width,height}=popover.getBoundingClientRect();
    const centerX=anchor.matches('[data-ll-form=swatches] [data-ll-option]')?own.left+own.width/2:undefined;
    const box=placePropertyHelp(rect,{width:win.innerWidth,height:win.innerHeight},{width,height,centerX},ceiling);
    if(!box){hide();return;}
    Object.assign(popover.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',maxHeight:Math.min(420,box.maxHeight)+'px'});const actualHeight=popover.getBoundingClientRect().height;
    if(box.side==='above')popover.style.top=(rect.top-8-actualHeight)+'px';
    else if(box.side==='left'||box.side==='right')popover.style.top=Math.max(8,Math.min(rect.top,win.innerHeight-actualHeight-8))+'px';
    popover.dataset.side=box.side;
  };
  const show=(base,plan={})=>{
    hide();const entry=plan.anchor?{...base,anchor:plan.anchor}:base;
    if(!entry.container.isConnected||entry.control?.disabled&&!plan.anchor)return;current=entry;
    popover=doc.createElement('div');popover.className='ll-help-popover ll-outline-menu';popover.setAttribute('role','tooltip');
    if(plan.nameOnly||plan.option!=null||plan.overview){
      const theme=win.getComputedStyle(entry.container);
      for(const key of ['--ll-c-border','--ll-c-popover','--ll-c-popover-text'])popover.style.setProperty(key,theme.getPropertyValue(key));popover.style.colorScheme=theme.colorScheme;
      const heading=doc.createElement('h3');heading.textContent=plan.nameOnly?plan.name:plan.overview?plan.title:plan.name;popover.append(heading);
      if(plan.nameOnly)popover.classList.add('ll-help-name');
      else if(plan.overview){const list=doc.createElement('dl');for(const item of plan.overview){const term=doc.createElement('dt'),text=doc.createElement('dd');term.textContent=item.spec.label;text.textContent=item.spec.ui?.help??'';list.append(term,text);}popover.append(list);}
      else{const choice=(entry.spec.choices??[]).find(c=>c.key===plan.option),text=doc.createElement('p');text.textContent=choice?.help||entry.spec.ui?.help||'';popover.append(text);
        const field=doc.createElement('p');field.className='ll-help-field';field.textContent=entry.spec.label;popover.append(field);}
      doc.body.append(popover);popover.addEventListener('pointerenter',()=>win.clearTimeout(hideTimer));popover.addEventListener('pointerleave',()=>{hideTimer=win.setTimeout(hide,180);});
      win.addEventListener('resize',position);doc.addEventListener('scroll',position,true);position();return;
    }
    const theme=win.getComputedStyle(entry.container);
    for(const key of ['--ll-c-border','--ll-c-popover','--ll-c-popover-text'])popover.style.setProperty(key,theme.getPropertyValue(key));
    popover.style.colorScheme=theme.colorScheme;
    const heading=doc.createElement('h3');heading.textContent=entry.spec.label;popover.append(heading);
    const description=doc.createElement('p');description.textContent=entry.spec.ui?.help??'';popover.append(description);
    const format=doc.createElement('p');format.textContent=inputConstraintHelp(entry.spec);if(format.textContent)popover.append(format);
    const chosen=doc.createElement('p');chosen.className='ll-help-current';chosen.textContent=selectedHelp(entry.spec,entry.value);chosen.hidden=!chosen.textContent;popover.append(chosen);
    const list=doc.createElement('dl');
    const choiceRoot=entry.control?.closest?.('.ll-choice');
    const optionKeys=entry.control?.tagName==='SELECT'?new Set([...entry.control.options].map(option=>option.value)):choiceRoot?new Set([...choiceRoot.querySelectorAll('[data-ll-option]')].map(n=>n.dataset.llOption)):null;
    const choices=(entry.spec.choices??[]).filter(choice=>!optionKeys||optionKeys.has(choice.key));
    for(const choice of choices){const term=doc.createElement('dt'),text=doc.createElement('dd');term.textContent=choice.label;text.textContent=choice.help??'';list.append(term,text);}popover.append(list);doc.body.append(popover);
    popover.addEventListener('pointerenter',()=>win.clearTimeout(hideTimer));popover.addEventListener('pointerleave',()=>{hideTimer=win.setTimeout(hide,180);});
    win.addEventListener('resize',position);doc.addEventListener('scroll',position,true);position();
    if(current){observer=new win.MutationObserver(()=>{if(!entry.container.isConnected||!(entry.anchor??entry.control??entry.container).getClientRects().length)hide();});observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','style','class']});}
  };
  // Controls without a visible label: the name after half a second, the full help after two seconds.
  const targetFor=target=>target?.closest?.('[data-ll-help-target],.ll-task-group>legend');
  const legendTitle=legend=>[...legend.childNodes].filter(n=>n.nodeType===3||n.tagName==='SPAN'&&!n.classList.contains('ll-output-mark')).map(n=>n.textContent).join('').trim();
  const planFor=target=>{
    if(target.tagName==='LEGEND'){
      const items=[...target.parentElement.querySelectorAll('[data-ll-field]')].map(n=>entries.get(n)).filter(e=>e&&e.container.getClientRects().length);
      if(!items.length)return null;if(items.length===1)return {entry:items[0],anchor:target};
      return {entry:{container:target.parentElement,spec:{label:legendTitle(target)}},anchor:target,overview:items,title:legendTitle(target)};
    }
    const entry=find(target);if(!entry)return null;
    return {entry,anchor:target,name:target.dataset.llName??entry.spec.label,option:target.dataset.llHelpTarget==='option'?target.dataset.llOption??null:null,staged:!showsText(target)};
  };
  const schedule=plan=>{
    win.clearTimeout(showTimer);win.clearTimeout(hideTimer);
    if(!plan.staged){showTimer=win.setTimeout(()=>show(plan.entry,plan.option==null&&!plan.overview&&plan.name?{anchor:plan.anchor}:plan),2000);return;}
    showTimer=win.setTimeout(()=>{show(plan.entry,{...plan,nameOnly:true});showTimer=win.setTimeout(()=>show(plan.entry,plan.option==null?{anchor:plan.anchor}:plan),1500);},500);
  };
  let press=null,suppress=false;
  const endPress=()=>{if(press){win.clearTimeout(press.timer);press=null;}};
  const labelFor=target=>target?.closest?.('.ll-field-label,label,.ll-property-label');
  const labelEntry=target=>{const label=labelFor(target),entry=find(target);return label&&entry&&entry.container.contains(label)?entry:null;};
  const over=e=>{
    if(e.pointerType==='touch'||popover?.contains(e.target))return;
    const target=targetFor(e.target);
    if(target){if(target.contains(e.relatedTarget))return;const plan=planFor(target);if(plan)schedule(plan);return;}
    const entry=labelEntry(e.target),label=labelFor(e.target);if(!entry||label?.contains(e.relatedTarget))return;
    win.clearTimeout(showTimer);win.clearTimeout(hideTimer);showTimer=win.setTimeout(()=>show(entry),2000);
  };
  const out=e=>{
    const target=targetFor(e.target);
    if(target){if(target.contains(e.relatedTarget))return;win.clearTimeout(showTimer);if(popover?.contains(e.relatedTarget))return;hideTimer=win.setTimeout(hide,180);return;}
    const entry=labelEntry(e.target),label=labelFor(e.target);if(!entry||label?.contains(e.relatedTarget))return;
    win.clearTimeout(showTimer);if(popover?.contains(e.relatedTarget))return;hideTimer=win.setTimeout(hide,180);
  };
  // Input focus, including the editor's automatic initial focus, never opens help.
  // The accessible description remains available to screen readers.
  const focus=e=>{if(!popover?.contains(e.target))hide();};
  const blur=e=>{if(!current?.container.contains(e.relatedTarget)&&!popover?.contains(e.relatedTarget))hide();};
  const down=e=>{
    const entry=find(e.target),target=targetFor(e.target);
    // A long press opens help and stores nothing; a brief tap activates the control.
    if(target&&e.pointerType==='touch'){endPress();hide();const plan=planFor(target);if(plan)press={x:e.clientX,y:e.clientY,timer:win.setTimeout(()=>{press=null;suppress=true;show(plan.entry,plan.option==null?{anchor:plan.anchor}:plan);},500)};return;}
    if(e.target.closest?.('input,select,textarea,button,[contenteditable=true]')){hide();return;}
    if(labelEntry(e.target)&&e.pointerType==='touch'){e.preventDefault();if(current===entry)hide();else show(entry);}
    else if(!entry&&!popover?.contains(e.target))hide();
  };
  const move=e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)endPress();};
  const click=e=>{if(!suppress)return;suppress=false;e.preventDefault();e.stopPropagation();};
  const context=e=>{if(suppress||press){e.preventDefault();e.stopPropagation();}};
  const key=e=>{if(e.key==='Escape'||((e.key==='Enter'||e.key===' ')&&current))hide();else if(e.target.tagName==='SELECT'&&['ArrowDown','ArrowUp','Home','End',' ','Enter','F4'].includes(e.key))hide();};
  const listeners=[['pointerover',over],['pointerout',out],['focusin',focus],['focusout',blur],['pointerdown',down],['pointerup',endPress],['pointercancel',endPress],['pointermove',move],['click',click],['contextmenu',context],['keydown',key]];
  for(const [name,fn]of listeners)doc.addEventListener(name,fn,true);
  const manager={entries,refresh:entry=>{if(current===entry)show(entry);},describe:(root,id)=>{for(const node of root.querySelectorAll('button'))node.setAttribute('aria-describedby',[node.getAttribute('aria-describedby'),id].filter(Boolean).join(' '));},dispose:()=>{hide();for(const [name,fn]of listeners)doc.removeEventListener(name,fn,true);style.remove();managers.delete(doc);}};
  managers.set(doc,manager);return manager;
}
export function disposePropertyHelp(doc){managers.get(doc)?.dispose();}
/** Shared delegated label/icon help: no per-field question buttons or inline panels. */
export function appendPropertyHelp(container,spec,{value,control,anchor}={}) {
  const doc=container.ownerDocument,manager=managerFor(doc),hint=doc.createElement('span');hint.hidden=true;hint.id=`ll-help-description-${++serial}`;
  const entry={container,spec,control,anchor,value};manager.entries.set(container,entry);container.append(hint);
  const update=next=>{entry.value=next;hint.textContent=[spec.ui?.help,inputConstraintHelp(spec),selectedHelp(spec,next)].filter(Boolean).join(' ');manager.refresh(entry);};update(value);
  const choiceRoot=control?.closest?.('.ll-choice');if(choiceRoot)manager.describe(choiceRoot,hint.id);
  if(control&&!choiceRoot){const existing=control.getAttribute('aria-describedby');control.setAttribute('aria-describedby',[existing,hint.id].filter(Boolean).join(' '));control.addEventListener('change',()=>update(spec.cardinality==='many'?[...control.selectedOptions??[]].map(o=>o.value):control.value));}
  if(anchor&&anchor!==control)anchor.setAttribute('aria-describedby',[anchor.getAttribute('aria-describedby'),hint.id].filter(Boolean).join(' '));
  return {hint,update,describe:root=>manager.describe(root,hint.id)};
}
