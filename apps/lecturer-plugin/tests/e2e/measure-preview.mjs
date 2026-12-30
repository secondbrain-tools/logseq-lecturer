/** Isolated Logseq edit to visible Chromium slide and optional Typst PDF. */
import { chromium, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { withHost, outputRoot, writeJson } from './runtime.mjs';
import { initializeGraph, call, readyHost } from './host.mjs';
import { ensureLayoutSchema, ensureRibbonSchema } from './schema-fixture.mjs';
import definition from '../../config/schema.js';
import { resolveSchema, entityUuid, entityId } from '../../src/model.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const python = process.env.LECTURER_CONTEXT_PYTHON;
const site = process.env.LECTURER_CONTEXT_INSTALLED;
if (!site || !python || !process.env.LOGSEQ_E2E_PROFILE) throw Error('Specify an isolated profile, installed site and Python');
const samples = [];
const baseline = process.env.LECTURER_BASELINE_INSTALLED;
if (baseline && path.resolve(baseline)===path.resolve(site)) throw Error('Use distinct wheel directories');
const profileReads = process.argv.includes('--profile-reads');
const notices = process.argv.includes('--notices');
const grouped = process.argv.includes('--notice-batch');
const indent = process.argv.includes('--notice-indent');
const outline = indent || grouped || process.argv.includes('--notice-outline');
if (outline && !notices) throw Error('--notice-outline requires --notices');
const defaultPoll = process.argv.includes('--default-poll');
if (defaultPoll && !notices) throw Error('--default-poll requires --notices');
const profileEvents = process.argv.includes('--profile-events');
const compareHttp = process.argv.includes('--compare-http');
const renderSlides = process.argv.includes('--profile-render') ? (process.argv.includes('--large') ? 30 : 2) : 0;
if ([notices,profileReads,profileEvents,renderSlides,compareHttp].filter(Boolean).length>1)
  throw Error('Run the read, event, renderer and transport profiles separately');
const htmlOnly = profileReads || profileEvents || renderSlides > 0 || compareHttp || process.argv.includes('--html-only');
const smoke = process.argv.includes('--smoke');
const httpOrder = ['installed','fresh','reuse','reuse','fresh','installed'];
const profileSlides = process.argv.includes('--profile-slides');
if (notices && (baseline || htmlOnly)) throw Error('Notice timings use one installed wheel and both outputs');
if (htmlOnly && baseline) throw Error('HTML-only timings use one installed wheel');
if (profileSlides && baseline && smoke) throw Error('Slide comparisons require full batches');
if (process.argv.includes('--large') && !renderSlides) throw Error('--large requires --profile-render');

function workload() {
  const suffix = smoke ? '-smoke' : '';
  if (indent) return {name:'preview-notice-indent', count:0};
  if (grouped) return {name:'preview-notice-batch', count:0};
  if (outline) return {name:'preview-notice-outline', count:0};
  if (notices) return {name:'preview-notices'+(defaultPoll ? '-default' : '')+suffix, count:smoke ? 1 : 10};
  if (profileReads) return {name:'preview-reads'+suffix, count:smoke ? 1 : 20};
  if (profileEvents) return {name:'preview-events'+suffix, count:smoke ? 1 : 20};
  if (compareHttp) return {name:'preview-http'+suffix, count:httpOrder.length*(smoke ? 1 : 10)};
  if (htmlOnly) {
    const mode = renderSlides ? 'render-'+renderSlides : 'html';
    return {name:'preview-'+mode+suffix, count:smoke ? 1 : 20};
  }
  if (profileSlides) return {name:baseline ? 'preview-slide-comparison' : 'preview-slides'+suffix, count:smoke ? 1 : 10};
  if (smoke) return {name:'preview-smoke', count:1};
  return {name:baseline ? 'preview-comparison' : 'preview-workload', count:10};
}

const {name,count} = workload();

await withHost(async context => {
  const { page, config } = context;
  // Keep the installed test listener separate from a running desktop session.
  const noticePort = 22316;
  let batchGate;
  if (notices) await context.app.context().route('http://127.0.0.1:12316/**', async route => {
    const url = route.request().url();
    if (batchGate && url.includes('/v2/offer')) {
      // Hold the first offer so that Logseq's next four events arrive
      // together, then exercise the normal fallback to grouped hints.
      await batchGate;
      return route.fulfill({status:204});
    }
    return route.continue({url:url.replace(':12316/', ':' + noticePort + '/')});
  });
  else await context.app.context().route('http://127.0.0.1:12316/**', route => route.fulfill({status:204}));
  const initial = await initializeGraph(context);
  const schema = await resolveSchema(definition);
  if (htmlOnly) await ensureRibbonSchema(initial.frame, schema);
  else await ensureLayoutSchema(initial.frame, schema);
  await page.reload({waitUntil:'domcontentloaded'});
  const { frame, nativeGraphUuid, host, build } = await readyHost(context);
  if (initial.nativeGraphUuid !== nativeGraphUuid) throw Error('Graph changed');
  const edit = (method,...args) => call(frame,'Editor',method,...args);
  const workspace = await edit('createPage','Preview timings ' + Date.now(),{}, {createFirstBlock:false,redirect:false});
  async function insert(parent,title,kind) {
    const row = await edit('insertBlock',entityUuid(parent),title,{sibling:false,end:true});
    const id = entityUuid(row);
    if (kind) await edit('addBlockTag',id,schema.tags.find(t=>t.key===kind).uuid);
    return row;
  }
  const lecture = await insert(workspace,'Preview timing','publication');
  if (htmlOnly) {
    const outputs = schema.properties.find(p=>p.key==='outputs');
    const choice = outputs.choices.find(c=>c.key==='presentation');
    const id = entityId(await edit('getBlock',choice.uuid));
    await edit('upsertBlockProperty',entityUuid(lecture),outputs.apiKey,[id],{entityId:true});
  }
  const slide = await insert(lecture,'Edit example','slide');
  const block = entityUuid(await insert(slide,'Preview sample initial'));
  const sibling = indent ? await insert(lecture, 'Indent this paragraph') : null;
  const moved = [];
  if (grouped) {
    for (let n=1;n<=4;n++) moved.push(entityUuid(await insert(slide,'Paragraph '+n)));
  }
  if (renderSlides > 2) {
    for (let i=2;i<=renderSlides;i++) {
      const following=await insert(lecture,'Example '+i,'slide');
      await insert(following,'A paragraph with **emphasis** and a short example '+i+'.');
    }
  } else await insert(lecture,'Following slide','slide');
  if (profileEvents) {
    const id = entityId(await edit('getBlock',block));
    if (!Number.isInteger(id)) throw Error('Missing fixture block ID');
    await frame.evaluate(({id,block})=>{
      const events = [];
      window.logseq.DB.onChanged(event=>{
        const matches = event?.blocks?.some(b=>b?.id===id || b?.['db/id']===id ||
          b?.[':db/id']===id || b?.uuid===block) ||
          event?.txData?.some(d=>(Array.isArray(d) ? d[0] : d.e)===id);
        if (matches) events.push(Date.now());
      });
      window.previewEditEvents = events;
    },{id,block});
  }
  await page.evaluate(()=>window.apis.doAction(['server/do','start']));
  await expect.poll(async()=> {
    const response=await fetch(config.api.url,{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.api.token},
      body:JSON.stringify({method:'logseq.App.getAppInfo',args:[]}),
    }).catch(()=>null);
    return response?.ok;
  },{timeout:30000}).toBe(true);
  console.log('Isolated graph and API ready');
  const browser = await chromium.launch({args:['--no-sandbox']});
  const metadata = {logseq:host.version,chromium:browser.version(),plugin:build.fingerprint};
  const save = () => writeJson(path.join(outputRoot,name+'-samples.json'),{metadata,samples});
  try {
    const intervals = notices ? [defaultPoll ? 200 : 60000] : htmlOnly || (profileSlides && !baseline) || smoke ? [200] : baseline ? [200,200,200,200] : [200,500,500,200];
    for (const [batch,poll] of intervals.entries()) {
      const useBaseline = baseline && count>1 && (batch===0 || batch===3);
      const debounce = notices ? 100 : poll/2;
      const child = spawn(python,['-I',path.join(here,'installed-export.py'),'--watch'],{stdio:['pipe','pipe','inherit'],env:{...process.env,HOME:config.homeDir}});
      const exit = once(child,'exit');
      const lines = createInterface({input:child.stdout})[Symbol.asyncIterator]();
      const read = async () => {
        const {value,done} = await lines.next();
        if (done) throw Error('Installed watcher stopped');
        return JSON.parse(value);
      };
      const view = await browser.newPage();
      try {
        child.stdin.write(JSON.stringify({installed_site:useBaseline ? baseline : site,api:config.api,graph:nativeGraphUuid,
          publication:entityUuid(lecture),catalog:path.resolve(here,'../../../../template-modules'),
          htmlOnly,profileSlides,renderSlides,notices,noticePort,profileEvents,profileReads,watcher:{poll,debounce}})+'\n');
        const ready = await read();
        Object.assign(metadata,ready.versions);
        await view.goto(ready.url);
        await view.waitForFunction(()=>document.querySelector('iframe').contentWindow.LecturerDeck?.isReady());
        const slideId = await view.evaluate(()=>{
          const deck=document.querySelector('iframe').contentWindow.LecturerDeck;
          const slide=deck.getSlides().find(s=>s.textContent.includes('Preview sample'));
          deck.slide(deck.getIndices(slide).h);
          return slide.id;
        });
        if (htmlOnly && !slideId) throw Error('Missing slide identity');
        for(let i=0;i<=count;i++){
          const marker='Preview sample '+batch+'-'+String(i).padStart(3,'0');
          const variant = compareHttp && i ? httpOrder[(i-1)%httpOrder.length] : 'installed';
          child.stdin.write(variant==='installed' ? 'arm\n' : 'arm '+variant+'\n');
          await read();
          const start=Date.now();
          await edit('updateBlock',block,marker);
          const ack=Date.now();
          const paint=view.waitForFunction(({marker,slideId,htmlOnly})=>{
            const frame=document.querySelector('iframe');
            const slide=frame.contentDocument?.querySelector('section.present');
            if (!slide?.innerText.includes(marker)) return false;
            if (htmlOnly) {
              const deck=frame.contentWindow.LecturerDeck;
              if (!deck?.isReady() || deck.getCurrentSlide()!==slide || slide.id!==slideId) return false;
            }
            return Date.now();
          },{marker,slideId,htmlOnly},{timeout:120000}).then(async handle=>{
            const visible=await view.evaluate(()=>new Promise(resolve=>
              requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(Date.now())))));
            const readyAt=await handle.jsonValue();
            await handle.dispose();
            return {visible,readyAt};
          });
          const [{visible,readyAt},result,row]=await Promise.all([paint,read(),edit('getBlock',block)]);
          if (![row.content,row.title].includes(marker)) throw Error('Native readback mismatch');
          const {detected,started,slides,pdf,finished,...timing}=result;
          const sample={batch,poll,debounce,edit:i,ack:ack-start,detect:detected-start,
            scheduling:started-detected,startToSlides:slides-started,slidesToPaint:visible-slides,
            visible:visible-start,finalRefresh:finished-(pdf ?? slides),total:finished-start,...timing};
          if (htmlOnly) {
            sample.ackToReady=readyAt-ack;
            sample.slidesToReady=readyAt-slides;
          } else sample.slidesToPdf=pdf-slides;
          if (profileEvents) {
            const events = await frame.evaluate(()=>window.previewEditEvents.splice(0));
            const matches = events.filter(t=>t>=start && t<=visible);
            sample.eventCount = matches.length;
            sample.eventAfterAck = matches.length ? matches[0]-ack : null;
            sample.pollStartAfterAck = sample.pollStart-ack;
            sample.pollDuration = detected-sample.pollStart;
            delete sample.pollStart;
          }
          if (notices && !defaultPoll && !sample.viaNotice) throw Error('A fallback poll detected the edit');
          if (compareHttp) sample.variant = variant;
          if (baseline && count>1) sample.variant = useBaseline ? 'baseline' : 'candidate';
          const commit = sample.detect + sample.scheduling + sample.startToSlides;
          if (sample.total !== commit + (sample.slidesToPdf ?? 0) + sample.finalRefresh ||
              sample.visible !== commit + sample.slidesToPaint ||
              (htmlOnly && sample.ackToReady !== commit + sample.slidesToReady - sample.ack)) {
            throw Error('Inconsistent Preview phase timings');
          }
          console.log(JSON.stringify(sample));
          if(i){samples.push(sample);await save();}
        }
        if (indent) {
          child.stdin.write('arm\n');
          await read();
          await edit('moveBlock', entityUuid(sibling), entityUuid(slide), {children:true});
          const timing = await read();
          console.log(JSON.stringify({operation:'indent', ...timing}));
          if (timing.replanned !== 2) throw Error('Expected both outputs to reproject the moved block');
          await view.waitForFunction(()=>[...document.querySelector('iframe').contentDocument
            .querySelectorAll('section')].some(s=>s.textContent.includes('Preview sample') &&
              s.textContent.includes('Indent this paragraph')),null,{timeout:15000});
        } else if (grouped) {
          child.stdin.write('arm\n');
          await read();
          let release;
          batchGate = new Promise(resolve=>{ release = resolve; });
          try {
            const added = await insert(lecture,'New grouped slide','slide');
            for (const id of moved) await edit('moveBlock',id,entityUuid(added),{children:true});
          } finally {
            release();
          }
          const timing = await read();
          console.log(JSON.stringify({operation:'grouped',...timing}));
          if (!timing.changePath.includes('5 confirmed blocks') || timing.replanned !== 2)
            throw Error('Expected both outputs to include one insertion and four moves');
          await view.waitForFunction(()=>[...document.querySelector('iframe').contentDocument
            .querySelectorAll('section')].some(s=>s.textContent.includes('New grouped slide') &&
              [1,2,3,4].every(n=>s.textContent.includes('Paragraph '+n))),null,{timeout:15000});
        } else if (outline) {
          const layout = schema.properties.find(p=>p.key==='slide_layout');
          const choice = entityId(await edit('getBlock',layout.choices[1].uuid));
          for (const [operation,write,expected] of [
            ['insert',()=>insert(slide,'Inserted paragraph'),'Inserted paragraph'],
            ['layout',()=>edit('upsertBlockProperty',entityUuid(slide),layout.apiKey,choice,
              {reset:true,entityId:true}),'Inserted paragraph'],
            ['slide',()=>insert(lecture,'Added slide','slide'),'Added slide']
          ]) {
            child.stdin.write(operation === 'layout' ? 'arm layout\n' : 'arm\n');
            await read();
            await write();
            const timing = await read();
            console.log(JSON.stringify({operation,...timing}));
            if ((!defaultPoll && !timing.changePath.includes('plugin row')) || timing.replanned !== 2)
              throw Error('Expected two projections of a paired native row for ' + operation);
            await view.waitForFunction(text=>document.querySelector('iframe').contentDocument
              .querySelector('.slides')?.textContent.includes(text),expected,{timeout:15000});
          }
        }
      } finally {
        await view.close();
        child.stdin.end();
        if ((await exit)[0]!==0) throw Error('Installed driver failed');
      }
    }
  } finally {await browser.close();}
},{name,server:true});
