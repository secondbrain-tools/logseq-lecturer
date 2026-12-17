import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import {resolveSchema,entityId,entityIdent,entityUuid} from '../src/model.js';
import {SchemaInstaller} from '../src/installer.js';
import {LogseqGateway} from '../src/api.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';
const schema=await resolveSchema(definition);
test('bulk inventory preserves complete definitions, custom labels and user-added choices without per-field calls',async()=>{
 const g=new MemoryGateway(),installer=new SchemaInstaller(g,schema,new MemoryStore());await installer.install('ll.');
 const before=await installer.inventory(),prop=before.properties.get('slide_layout');
 g.get(prop)['block/title']='My layout';const extra=g.insert({'block/title':'My choice','block/closed-value-property':[entityId(prop)]});
 const calls=[];for(const name of ['schemaDefinitions','choicesForProperties']){const original=g[name].bind(g);g[name]=async(...args)=>{calls.push(name);return original(...args);};}
 for(const name of ['tag','property','pull','choices'])g[name]=async()=>{throw new Error('Unexpected per-entity read '+name);};
 const writes=g.writes.length,result=await installer.inventory();
 assert.equal(result.tags.size,installer.schema.tags.length);assert.equal(result.properties.size,installer.schema.properties.length);
 assert.equal(result.properties.get('slide_layout')['block/title'],'My layout');assert.ok(result.choices.has(entityUuid(extra)));
 assert.deepEqual(result.tags.get('slide'),before.tags.get('slide'));assert.deepEqual(calls,['schemaDefinitions','choicesForProperties']);assert.equal(g.writes.length,writes);
});
test('graph change during bulk reads rejects the entire inventory',async()=>{
 const g=new MemoryGateway(),installer=new SchemaInstaller(g,schema,new MemoryStore());
 const original=g.schemaDefinitions.bind(g);g.schemaDefinitions=async(...args)=>{const r=await original(...args);g.token='changed';return r;};
 await assert.rejects(installer.inventory(),/Graph changed/);
});
test('an epoch change rejects a snapshot even if the graph token is reused',async()=>{
 const g=new MemoryGateway(),installer=new SchemaInstaller(g,schema,new MemoryStore());
 g.schemaDefinitions=async()=>{installer.graphChanged();return {tags:[],properties:[]};};await assert.rejects(installer.inventory(),/Graph changed/);
});
test('bulk transport uses validated EDN inputs and retains native type joins for tags',async()=>{
 const calls=[],g=new LogseqGateway({DB:{datascriptQuery:async(...args)=>{calls.push(args);return [];}}});
 await g.schemaDefinitions(schema.tags.map(t=>t.uuid),schema.properties.map(p=>p.apiKey));await g.choicesForProperties([12,34]);
 assert.equal(calls.length,3);assert.match(calls[0][0],/:logseq.class\/Tag/);assert.match(calls[1][1],/:plugin.property.logseq-lecturer\/logseq_lecturer_/);assert.equal(calls[2][1],'[12 34]');
 await assert.rejects(g.schemaDefinitions(['bad'],[]),/UUID/);await assert.rejects(g.schemaDefinitions([],['unsafe] injection']),/ident/);
 await assert.rejects(g.choicesForProperties(['12] bad']),/entity ID/);
});
