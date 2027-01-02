/** View-only disclosure. Selecting a field never changes a value or prerequisite. */
import {fieldIsRelevant} from './field-ui.js';
import {browserFieldHint} from './browser-fields.js';
export function editorFields(model,revealed=new Set()){
  const visible=new Set(model.visible.map(p=>p.key));
  return model.all.filter(p=>!p.deprecated&&(visible.has(p.key)||revealed.has(p.key)));
}
export function describeCondition(condition,schema) {
  if(!condition)return '';
  if(condition.all||condition.any)return '('+(condition.all??condition.any).map(c=>describeCondition(c,schema)).join(condition.all?' and ':' or ')+')';
  const p=schema.properties.find(p=>p.key===condition.property),label=p?.label??condition.property;
  const display=v=>p?.choices?.find(c=>c.key===v)?.label??String(v);
  if(Object.hasOwn(condition,'equals'))return `${label} = ${display(condition.equals)}`;
  if(Object.hasOwn(condition,'includes'))return `${label} includes ${display(condition.includes)}`;
  if(Object.hasOwn(condition,'exists'))return `${label} ${condition.exists?'is set':'is unset'}`;
  const symbols={gt:'>',gte:'>=',lt:'<',lte:'<='};
  for(const [op,symbol]of Object.entries(symbols))if(Object.hasOwn(condition,op))return `${label} ${symbol} ${display(condition[op])}`;
  return 'its configured condition matches';
}
export function inactiveHint(spec,schema,values){
  if(fieldIsRelevant(spec,values))return '';
  const browserHint=browserFieldHint(spec.key,values);
  if(browserHint)return browserHint;
  const requirements=[];
  if(spec.ui?.content)requirements.push(`the block contains ${spec.ui.content.join(' or ')}`);
  if(spec.ui?.types)requirements.push(`the type is ${spec.ui.types.join(' or ')}`);
  if(spec.ui?.contentContainer)requirements.push('this type supports a child layout');
  if(spec.ui?.showWhen)requirements.push(describeCondition(spec.ui.showWhen,schema));
  return `Inactive for this selection. Used when ${requirements.join(' and ')}. Revealing this field does not change those settings.`;
}
export function additionalFields(model,schema,revealed=new Set()) {
  const shown=new Set(editorFields(model,revealed).map(p=>p.key));
  return model.all.filter(p=>!p.deprecated&&!shown.has(p.key)).map(p=>({property:p,active:fieldIsRelevant(p,model.values),hint:inactiveHint(p,schema,model.values)}));
}
