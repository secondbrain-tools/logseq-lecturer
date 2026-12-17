/** Linked and split presentation of settings that exist for both outputs and per output.
 * Pure presentation rules: no host access, no graph writes. Callers submit the returned
 * write lists through their existing guarded save path, in the returned order.
 */
import {hasStoredValue} from './compact-values.js';

export const LINKED_SETTINGS=[
  {key:'layout',label:'Layout',shared:'layout_common',presentation:'slide_layout',document:'document_layout',options:true},
  {key:'view',label:'View',shared:'view',presentation:'presentation_view',document:'document_view'},
  {key:'tone',label:'Tone',shared:'tone',presentation:'presentation_tone',document:'document_tone'},
  {key:'bullets',label:'Bullets',shared:null,presentation:'presentation_bullets',document:'document_bullets'},
  {key:'caption',label:'Caption',shared:'figure_caption',presentation:'presentation_figure_caption',document:'document_figure_caption'}
];
const MODES=new Set(['slide_layout','layout_common','document_layout']);
const ROLE_KEYS=['shared','presentation','document'];
/** halign, valign and the Stack position are presentation alignment, not linked layout options. */
export function isLayoutOption(property){
  const path=property.export?.path??'';
  return path.startsWith('layout.')&&!MODES.has(property.key)&&!['layout.halign','layout.valign','layout.position'].includes(path);
}
/** Which linked setting a field belongs to and its role in it, or null. */
export function linkMembership(property){
  for(const setting of LINKED_SETTINGS){
    for(const role of ROLE_KEYS)if(setting[role]===property.key)return {setting,role,option:false};
    if(setting.options&&isLayoutOption(property)){const role=property.export?.target??'shared';return {setting,role,option:true};}
  }
  return null;
}
const stored=(values,key)=>key!=null&&hasStoredValue(values?.[key]);
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
function members(setting,all){
  const byRole={shared:[],presentation:[],document:[]};
  for(const property of all){const m=linkMembership(property);if(m?.setting===setting)byRole[m.role].push(property);}
  return byRole;
}
/** Layouts the document renders as natural flow with a diagnostic when they are shared
 * (export probe of 2026-12-06). A linked Layout writes them for the presentation only, and
 * the document stays linear (author decision of 2026-12-07): the setting remains linked. */
export const PRESENTATION_ONLY_LAYOUTS=new Set(['rows','split-y','centered-stack']);
/** Link state of every available linked setting, keyed by setting key. Display only. */
export function linkStates(all,storedValues={},{split=new Set(),revealed=new Set()}={}){
  const states=new Map();
  for(const setting of LINKED_SETTINGS){
    const byRole=members(setting,all),present=k=>all.some(p=>p.key===k);
    if(!present(setting.presentation)||!present(setting.document)||setting.shared&&!present(setting.shared))continue;
    // A presentation-only layout without a shared value is the linked value, not a difference.
    const presentationOnly=setting.key==='layout'&&!stored(storedValues,setting.shared)&&PRESENTATION_ONLY_LAYOUTS.has(storedValues[setting.presentation])?storedValues[setting.presentation]:null;
    const presentationLocal=byRole.presentation.some(p=>stored(storedValues,p.key)&&!(presentationOnly&&p.key===setting.presentation));
    const linear=setting.key==='layout'&&storedValues[setting.document]==='flow';
    const documentLocal=byRole.document.some(p=>stored(storedValues,p.key)&&!(p.key===setting.document&&linear));
    let differs;
    if(setting.shared)differs=presentationLocal||documentLocal;
    else differs=!same(storedValues[setting.presentation],storedValues[setting.document]);
    const requested=split.has(setting.key)||[...byRole.presentation,...byRole.document].some(p=>revealed.has(p.key));
    const state=differs||requested?'split':'linked';
    const joinValue=stored(storedValues,setting.presentation)?storedValues[setting.presentation]:setting.shared?storedValues[setting.shared]??null:null;
    states.set(setting.key,{setting,state,differs,linear,presentationOnly,joinValue,members:byRole});
  }
  return states;
}
/** Fields shown for a setting in its current state. Hidden members stay stored and searchable. */
export function visibleLinkedKeys(link){
  const {setting,state,members:m}=link;
  if(state==='split')return new Set([...m.presentation,...m.document].map(p=>p.key));
  const keys=new Set(setting.shared?m.shared.map(p=>p.key):[setting.presentation]);
  if(setting.key==='layout')keys.add(setting.document);
  return keys;
}
/** Role a visible field plays in the rendered control: linked, linear, presentation or document. */
export function linkedRole(link,property){
  const m=linkMembership(property);if(!m||m.setting!==link.setting)return null;
  if(link.state==='split')return m.role;
  if(link.setting.key==='layout'&&property.key===link.setting.document)return 'linear';
  return 'linked';
}
/** Writes for one edit of a linked control. A null value removes the local values. */
export function linkedEdit(setting,value,storedValues={}){
  if(setting.key==='layout'){
    if(PRESENTATION_ONLY_LAYOUTS.has(value))
      return [{key:setting.presentation,input:value},...stored(storedValues,setting.shared)?[{key:setting.shared,input:null}]:[]];
    const presentationOnly=PRESENTATION_ONLY_LAYOUTS.has(storedValues[setting.presentation]);
    const writes=value!=null||stored(storedValues,setting.shared)||!presentationOnly?[{key:setting.shared,input:value}]:[];
    return presentationOnly?[...writes,{key:setting.presentation,input:null}]:writes;
  }
  if(setting.shared)return [{key:setting.shared,input:value}];
  return [{key:setting.presentation,input:value},{key:setting.document,input:value}];
}
/** Linear in document stores the existing document layout value Flow. */
export function linearInDocument(on){return [{key:'document_layout',input:on?'flow':null}];}
/** The Linear in document toggle as rendered. It is fixed on while the linked Layout holds a
 * presentation-only layout, because the document cannot render that layout otherwise. */
export function linearControl(link,documentValue){
  const activate=()=>null;
  if(link?.presentationOnly)return {form:'toggle',icon:'document-lines',on:true,local:false,explicit:[],activate,locked:'Always linear in the document for this layout'};
  return {form:'toggle',icon:'document-lines',on:documentValue==='flow',local:documentValue!=null,explicit:[],activate};
}
export function captionDraftOpen(link,drafts){
  const {key,shared,presentation,document}=link.setting;
  return key==='caption'&&[shared,presentation,document].some(field=>drafts.has(field));
}

/** Join applies the presentation's value to both outputs: writes first, then clears. */
export function joinPlan(link,storedValues={}){
  const {setting,members:m}=link,writes=[],clears=[];
  const has=key=>stored(storedValues,key);
  if(!setting.shared){
    const value=has(setting.presentation)?storedValues[setting.presentation]:null;
    if(!same(value,storedValues[setting.document]))writes.push({key:setting.document,input:value});
    return writes;
  }
  // A presentation-only layout stays the presentation's value; the joined setting is linked.
  const keep=setting.key==='layout'&&PRESENTATION_ONLY_LAYOUTS.has(storedValues[setting.presentation])?setting.presentation:null;
  if(has(setting.presentation)){
    if(!keep)writes.push({key:setting.shared,input:storedValues[setting.presentation]});
    for(const option of m.presentation.filter(p=>p.key!==setting.presentation&&has(p.key))){
      const target=m.shared.find(s=>s.export?.path===option.export?.path);
      if(target)writes.push({key:target.key,input:storedValues[option.key]});
    }
  }
  if(keep&&has(setting.shared))clears.push({key:setting.shared,input:null});
  for(const property of [...m.presentation,...m.document]){
    if(!has(property.key)||property.key===keep)continue;
    if(setting.key==='layout'&&property.key===setting.document&&storedValues[property.key]==='flow')continue;
    clears.push({key:property.key,input:null});
  }
  return [...writes,...clears];
}
/** The value Join will apply, described for its label and accessible name. */
export function joinDescription(link,label=v=>String(v)){
  const value=link.joinValue;
  if(link.setting.key==='caption'&&!value)return 'Join: remove the caption from both outputs';
  if(value==null||value==='')return link.setting.shared?'Join: use the shared value for both outputs':'Join: use the presentation default for both outputs';
  return `Join: use ${label(value)} for both outputs`;
}
