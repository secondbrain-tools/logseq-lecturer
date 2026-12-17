/** Minimal view uses stored, relevant values only, not inferred defaults. */
import {entityTitle,authoredTitle} from './model.js';
import {fieldIsRelevant} from './field-ui.js';
import {readArtifactList} from './artifact-list.js';
export function hasStoredValue(value) {
  if(Array.isArray(value))return value.some(hasStoredValue);
  return value!==undefined&&value!==null&&!(typeof value==='string'&&value.trim()==='');
}
export function displayStoredValue(spec,value,inv) {
  if(spec.validation==='json-artifact-list'){
    const {kind,ids}=readArtifactList(spec,value);
    return kind==='invalid'?'Invalid list':kind==='local'?(ids.join(', ')||'Empty list'):'';
  }
  const one = v => {
    if(spec.choices){const c=spec.choices.find(x=>x.key===v);if(c)return entityTitle(inv.choices.get(c.uuid))||c.label;}
    if(spec.type==='checkbox')return v===true?'Yes':v===false?'No':String(v);
    if(v!=null&&typeof v==='object')return entityTitle(v)||'';
    return String(v??'');
  };
  return (Array.isArray(value)?value.filter(hasStoredValue).map(one):[one(value)]).filter(Boolean).join(', ');
}
export function compactValues(model,inv) {
  return model.all.filter(p=>!p.deprecated&&fieldIsRelevant(p,model.values)&&!(p.key==='slide_type'&&model.values.$firstSlide!==true&&model.values.slide_type==='standard')&&hasStoredValue(model.storedValues?.[p.key]))
    .map(p=>({key:p.key,label:authoredTitle(p,inv.properties.get(p.key))||p.label,text:displayStoredValue(p,model.storedValues[p.key],inv)})).filter(p=>p.text);
}
