/** Compare SDK edit latency and host frame gaps without a desktop listener. */
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {withHost} from './runtime.mjs';
import {initializeGraph, readyHost, call} from './host.mjs';
import {ensureLayoutSchema} from './schema-fixture.mjs';
import {entityUuid, resolveSchema} from '../../src/model.js';
import definition from '../../config/schema.js';

if (!process.env.LOGSEQ_E2E_PROFILE) throw Error('Specify an isolated LOGSEQ_E2E_PROFILE');

await withHost(async context => {
  await context.app.context().route('http://127.0.0.1:12316/**', route => route.fulfill({status:204}));
  let {frame, host} = await initializeGraph(context);
  console.log('Logseq', host.version);
  const sdk = (method, ...args) => call(frame, 'Editor', method, ...args);
  const settings = (inlineControls, enableStyles, nativeAuthoring) =>
    frame.evaluate(opts => window.logseq.updateSettings(opts), {inlineControls, enableStyles, nativeAuthoring});
  const schema = await resolveSchema(definition);
  const tag = key => schema.tags.find(t => t.key === key).uuid;
  await settings(false, false, false);
  await ensureLayoutSchema(frame, schema);
  const page = entityUuid(await sdk('createPage', 'Editor comparison '+Date.now(), {},
    {createFirstBlock:false, redirect:false}));
  const insert = async (parent, text) =>
    entityUuid(await sdk('insertBlock', parent, text, {sibling:false, end:true}));
  await sdk('addBlockTag', page, tag('publication'));
  for (let i=0; i<10; i++) {
    const slide = await insert(page, 'Slide '+i);
    await sdk('addBlockTag', slide, tag('slide'));
    for (let j=0; j<4; j++) await insert(slide, 'Example '+j);
  }
  await context.page.reload({waitUntil:'domcontentloaded'});
  frame = (await readyHost(context)).frame;
  await call(frame, 'App', 'pushState', 'page', {name:page});
  await frame.evaluate(() => window.logseq.hideMainUI());
  await sleep(2200);
  await context.page.evaluate(() => {
    let last = performance.now();
    window.editorStats = {frames:[], long:[]};
    new PerformanceObserver(events => {
      for (const entry of events.getEntries()) window.editorStats.long.push(Math.round(entry.duration));
    }).observe({type:'longtask'});
    function tick() {
      const now = performance.now();
      window.editorStats.frames.push(Math.round(now-last));
      last = now;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });

  // Repeat both endpoints to expose drift as the graph grows.
  const off = [false,false,false], on = [true,true,true];
  for (const options of [off, on, [true,false,false], [false,true,false], on, off]) {
    await settings(...options);
    await sleep(3500);
    const empty = await insert(page, '');
    await sleep(1800);
    const initial = await context.page.evaluate(() => {
      window.editorStats = {frames:[], long:[]};
      return document.querySelectorAll('.ll-outline-controls').length;
    });
    const timings = {};
    async function measure(key, action) {
      const start = Date.now();
      const result = await action();
      timings[key] = Date.now()-start;
      return result;
    }
    await measure('tag', () => sdk('addBlockTag', empty, tag('slide')));
    await sleep(230);
    const child = await measure('child', () => insert(empty, 'Child'));
    await sleep(230);
    await measure('nested', () => insert(child, 'Nested paragraph'));
    await sleep(230);
    await measure('edit', () => sdk('updateBlock', child, 'Child edited'));
    await sleep(3500);
    const observation = await context.page.evaluate(() => {
      const {frames, long} = window.editorStats;
      return {controls: document.querySelectorAll('.ll-outline-controls').length,
        frames:frames.length, maxFrame:Math.max(...frames), longTasks:long.length};
    });
    const [inlineControls, enableStyles, nativeAuthoring] = options;
    console.log(JSON.stringify({inlineControls, enableStyles, nativeAuthoring, initial, timings, ...observation}));
    assert.ok(observation.frames > 0);
    assert.equal(observation.controls, inlineControls ? initial+1 : 0);
  }
}, {name:'notice-editor-lag', server:true});
