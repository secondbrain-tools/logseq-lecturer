import {isColor} from './authoring-contract.js';
/** The Slide background field holds a colour; any other stored value is retired (retire-image-text-fields). */
const isRetiredValue=(key,value)=>key==='slide_background'&&!isColor(value);
/** Values to show in the inputs: a retired form of a value appears in the notice only. */
export function withoutRetiredValues(values) {
  return Object.fromEntries(Object.entries(values).filter(([key,value])=>value==null||value===''||!isRetiredValue(key,value)));
}
/** Read-only scope diagnostics, also usable before the future native export. */
export function retiredInputDiagnostics(schema,types,values) {
  const diagnostics=[];
  for(const type of types)if(schema.tags.some(t=>t.key===type&&t.legacy))diagnostics.push({code:'RETIRED_NATIVE_TYPE',key:type});
  for(const p of schema.properties) {
    const value=values[p.key];if(value==null||value===''||Array.isArray(value)&&!value.length)continue;
    if(p.deprecated)diagnostics.push({code:'RETIRED_NATIVE_FIELD',key:p.key});
    else if(isRetiredValue(p.key,value))diagnostics.push({code:'RETIRED_NATIVE_VALUE',key:p.key});
    else for(const key of (Array.isArray(value)?value:[value]))if(p.choices?.some(c=>c.key===key&&c.legacy))diagnostics.push({code:'RETIRED_NATIVE_CHOICE',key:p.key,choice:key});
  }
  return diagnostics;
}
