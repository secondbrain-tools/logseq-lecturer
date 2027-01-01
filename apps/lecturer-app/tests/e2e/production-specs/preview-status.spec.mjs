import {test,expect,chromium} from '@playwright/test';
import {execFileSync,spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {once} from 'node:events';
import os from 'node:os';
import fs from 'node:fs/promises';
import path from 'node:path';
import {root} from '../runtime.mjs';
import {serveDirectory} from '../serve-directory.mjs';

const browserOptions={
 headless:true,executablePath:process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(),args:['--no-sandbox'],
};

test('Preview fills the viewport and only shows status for problems',async()=>{
 const directory=path.join(root,'output/playwright/PT/preview-status');await fs.mkdir(directory,{recursive:true});
 const shell=execFileSync(path.join(root,'.venv/bin/python'),['-c',`from app.presentation.native_preview import SHELL; import json; print(SHELL.replace('CONTEXT',json.dumps({'graphKey':'a'*64,'publicationUuid':'00000000-0000-4000-8000-000000000001'})))`],{cwd:root,encoding:'utf8'});
 await fs.writeFile(path.join(directory,'index.html'),shell);await fs.writeFile(path.join(directory,'deck.html'),'<html><body><h1>Deck</h1></body></html>');
 const server=await serveDirectory(directory),browser=await chromium.launch(browserOptions);
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});let freshness='fresh',available=true,failed=false;
  await page.route('**/api/publication/**',route=>failed?route.fulfill({status:503,body:'Unavailable'}):route.fulfill({json:{title:'Test',available,freshness,signature:'a',url:'/deck.html'}}));
  await page.route('**/events/**',route=>route.fulfill({contentType:'text/event-stream',body:': connected\n\n'}));
  await page.goto(server.url+'/index.html');await page.frameLocator('iframe').locator('h1').waitFor();
  await expect(page.locator('#state')).toBeHidden();
  const frame=await page.locator('iframe').boundingBox();expect(frame.y).toBe(0);expect(frame.height).toBe(1000);
  freshness='stale';await page.evaluate(()=>reconcile());await expect(page.locator('#state')).toBeVisible();await expect(page.locator('#state')).toHaveText('Presentation is out of date');
  expect((await page.locator('iframe').boundingBox()).height).toBe(1000);
  freshness='fresh';await page.evaluate(()=>reconcile());await expect(page.locator('#state')).toBeHidden();
  failed=true;await page.evaluate(()=>reconcile());await expect(page.locator('#state')).toHaveText('Reconnecting…');await expect(page.locator('iframe')).toBeVisible();
  failed=false;await page.evaluate(()=>reconcile());await expect(page.locator('#state')).toBeHidden();
  available=false;await page.evaluate(()=>reconcile());await expect(page.locator('#empty')).toBeVisible();await expect(page.locator('iframe')).toBeHidden();
 }finally{await browser.close();await server.close()}
});

test('Preview links keep the slide number across reloads and generations',async()=>{
 const directory=path.join(root,'output/playwright/PT/preview-position');await fs.mkdir(directory,{recursive:true});
 const shell=execFileSync(path.join(root,'.venv/bin/python'),['-c',`from app.presentation.native_preview import SHELL; import json; print(SHELL.replace('CONTEXT',json.dumps({'graphKey':'a'*64,'publicationUuid':'00000000-0000-4000-8000-000000000001','initial':{'title':'Test','available':True,'freshness':'fresh','signature':'INITIAL_VERSION','url':'/INITIAL_VERSION.html'}})))`],{cwd:root,encoding:'utf8'});
 for(const name of ['reveal.js','reveal.css','native-runtime.js'])await fs.copyFile(path.join(root,'app/renderer/resources/runtime',name),path.join(directory,name));
 const slide=id=>`<section class="pub-slide" id="${id}"><h1>${id}</h1><p class="fragment">One</p><p class="fragment">Two</p></section>`;
 for(const [version,ids] of Object.entries({a:['first','current','last'],b:['inserted','first','current','last'],c:['inserted','current','last'],d:['last']})){
  await fs.writeFile(path.join(directory,version+'.html'),`<!doctype html><html><head><link rel="stylesheet" href="reveal.css"></head><body>${ids.map(slide).join('')}<script src="reveal.js"></script><script src="native-runtime.js"></script></body></html>`);
 }
 const server=await serveDirectory(directory),browser=await chromium.launch(browserOptions);
 try{
  const page=await browser.newPage();let version='a';
  await page.route('**/index.html*',route=>route.fulfill({contentType:'text/html',body:shell.replaceAll('INITIAL_VERSION',version)}));
  await page.route('**/api/publication/**',route=>route.fulfill({json:{title:'Test',available:true,freshness:'fresh',signature:version,url:`/${version}.html`}}));
  await page.route('**/events/**',route=>route.fulfill({contentType:'text/event-stream',body:': connected\n\n'}));
  const position=()=>page.evaluate(()=>{const deck=document.querySelector('iframe').contentWindow.LecturerDeck;return {id:deck.getCurrentSlide().id,...deck.getIndices()}});
  const ready=version=>page.waitForFunction(version=>{const win=document.querySelector('iframe').contentWindow;return win.location.pathname===`/${version}.html`&&win.LecturerDeck?.isReady()},version);
  await page.goto(server.url+'/index.html?open=launch#/current/0');await ready('a');
  await expect(page).toHaveURL(server.url+'/index.html#/2/0');
  expect(await position()).toEqual({id:'current',h:1,v:0,f:0});
  await page.evaluate(()=>document.querySelector('iframe').contentWindow.LecturerDeck.nextFragment());
  await expect(page).toHaveURL(server.url+'/index.html#/2/1');
  await page.reload();await ready('a');
  expect(await position()).toEqual({id:'current',h:1,v:0,f:1});
  version='b';await page.evaluate(()=>reconcile());await ready('b');
  expect(await position()).toEqual({id:'first',h:1,v:0,f:1});
  await expect(page).toHaveURL(server.url+'/index.html#/2/1');
  await page.reload();await ready('b');
  expect(await position()).toEqual({id:'first',h:1,v:0,f:1});
  await expect(page.frameLocator('iframe').locator('#first .fragment.visible')).toHaveCount(2);
  // A carried generation does not navigate or reset the deck.
  await page.evaluate(()=>{document.querySelector('iframe').contentWindow.positionMarker=true});
  await page.evaluate(()=>reconcile());
  expect(await page.evaluate(()=>document.querySelector('iframe').contentWindow.positionMarker)).toBe(true);
  // Deleting slides leaves the playhead at the same ordinal when it fits.
  version='c';await page.evaluate(()=>reconcile());await ready('c');
  expect((await position()).id).toBe('current');
  await expect(page).toHaveURL(server.url+'/index.html#/2/1');
  // A shorter deck clamps the ordinal to the last available slide.
  version='d';await page.evaluate(()=>reconcile());await ready('d');
  expect((await position()).id).toBe('last');
  await expect(page).toHaveURL(server.url+'/index.html#/1/1');
  version='c';
  await page.goto(server.url+'/index.html?open=launch#/7');await ready('c');
  expect((await position()).id).toBe('last');
  await expect(page).toHaveURL(server.url+'/index.html#/3');
  await page.evaluate(()=>{location.hash='#/1';});
  await expect(page.frameLocator('iframe').locator('section.present')).toHaveAttribute('id','inserted');
 }finally{await browser.close();await server.close()}
});

test('Live Preview follows a completed direct build and clamps numbered links',async()=>{
 const workspace=await fs.mkdtemp(path.join(os.tmpdir(),'lecturer-live-revisions-'));
 const browser=await chromium.launch(browserOptions);
 const program=`
import base64, json, sys
from pathlib import Path
from app.artifacts.current_build import CurrentBuildWriter
from app.artifacts.direct import DirectPublisher
from app.artifacts.publisher import GenerationPublisher, sha, writable_tree_remove
from app.presentation.native_preview import NativePreviewService
sys.path.insert(0, 'tests/native')
from test_generation_publisher import begin, fill, IDENTITY

directory = Path(sys.argv[1])
root = directory / 'artifacts'
publisher = GenerationPublisher(root, session_validator=lambda *_: True, build_writer=CurrentBuildWriter(directory, root))
preview = NativePreviewService(publisher, state_root=directory / 'preview').start()
def publish(direct, edited):
    job = begin(publisher, enabled=('presentation',), requested=('presentation',), placement=(None, (), 'Preview Test'))
    adapter = DirectPublisher(publisher, lambda: None) if direct else publisher
    with adapter.stage(job) as stage:
        ids = ('updated',) if edited else ('first', 'second')
        sections = ''.join(f'<section class="pub-slide" id="{value}"><h1>{value}</h1>'
                           + ('<p class="fragment">Second Slide fragment</p><img src="slide.png" alt="Slide image">'
                              if value == 'second' else '') + '</section>' for value in ids)
        html = ('<!doctype html><html><head><link rel="stylesheet" href="reveal.css"></head><body>'
                + sections + '<script src="reveal.js"></script><script src="native-runtime.js"></script></body></html>')
        manifest = fill(stage, html=html.encode())
        target = manifest['targets']['presentation']
        for name in ('reveal.css', 'reveal.js', 'native-runtime.js'):
            target['dependencies'].append(stage.write('presentation/' + name,
                (Path('app/renderer/resources/runtime') / name).read_bytes()))
        asset = b'edited image' if edited else b'initial image'
        target['dependencies'].append(stage.write('presentation/image.png', asset))
        png = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgaPj/HwAEggJ/59habAAAAABJRU5ErkJggg==')
        target['dependencies'].append(stage.write('presentation/slide.png', png))
        target['dependencies'].append(stage.write('presentation/model.bin', b'unused model'))
        published = stage.commit(manifest)
    if edited:
        preview.notify_commit(IDENTITY, published.pointer['revision'])
    return published
try:
    direct = sys.argv[2] == 'direct'
    publish(direct, False)
    print(json.dumps({'url': preview.open_publication(IDENTITY)}), flush=True)
    if sys.stdin.readline().strip() == 'edit':
        publish(direct, True)
        print(json.dumps({'committed': True}), flush=True)
    if sys.stdin.readline().strip() == 'history':
        result = publish(False, False)
        print(json.dumps({'revision': result.pointer['revision']}), flush=True)
        sys.stdin.readline()
finally:
    preview.close()
    writable_tree_remove(root)
`;
 try{
  for(const mode of ['direct','history']){
   const child=spawn(path.join(root,'.venv/bin/python'),['-c',program,path.join(workspace,mode),mode],{
    cwd:root,stdio:['pipe','pipe','inherit'],
   });
   const exited=once(child,'exit');
   const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
   let page;
   try{
    page=await browser.newPage();
    const first=await lines.next();
    expect(first.done).toBe(false);
    const {url}=JSON.parse(first.value);
    const modelRequests = [];
    page.on('request', request => {
     if (new URL(request.url()).pathname.endsWith('/model.bin')) modelRequests.push(request.url());
    });
    await page.goto(url+'#/2/0');
    await expect(page).not.toHaveURL(/[?&]open=/);
    const selected = page.frameLocator('iframe').locator('section.present');
    await expect(selected).toHaveAttribute('id','second');
    await expect(selected.locator('.fragment.visible')).toHaveText('Second Slide fragment');
    await expect.poll(() => selected.locator('img').evaluate(image => image.naturalWidth)).toBe(1);
    expect(modelRequests).toEqual([]);
    await expect(page).toHaveURL(/#\/2\/0$/);
    const deck=page.frames().find(frame=>frame!==page.mainFrame());
    expect(deck.url()).toContain(mode==='direct' ? '/direct/' : '/r/');
    const oldImage=new URL('image.png',deck.url()).toString();
    const initial=await page.request.get(oldImage);
    expect(await initial.text()).toBe('initial image');
    child.stdin.write('edit\n');
    const completed=await lines.next();
    expect(JSON.parse(completed.value).committed).toBe(true);
    const started=performance.now();
    await expect(page.frameLocator('iframe').locator('section.present')).toHaveAttribute('id','updated');
    await expect(page).toHaveURL(/#\/1$/);
    const newImage=new URL('image.png',page.frames().find(frame=>frame!==page.mainFrame()).url()).toString();
    expect(await (await page.request.get(newImage)).text()).toBe('edited image');
    expect((await page.request.get(oldImage)).status()).toBe(mode==='direct' ? 404 : 200);
    console.log(`Live Preview ${mode} commit to visible slide and verified resource: ${Math.round(performance.now()-started)} ms`);
    if(mode==='direct'){
     // The first History revision follows two higher-sequence Direct publications.
     child.stdin.write('history\n');
     expect(JSON.parse((await lines.next()).value).revision).toBe(1);
     await expect(selected).toHaveAttribute('id','first');
     expect(page.frames().find(frame=>frame!==page.mainFrame()).url()).toContain('/r/');
    }
   }finally{
    await page?.close();
    child.stdin.end('\n');
    await exited;
   }
  }
 }finally{
  await browser.close();
  await fs.rm(workspace,{recursive:true,force:true});
 }
});

test('Preview reports reduced slide content below problem messages',async()=>{
 const directory=path.join(root,'output/playwright/PT/preview-content-fit');await fs.mkdir(directory,{recursive:true});
 const shell=execFileSync(path.join(root,'.venv/bin/python'),['-c',`from app.presentation.native_preview import SHELL; import json; print(SHELL.replace('CONTEXT',json.dumps({'graphKey':'a'*64,'publicationUuid':'00000000-0000-4000-8000-000000000001'})))`],{cwd:root,encoding:'utf8'});
 for(const name of ['reveal.js','reveal.css','content-fit.js','native-runtime.js','native-runtime.css'])await fs.copyFile(path.join(root,'app/renderer/resources/runtime',name),path.join(directory,name));
 // The real runtime fits a content area; the tall Slide overflows and is reduced.
 const slide=(id,height)=>`<section class="pub-slide" id="${id}"><h1>${id}</h1><div class="pub-content" style="flex:1 1 auto;min-height:0"><div class="pub-children"><div class="pub-cell"><div style="height:${height}px">${id}</div></div></div></div></section>`;
 await fs.writeFile(path.join(directory,'deck.html'),`<!doctype html><html><head><link rel="stylesheet" href="reveal.css"><link rel="stylesheet" href="native-runtime.css"></head><body><div class="reveal pub-reveal"><div class="slides">${slide('fits',100)}${slide('tall',1400)}</div></div><script src="reveal.js"></script><script src="content-fit.js"></script><script src="native-runtime.js"></script></body></html>`);
 await fs.writeFile(path.join(directory,'index.html'),shell);
 const server=await serveDirectory(directory),browser=await chromium.launch(browserOptions);
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});let failed=false;
  await page.route('**/api/publication/**',route=>failed?route.fulfill({status:503,body:'Unavailable'}):route.fulfill({json:{title:'Test',available:true,freshness:'fresh',signature:'a',url:'/deck.html'}}));
  await page.route('**/events/**',route=>route.fulfill({contentType:'text/event-stream',body:': connected\n\n'}));
  await page.goto(server.url+'/index.html');
  await page.waitForFunction(()=>document.querySelector('iframe').contentWindow?.LecturerDeck?.isReady());
  const state=page.locator('#state');
  await expect(state).toBeHidden();
  await page.evaluate(()=>document.querySelector('iframe').contentWindow.LecturerDeck.slide(1));
  await page.waitForFunction(()=>document.querySelector('iframe').contentWindow.LecturerDeck.getCurrentSlide().dataset.pubContentScale!==undefined);
  const scale=await page.evaluate(()=>Number(document.querySelector('iframe').contentWindow.LecturerDeck.getCurrentSlide().dataset.pubContentScale));
  expect(scale).toBeLessThan(0.95);
  await expect(state).toHaveText(`Slide content reduced to ${Math.round(scale*100)} %`);
  // A connection problem takes precedence and the notice returns afterwards.
  failed=true;await page.evaluate(()=>reconcile());await expect(state).toHaveText('Reconnecting…');
  failed=false;await page.evaluate(()=>reconcile());await expect(state).toHaveText(`Slide content reduced to ${Math.round(scale*100)} %`);
  await page.evaluate(()=>document.querySelector('iframe').contentWindow.LecturerDeck.slide(0));
  await expect(state).toBeHidden();
  // The deck itself carries no notice element.
  expect(await page.frameLocator('iframe').locator('[role=status]').count()).toBe(0);
 }finally{await browser.close();await server.close()}
});

test('Plain edits keep Reveal and rebind the session while structural edits reload',async()=>{
 const directory=path.join(root,'output/playwright/PT/preview-text');
 await fs.mkdir(directory,{recursive:true});
 const graphKey='a'.repeat(64),uuid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
 const context={graphKey,publicationUuid:uuid(1)};
 const shell=execFileSync(path.join(root,'.venv/bin/python'),['-c',
  "from app.presentation.native_preview import SHELL;print(SHELL)"],{cwd:root,encoding:'utf8'});
 await fs.writeFile(path.join(directory,'index.html'),shell.replace('CONTEXT',JSON.stringify(context)));
 const runtime='resources/runtime';
 await fs.cp(path.join(root,'app/renderer',runtime),path.join(directory,runtime),{recursive:true});
 // Use the renderer's script list so a new runtime dependency exercises Preview compatibility.
 const staged=execFileSync(path.join(root,'.venv/bin/python'),['-c',
  "from app.renderer.runtime import stage_runtime_html;print(stage_runtime_html('<head></head><body></body>'))"
 ],{cwd:root,encoding:'utf8'}).trim();
 const scripts=staged.split('<body>')[1].split('</body>')[0];
 const server=await serveDirectory(directory),browser=await chromium.launch(browserOptions);
 try{
  const page=await browser.newPage();
  let revision=1;
  const requests=[];
  await page.route('**/events/**',route=>route.fulfill({contentType:'text/event-stream',body:': connected\n\n'}));
  await page.route('**/api/publication/**',route=>route.fulfill({json:{
   available:true,revision,signature:String(revision),url:'/deck.html?d='+uuid(revision)}}));
  await page.route('**/api/session/**',route=>route.fulfill({json:{...context,
   generationId:route.request().url().split('/').pop(),state:'active',expiresAt:Date.now()/1000+60}}));
  await page.route('**/deck.html*',route=>{
   const generationId=new URL(route.request().url()).searchParams.get('d');
   requests.push(generationId);
   const text=['Old','New','<strong>Bold</strong>','<strong>Changed</strong>',
    'A <strong>Changed</strong> line','<strong>Changed</strong>',
    '<strong class="new-style">Changed</strong>'][Number(generationId.slice(-2))-1];
   return route.fulfill({contentType:'text/html',body:`<!doctype html>
    <html data-lecturer-context='${JSON.stringify({...context,generationId})}'>
    <head><link rel="stylesheet" href="resources/runtime/reveal.css"></head>
    <body><slide-deck><div data-lecturer-deck class="reveal"><div class="slides">
    <section class="pub-slide" id="one">First</section>
    <section class="pub-slide" id="two"><div class="pub-content">
    <div class="pub-node" data-kind="block" id="block"><div class="pub-body">${text}</div></div>
    <p class="fragment">Step</p></div></section></div></div></slide-deck>
    ${scripts}</body></html>`});
  });
  const ready=id=>page.waitForFunction(id=>{
   const win=document.querySelector('iframe').contentWindow;
   return win.LecturerDeck?.isReady()&&win.LecturerSession?.context.generationId===id&&
    win.document.documentElement.dataset.lecturerSession==='ready';
  },uuid(id));
  await page.goto(server.url+'/index.html#/2/0');
  await ready(1);
  await page.evaluate(()=>{window.original=document.querySelector('iframe').contentWindow.LecturerDeck;});
  const retained=()=>page.evaluate(()=>window.original===document.querySelector('iframe').contentWindow.LecturerDeck);
  revision=2;
  await page.evaluate(()=>reconcile());
  await ready(2);
  expect(await retained()).toBe(true);
  expect(requests).toEqual([uuid(1),uuid(2)]);
  await expect(page.frameLocator('iframe').locator('.pub-body')).toHaveText('New');
  await expect(page).toHaveURL(server.url+'/index.html#/2/0');
  revision=3;
  await page.evaluate(()=>reconcile());
  await ready(3);
  expect(await retained()).toBe(false);
  const strong=page.frameLocator('iframe').locator('.pub-body strong');
  await expect(strong).toHaveText('Bold');
  await page.evaluate(()=>{
   const win=document.querySelector('iframe').contentWindow;
   window.original=win.LecturerDeck;
   window.emphasis=win.document.querySelector('.pub-body strong');
   window.originalText=window.emphasis.firstChild;
  });
  revision=4;
  await page.evaluate(()=>reconcile());
  await ready(4);
  expect(await retained()).toBe(true);
  await expect(strong).toHaveText('Changed');
  expect(await page.evaluate(()=>window.emphasis.isConnected&&window.originalText===window.emphasis.firstChild)).toBe(true);
  for(const [id,expected] of [[5,'A Changed line'],[6,'Changed']]){
   revision=id;
   await page.evaluate(()=>reconcile());
   await ready(id);
   expect(await retained()).toBe(true);
   await expect(page.frameLocator('iframe').locator('.pub-body')).toHaveText(expected);
   expect(await page.evaluate(()=>window.emphasis.isConnected)).toBe(true);
  }
  expect(requests.slice(-3)).toEqual([uuid(4),uuid(5),uuid(6)]);
  revision=7;
  await page.evaluate(()=>reconcile());
  await ready(7);
  expect(await retained()).toBe(false);
  await expect(strong).toHaveClass('new-style');
  await expect(page).toHaveURL(server.url+'/index.html#/2/0');
 }finally{await browser.close();await server.close()}
});

for(const mode of ['direct','history']){
 test('Auto Generate shows edited slides before PDF completion in '+mode,async()=>{
  const browser=await chromium.launch(browserOptions);
  const child=spawn(path.join(root,'.venv/bin/python'),['tests/e2e/auto_preview.py',mode],{
   cwd:root,stdio:['pipe','pipe','inherit'],
  });
  const exited=once(child,'exit');
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
  const read=async()=>JSON.parse((await lines.next()).value);
  try{
   const page=await browser.newPage();
   const {url}=await read();
   await page.goto(url);
   await page.waitForFunction(()=>document.querySelector('iframe').contentWindow.LecturerDeck?.isReady());
   await page.evaluate(()=>{
    const win=document.querySelector('iframe').contentWindow,deck=win.LecturerDeck;
    const slide=deck.getSlides().find(s=>s.textContent.includes('M9-TEXT-TOKEN'));
    deck.slide(deck.getIndices(slide).h,0,0);
   });
   const visible=page.frameLocator('iframe').locator('section.present .fragment.visible').filter({hasText:'M9-TEXT-TOKEN'}).first();
   await expect(visible).toBeVisible();
   const position=page.url();
   const paint=async marker=>{
    await page.waitForFunction(marker=>document.querySelector('iframe').contentDocument
     ?.querySelector('section.present')?.textContent.includes(marker),marker,{timeout:60000});
    return page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(Date.now())))));
   };
   // The compiler barrier proves ordering even on a fast machine. Timing samples are opt-in.
   const samples=process.env.LECTURER_MEASURE_AUTO_PREVIEW==='1'?['Edit-one','Edit-two','Edit-three']:[];
   for(const marker of samples){
    child.stdin.write(marker+'\n');
    const [at,result]=await Promise.all([paint(marker),read()]);
    await expect(visible).toContainText(marker);
    expect(page.url()).toBe(position);
    console.log(mode,marker,'paint ms',at-result.startMs,'PDF ms',result.pdfMs,'revision',result.revision);
   }
   child.stdin.write('pause\n');
   expect(await read()).toEqual({compiling:true});
   await paint('pause');
   await expect(visible).toContainText('pause');
   expect(page.url()).toBe(position);
   await page.evaluate(()=>{window.beforePDF=document.querySelector('iframe').contentWindow.LecturerDeck;});
   let navigations=0;
   page.on('framenavigated',frame=>{if(frame.parentFrame())navigations++;});
   child.stdin.write('release\n');
   const final=await read();
   await page.evaluate(()=>reconcile());
   await page.waitForFunction(value=>revision===value,final.revision);
   expect(await page.evaluate(()=>window.beforePDF===document.querySelector('iframe').contentWindow.LecturerDeck)).toBe(true);
   await expect(visible).toContainText('pause');
   expect(page.url()).toBe(position);
   expect(navigations).toBe(0);
  }finally{
   // Stop browser requests before the driver removes the fixture output.
   try{await browser.close();}finally{child.stdin.end();}
   expect((await exited)[0]).toBe(0);
  }
 });
}
