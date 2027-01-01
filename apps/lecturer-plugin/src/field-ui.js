import {browserFieldAllowed} from './browser-fields.js';
import { matches } from './conditions.js';
export function fieldIsInline(property,values={}) {
  if(values.browser_source && ['project_directory','port','domain_preset'].includes(property.key))return true;
  if(property.key==='slide_type'&&values.$firstSlide!==true)return false;
  return Boolean(property.ui?.inline)&&(!property.ui.inlineTypes||property.ui.inlineTypes.some(t=>(values.$types??[]).includes(t)));
}
export function fieldIsVisible(property,values={}) {
  if(property.key==='slide_type'&&values.$firstSlide!==true&&(!values.slide_type||values.slide_type==='standard'))return false;
  return fieldIsRelevant(property,values)&&(fieldIsInline(property,values)||values[property.key]!=null&&values[property.key]!==''&&(property.cardinality!=='many'||values[property.key].length>0));
}
export function editorGroup(property,values={}) {
  const path=property.export?.path??'',target=property.export?.target??'shared';
  if(path.startsWith('layout.')){
    const mode=values[target==='presentation'?'slide_layout':target==='document'?'document_layout':'layout_common'];
    const scope=target==='presentation'?'Presentation':target==='document'?'Document':'Shared';
    return {key:`layout-${target}`,label:`${scope} layout${mode?' · '+mode.replaceAll('-',' '):''}`};
  }
  const name=property.ui?.group??'Other';return {key:name,label:name};
}
export function fieldIsRelevant(property,values,{showAll=false}={}) {
  if(!browserFieldAllowed(property.key,values))return false;
  if(showAll)return true;
  if((values.$types??[]).includes('logo')&&property.key!=='block_type'&&!property.export?.path?.startsWith('logo.'))return false;
  const background=(values.$types??[]).some(t=>['slide-background','block-background'].includes(t));
  if(background&&!['block_type','visibility'].includes(property.key)&&!property.export?.path?.startsWith('background.'))return false;
  const ui=property.ui??{};
  if(ui.content&&!ui.content.some(kind=>(values.$content??[]).includes(kind)))return false;
  if(ui.types&&!ui.types.some(type=>(values.$types??[]).includes(type)))return false;
  if(ui.contentContainer&&['table','output-note','contents','bibliography','browser-pane','slide-background','block-background','logo'].includes(values.block_type))return false;
  return !ui.showWhen || matches(ui.showWhen,values);
}
/** Keep a stored legacy/inactive value visible, without offering it for new use. */
export function availableChoices(property,values={},current=values[property.key]) {
  const selected=new Set(Array.isArray(current)?current:[current]);
  if (property.key==='browser_initial' && values.browser_locked)
    return property.choices.filter(c=>c.key!=='tab'||selected.has(c.key));
  const kind=property.export?.path==='defaults.table.view'?'table':property.export?.path?.startsWith('defaults.block.')?'content':values.$kind??(values.block_type==='table'?'table':'content');
  if (['slide_layout','layout_common'].includes(property.key) &&
      (values.block_type==='browser' || values.block_type==='group' && values.$insideBrowser))
    return property.choices.filter(c=>['columns','rows'].includes(c.key)||selected.has(c.key));
  return (property.choices??[]).filter(c=>selected.has(c.key)||
    (!c.legacy&&(!c.contexts||c.contexts.some(key=>values.$context?.includes(key)))&&(!c.kinds||c.kinds.includes(kind))&&(!c.when||matches(c.when,values))));
}
export function orderedFields(schema,keys) {
  const groups=schema.ui?.groups ?? [];
  const groupOrder=p=> {const i=groups.indexOf(p.ui?.group ?? 'Other');return i<0?groups.length:i;};
  return [...new Set(keys)].map(k=>schema.properties.find(p=>p.key===k)).filter(Boolean).sort((a,b)=>(a.ui?.order??100)-(b.ui?.order??100)||groupOrder(a)-groupOrder(b));
}

/** Compact display only; the property help retains the full default semantics. */
export function emptyFieldLabel(property) {
  const label=property.ui?.emptyLabel;
  if(!label||['Standard / no local override','Unset / no local override'].includes(label))return 'Default';
  if(label==='Use parent setting')return 'Inherit';
  if(label==='Generated (automatic)')return 'Auto';
  return label;
}
