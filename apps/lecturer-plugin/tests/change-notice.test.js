import test from 'node:test';
import {createHmac} from 'node:crypto';
import {pairedEdit} from '../src/paired-edit.js';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {changeNotice} from '../src/change-notice.js';

test('coalesce SDK events, omit private data and recover after an absent desktop', async () => {
  const calls = [];
  const notice = changeNotice(async (...args) => { calls.push(args); throw Error('offline'); });
  for (let i=0; i<10; i++) notice.notify({blocks:[{title:'private'}]});
  await delay(50);
  assert.equal(calls.length, 1);
  const [url, options] = calls[0];
  const endpoint = new URL(url);
  assert.equal(endpoint.origin + endpoint.pathname, 'http://127.0.0.1:12316/lecturer/v1/changed');
  assert.match(endpoint.search, /^\?stream=[a-f0-9]{24}&first=1&last=10$/);
  assert.equal(options.method, 'POST');
  assert.equal(options.body, undefined);
  assert.equal(options.credentials, 'omit');
  assert.equal(options.redirect, 'error');
  assert.equal(options.referrerPolicy, 'no-referrer');
  notice.notify();
  await delay(50);
  assert.equal(calls.length, 1);
  await delay(550);
  assert.equal(calls.length, 2);
  assert.equal(calls[1][0], url.replace('first=1&last=10', 'first=11&last=11'));
  notice.notify();
  notice.dispose();
  await delay(50);
  assert.equal(calls.length, 2);
});

test('hints merge changed blocks and datoms without exposing native identities', async () => {
  const calls = [];
  const notice = changeNotice(async url => calls.push(new URL(url)));
  notice.notify({blocks:[{id:1234567, title:'private', uuid:'private-uuid'}]});
  notice.notify({txData:[[1234568,'title','secret'], {e:1234569}]});
  await delay(65);
  assert.equal(calls.length, 1);
  const params = calls[0].searchParams;
  const salt = parseInt(params.get('stream').slice(0, 8),16);
  const groups = [1234567,1234568,1234569].map(id =>
    (Math.imul(id ^ salt,0x9e3779b1) >>> 24).toString(16).padStart(2,'0'));
  assert.equal(params.get('groups'), [...new Set(groups)].sort().join(''));
  assert.equal(params.get('last'), '2');
  assert.doesNotMatch(calls[0].href, /private|secret/);
  notice.notify({blocks:[{id:1234567}]});
  notice.notify({blocks:[{}]});
  await delay(65);
  assert.equal(calls[1].searchParams.has('groups'), false);
  notice.dispose();
});

test('dispatch the first batch before timers and suppress a disposed microtask', async () => {
  const calls = [];
  const notice = changeNotice(async url => calls.push(new URL(url)));
  notice.notify({blocks:[1]});
  notice.notify({blocks:[2]});
  assert.equal(calls.length, 0);
  await Promise.resolve();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].searchParams.get('last'), '2');
  notice.dispose();
  const stopped = changeNotice(async url => calls.push(url));
  stopped.notify();
  stopped.dispose();
  await Promise.resolve();
  assert.equal(calls.length, 1);
});

const graph = '11111111-1111-1111-1111-111111111111';
const block = {id:2,uuid:'22222222-2222-2222-2222-222222222222',parent:{id:1,title:'private parent'},
  page:{id:1},title:'Sample',rawTitle:'Sample',classPropertyIdents:[],refsCount:0,order:'a0',updatedAt:123};
const event = {blocks:[block]};

function peer({ids=[1,2],badProof=false,marker=graph,secret='a'.repeat(64),onRead}={}) {
  const reads = [], posts = [];
  const sign = text=>createHmac('sha256','a'.repeat(64)).update(text).digest('hex');
  const sdk = {FileStorage:{getItem:async()=>secret},DB:{datascriptQuery:async q=>{
    reads.push(q);
    const rows = [[{':kv/value':reads.length===1 ? graph : marker}]];
    if (q.includes('#uuid')) rows.push([{id:2,uuid:block.uuid,parent:{id:1},page:{id:1},tags:[{id:7}]}]);
    onRead?.();
    return rows;
  }}};
  const pair = pairedEdit(sdk, async (url,options)=>{
    if (options.body) {
      const [mac,body] = options.body.split('\n');
      assert.equal(mac,sign('edit:'+body));
      assert.equal(options.redirect,'error');
      posts.push(JSON.parse(body));
      return {status:204};
    }
    const nonce = new URL(url).searchParams.get('nonce'), ticket = 'e'.repeat(32);
    const prefix = nonce+':'+ticket+':'+graph;
    const tokens = [...ids.map(id=>sign('block:'+prefix+':'+id)),sign('schema:'+prefix+':7')];
    const proof = sign('offer:'+prefix+':'+tokens.join(','));
    return {status:200,json:async()=>({name:'preview-'+'b'.repeat(32),ticket,ids:tokens,proof:badProof?'':proof})};
  });
  return {pair,reads,posts};
}

test('paired text strips expanded relationships and shares one graph lookup',async()=>{
  const {pair,reads,posts} = peer();
  assert.ok(await pair.deliver(event,'hint'));
  assert.ok(await pair.deliver(event,'next'));
  assert.equal(reads.length,1);
  assert.equal(posts[0].text.parent,1);
  assert.equal(posts[0].text.title,'Sample');
  assert.doesNotMatch(JSON.stringify(posts),/private parent/);
  pair.reset();
  assert.ok(await pair.deliver(event,'other'));
  assert.equal(reads.length,2);
});

test('reject a wrong listener, profile, selection, graph or expired observation',async()=>{
  for (const options of [{badProof:true},{secret:'b'.repeat(64)},{ids:[99]},{marker:'different'}]) {
    const {pair,posts} = peer(options);
    assert.equal(await pair.deliver({blocks:[{...block,tags:[7]}]},'hint'),false);
    assert.deepEqual(posts,[]);
  }
  const {pair,posts} = peer({onRead:()=>pair.reset()});
  assert.equal(await pair.deliver(event,'hint'),false);
  assert.deepEqual(posts,[]);
});

test('read changed properties and inserted rows, signal schema changes without sending their content',async()=>{
  const {pair,posts,reads} = peer({ids:[1]});
  assert.ok(await pair.deliver({blocks:[block,{id:1}]},'hint'));
  assert.deepEqual(posts[0].row.tags,[{id:7}]);
  assert.equal(reads.length,2);
  assert.ok(await pair.deliver({blocks:[{id:7,title:'private definition'},block,{id:3}]},'next'));
  assert.equal(posts[1].schema,true);
  assert.doesNotMatch(JSON.stringify(posts[1]),/private definition/);
  assert.equal(await pair.deliver({...event,deletedBlockUuids:[block.uuid]},'other'),false);
});
