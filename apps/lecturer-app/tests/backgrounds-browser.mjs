/** Real rendered templates and Reveal runtime, with generated local image/video assets. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import http from 'node:http';
import assert from 'node:assert/strict';
import {chromium} from './e2e/node_modules/playwright/index.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'output/playwright/backgrounds');
execFileSync(process.env.PYTHON||path.join(root,'.venv/bin/python'),[path.join(root,'scripts/proof_backgrounds.py'),output],{stdio:'inherit'});
const server=http.createServer(async(req,res)=>{
 try{
  const name=path.resolve(output,'.'+decodeURIComponent(req.url.split('?')[0]));
  if(!name.startsWith(output+path.sep))throw new Error('outside fixture');
  const data=await fs.readFile(name),extension=path.extname(name);
  res.writeHead(200,{'Content-Type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webm':'video/webm','.ttf':'font/ttf'})[extension]||'application/octet-stream','Content-Length':data.length});res.end(data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const errors=[];
try{
 for(const template of ['suite-default']){
  const page=await browser.newPage({viewport:{width:1280,height:800}});page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+'/'+template+'/index.html');
  await page.waitForFunction(()=>document.documentElement.classList.contains('pub-runtime-ready'));
  const fullViewport=async()=>{
   await page.waitForFunction(()=>{
    const layer=LecturerDeck.getCurrentSlide()?.querySelector(':scope>.pub-slide-background');
    if(!layer)return false;
    const a=document.querySelector('[data-lecturer-deck]').getBoundingClientRect(),b=layer.getBoundingClientRect();
    return ['left','top','right','bottom'].every(k=>Math.abs(a[k]-b[k])<1);
   });
   const measure=await page.evaluate(()=>{
    const slide=LecturerDeck.getCurrentSlide(),layer=slide.querySelector(':scope>.pub-slide-background'),image=layer.querySelector('.pub-background-media');
    const a=layer.getBoundingClientRect(),b=image.getBoundingClientRect();
    return {layer:[a.width,a.height],media:[b.width,b.height],fit:getComputedStyle(image).objectFit,normalImages:slide.querySelectorAll('.pub-content img').length};
   });
   for(let i=0;i<2;i++)assert.ok(Math.abs(measure.layer[i]-measure.media[i])<1);
   assert.equal(measure.normalImages,0);
   return measure;
  };
  for(const viewport of [{width:1280,height:800},{width:1600,height:900},{width:900,height:1000}]){
   await page.setViewportSize(viewport);
   for(const fit of ['cover','contain','none']){
    await page.evaluate(value=>LecturerDeck.getCurrentSlide().querySelector('.pub-background-media').style.objectFit=value,fit);
    assert.equal((await fullViewport()).fit,fit);
   }
  }
  await page.setViewportSize({width:1280,height:800});
  await page.evaluate(()=>LecturerDeck.getCurrentSlide().querySelector('.pub-background-media').style.objectFit='cover');
  await fullViewport();
  await page.evaluate(()=>LecturerDeck.toggleOverview(true));
  await page.waitForFunction(()=>document.querySelector('.pub-reveal').classList.contains('overview'));
  await page.evaluate(()=>LecturerDeck.toggleOverview(false));
  await fullViewport();
  await page.screenshot({path:path.join(output,template+'-title.png')});
  await page.evaluate(()=>LecturerDeck.slide(1));
  await page.waitForFunction(()=>{const v=LecturerDeck.getCurrentSlide().querySelector('video');return v&&!v.paused&&v.currentTime>0.1;});
  await fullViewport();
  assert.deepEqual(await page.evaluate(()=>{const v=LecturerDeck.getCurrentSlide().querySelector('video');return [v.muted,v.loop,v.controls];}),[true,true,false]);
  await page.evaluate(()=>LecturerDeck.slide(2));
  await page.waitForFunction(()=>document.querySelectorAll('video.pub-background-media').length===2&&[...document.querySelectorAll('video.pub-background-media')].every(v=>v.paused));
  await page.evaluate(()=>LecturerDeck.nextFragment());
  await page.waitForFunction(()=>{const v=LecturerDeck.getCurrentSlide().querySelector('video');return !v.paused&&v.currentTime>0.1;});
  const block=await page.evaluate(()=>{
   const layer=LecturerDeck.getCurrentSlide().querySelector('.pub-block-background'),parent=layer.parentElement;
   const a=parent.getBoundingClientRect(),b=layer.getBoundingClientRect(),v=layer.querySelector('video').getBoundingClientRect();
   return {kind:parent.dataset.kind,children:parent.querySelector(':scope>.pub-children').children.length,opacity:getComputedStyle(layer).opacity,parent:[a.width,a.height],layer:[b.width,b.height],video:[v.width,v.height]};
  });
  assert.equal(block.kind,'group');assert.equal(block.children,1);assert.equal(block.opacity,'0.4');
  for(let i=0;i<2;i++){assert.ok(block.parent[i]>0);assert.ok(Math.abs(block.parent[i]-block.layer[i])<2);assert.ok(Math.abs(block.layer[i]-block.video[i])<1);}
  await page.screenshot({path:path.join(output,template+'-block.png')});
  await page.evaluate(()=>LecturerDeck.prevFragment());
  await page.waitForFunction(()=>LecturerDeck.getCurrentSlide().querySelector('video').paused);
  await page.evaluate(()=>{LecturerDeck.nextFragment();LecturerDeck.slide(3);});
  await page.waitForFunction(()=>[...document.querySelectorAll('video.pub-background-media')].every(v=>v.paused));
  console.log('PASS: '+template+' image coverage, video autoplay/mute/loop, block boundaries, reveal and slide pause');
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
