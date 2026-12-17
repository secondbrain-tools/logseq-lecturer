import {validateAuthoringValue} from './authoring-contract.js';

export function readArtifactList(spec, value) {
  if (value == null || value === '') return {kind:'inherit', ids:[]};
  if (typeof value !== 'string') return {kind:'invalid', ids:[]};
  try {
    validateAuthoringValue(spec, value);
    return {kind:'local', ids:JSON.parse(value)};
  } catch {
    return {kind:'invalid', ids:[]};
  }
}
