/** Shared validation and a serializable contract for the future export adapter. */
import {inheritedPropertyKeys} from './model.js';
/** What the Slide background field accepts. The same colours as `color` in the app's app/authoring/styling.py;
 * apps/lecturer-app/tests/fixtures/slide-background-colors.json holds the shared examples. */
const COLOR_NAMES=new Set(['black','white','red','green','blue','gray','grey','orange','purple','yellow','transparent','navy','teal','lime','maroon','silver','aqua','fuchsia','olive']);
export function isColor(value) {
  const text=String(value).trim().toLowerCase(),rgb=/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/.exec(text);
  return COLOR_NAMES.has(text)||/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}(?:[0-9a-f]{2})?)$/.test(text)||Boolean(rgb&&rgb.slice(1).every(n=>Number(n)<=255));
}
export function validateAuthoringValue(spec,value) {
  if(value==null||value==='')return;
  if(Array.isArray(value)&&value.length>1&&value.some(v=>spec.exclusiveChoices?.includes(v)))throw new Error(`${spec.label}: No outputs must be selected alone.`);
  const s=String(value).trim();
  if(spec.key==='slide_background'&&!isColor(s))throw new Error(`${spec.label}: use a color such as #e9c46a. An image or video is a separate ll.Slide.Background block.`);
  if(spec.validation==='json-artifact-list') {
    let data;try{data=JSON.parse(s);}catch{throw new Error(`${spec.label}: use a JSON array of artifact IDs.`);}
    if(!Array.isArray(data)||new Set(data).size!==data.length||data.some(v=>typeof v!=='string'||!/^[a-z0-9][a-z0-9._-]*$/.test(v)))throw new Error(`${spec.label}: use unique exact artifact IDs in a JSON array.`);
  }
  if(spec.validation==='json-object') {
    let data;try{data=JSON.parse(s);}catch{throw new Error(`${spec.label} must be a JSON object.`);}
    if(!data||typeof data!=='object'||Array.isArray(data))throw new Error(`${spec.label} must be a JSON object.`);
  }
  if(spec.validation==='line-ranges'&&!/^\d+(?:\s*-\s*\d+)?(?:\s*[,|]\s*\d+(?:\s*-\s*\d+)?)*$/.test(s))throw new Error(`${spec.label}: use line numbers, ranges and | between steps, for example 1-3|5,7.`);
  if(spec.validation==='length'&&!/^(?:auto|none|fit-content|max-content|min-content|0|(?:\d+(?:\.\d*)?|\.\d+)(?:%|px|pt|pc|mm|cm|in|em|rem|vw|vh|vmin|vmax)|(?:calc|min|max|clamp|var)\([^;{}]+\))$/i.test(s))throw new Error(`${spec.label}: enter a length such as 80%, 12cm or 2rem, or auto.`);
}
/** A plain number committed to a single-length field is read as em in every output.
 * Zero, keywords, units and expressions are returned unchanged for the normal validation. */
export function completeLength(spec,text) {
  if(spec?.validation!=='length'||typeof text!=='string')return text;
  const s=text.trim();
  return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)&&Number(s)>0?s+'em':text;
}
export function authoringContract(schema) {
  return {...schema.authoring,schemaVersion:schema.version,
    types:schema.tags.map(t=>({key:t.key,uuid:t.uuid,legacy:Boolean(t.legacy),abstract:Boolean(t.abstract),parents:t.parents,contexts:t.contexts??[],contextPolicy:'nearest structure ancestor; ordinary content containers are transparent',nativeObjects:['page','block'],initialValues:t.defaults??{},properties:inheritedPropertyKeys(schema,[t.key])})),
    fields:schema.properties.map(p=>({key:p.key,apiKey:p.apiKey,type:p.type,cardinality:p.cardinality,...p.export,
      allowedTypes:schema.tags.filter(t=>!t.abstract&&inheritedPropertyKeys(schema,[t.key]).includes(p.key)).map(t=>t.key),
      constraints:{min:p.min??null,max:p.max??null,integer:Boolean(p.integer),nodeTags:p.nodeTags??[],validation:p.validation??null,exclusiveChoices:p.exclusiveChoices??[]},
      nativeDefaultChoice:p.nativeDefaultChoice??null,
      initialValues:Object.fromEntries(schema.tags.filter(t=>Object.hasOwn(t.defaults??{},p.key)).map(t=>[t.key,t.defaults[p.key]])),
      semantics:p.authoring,
      choices:p.choices?.map(c=>({key:c.key,uuid:c.uuid,label:c.label,help:c.help,legacy:Boolean(c.legacy),kinds:c.kinds,when:c.when,activation:c.when??{always:true}})),
      validation:p.validation,ui:p.ui})),presets:schema.presets,vectors:AUTHORING_VECTORS};
}

/** Draft boundary: values already decoded to stable keys by a future native adapter.
 * No graph reads or writes, parent traversal, or renderer support is implied.
 */
export function normalizeAuthoringValue(field,value,{present=true}={}) {
  if(!present)return {state:'missing'};
  const fail=message=>{throw new Error(`${field.key}: ${message}`);};
  if(value==null||value==='')fail('EMPTY_NATIVE_VALUE');
  const constraints=field.constraints??field;
  if(field.choices) {
    const values=field.cardinality==='many'?value:[value];
    if(!Array.isArray(values)||!values.length)fail('AMBIGUOUS_EMPTY_SELECTION');
    if(values.some(v=>!field.choices.some(c=>c.key===v)))fail('UNKNOWN_CHOICE');
    if(new Set(values).size!==values.length)fail('DUPLICATE_CHOICE');
    if(values.some(v=>constraints.exclusiveChoices?.includes(v))) {
      if(values.length!==1)fail('EXCLUSIVE_CHOICE');
      return {state:'value',value:[]};
    }
    if(field.cardinality==='one'&&value==='inherit')return {state:'inherit'};
    return {state:'value',value:field.cardinality==='many'?field.choices.filter(c=>values.includes(c.key)).map(c=>c.key):value};
  }
  if(field.type==='number') {
    if(typeof value!=='number'||!Number.isFinite(value)||constraints.integer&&!Number.isInteger(value)||constraints.min!=null&&value<constraints.min||constraints.max!=null&&value>constraints.max)fail('NUMBER_CONSTRAINT');
  } else if(field.type==='checkbox') {
    if(typeof value!=='boolean')fail('BOOLEAN_REQUIRED');
  } else if(field.type==='node') {
    if(!value||typeof value!=='object'||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value.uuid)||!Array.isArray(value.tags)||constraints.nodeTags.length&&!value.tags.some(t=>constraints.nodeTags.includes(t)))fail('NODE_TARGET');
  } else {
    if(typeof value!=='string'||!value.trim())fail('TEXT_REQUIRED');
    if(field.type==='date') {
      const date=new Date(`${value}T00:00:00Z`);
      if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)fail('CALENDAR_DATE');
    }
    if(field.type==='url') {let url;try{url=new URL(value);}catch{fail('ABSOLUTE_URL');}if(!['http:','https:'].includes(url.protocol))fail('HTTP_URL');}
    validateAuthoringValue({...field,label:field.key,validation:constraints.validation??field.validation},value);
    if((constraints.validation??field.validation)==='json-artifact-list')return {state:'value',value:JSON.parse(value)};
  }
  return {state:'value',value:structuredClone(value)};
}

export function resolveDraftField(contract,key,candidates,{kind='block'}={}) {
  const field=contract.fields.find(f=>f.key===key);if(!field)throw new Error(`Unknown field: ${key}`);
  const ranked=candidates.map(c=>({...c,rank:contract.resolution.indexOf(c.level)}));
  if(ranked.some(c=>c.rank<0))throw new Error('Unknown precedence level');
  if(new Set(ranked.map(c=>c.rank)).size!==ranked.length)throw new Error('Duplicate precedence level');
  for(const c of ranked.sort((a,b)=>a.rank-b.rank)) {
    const normalized=normalizeAuthoringValue(field,c.value,{present:c.present??true});
    if(normalized.state==='value')return {...normalized,provenance:c.level};
  }
  const fallback=field.semantics.defaults.effective;
  if(fallback.kind==='by-node-kind')return {state:'value',value:structuredClone(fallback.values[kind]??fallback.otherwise),provenance:'lecturer'};
  return fallback.kind==='value'?{state:'value',value:structuredClone(fallback.value),provenance:'lecturer'}:{state:'missing',provenance:'unset'};
}

export function expandDraftSpacing(shorthand,sides={},box='margin') {
  const parts=shorthand==null?[]:String(shorthand).trim().split(/\s+/);
  const valid=value=>/^(?:0|-?(?:\d+(?:\.\d*)?|\.\d+)(?:px|pt|pc|mm|cm|in|em|rem|%))$/.test(value)&&!(box==='padding'&&value.startsWith('-'));
  if(parts.length>4||parts.some(v=>!valid(v)))throw new Error('NONPORTABLE_SPACING');
  const [top,right=top,bottom=top,left=right]=parts;
  const result=parts.length?{top,right,bottom,left}:{};
  for(const side of ['top','right','bottom','left'])if(Object.hasOwn(sides,side)){if(!valid(String(sides[side])))throw new Error('NONPORTABLE_SPACING');result[side]=String(sides[side]);}
  return result;
}

export function resolveDraftSpacing(contract,candidates,box='margin') {
  const ranked=candidates.map(c=>({...c,rank:contract.resolution.indexOf(c.level)}));
  if(ranked.some(c=>c.rank<0)||new Set(ranked.map(c=>c.rank)).size!==ranked.length)throw new Error('Invalid spacing precedence');
  const result={};
  for(const c of ranked.sort((a,b)=>a.rank-b.rank))for(const [side,value]of Object.entries(expandDraftSpacing(c.shorthand,c.sides,box)))if(!Object.hasOwn(result,side))result[side]={value,provenance:c.level};
  return result;
}

function matches(condition,values) {
  if(condition.always)return true;
  if(condition.all)return condition.all.every(c=>matches(c,values));
  if(condition.any)return condition.any.some(c=>matches(c,values));
  const present=Object.hasOwn(values,condition.property)&&values[condition.property]!=null;
  if(Object.hasOwn(condition,'exists'))return present===condition.exists;
  if(!present)return false;
  const value=values[condition.property];
  if(condition.oneOf)return condition.oneOf.includes(value);
  if(condition.notOneOf)return !condition.notOneOf.includes(value);
  return value===condition.equals;
}

export function draftFieldIsActive(contract,key,{target,kind,values={},contentKinds=[]}) {
  const field=contract.fields.find(f=>f.key===key);if(!field)throw new Error(`Unknown field: ${key}`);
  return field.semantics.status!=='retired'&&field.allowedTypes.includes(kind)&&field.semantics.targets.includes(target)&&
    (!field.semantics.contentKinds.length||field.semantics.contentKinds.some(k=>contentKinds.includes(k)))&&matches(field.semantics.activation,values);
}

export const AUTHORING_VECTORS={normalization:[
  {field:'outputs',present:false,expected:{state:'missing'}},
  {field:'outputs',value:['none'],expected:{state:'value',value:[]}},
  {field:'outputs',value:[],error:'AMBIGUOUS_EMPTY_SELECTION'},
  {field:'outputs',value:['none','presentation'],error:'EXCLUSIVE_CHOICE'},
  {field:'outputs',value:['document','presentation'],expected:{state:'value',value:['presentation','document']}},
  {field:'page_break',value:false,expected:{state:'value',value:false}},
  {field:'reveal_step',value:0,expected:{state:'value',value:0}},
  {field:'reveal_step',value:-1,error:'NUMBER_CONSTRAINT'},
  {field:'transition',value:'inherit',expected:{state:'inherit'}},
  {field:'transition',value:'none',expected:{state:'value',value:'none'}},
  {field:'tone',value:'neutral',expected:{state:'value',value:'neutral'}},
  {field:'layout_common',value:'flow',expected:{state:'value',value:'flow'}},
  {field:'publication_date',value:'2024-02-29',expected:{state:'value',value:'2024-02-29'}},
  {field:'publication_date',value:'2025-02-29',error:'CALENDAR_DATE'},
  {field:'port',value:65536,error:'NUMBER_CONSTRAINT'},
  {field:'plugins',value:'[]',expected:{state:'value',value:[]}},
  {field:'plugins',value:'["revealjs"]',expected:{state:'value',value:['revealjs']}},
  {field:'design_profile',value:{uuid:'48d6a98c-9256-5d1f-b19c-ba8054d7ed02',tags:['publication']},error:'NODE_TARGET'}
],precedence:[
  {field:'page_break',candidates:[{level:'design-profile',value:true},{level:'local-target',value:false}],expected:{state:'value',value:false,provenance:'local-target'}},
  {field:'transition',candidates:[{level:'local-target',value:'inherit'},{level:'local-shared',value:'none'},{level:'template',value:'fade'}],expected:{state:'value',value:'none',provenance:'local-shared'}},
  {field:'outputs',candidates:[],expected:{state:'value',value:['presentation','document'],provenance:'lecturer'}},
  {field:'outputs',candidates:[{level:'local-shared',value:['none']}],expected:{state:'value',value:[],provenance:'local-shared'}},
  {field:'reveal_step',candidates:[{level:'local-target',value:0},{level:'lecturer',value:2}],expected:{state:'value',value:0,provenance:'local-target'}}
],spacing:[{shorthand:'1pt 2pt 3pt',sides:{left:'0'},expected:{top:'1pt',right:'2pt',bottom:'3pt',left:'0'}}]};
