import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {readFile,existsSync} from 'node:fs';
import {readFile as bytes} from 'node:fs/promises';
import {chromium,expect} from '@playwright/test';
import {digest} from '../src/files.mjs';

const root = path.join(import.meta.dirname,'../dist');
const mime = {'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.pdf':'application/pdf','.ttf':'font/ttf','.woff':'font/woff','.txt':'text/plain'};

test('a visitor can try the dice, read the handout and find installation',async t=>{
  const server = createServer((request,response)=>{
    const url = new URL(request.url,'http://localhost');
    const file = path.join(root,url.pathname,url.pathname.endsWith('/')?'index.html':'');
    readFile(file,(error,data)=>{
      if (error) return response.writeHead(404).end();
      response.writeHead(200,{'Content-Type':mime[path.extname(file)] || 'application/octet-stream'}).end(data);
    });
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const base = 'http://127.0.0.1:'+server.address().port;
  const browser = await chromium.launch({executablePath:process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(),args:['--no-sandbox']});
  t.after(()=>browser.close());
  const context = await browser.newContext();
  const problems = [];
  context.on('page',p=>p.on('pageerror',error=>problems.push(error.message)));
  context.on('response',response=>{
    if (response.status()>=400 || !response.url().startsWith(base+'/')) problems.push(response.url());
  });
  context.on('requestfailed',request=>problems.push(request.url()));
  const page = await context.newPage();
  const layout = async (width,route) => {
    await page.setViewportSize({width,height:900});
    await page.goto(base+route);
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()}));
    });
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' overflow at '+width);
    const header = page.getByRole('banner');
    await expect(header.getByRole('link',{name:'GitHub'})).toBeVisible();
    await expect(header.getByRole('link',{name:'Logseq Lecturer'})).toBeVisible();
    const centers = await header.locator('a').evaluateAll(links=>links.map(link=>{
      const {top,height} = link.getBoundingClientRect();
      return top+height/2;
    }));
    assert.equal(centers.length,5);
    assert.ok(Math.max(...centers)-Math.min(...centers)<2, 'Single header row at '+width);
    if (process.env.WEBSITE_PREVIEW) await page.screenshot({path:path.join(process.env.WEBSITE_PREVIEW,width+(route==='/'?'home':'guide')+'.png'),fullPage:true});
  };
  for (const width of [320,375,571,768,1024,1280,1440]) {
    await layout(width,'/installation/');
    await layout(width,'/');
    const guide = page.locator('nav').getByRole('link',{name:'User guide'});
    await expect(guide).toHaveAttribute('href','/docs/');
    await expect(page.locator('footer a[href="/docs/"]')).toBeVisible();
    await expect(page.getByRole('link',{name:'Logseq',exact:true})).toHaveAttribute('href','https://logseq.com/');
    const editor = page.getByRole('button',{name:'Enlarge the Slide ribbon in Logseq'});
    await editor.focus();
    await page.keyboard.press('Enter');
    const ribbon = page.locator('#editor-view img');
    await expect(ribbon).toBeVisible();
    await expect(ribbon).toHaveAttribute('src','/assets/dice-ribbon.png');
    await page.keyboard.press('Escape');
    await expect(ribbon).toBeHidden();
    await expect(editor).toBeFocused();
    const zoom = page.getByRole('button',{name:'Enlarge Logseq screenshot'});
    await zoom.click();
    const image = page.locator('#outline-view img');
    await expect(image).toBeVisible();
    assert.equal(await image.evaluate(img=>img.naturalWidth),1210);
    if (process.env.WEBSITE_PREVIEW && width === 1280)
      await page.screenshot({path:path.join(process.env.WEBSITE_PREVIEW,'logseq-preview.png')});
    await page.keyboard.press('Escape');
    await expect(image).toBeHidden();
    const install = page.getByRole('link',{name:'Installation',exact:true});
    await install.focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(base+'/installation/');
    await expect(page.locator('article')).toContainText('native DB graph');
    await expect(page.locator('article')).toContainText('F5');
  }
  for (const width of [320,375,1280]) {
    await page.setViewportSize({width,height:900});
    await page.goto(base+'/');
    await page.getByRole('link',{name:'Try the standalone dice App'}).click();
    await page.waitForURL(base+'/examples/dice/');
    await expect(page.getByRole('heading',{level:1})).toHaveText('Interactive Component Example: Dice Experiment');
    await expect(page.locator('.experiment > p')).toContainText('library of three web components');
    await page.getByRole('button',{name:'Roll 100',exact:true}).click();
    assert.equal(await page.evaluate(()=>!!window.LecturerDeck),false);
    for (const name of ['Histogram','Summary','Controls']) {
      const button = page.getByRole('button',{name,exact:true});
      await button.press('Enter');
      await expect(button).toHaveAttribute('aria-pressed','true');
      await expect(page.locator('#component-id')).toHaveText('experiment-'+name.toLowerCase());
      await expect(page.locator('#host .ld-experiment')).toHaveCount(1);
      await expect(page.locator('#host .ld-'+name.toLowerCase())).toHaveAttribute('data-samples','100');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow at '+width);
    }
    await page.getByText('How the components mount').click();
    await expect(page.locator('#markup')).toContainText('value="experiment-histogram"');
    await expect(page.locator('#markup')).not.toContainText('ld-experiment');
    await expect(page.locator('#source')).toBeVisible();
    await expect(page.locator('#source')).toHaveText((await page.locator('#mount-example').textContent()).trim());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Source overflow at '+width);
  }
  await page.getByRole('link',{name:'add your own component'}).click();
  await page.waitForURL(base+'/docs/app-components.html');
  await expect(page.locator('#build-your-own-app')).toBeVisible();
  await expect(page.getByRole('link',{name:'Open the standalone dice App'})).toHaveAttribute('href','https://logseq-lecturer.pages.dev/examples/dice/');
  await page.goto(base+'/');
  const guide = page.locator('nav').getByRole('link',{name:'User guide'});
  await guide.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(base+'/docs/');
  await expect(page.locator('main h1').first()).toContainText('Logseq Lecturer user guide');
  await page.goto(base+'/installation/');
  for (const [label,target] of [['upgrade instructions','updates.html'],['release guide','releases.html'],['Continue to the user guide','']]) {
    const link = page.getByRole('link',{name:label,exact:true});
    await expect(link).toHaveAttribute('href','/docs/'+target);
    assert.equal((await context.request.get(base+'/docs/'+target)).status(),200);
  }
  await page.getByText('Licenses').click();
  for (const link of await page.locator('article a[href^="/"]').all()) {
    const response = await context.request.get(base+await link.getAttribute('href'));
    assert.equal(response.status(),200);
    assert.match(await response.text(),/license|copyright/i);
  }
  await page.goto(base+'/');
  const [download] = await Promise.all([page.waitForEvent('download'),page.getByText('Download handout (PDF)').click()]);
  const pdf = await download.path();
  assert.equal(digest(await bytes(pdf)),digest(await bytes(path.join(root,'../examples/dice/handout.pdf'))));
  const text = execFileSync(existsSync('/usr/bin/pdftotext')?'/usr/bin/pdftotext':'pdftotext',[pdf,'-'],{encoding:'utf8'});
  assert.match(text,/prepared example/i);
  assert.match(text,/300 rolls/i);
  assert.equal(text.split('\f').filter(p=>p.trim()).length,6);
  const [deck] = await Promise.all([page.waitForEvent('popup'),page.getByText('View example presentation').click()]);
  await deck.waitForFunction(()=>window.LecturerDeck?.isReady());
  assert.equal(page.url(),base+'/');
  assert.equal(new URL(deck.url()).pathname,'/examples/dice/presentation/');
  assert.equal(await deck.evaluate(()=>window.LecturerDeck.getSlides().length),18);
  const show = n => deck.evaluate(i=>window.LecturerDeck.slide(i-1),n);
  await deck.waitForFunction(()=>document.documentElement.classList.contains('pub-code-highlighted'));
  await show(3);
  await deck.getByRole('button',{name:'Roll 100',exact:true}).click();
  await show(4);
  await expect(deck.locator('section.present .ld-histogram')).toHaveAttribute('data-samples','100');
  for(let n=5;n<=18;n++) await show(n);
  await expect(deck.locator('section.present')).toContainText('Try the standalone dice App');
  await show(7);
  await expect(deck.locator('section.present')).toContainText('mounts its web components');
  await show(17);
  await expect(deck.locator('section.present .pub-sources a[href="https://logseq-lecturer.pages.dev/examples/dice/"]')).toBeVisible();
  await deck.evaluate(()=>Promise.all([...document.images].map(image=>image.decode())));
  assert.deepEqual(problems,[]);
  assert.equal((await context.request.get(base+'/examples/dice/inventory.json')).status(),404);
});
