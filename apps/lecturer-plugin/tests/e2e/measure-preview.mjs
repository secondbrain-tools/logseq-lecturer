/** Isolated Logseq edit to visible Chromium slide and completed Typst PDF. */
import { chromium, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { withHost, outputRoot, writeJson } from './runtime.mjs';
import { initializeGraph, call, readyHost } from './host.mjs';
import { ensureLayoutSchema } from './schema-fixture.mjs';
import definition from '../../config/schema.js';
import { resolveSchema, entityUuid } from '../../src/model.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const python = process.env.LECTURER_CONTEXT_PYTHON;
const site = process.env.LECTURER_CONTEXT_INSTALLED;
if (!site || !python || !process.env.LOGSEQ_E2E_PROFILE) throw Error('Specify an isolated profile, installed site and Python');
const samples = [];
const baseline = process.env.LECTURER_BASELINE_INSTALLED;
if (baseline && path.resolve(baseline)===path.resolve(site)) throw Error('Use distinct wheel directories');
const count = process.argv.includes('--smoke') ? 1 : 10;
const name = count === 1 ? 'preview-smoke' : baseline ? 'preview-comparison' : 'preview-workload';

await withHost(async context => {
  const { page, config } = context;
  const initial = await initializeGraph(context);
  const schema = await resolveSchema(definition);
  await ensureLayoutSchema(initial.frame, schema);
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
  const slide = await insert(lecture,'Edit example','slide');
  const block = entityUuid(await insert(slide,'Preview sample initial'));
  await insert(lecture,'Following slide','slide');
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
    const intervals = count===1 ? [200] : baseline ? [200,200,200,200] : [200,500,500,200];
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
          watcher:{poll,debounce}})+'\n');
        const ready = await read();
        Object.assign(metadata,ready.versions);
        await view.goto(ready.url);
        await view.waitForFunction(()=>document.querySelector('iframe').contentWindow.LecturerDeck?.isReady());
        await view.evaluate(()=>{
          const deck=document.querySelector('iframe').contentWindow.LecturerDeck;
          const slide=deck.getSlides().find(s=>s.textContent.includes('Preview sample'));
          deck.slide(deck.getIndices(slide).h);
        });
        for(let i=0;i<=count;i++){
          const marker='Preview sample '+batch+'-'+String(i).padStart(3,'0');
          child.stdin.write('arm\n');
          await read();
          const start=Date.now();
          await edit('updateBlock',block,marker);
          const ack=Date.now();
          const paint=view.waitForFunction(text=>{
            const slide=document.querySelector('iframe').contentDocument?.querySelector('section.present');
            return slide?.innerText.includes(text);
          },marker,{timeout:120000}).then(()=>view.evaluate(()=>new Promise(resolve=>
            requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(Date.now()))))));
          const [visible,result,row]=await Promise.all([paint,read(),edit('getBlock',block)]);
          if (![row.content,row.title].includes(marker)) throw Error('Native readback mismatch');
          const {detected,started,slides,pdf,finished,...timing}=result;
          const sample={batch,poll,debounce,edit:i,ack:ack-start,detect:detected-start,
            scheduling:started-detected,startToSlides:slides-started,slidesToPaint:visible-slides,
            visible:visible-start,slidesToPdf:pdf-slides,finalRefresh:finished-pdf,total:finished-start,...timing};
          if (baseline && count>1) sample.variant = useBaseline ? 'baseline' : 'candidate';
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
