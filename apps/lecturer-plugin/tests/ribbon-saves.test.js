import assert from 'node:assert/strict';
import test from 'node:test';
import {RibbonSaves} from '../src/ribbon-saves.js';

test('Ribbon saves acknowledge one revision and pass verified state to its successor', async () => {
  const saves = new RibbonSaves();
  const first = {input:'first', lineage:{}};
  const drafts = new Map([['caption', first]]);
  const writes = [];
  const {promise, resolve} = Promise.withResolvers();
  const writeFirst = async () => {
    writes.push(first.input);
    await promise;
    return first.input;
  };
  const original = saves.requestSave(drafts, 'caption', first, writeFirst, () => {});
  assert.equal(saves.requestSave(drafts, 'caption', first, writeFirst, () => {}), original);
  const second = {...first, input:'second'};
  drafts.set('caption', second);
  const following = saves.requestSave(drafts, 'caption', second, async verified => {
    assert.equal(verified, 'first');
    writes.push(second.input);
  }, () => {});
  resolve();
  await original;
  assert.equal(drafts.get('caption'), second);
  await following;
  assert.equal(drafts.size, 0);
  assert.deepEqual(writes, ['first', 'second']);
});

test('Uncertain saves preserve drafts and suppress automatic successors', async () => {
  const saves = new RibbonSaves();
  const draft = {lineage:{}};
  const drafts = new Map([['caption', draft]]);
  const original = saves.requestSave(drafts, 'caption', draft, async () => {
    throw new Error('transport');
  }, () => {});
  const newer = {...draft};
  drafts.set('caption', newer);
  const following = saves.requestSave(drafts, 'caption', newer, assert.fail, assert.fail, true);
  await assert.rejects(original, /transport/);
  assert.equal(await following, false);
  assert.equal(drafts.get('caption'), newer);
});

test('Discard and graph changes prevent queued writes', async () => {
  const saves = new RibbonSaves();
  const draft = {};
  const drafts = new Map([['caption', draft]]);
  const discarded = saves.requestSave(drafts, 'caption', draft, assert.fail, assert.fail);
  drafts.clear();
  assert.equal(await discarded, false);
  drafts.set('caption', draft);
  const stale = saves.requestSave(drafts, 'caption', draft, assert.fail, assert.fail);
  saves.invalidate();
  await assert.rejects(stale, /Graph changed/);
  assert.equal(drafts.get('caption'), draft);
});

test('Tab to an explicit Save button submits the text draft; a pointer click delegates to Save', async () => {
  const {saveTextOnLeave} = await import('../src/ribbon-text-input.js');
  const documentListeners = new Map();
  const inputListeners = new Map();
  const button = {closest:selector=>selector==='[data-ll-explicit-commit]'?button:null};
  const editor = {contains:target=>target===button};
  const input = {
    type:'text',
    isConnected:true,
    ownerDocument:{
      addEventListener:(type,listener)=>documentListeners.set(type,listener)
    },
    addEventListener:(type,listener)=>inputListeners.set(type,listener),
    closest:()=>editor
  };
  input.ownerDocument.activeElement = input;
  let saves = 0;
  saveTextOnLeave(input, () => { saves++; }, () => true);
  documentListeners.get('keydown')({type:'keydown', key:'Tab', isTrusted:true});
  inputListeners.get('blur')({relatedTarget:button});
  assert.equal(saves, 1);
  documentListeners.get('pointerdown')({type:'pointerdown', target:button, isTrusted:true});
  inputListeners.get('blur')({relatedTarget:button});
  assert.equal(saves, 1);
});
