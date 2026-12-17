import {validateAuthoringValue} from './authoring-contract.js';
export function availablePresets(schema,model) {
  const type=model.values.block_type??(model.types.includes('slide')?'slide':'');
  return (schema.presets??[]).filter(p=>p.types.includes(type)&&Object.keys(p.values).every(key=>model.keys.includes(key)));
}
export function preparePreset(schema,model,key) {
  const preset=availablePresets(schema,model).find(p=>p.key===key);
  if(!preset)throw new Error('This preset is not available for the current type.');
  return Object.entries(preset.values).map(([key,input])=>{
    const spec=schema.properties.find(p=>p.key===key);
    if(!spec||spec.choices&&!spec.choices.some(c=>c.key===input))throw new Error(`Invalid preset setting: ${key}`);
    validateAuthoringValue(spec,input);return {key,input,previous:model.values[key],label:spec.label,
      display:spec.choices?.find(c=>c.key===input)?.label??String(input)};
  });
}
