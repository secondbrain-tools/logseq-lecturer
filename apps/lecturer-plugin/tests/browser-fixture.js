/** TEST ONLY. Playwright substitutes this module for the official SDK on a local page. */
import { MemoryGateway } from './mock-gateway.js';
import { entityId, entityUuid, attr } from '../src/model.js';
const options = window.__fixtureOptions || {};
const TAG_PROPERTIES = 'logseq.property.class/properties';
const ORIGIN = 'logseq.property/created-from-property';
const builtinOrigin = { 'db/id':93, 'block/uuid':'20000000-0000-4000-8000-000000000093', 'db/ident':ORIGIN, 'logseq.property/type':'entity', 'db/cardinality':'db.cardinality/one' };
const builtinTagProperties = { 'db/id':92, 'block/uuid':'20000000-0000-4000-8000-000000000092', 'block/title':'Tag Properties', 'db/ident':TAG_PROPERTIES, 'logseq.property/type':'property', 'db/cardinality':'db.cardinality/many' };
const memory = new MemoryGateway();
if (options.initialEntities) {
  memory.entities = new Map(options.initialEntities.map(e => [entityId(e), e]));
  memory.counter = Math.max(100, ...memory.entities.keys()) + 1;
}
const current = options.currentId ? memory.entities.get(options.currentId) : memory.insert({'block/title':'Test authoring block'});
const hooks = {db:[],graph:[],settings:[]};
const settings = options.settings || {};
const registrations = { commands: new Map(), schemas: [], toolbar: [], menu: [] };
const stats = { queries:0, graphReads:0, tagReads:0, propertyReads:0, selectedReads:0, visible:false, tagFieldCalls:[], compatibilityWrites:0, provenanceWrites:0, choiceCalls:0 };
const graphRead = async () => { stats.graphReads++; if (options.hangGraph) return new Promise(()=>{}); if (options.failGraph) throw new Error('Simulated graph API failure'); return {name:'Mock DB',url:memory.token}; };
let style = '';
const changed = async fn => {
  const before=new Map([...memory.entities].map(([id,e])=>[id,structuredClone(e)]));
  const result=await fn(),txData=[];
  for(const [id,e] of memory.entities) for(const key of new Set([...Object.keys(before.get(id)??{}),...Object.keys(e)])) {
    const prev=before.get(id)?.[key],next=e[key];if(JSON.stringify(prev)===JSON.stringify(next))continue;
    const oldValues=Array.isArray(prev)?prev:prev===undefined?[]:[prev],newValues=Array.isArray(next)?next:next===undefined?[]:[next];
    for(const v of oldValues)if(!newValues.includes(v))txData.push([id,key,v,1,false]);
    for(const v of newValues)if(!oldValues.includes(v))txData.push([id,key,v,1,true]);
  }
  const changedBlocks=[...memory.entities.values()].filter(e=>txData.some(d=>d[0]===e['db/id']));
  const blocks=options.snapshotEvents?changedBlocks.map(e=>({id:e['db/id'],uuid:e['block/uuid']})):changedBlocks;
  for(const f of hooks.db)f({txData:options.snapshotEvents?[]:txData,blocks});return result;
};
const listInput = s => (s?.match(/\d+/g) ?? []).map(Number);
const query = async (q,...args) => {
  // Strict regression contract, NOT a Datalog interpreter. The previous fixture
  // ignored :in, so it could never catch the real missing-database-input bug.
  stats.queries++;
  // Runtime switches let Setup smokes simulate slow or expired host queries.
  if (window.__fixture?.hangQueries) return new Promise(()=>{});
  if (window.__fixture?.expireQueries) throw new Error('DB.datascriptQuery did not answer within 30000 ms');
  if (q.includes('[(identity ') && !/:in\s+\$/.test(q)) throw new Error('Extra inputs passed, expected: [], got: 1');
  if (options.failQueries && q.includes('[(identity ')) throw new Error('Simulated host query failure');
  if (q === '[:find ?value :in $ :where [(identity 1) ?value]]') return [[1]];
  if (q.includes(':in $ [?uuid ...]')) return (await Promise.all([...args[0].matchAll(/#uuid "([^"]+)"/g)].map(m=>memory.byUuid(m[1])))).filter(n=>n&&(!q.includes(':logseq.class/Tag')||n.kind==='tag')).map(n=>[n]);
  if (q.includes(':in $ [?ident ...]')) {const ids=new Set((args[0].match(/:[^\s\[\]]+/g)??[]).map(s=>s.slice(1)));return [...memory.entities.values()].filter(e=>e.kind==='property'&&ids.has(e['db/ident'])).map(e=>[structuredClone(e)]);}
  if(q.includes(':in $ [?property ...]'))return (await memory.choicesForProperties(listInput(args[0]))).map(e=>[e]);
  if (q.includes(':block/uuid #uuid')) { const uuid=q.match(/#uuid "([^"]+)"/)[1]; const n=await memory.byUuid(uuid); if (q.includes('[?type :db/ident :logseq.class/Tag]') && n?.kind !== 'tag') return []; if (q.includes('[?type :db/ident :logseq.class/Property]') && n?.kind !== 'property') return []; return n?[[n]]:[]; }
  if (q.includes('[(identity ')) { const id=Number(q.match(/identity (\d+)/)[1]); const n=id===92?builtinTagProperties:id===93?builtinOrigin:await memory.pull(id);return n?[[n]]:[]; }
  if (q.includes(':block/closed-value-property')) { const id=Number(q.match(/closed-value-property (\d+)/)[1]); return (await memory.choices({id})).map(x=>[x]); }
  if (q.includes(':logseq.property.class/extends')) return memory.parentEdges();
  if (q.includes('[:find (pull ?e [*]) :in $ [?a ...]')) { const idents=(args[0].match(/:[^\s\[\]]+/g)??[]).map(s=>s.slice(1)); return [...memory.entities.values()].filter(e=>idents.some(k=>e[k]!=null)).map(e=>[structuredClone(e)]); }
  if (q.includes(':block/tags ?tag')) return (await memory.taggedNodes(listInput(args[0]))).map(x=>[x]);
  if (q.includes(':in $ [?e ...]')) return (await memory.pullMany(listInput(args[0]))).map(x=>[x]);
  const usage=await memory.usage([...memory.entities.values()].filter(e=>['tag','property','choice'].includes(e.kind)),[...memory.entities.values()].filter(e=>e.kind==='property'));
  if (q.includes(':find ?e ?a ?v')) return q.includes('[?a ...]')?usage.values:usage.incoming;
  if (q.includes(':find ?c ?p')) return usage.children;
  throw new Error('Unsupported test fixture query: '+q);
};
const get = uuid => memory.byUuid(typeof uuid==='string'?uuid:entityUuid(uuid));
window.logseq = {
  settings, ready:fn=>{fn(); return Promise.resolve();}, updateSettings:patch=>{Object.assign(settings,patch);for(const f of hooks.settings)f(settings);},
  useSettingsSchema:s=>{registrations.schemas.push(s);}, setMainUIInlineStyle:()=>{}, provideModel:model=>{window.__models=model;},
  showMainUI:()=>{stats.visible=true;}, hideMainUI:()=>{stats.visible=false;}, beforeunload:fn=>{window.__unload=fn;},
  provideStyle:s=>{style=s.style;}, onSettingsChanged:f=>{hooks.settings.push(f);return()=>{};},
  App:{checkCurrentIsDbGraph:async()=>true,getCurrentGraph:graphRead,registerUIItem:(type,item)=>{registrations.toolbar.push(item);},registerCommandPalette:(meta,fn)=>{registrations.commands.set(meta.key,fn);return()=>registrations.commands.delete(meta.key);},registerPageMenuItem:(label,fn)=>{registrations.menu.push({label,fn});},onCurrentGraphChanged:f=>{hooks.graph.push(f);return()=>{};},onRouteChanged:()=>()=>{}},
  DB:{datascriptQuery:query,onChanged:f=>{hooks.db.push(f);return()=>{};}},
  Editor:{
    getAllProperties:()=>memory.allProperties(),
    getAllTags:()=>{stats.tagReads++;return memory.allTags();},getTag:uuid=>{stats.tagReads++;return memory.tag(uuid);},getProperty:key=>{stats.propertyReads++;return key===TAG_PROPERTIES?Promise.resolve(builtinTagProperties):key===ORIGIN?Promise.resolve(builtinOrigin):memory.property(key);},
    createJournalPage:async(input)=>{const day=Number(input.replaceAll('-',''));return [...memory.entities.values()].find(e=>e['block/journal-day']===day)??memory.insert({'block/title':input,'block/journal-day':day});},
    getSelectedBlocks:async()=>{stats.selectedReads++; if(options.hangSelection)return new Promise(()=>{});return[current];},getCurrentBlock:async()=>current,getCurrentPage:async()=>current,
    createTag:(name,{uuid})=>changed(()=>memory.createTag(name,uuid)),
    upsertProperty:(key,schema,opts)=>changed(()=>{if(options.failProperty)throw new Error('Simulated native property failure');return memory.createProperty({apiKey:key,...schema,label:options.ignorePropertyName?key:opts.name});}),
    insertBlock:async(uuid,title,opts)=>changed(async()=>memory.createChoice(await get(uuid),{label:title,uuid:opts.customUUID})),
    addPropertyValueChoices:async(uuid,choices)=>changed(async()=>{stats.choiceCalls++;if(options.failChoiceRegistration)throw new Error('Simulated native choice failure');if(options.dropChoiceRegistration)return;return memory.registerChoices(await get(uuid),await Promise.all(choices.map(get)));}),
    setPropertyNodeTags:async(uuid,ids)=>changed(async()=>memory.restrictNodeTags(await get(uuid),ids.map(id=>({id})))),
    updateBlock:async(uuid,title)=>changed(async()=>memory.renameTag(await get(uuid),title)),
    addTagExtends:async(t,p)=>changed(async()=>memory.addParent(await get(t),await get(p))),
    removeTagExtends:async(t,p)=>changed(async()=>memory.removeParent(await get(t),await get(p))),
    addTagProperty:async(t,p)=>changed(async()=>{stats.tagFieldCalls.push(['add',t,p]);if(options.rejectTagProperty)throw new Error('Not a valid tag');return options.dropTagProperty ? null : memory.addTagProperty(await get(t),await get(p));}),
    removeTagProperty:async(t,p)=>changed(async()=>{stats.tagFieldCalls.push(['remove',t,p]);if(options.rejectTagProperty)throw new Error('Not a valid tag');return memory.removeTagProperty(await get(t),await get(p));}),
    addBlockTag:async(uuid,tag)=>changed(async()=>{memory.addRef(await get(uuid),'block/tags',await get(tag));}),
    removeBlockTag:async(uuid,tag)=>changed(async()=>{memory.removeRef(await get(uuid),'block/tags',await get(tag));}),
    upsertBlockProperty:async(uuid,key,value,opts)=>changed(async()=>{window.__lastValueWrite={uuid,key,value,opts}; if(key==='logseq.property/default-value'){memory.get(await get(uuid))[key]=value;memory.written('set-definition-ref');return;} if(key==='logseq.property/hide-empty-value'){const target=memory.get(await get(uuid));target[key]=value;memory.written('hide-empty');return;} if(key===ORIGIN){stats.provenanceWrites++;if(options.failProvenance)throw new Error('Permission denied on choice provenance');if(options.dropProvenance)return;const target=memory.get(await get(uuid));target[ORIGIN]=value;memory.written('prepare-choice');return;} if(key===TAG_PROPERTIES){stats.compatibilityWrites++;if(options.dropBuiltinTagProperty)return;const target=memory.get(await get(uuid));const incoming=Array.isArray(value)?value:[value];target[TAG_PROPERTIES]=opts.reset?[...incoming]:[...new Set([...(target[TAG_PROPERTIES]||[]),...incoming])];memory.written('compatibility-field');return;}const p=await memory.property(key);memory.get(await get(uuid))[p['db/ident']]=value;}),
    removeBlockProperty:async(uuid,key)=>changed(async()=>{if(key==='logseq.property/default-value'){delete memory.get(await get(uuid))[key];memory.written('clear-definition-ref');return;}if(key===TAG_PROPERTIES){delete memory.get(await get(uuid))[TAG_PROPERTIES];memory.written('compatibility-clear-fields');return;}const p=await memory.property(key);delete memory.get(await get(uuid))[p['db/ident']];}),
    removeBlock:async(uuid)=>changed(async()=>memory.removeChoice(await get(uuid))),
    removeProperty:async(key)=>changed(async()=>memory.removeProperty(await memory.property(key))),
    deletePage:async(uuid)=>changed(async()=>memory.removeTag(await get(uuid))),
    openInRightSidebar:async()=>{},registerBlockContextMenuItem:()=>()=>{},registerSlashCommand:()=>()=>{}
  }
};
window.__fixture={memory,current,registrations,stats,get style(){return style;}};
