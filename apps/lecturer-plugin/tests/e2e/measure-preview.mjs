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
const profileEvents = process.argv.includes('--profile-events');
const compareHttp = process.argv.includes('--compare-http');
const renderSlides = process.argv.includes('--profile-render') ? (process.argv.includes('--large') ? 30 : 2) : 0;
if ([profileReads,profileEvents,renderSlides,compareHttp].filter(Boolean).length>1)
  throw Error('Run the read, event, renderer and transport profiles separately');
const htmlOnly = profileReads || profileEvents || renderSlides > 0 || compareHttp || process.argv.includes('--html-only');
const smoke = process.argv.includes('--smoke');
const httpOrder = ['installed','fresh','reuse','reuse','fresh','installed'];
const profileSlides = process.argv.includes('--profile-slides');
if (htmlOnly && baseline) throw Error('HTML-only timings use one installed wheel');
if (profileSlides && baseline && smoke) throw Error('Slide comparisons require full batches');
if (process.argv.includes('--large') && !renderSlides) throw Error('--large requires --profile-render');

function workload() {
  const suffix = smoke ? '-smoke' : '';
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
    const intervals = htmlOnly || (profileSlides && !baseline) || smoke ? [200] : baseline ? [200,200,200,200] : [200,500,500,200];
    for (const [batch,poll] of intervals.entries()) {
      const useBaseline = baseline && count>1 && (batch===0 || batch===3);
      const debounce = poll/2;
      const child = spawn(python,['-I',path.join(here,'installed-export.py'),'--watch'],{stdio:['pipe','pipe','inherit']});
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
          htmlOnly,profileSlides,renderSlides,profileEvents,profileReads,watcher:{poll,debounce}})+'\n');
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
      } finally {
        await view.close();
        child.stdin.end();
        if ((await exit)[0]!==0) throw Error('Installed driver failed');
      }
    }
  } finally {await browser.close();}
},{name,server:true});
