import {test} from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import {readArtifactList} from '../src/artifact-list.js';
import {appComponentName} from '../src/app-component-display.js';
import {appIdSuggestions} from '../src/outline-fields.js';

const apps = definition.properties.find(property => property.key === 'apps');
const appKey = 'plugin.property.logseq-lecturer/apps';
const profileKey = 'plugin.property.logseq-lecturer/design_profile';

test('artifact list preserves order and distinguishes inherited, empty, and invalid values', () => {
  assert.deepEqual(readArtifactList(apps, '["z","a"]'), {kind:'local', ids:['z','a']});
  assert.deepEqual(readArtifactList(apps, '[]'), {kind:'local', ids:[]});
  assert.deepEqual(readArtifactList(apps, undefined), {kind:'inherit', ids:[]});
  for (const value of ['z,a','["a","a"]','["A"]','{}',['[]']]) {
    assert.equal(readArtifactList(apps, value).kind, 'invalid');
  }
});

test('suggestions follow the nearest Lecture, then its typed Design Profile', async () => {
  const tags = new Map([['publication',{id:1}], ['design-profile',{id:2}]]);
  const properties = new Map([['apps',{ident:appKey}], ['design_profile',{ident:profileKey}]]);
  const component = {id:10,parent:{id:11}};
  const slide = {id:11,parent:{id:12}};
  const publication = {id:12,tags:[{id:1}],[profileKey]:{id:13},parent:{id:14}};
  const profile = {id:13,tags:[{id:2}],[appKey]:{id:15}};
  const outer = {id:14,tags:[{id:1}],[appKey]:'["other-publication"]'};
  const value = {id:15,'logseq.property/value':'["llm-explainer","ann-demonstrator"]'};
  const graph = new Map([component,slide,publication,profile,outer,value].map(node=>[node.id,node]));
  const reads = {pull: async id=>graph.get(id), pullMany:async ids=>ids.map(id=>graph.get(id))};
  const suggestions = () => appIdSuggestions(component,definition,{tags,properties},reads,[]);
  assert.deepEqual(await suggestions(), ['llm-explainer','ann-demonstrator']);
  publication[appKey]='["local-app"]';
  assert.deepEqual(await suggestions(), ['local-app']);
  publication[appKey]='[]';
  assert.deepEqual(await suggestions(), []);
  publication[appKey]='invalid';
  assert.deepEqual(await suggestions(), []);
  delete publication[appKey];
  profile.tags=[];
  assert.deepEqual(await suggestions(), []);
  slide.parent={id:10};
  assert.deepEqual(await suggestions(), []);
});

test('component headings make names readable without changing identifiers', () => {
  assert.equal(appComponentName('slide-architecture'), 'Slide architecture');
  assert.equal(appComponentName('SpamAdvancedPhase'), 'Spam advanced phase');
  assert.equal(appComponentName('LLMArchitecture'), 'LLM architecture');
  assert.equal(appComponentName(), '');
});
