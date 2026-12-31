// Fit slide content and Presentation Media size on real exported HTML
// (slide-content-fitting and media-sizing; unify-media-sizing verification strategy).
import {test,expect,chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const fixture=path.join(root,'output/playwright/content-fit');
const browserOptions={headless:true,executablePath:process.env.LECTURER_TEST_CHROMIUM||chromium.executablePath(),args:['--no-sandbox']};
const types={'.js':'application/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.svg':'image/svg+xml','.webm':'video/webm','.json':'application/json','.ttf':'font/ttf','.woff2':'font/woff2'};
let server,base,browser,delayLate=0;

test.beforeAll(async()=>{
 // The release qualification links .venv to the installed environment; resource paths
 // through that link are refused, so it names the interpreter's real path instead.
 execFileSync(process.env.LECTURER_ACCEPTANCE_PYTHON||path.join(root,'.venv/bin/python'),[path.join(root,'scripts/proof_content_fit.py'),fixture],{stdio:'inherit'});
 // Serves the fixture; the late image can be delayed to exercise refitting after load.
 server=createServer(async(req,res)=>{
  try{
   const name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname),file=path.resolve(fixture,'.'+name);
   if(!file.startsWith(fixture+path.sep))throw Error('outside');
   if(name.endsWith('/late.png')&&delayLate)await new Promise(r=>setTimeout(r,delayLate));
   const data=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
  }catch{res.writeHead(404);res.end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch(browserOptions);
});
test.afterAll(async()=>{await browser?.close();server?.closeAllConnections();await new Promise(r=>server?server.close(r):r());});

async function open(viewport={width:1280,height:720}){
 const page=await browser.newPage({viewport}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/index.html');
 await page.waitForFunction(()=>window.LecturerDeck?.isReady());
 await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))));
 return {page,errors};
}

async function go(page,title){
 await page.evaluate(title=>{
  const index=LecturerDeck.getSlides().findIndex(s=>s.querySelector('.pub-slide-title')?.textContent.trim()===title);
  if(index<0)throw new Error('Unknown fixture slide: '+title);
  LecturerDeck.slide(index);
 },title);
}

/** Settled measurements of the current Slide, in logical (unscaled) px. */
function settle(page){
 return page.evaluate(async()=>{
  const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const read=()=>{
   const slide=LecturerDeck.getCurrentSlide(),content=slide.querySelector('.pub-content');
   const layout=content?.querySelector(':scope>.pub-children');
   const logical=box=>{const r=box.getBoundingClientRect(),k=box.offsetHeight/r.height;return Math.round((Math.max(r.top,...[...box.children].map(c=>c.getBoundingClientRect().bottom))-r.top)*k);};
   const grid=layout&&getComputedStyle(layout).display==='grid';
   const title=slide.querySelector('.pub-slide-title'),first=content?.querySelector('.pub-body');
   return {
    scale:Number(content?.style.getPropertyValue('--pub-content-scale')||1),
    // The fixture's fixed images are 10em high, in the Slide's text size.
    tenEm:10*parseFloat(getComputedStyle(slide).fontSize),
    recorded:slide.dataset.pubContentScale===undefined?null:Number(slide.dataset.pubContentScale),
    available:content?.clientHeight??0,needed:layout?logical(layout):0,
    titleLeft:title.getBoundingClientRect().left,contentLeft:first?first.getBoundingClientRect().left:null,
    media:[...slide.querySelectorAll('.pub-content .pub-media,.pub-content video')].map(e=>({height:Math.round(e.offsetHeight*10)/10,width:e.offsetWidth,cell:e.closest('.pub-children>.pub-cell')?.offsetWidth??null,fit:getComputedStyle(e).objectFit,left:e.getBoundingClientRect().left,ratio:(e.naturalWidth||e.videoWidth)/(e.naturalHeight||e.videoHeight)})),
    areaLeft:content?.getBoundingClientRect().left??null,
    layoutShare:layout&&content?layout.getBoundingClientRect().width/content.getBoundingClientRect().width:null,
    cellOverflow:grid?[...layout.children].some(c=>logical(c)>c.clientHeight+2):false,
    // A fitted content area must not contain a scroll container at layout or cell
    // level: Firefox counts trailing margins and would show a bar for 1-2 px.
    scrollable:layout?[layout,...layout.children].filter(e=>/(auto|scroll)/.test(getComputedStyle(e).overflowY)).map(e=>e.className+(e.dataset.layout?'['+e.dataset.layout+']':'')):[],
   };
  };
  let last=JSON.stringify(read());
  for(let i=0;i<40;i++){await frame();const now=JSON.stringify(read());if(now===last)return JSON.parse(now);last=now;}
  return JSON.parse(last);
 });
}
async function measure(page,title){await go(page,title);return settle(page);}
const aligned=m=>expect(Math.abs(m.contentLeft-m.titleLeft)).toBeLessThanOrEqual(1);
const unscrolled=m=>expect(m.scrollable).toEqual([]);

test('Slide alignment centers only the content, not the template headings',async()=>{
 const {page}=await open();
 await measure(page,'Centered content');
 const slide=page.locator('section.present');
 await expect(slide.locator('.pub-slide-header')).toHaveCSS('text-align','left');
 await expect(slide.locator('.pub-slide-title')).toHaveCSS('text-align','left');
 const offset=await slide.locator('.pub-content').evaluate(content=>{
  const body=content.querySelector('.pub-body'),range=document.createRange();
  range.selectNodeContents(body);
  const area=content.getBoundingClientRect(),text=range.getBoundingClientRect(),line=body.getBoundingClientRect();
  return {x:text.x+text.width/2-area.x-area.width/2,y:line.y+line.height/2-area.y-area.height/2};
 });
 expect(Math.abs(offset.x)).toBeLessThanOrEqual(1);
 expect(Math.abs(offset.y)).toBeLessThanOrEqual(1);
 await page.close();
});

test('Fixed size: a heading margin no longer shrinks a fitting Slide, and real overflow scales once',async()=>{
 const {page,errors}=await open();
 // The replica of Slide 6 fits. Before this change its H3 cell reported 3 px of
 // margin overflow on every pass and the Slide shrank to 0.70.
 const replica=await measure(page,'Replica with fixed size');
 expect(replica.scale).toBe(1);expect(replica.recorded).toBe(1);
 expect(replica.media.map(m=>m.height)).toEqual([replica.tenEm]);
 const dense=await measure(page,'Dense replica fixed');
 expect(dense.needed).toBeGreaterThan(dense.available+2);
 expect(Math.abs(dense.scale-dense.available/dense.needed)).toBeLessThan(0.01);
 expect(dense.recorded).toBeCloseTo(dense.scale,6);
 expect(dense.media.map(m=>m.height)).toEqual([dense.tenEm]);
 aligned(dense);
 unscrolled(replica);unscrolled(dense);
 const plain=await measure(page,'Plain text slide');
 expect(plain.scale).toBe(1);aligned(plain);
 unscrolled(plain);
 expect(await page.evaluate(()=>typeof window.LecturerContentFit?.fitSlide)).toBe('function');
 expect(await page.locator('script[src="resources/runtime/content-fit.js"]').count()).toBe(1);
 expect(errors).toEqual([]);
});

test('Fit to slide: the image yields down to its minimum before the text is scaled',async()=>{
 const {page,errors}=await open();
 const off=await measure(page,'Dense replica fixed');
 const shrink=await measure(page,'Dense replica fit to slide');
 const minimum=0.25*off.available,overflow=off.needed-off.available;
 const expectedImage=Math.max(minimum,off.tenEm-overflow);
 expect(Math.abs(shrink.media[0].height-expectedImage)).toBeLessThanOrEqual(1.5);
 const expectedScale=Math.min(1,off.available/(off.needed-(off.tenEm-expectedImage)));
 expect(Math.abs(shrink.scale-expectedScale)).toBeLessThan(0.01);
 expect(shrink.scale).toBeGreaterThan(off.scale);
 aligned(shrink);
 // Without free space, Fill free space behaves like Fit to slide.
 const fill=await measure(page,'Dense replica fill free space');
 expect(Math.abs(fill.media[0].height-shrink.media[0].height)).toBeLessThanOrEqual(1);
 expect(Math.abs(fill.scale-shrink.scale)).toBeLessThan(0.005);
 expect(errors).toEqual([]);
});

test('Fill free space grows into free height and keeps the image inside its column',async()=>{
 const {page,errors}=await open();
 for(const title of ['Fill uses free height','Replica with fill free space','Video fills free height']){
  const m=await measure(page,title);
  expect(m.scale,title).toBe(1);
  expect(Math.abs(m.needed-m.available),title).toBeLessThanOrEqual(2);
  expect(m.media[0].fit,title).toBe('contain');
  unscrolled(m);
 }
 const fill=await measure(page,'Fill uses free height');
 expect(fill.media[0].height).toBeGreaterThan(168);
 const portrait=await measure(page,'Portrait fill stays in its column');
 expect(portrait.media[0].width).toBeLessThanOrEqual(portrait.media[0].cell+1);
 expect(portrait.cellOverflow).toBe(false);
 expect(errors).toEqual([]);
});

test('Media share a reduction by their budgets, bounded rows and diagrams included',async()=>{
 const {page,errors}=await open();
 const share=await measure(page,'Two images share the reduction');
 const [first,second]=share.media.map(m=>m.height);
 expect(share.scale).toBe(1);
 expect(first).toBeLessThan(300);expect(first).toBeGreaterThan(100);expect(second).toBeGreaterThan(100);
 // Budgets are 200 px and 100 px above the 100 px minimums.
 expect((300-first)/(200-second)).toBeGreaterThan(1.85);expect((300-first)/(200-second)).toBeLessThan(2.15);
 const rows=await measure(page,'Image in a bounded row');
 expect(rows.media[0].height).toBeLessThan(600);expect(rows.scale).toBe(1);expect(rows.cellOverflow).toBe(false);
 const diagram=await measure(page,'Diagram fits to slide');
 expect(diagram.media[0].height).toBeLessThan(504);expect(diagram.scale).toBe(1);
 const minimum=await measure(page,'Minimum above preferred'),off=await measure(page,'Minimum above preferred, fixed');
 expect(minimum.media.map(m=>m.height)).toEqual(off.media.map(m=>m.height));
 expect(minimum.scale).toBeCloseTo(off.scale,6);
 expect(errors).toEqual([]);
});

test('Columns converge, expanded Slides are left alone, and results are stable',async()=>{
 const {page,errors}=await open();
 const columns=await measure(page,'Image beside text');
 // The column limits the 14em preferred height; only the text column overflows, so only the scale changes.
 const [beside]=columns.media;
 expect(beside.width).toBeLessThanOrEqual(beside.cell+1);
 expect(Math.abs(beside.height-beside.width/beside.ratio)).toBeLessThanOrEqual(1.5);
 const again=await page.evaluate(()=>{const s=LecturerDeck.getCurrentSlide();return LecturerContentFit.fitSlide(s,s.querySelector('.pub-content'));});
 expect(again).toBeCloseTo(columns.scale,6);
 expect((await settle(page)).cellOverflow).toBe(false);
 const expanded=await measure(page,'Expanded slide is not fitted');
 expect(expanded.recorded).toBeNull();expect(expanded.media[0].height).toBe(expanded.tenEm);
 // Fragments: every step keeps the same fit.
 const before=await measure(page,'Fragments keep the fit');
 for(let step=0;step<4;step++){
  await page.evaluate(()=>LecturerDeck.nextFragment());
  const now=await settle(page);
  expect(now.media).toEqual(before.media);expect(now.scale).toBe(before.scale);
 }
 // Navigating away and back reproduces the first visit.
 const first=await measure(page,'Dense replica fit to slide');
 await measure(page,'Plain text slide');
 expect(await measure(page,'Dense replica fit to slide')).toEqual(first);
 expect(errors).toEqual([]);
});

test('Resizing and late media loading refit to the same result',async()=>{
 const {page,errors}=await open();
 const first=await measure(page,'Dense replica fit to slide');
 await page.setViewportSize({width:1440,height:1000});await settle(page);
 await page.setViewportSize({width:1280,height:720});
 const restored=await settle(page);
 expect(restored.media).toEqual(first.media);expect(restored.scale).toBeCloseTo(first.scale,6);
 // Delay the late image so the Slide is first fitted without its natural size.
 const preloaded=await measure(page,'Late image refits');
 delayLate=1000;
 const late=await open();
 try{
  await go(late.page,'Late image refits');
  await late.page.waitForFunction(()=>[...document.images].find(i=>i.src.endsWith('/late.png'))?.complete);
  const after=await settle(late.page);
  expect(after.media).toEqual(preloaded.media);expect(after.scale).toBeCloseTo(preloaded.scale,6);
 }finally{delayLate=0;}
 expect([...errors,...late.errors]).toEqual([]);
});

test('Media size keeps frames proportional, within their column and aligned',async()=>{
 const {page,errors}=await open();
 // Ralph Wiggum Loop: a portrait beside text starts at the 500 px preferred height and no longer enlarges the Slide.
 const portrait=await measure(page,'Portrait beside text');
 expect(portrait.scale).toBe(1);expect(portrait.layoutShare).toBeGreaterThan(0.99);
 expect(Math.abs(portrait.media[0].height-500)).toBeLessThanOrEqual(1);
 expect(Math.abs(portrait.media[0].width-500*portrait.media[0].ratio)).toBeLessThanOrEqual(1.5);
 unscrolled(portrait);
 // Fill free space stops growing at the column width and leaves the rest of the height unused.
 const stop=await measure(page,'Growth stops at the column width');
 const [grown]=stop.media;
 expect(grown.width).toBeLessThanOrEqual(grown.cell+1);expect(grown.width).toBeGreaterThanOrEqual(grown.cell-2);
 expect(Math.abs(grown.height-grown.width/grown.ratio)).toBeLessThanOrEqual(1.5);
 expect(grown.height).toBeLessThan(stop.available-50);expect(stop.scale).toBe(1);
 // Original size is limited by the column.
 const original=await measure(page,'Original size stays within the column');
 expect(Math.abs(original.media[0].height-original.media[0].width/original.media[0].ratio)).toBeLessThanOrEqual(1.5);
 expect(original.media[0].width).toBeLessThan(3000);
 // Left alignment applies to a picture narrower than its column.
 const left=await measure(page,'Left-aligned narrow picture');
 expect(Math.abs(left.media[0].left-left.areaLeft)).toBeLessThanOrEqual(1);
 expect(left.media[0].width).toBeLessThan(600);
 expect(errors).toEqual([]);
});
