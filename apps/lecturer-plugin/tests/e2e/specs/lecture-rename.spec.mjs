import {test,expect} from '@playwright/test';
import {withHost} from '../runtime.mjs';
import {initializeGraph,call} from '../host.mjs';
import {LogseqGateway} from '../../../src/api.js';
import {entityId,entityTitle,entityUuid,resolveSchema} from '../../../src/model.js';
import definition from '../../../config/schema.js';

test('renaming the managed tag in Logseq keeps the existing page reference',async()=>{
  test.skip(process.env.LOGSEQ_E2E_PROFILE!=='lecture-rename','Use the isolated lecture-rename profile.');
  await withHost(async context=>{
    const {frame}=await initializeGraph(context);
    const editor = method=>(...args)=>call(frame,'Editor',method,...args);
    const gateway = new LogseqGateway({Editor:{getTag:editor('getTag'),updateBlock:editor('updateBlock')}});
    const {uuid,name}=(await resolveSchema(definition)).tags.find(t=>t.key==='publication');
    const tag=await gateway.tag(uuid) || await editor('createTag')('ll.Publication',{uuid});
    if(entityTitle(tag)!=='ll.Publication') await gateway.renameTag(tag,'ll.Publication');
    expect(entityTitle(await gateway.tag(uuid))).toBe('ll.Publication');
    const title='Publication history '+Date.now();
    const page=await editor('createPage')(title,{},{createFirstBlock:false,redirect:false});
    await editor('addBlockTag')(entityUuid(page),uuid);
    const tagged=()=>call(frame,'DB','datascriptQuery',
      `[:find ?title :where [?p :block/uuid #uuid "${entityUuid(page)}"] [?p :block/title ?title] [?p :block/tags ?t] [?t :block/uuid #uuid "${uuid}"]]`);
    expect(await tagged()).toEqual([[title]]);
    await gateway.renameTag(tag,'ll.'+name);
    const renamed=await gateway.tag(uuid);
    expect(entityId(renamed)).toBe(entityId(tag));
    expect(entityTitle(renamed)).toBe('ll.Lecture');
    expect(await tagged()).toEqual([[title]]);
  },{name:'lecture-rename'});
});
