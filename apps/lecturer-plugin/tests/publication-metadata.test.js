import test from 'node:test';import assert from 'node:assert/strict';
import {resolveDateLabel,resolvedDateMode,isoDate} from '../src/publication-metadata.js';
import {LogseqGateway,decodePropertyValue} from '../src/api.js';
test('generation date comes from the supplied export timestamp and explicit timezone',()=>{
 assert.equal(resolveDateLabel({date_mode:'generation'},{generatedAt:'2026-10-21T23:30:00Z',timeZone:'Europe/Berlin'}),'2026-10-22');
 assert.equal(resolveDateLabel({date_mode:'generation'},{generatedAt:'2026-10-22T23:30:00Z',timeZone:'Europe/Berlin'}),'2026-10-23');
});
test('generation mode never freezes silently to today without an export timestamp',()=>assert.throws(()=>resolveDateLabel({date_mode:'generation'}),/explicit export timestamp/));
test('legacy date text wins when Date source is unset, including free-form semesters',()=>assert.equal(resolveDateLabel({date_label:'Winter semester 2026/27'}),'Winter semester 2026/27'));
test('fixed date and no-date mode do not depend on generation time',()=>{
 assert.equal(resolveDateLabel({date_mode:'fixed',publication_date:'2026-01-08'}),'2026-01-08');
 assert.equal(resolveDateLabel({date_mode:'none',date_label:'preserved'}),'');
});
test('calendar validation supports journal-day numbers and leap years but rejects impossible days',()=>{
 assert.equal(isoDate(20240229),'2024-02-29');for(const value of ['2026-02-29','2024-13-05','2024-04-31','nonsense'])assert.throws(()=>isoDate(value));
});
test('raw journal references decode to an ISO date not a localized title',()=>{
 assert.equal(decodePropertyValue({'db/id':80},{type:'date',cardinality:'one'},new Map(),new Map([[80,{'block/journal-day':20261022,'block/title':'22. Oktober 2026'}]])),'2026-10-22');
});
test('date picker writes a verified journal reference and never a date-shaped text node',async()=>{
 const calls=[],gateway=new LogseqGateway({Editor:{createJournalPage:async s=>{calls.push(s);return {id:80};},upsertBlockProperty:async(...args)=>calls.push(args)}});
 gateway.pull=async()=>({'db/id':80,'block/journal-day':20261022});gateway.block=async()=>({'plugin.property.logseq-lecturer/date':80});
 await gateway.setDateValue('node',{apiKey:'date',ident:'plugin.property.logseq-lecturer/date'},'2026-10-22');
 assert.equal(calls[0],'2026-10-22');assert.deepEqual(calls[1],['node','date',80,{reset:true,entityId:true}]);
});
test('a wrong host journal date is detected before the field is written',async()=>{
 let writes=0;const g=new LogseqGateway({Editor:{createJournalPage:async()=>({id:80}),upsertBlockProperty:async()=>writes++}});
 g.pull=async()=>({'block/journal-day':20261023});await assert.rejects(g.setDateValue('node',{apiKey:'date'},'2026-10-22'),/different calendar date/);assert.equal(writes,0);
});
