import {test, expect, chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {serveDirectory} from '../serve-directory.mjs';

const root=path.resolve(import.meta.dirname,'../../..');
let browser, pages, files;
const loads=new Map();
// Playwright filters /favicon.ico events and aborts those requests under page.route.
// Observe them at the actual server and serve test session data without interception.
const iconRequests=[];
test.beforeAll(async()=>{
  pages=createServer((req,res)=>{
    loads.set(req.url,(loads.get(req.url)||0)+1);
    if(req.url==='/favicon.ico'){
      iconRequests.push([req.url,req.headers.referer]);
      res.setHeader('Content-Type','image/svg+xml');
      return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="7"/></svg>');
    }
    if(req.url==='/Docs')res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Content-Type','text/html');
    res.end('<label>Sample rate <input></label>');
  });
  await new Promise(resolve=>pages.listen(0,'127.0.0.1',resolve));
  const folder=path.join(root,'output/playwright/browser-panes');
  execFileSync(process.env.LECTURER_ACCEPTANCE_PYTHON||path.join(root,'.venv/bin/python'),
    [path.join(root,'scripts/proof_browser_panes.py'),folder,'http://127.0.0.1:'+pages.address().port]);
  files=await serveDirectory(folder);
  browser=await chromium.launch({executablePath:process.env.LECTURER_TEST_CHROMIUM||chromium.executablePath(),args:['--no-sandbox']});
});
test.afterAll(async()=>{
  await browser?.close();
  await files?.close();
  pages?.closeAllConnections();
  pages?.close();
});

test('one live page, grouped tabs, focus and both enlargement levels', async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.log(error.message);});
  await page.goto(files.url+'/index.html');
  const go=async name=>page.evaluate(title=>{
    LecturerDeck.slide(LecturerDeck.getSlides().findIndex(s=>s.querySelector('.pub-slide-title')?.textContent.trim()===title));
  },name);
  await page.waitForFunction(()=>window.LecturerDeck?.isReady());
  await go('Browser lab');
  const button=name=>page.getByRole('button',{name,exact:true});
  const field=page.frameLocator('iframe[title="Sampling"]:visible').locator('input');
  await field.fill('440');
  expect(loads.has('/Docs')).toBe(false);
  await button('Sampling').click();
  await button('Split').click();
  await page.getByLabel('Place page').selectOption({label:'Console'});
  await button('Split Below').click();
  const divider=page.getByRole('separator').last();
  await divider.press('ArrowDown');
  await expect(divider).toHaveAttribute('aria-valuenow','55');
  await button('Console').click({button:'right'});
  await expect(button('Group Sampling + Console')).toHaveCount(1);
  await button('Group Sampling + Console').click();
  await button('Editor').click();
  await button('Docs').click();
  await expect(page.locator('iframe[title=Editor]')).toBeVisible();
  await expect(button('Open Docs in new tab')).toBeVisible();
  const [outside]=await Promise.all([page.waitForEvent('popup'),button('Open Docs in new tab').click()]);
  expect(await outside.evaluate(()=>window.opener===null)).toBe(true);
  await outside.close();
  await button('Sampling + Console').click();
  await expect(field).toHaveValue('440');
  await expect(page.getByRole('separator').last()).toHaveAttribute('aria-valuenow','55');
  await button('Hide addresses').click();
  await button('Maximize browser').click();
  await button('Split').click();
  await button('Maximize pane · Sampling').click();
  await expect(page.locator('iframe:visible')).toHaveCount(1);
  await button('Restore pane').click();
  await button('Restore browser').click();
  await expect(page.locator('.lb-address')).toHaveCount(0);
  await button('Split').click();
  await button('Ungroup Sampling + Console').click();
  await button('Console').click();
  await button('Split').click();
  await button('Move to tabs').click();
  await button('Split').click();
  await page.keyboard.press('Escape');
  await expect(button('Split')).toBeFocused();
  await button('Return to slide').click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('section.present .pub-slide-title')).toContainText('Embed');
  await expect(field).toHaveValue('440');
  expect(loads.get('/Sampling')).toBe(1);
  await go('Focus');
  await expect(field).toHaveValue('');
  await expect(page.locator('section.present .lb-address')).toHaveCount(0);
  await go('Browser lab');
  await expect(field).toHaveValue('440');
  expect(loads.get('/Sampling')).toBe(2);
  expect([...loads.keys()].some(url=>url.includes('Extra'))).toBe(false);
  expect(errors).toEqual([]);
  await page.close();
});

test('site icons wait for the page, follow its port and fall back without disturbing the page',async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  let misses=0;
  const missing=createServer((req,res)=>{
    if(req.url==='/favicon.ico'){
      misses++;
      return res.writeHead(404).end();
    }
    res.end('New preview');
  });
  await new Promise(resolve=>missing.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+pages.address().port;
  const other='http://127.0.0.1:'+missing.address().port;
  const before=iconRequests.length;
  const button=name=>page.getByRole('button',{name,exact:true});
  const go=title=>page.evaluate(name=>{
    LecturerDeck.slide(LecturerDeck.getSlides().findIndex(s=>s.querySelector('.pub-slide-title')?.textContent.trim()===name));
  },title);
  try {
    await page.goto(files.url+'/index.html');
    await page.waitForFunction(()=>window.LecturerDeck?.isReady());
    await expect(button('Editor').locator('.lb-icon')).toHaveText('∿');
    const icon=button('Console').locator('.lb-icon');
    await expect(icon).toHaveText('◎');
    await go('Embed');
    await expect(page.locator('iframe[title=Sampling]:visible')).toBeVisible();
    expect(iconRequests.length).toBe(before);
    await go('Browser lab');
    await button('Console').click();
    await expect(icon.locator('img')).toBeVisible();
    expect(iconRequests.slice(before)).toEqual([['/favicon.ico',undefined]]);
    await button('Edit address for Console').click();
    const address=page.getByRole('textbox',{name:'Address for Console'});
    await address.fill(other+'/plot?rate=3#chart');
    await address.press('Enter');
    await expect.poll(()=>misses).toBe(1);
    await expect(icon).toHaveText('◎');
    await expect(page.frameLocator('iframe[title=Console]').locator('body')).toContainText('New preview');
    await button('Restore original address for Console').click();
    await expect(icon.locator('img')).toHaveAttribute('src',origin+'/favicon.ico');
    await go('Focus');
    await expect(button('Sampling').locator('.lb-favicon')).toBeVisible();
    await go('Standalone');
    await expect(page.locator('section.present .pub-browser-icon img')).toBeVisible();
  } finally {
    await page.close();
    missing.closeAllConnections();
    missing.close();
  }
});

test('bounded standalone pages, equal shares and authored group proportions',async()=>{
  const page=await browser.newPage();
  await page.goto(files.url+'/index.html');
  await page.waitForFunction(()=>window.LecturerDeck?.isReady());
  for(const width of [1280,920,1680]){
    await page.setViewportSize({width,height:800});
    for(const title of ['Standalone','More','Grouped']){
      await page.evaluate(title=>LecturerDeck.slide(LecturerDeck.getSlides().findIndex(s=>s.querySelector('.pub-slide-title')?.textContent.trim()===title)),title);
      await page.waitForFunction(()=>document.querySelector('.present .lb-slot'));
      const sizes=await page.locator('section.present .pub-content').evaluate(box=>{
        const tracks=[...box.querySelectorAll('.lb-slot')].map(e=>e.offsetHeight);
        const outer=box.querySelector('.pub-children');
        return {tracks,remaining:outer.clientHeight-outer.lastElementChild.offsetTop-outer.lastElementChild.offsetHeight};
      });
      expect(Math.abs(sizes.remaining),JSON.stringify(sizes)).toBeLessThanOrEqual(2);
      expect(Math.min(...sizes.tracks)).toBeGreaterThan(80);
      if(title==='More')expect(Math.abs(sizes.tracks[0]-sizes.tracks[1])).toBeLessThanOrEqual(2);
      if(title==='Grouped')expect(Math.abs(sizes.tracks[1]+35-2*(sizes.tracks[2]+35))).toBeLessThanOrEqual(3);
    }
  }
  await page.close();
});

test('drag, reflow, restore, lock feedback and independent decks',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  await page.goto(files.url+'/index.html');
  await page.waitForFunction(()=>window.LecturerDeck?.isReady());
  const button=(name)=>page.getByRole('button',{name,exact:true});
  await button('Sampling').click();
  await button('Split').click();
  await button('Lock Sampling').click();
  await button('Docs').click();
  await expect(page.getByRole('status')).toContainText('Unlock');
  const divider=page.getByRole('separator');
  const box=await divider.boundingBox();
  await page.mouse.move(box.x+2,box.y+10);
  await page.mouse.down();
  await page.mouse.move(box.x+100,box.y+10);
  await page.mouse.up();
  const after=await divider.getAttribute('aria-valuenow');
  expect(Number(after)).toBeGreaterThan(55);
  const split=page.locator('section.present .lb-split');
  await page.setViewportSize({width:540,height:720});
  await expect(split).toHaveCSS('flex-direction','column');
  await page.setViewportSize({width:1280,height:720});
  await expect(split).toHaveCSS('flex-direction','row');
  await expect(divider).toHaveAttribute('aria-valuenow',after);
  await button('Split').click();
  await button('Restore original layout').click();
  await expect(divider).toHaveAttribute('aria-valuenow','50');
  const sample=p=>p.frameLocator('iframe[title=Sampling]').locator('input');
  await sample(page).fill('live');
  const second=await browser.newPage();
  await second.goto(files.url+'/index.html');
  await expect(sample(second)).toHaveValue('');
  await expect(sample(page)).toHaveValue('live');
  await button('Reload Sampling').click();
  await expect(sample(page)).toHaveValue('');
  await second.close();
  await page.close();
});

test('authorized bindings refresh idempotently and revoked sessions remove only private pages',async()=>{
  const page=await browser.newPage();
  page.setDefaultTimeout(7500);
  const context={graphKey:'a'.repeat(64),publicationUuid:'12345678-1111-2222-3333-123456789abc',generationId:'12345678-1111-2222-3333-123456789abd'};
  let config={...context,state:'active',sessionId:'fixture',browsers:{},expiresAt:Date.now()/1000+120};
  const pin='12345678-1111-2222-3333-123456789abf', seenPins=[];
  const folder=path.join(root,'output/playwright/browser-panes');
  const sessionFiles=await serveDirectory(folder,(req,res)=>{
    if(!req.url.startsWith('/api/session/'))return false;
    seenPins.push(new URL(req.url,files.url).searchParams.get('pin'));
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(config));
    return true;
  });
  page.once('close',()=>sessionFiles.close());
  const html=await readFile(path.join(folder,'index.html'),'utf8');
  expect(html).not.toContain('private-project');
  await writeFile(path.join(folder,'session.html'),html.replace('<html',"<html data-lecturer-context='"+JSON.stringify(context)+"'"));
  await page.goto(sessionFiles.url+'/session.html?pin='+pin);
  await page.waitForFunction(()=>window.LecturerDeck?.isReady());
  await page.evaluate(()=>LecturerDeck.slide(LecturerDeck.getSlides().findIndex(s=>s.querySelector('.pub-slide-title')?.textContent.trim()==='Private')));
  await expect(page.locator('.present .lb-slot').filter({hasText:'Code is unavailable.'})).toBeVisible();
  expect(html).not.toContain('private-preview');
  const [id,preview]=await page.locator('section.present [data-browser-plan]').evaluate(host=>{
    const plan=JSON.parse(host.dataset.browserPlan);
    return plan.tabs.map(tab=>plan.entries[tab].sourceUuid);
  });
  const url='http://127.0.0.1:'+pages.address().port+'/private?folder=private-project';
  config.projectSteps=true;
  config.browsers[id]={url:null,hint:'Open Services and apply Replace.'};
  await page.evaluate(()=>LecturerSession.refresh());
  await expect(page.locator('.present .lb-slot').filter({hasText:'apply Replace'})).toBeVisible();
  config.browsers[id]={url};
  config.browsers[preview]={url:url.split('?')[0]+'/one'};
  // The desktop operation changes the binding while the Slide stays open.
  const field=page.frameLocator('iframe[title=Code]').locator('input');
  await expect(page.locator('iframe[title=Code]')).toBeVisible();
  await field.fill('preserve');
  const view=page.locator('iframe[title=Preview]');
  await expect(view).toHaveAttribute('src',/one$/);
  const previewIcon=page.getByRole('button',{name:'Preview',exact:true}).locator('.lb-icon');
  await expect(previewIcon.locator('img')).toBeVisible();
  const edit=page.getByRole('button',{name:'Edit address for Preview',exact:true});
  await expect(page.getByRole('button',{name:'Edit address for Code',exact:true})).toHaveCount(0);
  await edit.click();
  const address=page.getByRole('textbox',{name:'Address for Preview'});
  const custom=config.browsers[preview].url+'?rate=8';
  await address.fill(custom);
  await page.evaluate(()=>LecturerSession.refresh());
  await expect(address).toHaveValue(custom);
  await address.press('Enter');
  await expect(view).toHaveAttribute('src',custom);
  await page.evaluate(()=>LecturerSession.refresh());
  await expect(view).toHaveAttribute('src',custom);
  await edit.click();
  await address.fill(custom+'9');
  config.browsers[preview].url=url.split('?')[0]+'/two';
  await page.evaluate(()=>LecturerSession.refresh());
  await expect(view).toHaveAttribute('src',/two$/);
  await expect(address).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Restore original address for Preview'})).toHaveCount(0);
  await edit.click();
  await address.fill(custom);
  await address.press('Enter');
  config.browsers[preview].url=null;
  await page.evaluate(()=>LecturerSession.refresh());
  await expect(view).toHaveCount(0);
  await expect(previewIcon).toHaveText('◎');
  await page.evaluate(()=>LecturerSession.refresh());
  await expect(field).toHaveValue('preserve');
  expect(seenPins.length).toBeGreaterThan(1);
  expect([...new Set(seenPins)]).toEqual([pin]);
  await expect(page.locator('.present .lb-host').first()).toHaveText(new URL(url).host);
  config={...config,generationId:'wrong'};
  await page.evaluate(()=>LecturerSession.refresh().catch(()=>{}));
  await expect(page.locator('iframe[title=Code]')).toHaveCount(0);
  await expect(page.locator('iframe[title=Reference]')).toBeVisible();
  await page.close();
});

test('both triple split dividers preserve the other pane and survive toggling URLs',async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  try {
    await page.goto(files.url+'/index.html');
    await page.waitForFunction(()=>window.LecturerDeck?.isReady());
    const button=name=>page.getByRole('button',{name,exact:true});
    await button('Editor').click();
    await button('Split').click();
    await page.getByLabel('Place page').selectOption({label:'Sampling'});
    await expect(button('Split Left')).toBeDisabled();
    await button('Three columns').click();
    const dividers=page.getByRole('separator');
    const widths=()=>page.locator('section.present .lb-pane').evaluateAll(nodes=>nodes.map(n=>n.offsetWidth));
    for(let i=0;i<5;i++)await dividers.first().press('ArrowRight');
    const first=await widths();
    await dividers.last().press('ArrowRight');
    const second=await widths();
    expect(second[0]).toBe(first[0]);
    expect(second[1]).toBeGreaterThan(first[1]);
    await page.locator('section.present [data-action=addresses]').click();
    expect(await widths()).toEqual(second);
  } finally {await page.close();}
});

test('edit and restore a live address without exposing parameters or changing adjacent panes',async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(5000);
  const other=createServer((req,res)=>res.end('Changed port'));
  await new Promise(resolve=>other.listen(0,'127.0.0.1',resolve));
  try {
    await page.goto(files.url+'/index.html');
    await page.waitForFunction(()=>window.LecturerDeck?.isReady());
    const button=name=>page.getByRole('button',{name,exact:true});
    const edit=button('Edit address for Sampling');
    const address=page.getByRole('textbox',{name:'Address for Sampling'});
    const frame=page.locator('iframe[title=Sampling]:visible');
    const original=await frame.getAttribute('src');
    const editor=page.frameLocator('iframe[title=Editor]').locator('input');
    const sample=page.frameLocator('iframe[title=Sampling]:visible').locator('input');
    await editor.fill('keep this');
    await sample.fill('preserve');
    await edit.click();
    await expect(address).toHaveValue(original);
    await address.fill('javascript:alert(1)');
    await address.press('Enter');
    await expect(address).toHaveAttribute('aria-invalid','true');
    await expect(page.getByRole('status')).toContainText('HTTP');
    await address.press('Escape');
    await expect(edit).toBeFocused();
    await expect(sample).toHaveValue('preserve');
    await edit.press('Enter');
    await address.fill(original+'?rate=2');
    await address.press('Enter');
    await expect(frame).toHaveAttribute('src',original+'?rate=2');
    const go=title=>page.evaluate(name=>{
      LecturerDeck.slide(LecturerDeck.getSlides().findIndex(s=>s.querySelector('.pub-slide-title')?.textContent.trim()===name));
    },title);
    await go('Embed');
    await expect(frame).toHaveAttribute('src',original+'?rate=2');
    await expect(page.locator('section.present .lb-address')).toHaveCount(0);
    await go('Focus');
    await button('Show addresses').click();
    await edit.click();
    await expect(address).toHaveValue(original);
    await address.press('Escape');
    await go('Browser lab');
    await expect.poll(()=>loads.get('/Sampling?rate=2')).toBe(1);
    await expect(edit).toHaveText(new URL(original).host);
    await button('Reload Sampling').click();
    await expect.poll(()=>loads.get('/Sampling?rate=2')).toBe(2);
    await edit.click();
    await expect(address).toHaveValue(original+'?rate=2');
    const next='http://127.0.0.1:'+other.address().port+'/plot?rate=3#chart';
    await address.fill(next);
    await button('Go to address for Sampling').click();
    await expect(frame).toHaveAttribute('src',next);
    await expect(page.locator('iframe[title=Sampling][hidden]')).toHaveAttribute('src',original);
    await expect(page.frameLocator('iframe[title=Sampling]:visible').locator('body')).toContainText('Changed port');
    await expect(edit).toHaveText(new URL(next).host);
    await expect(page.locator('.present .lb-address').last()).not.toContainText('rate=3');
    await edit.click();
    await address.fill(original);
    await address.press('Tab');
    await page.keyboard.press('Tab');
    await expect(address).toHaveCount(0);
    await expect(frame).toHaveAttribute('src',next);
    await button('Hide addresses').click();
    await button('Show addresses').click();
    const [opened]=await Promise.all([page.waitForEvent('popup'),button('Open Sampling in new tab').click()]);
    await expect(opened).toHaveURL(next);
    await opened.close();
    await button('Docs').click();
    await button('Sampling').click();
    await expect(frame).toHaveAttribute('src',next);
    await button('Restore original address for Sampling').click();
    await expect(frame).toHaveAttribute('src',original);
    await expect(editor).toHaveValue('keep this');
  } finally {
    await page.close();
    other.closeAllConnections();
    other.close();
  }
});
