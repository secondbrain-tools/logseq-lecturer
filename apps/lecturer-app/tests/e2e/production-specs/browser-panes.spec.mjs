import {test, expect, chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {serveDirectory} from '../serve-directory.mjs';

const root=path.resolve(import.meta.dirname,'../../..');
let browser, pages, files;
const loads=new Map();
test.beforeAll(async()=>{
  pages=createServer((req,res)=>{
    loads.set(req.url,(loads.get(req.url)||0)+1);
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
  await page.route('**/api/session/**',route=>{
    seenPins.push(new URL(route.request().url()).searchParams.get('pin'));
    return route.fulfill({json:config});
  });
  const folder=path.join(root,'output/playwright/browser-panes');
  const html=await readFile(path.join(folder,'index.html'),'utf8');
  expect(html).not.toContain('private-project');
  await writeFile(path.join(folder,'session.html'),html.replace('<html',"<html data-lecturer-context='"+JSON.stringify(context)+"'"));
  await page.goto(files.url+'/session.html?pin='+pin);
  await page.waitForFunction(()=>window.LecturerDeck?.isReady());
  await page.evaluate(()=>LecturerDeck.slide(LecturerDeck.getSlides().findIndex(s=>s.querySelector('.pub-slide-title')?.textContent.trim()==='Private')));
  await expect(page.locator('.present .lb-slot').filter({hasText:'Code is unavailable.'})).toBeVisible();
  expect(html).not.toContain('private-preview');
  const [id,preview]=await page.locator('section.present [data-browser-plan]').evaluate(host=>{
    const plan=JSON.parse(host.dataset.browserPlan);
    return plan.tabs.map(tab=>plan.entries[tab].sourceUuid);
  });
  const url='http://127.0.0.1:'+pages.address().port+'/private?folder=private-project';
  config.browsers[id]={url};
  config.browsers[preview]={url:url.split('?')[0]+'/one'};
  await page.evaluate(()=>LecturerSession.refresh());
  const field=page.frameLocator('iframe[title=Code]').locator('input');
  await expect(page.locator('iframe[title=Code]')).toBeVisible();
  await field.fill('preserve');
  const view=page.locator('iframe[title=Preview]');
  await expect(view).toHaveAttribute('src',/one$/);
  config.browsers[preview].url=url.split('?')[0]+'/two';
  await page.evaluate(()=>LecturerSession.refresh());
  await expect(view).toHaveAttribute('src',/two$/);
  config.browsers[preview].url=null;
  await page.evaluate(()=>LecturerSession.refresh());
  await expect(view).toHaveCount(0);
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
