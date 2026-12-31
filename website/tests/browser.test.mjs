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
const releases = 'https://github.com/secondbrain-tools/logseq-lecturer/releases';

async function checkInstallation(page,base) {
  function inOrder(text,steps) {
    let start = 0;
    for (const step of steps) {
      const index = text.indexOf(step,start);
      assert.ok(index >= 0,'Missing or out of order: '+step);
      start = index + step.length;
    }
  }
  const checkRoute = async content => {
    const text = await content.innerText();
    const heading = 'Other ways to install';
    await expect(content.getByRole('heading',{name:heading})).toBeVisible();
    const boundary = text.lastIndexOf(heading);
    const main = text.slice(0,boundary);
    inOrder(main,['Marketplace','Lecturer','Installed','enabled','version','AppImage',
      'Settings…','Setup','Review and install','Install now','Up to date','HTTP API','token','F5','Logseq: connected']);
    assert.doesNotMatch(main,/developer mode|unpacked|\.zip|npm run/i);
    inOrder(main,['Marketplace','cached','All','Refresh lists','quit Logseq','search for Lecturer again']);
    inOrder(text.slice(boundary),['ZIP','logseq-lecturer-plugin.zip','source']);
    await expect(content.getByRole('link',{name:'GitHub Releases',exact:true})).toHaveAttribute('href',releases);
  };
  const article = page.locator('article');
  await checkRoute(article);
  const guide = article.getByRole('link',{name:'Install and connect',exact:true});
  await expect(guide).toHaveAttribute('href','/docs/install.html');
  await guide.press('Enter');
  await page.waitForURL(base+'/docs/install.html');
  const chapter = page.locator('main');
  await checkRoute(chapter);
  await expect(chapter.locator('#load-the-plugin-in-logseq')).toBeVisible();
  await expect(chapter.locator('a[href="ribbons.html#save-your-edits"]')).toBeVisible();
  await expect(chapter).toContainText('Load unpacked plugin');
  await expect(chapter).toContainText('npm run build');
  await page.goBack();
  await article.getByRole('link',{name:'upgrade instructions'}).press('Enter');
  await page.waitForURL(base+'/docs/updates.html');
  inOrder(await chapter.innerText(),['Back up','Marketplace','Check update','unpacked','replace','desktop app','Settings…','Setup']);
}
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
    if (width === 375 || width === 1280) await checkInstallation(page,base);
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
  await expect(page.locator('main a[href="present-live.html"]')).toHaveText('Present your slides');
  assert.equal(existsSync(path.join(root,'docs/demo.html')),false);
  assert.ok(existsSync(path.join(root,'docs/present-live.html')));
  assert.ok(existsSync(path.join(root,'docs/images/speaker-view.png')));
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
  assert.match(text,/Does the tallest bar match\s+your guess\?/);
  assert.match(text,/Open speaker view/);
  assert.doesNotMatch(text,/Ask the audience what they can see/);
  assert.equal(text.split('\f').filter(p=>p.trim()).length,6);
  const [deck] = await Promise.all([page.waitForEvent('popup'),page.getByText('View example presentation').click()]);
  await deck.waitForFunction(()=>window.LecturerDeck?.isReady());
  assert.equal(page.url(),base+'/');
  assert.equal(new URL(deck.url()).pathname,'/examples/dice/presentation/');
  assert.equal(await deck.evaluate(()=>window.LecturerDeck.getSlides().length),18);
  const show = n => deck.evaluate(i=>window.LecturerDeck.slide(i-1),n);
  await deck.waitForFunction(()=>document.documentElement.classList.contains('pub-code-highlighted'));
  await show(3);
  const current = deck.locator('section.present');
  await expect(current).toContainText('Which sum do you think will come up most often?');
  await expect(current).toContainText('Keep 2 dice selected. Press Roll a few times, or press Roll 100');
  await current.getByRole('button',{name:'Roll',exact:true}).click();
  await expect(current.locator('.ld-counter b')).toHaveText('1');
  await current.getByRole('button',{name:'Reset',exact:true}).click();
  await expect(current.locator('.ld-counter b')).toHaveText('0');
  await deck.getByRole('button',{name:'Roll 100',exact:true}).click();
  await show(4);
  await expect(current).toContainText('Does the tallest bar match your guess?');
  await expect(deck.locator('section.present .ld-histogram')).toHaveAttribute('data-samples','100');
  for(let n=5;n<=8;n++) await show(n);
  const step = () => deck.evaluate(()=>window.LecturerDeck.nextFragment());
  const view = current.locator('.pub-sequence-current');
  for(const [index,title] of ['Plain Logseq','Compact controls','Slide ribbon'].entries()){
    if(index) await step();
    const image = view.locator('img');
    await expect(image).toBeVisible();
    const caption = view.locator('figcaption');
    await expect(caption).toHaveText(`Figure ${index+1}: ${title}`);
    const bounds = await image.boundingBox();
    assert.ok((await caption.boundingBox()).y >= bounds.y + bounds.height - 1);
    assert.ok(await image.evaluate(img=>img.offsetWidth >= .78 * img.closest('.pub-overlay').clientWidth));
  }
  await show(9);
  await expect(current).toContainText('Lay out your content');
  const chart = current.getByAltText(/histogram slide with the live chart/);
  await chart.hover();
  const bounds = await chart.boundingBox();
  assert.ok(await chart.evaluate(img=>img.offsetWidth >= .83 * img.closest('.pub-cell').clientWidth));
  assert.deepEqual(await chart.locator('..').boundingBox(),bounds);
  const x = bounds.x - 12, y = bounds.y + bounds.height / 2;
  assert.equal(await deck.evaluate(([x,y])=>document.elementFromPoint(x,y).closest('.pub-lightbox') === null,[x,y]),true);
  await deck.mouse.click(x,y);
  await expect(deck.locator('dialog.pub-lightbox-dialog')).toHaveCount(0);
  const ratio = current.getByAltText(/Layout options open/);
  await expect(ratio).toBeHidden();
  await step();
  await expect(ratio).toBeVisible();
  assert.deepEqual(await chart.boundingBox(),bounds);
  await ratio.click();
  const dialog = deck.locator('dialog.pub-lightbox-dialog');
  await expect(dialog).toBeVisible();
  await deck.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(ratio).toBeVisible();
  await show(10);
  await show(11);
  await expect(current).toContainText('Press ? for keyboard shortcuts');
  await checkEnlargement(deck,current);
  await show(12);
  await show(13);
  await expect(current).toContainText('a live web component tracks your rolls');
  await expect(current).toContainText('a custom chart shows 300 sample rolls');
  await show(14);
  await expect(current).toContainText('Set content visibility');
  for(const label of ['Document fallback','Presentation only','speaker notes'])
    await expect(current).toContainText(label);
  await show(15);
  await expect(current).toContainText('Press S to open speaker view.');
  await expect(current.locator('aside.notes')).toBeHidden();
  const [speaker] = await Promise.all([deck.waitForEvent('popup',{timeout:10000}),deck.keyboard.press('s')]);
  const notes = speaker.locator('.speaker-controls-notes');
  await expect(notes).toContainText('Ask the audience what they can see.');
  await expect(notes).toBeVisible();
  const preview = id => speaker.frameLocator('#'+id+' iframe').locator('section.present');
  await expect(preview('current-slide')).toContainText('Open speaker view');
  await expect(preview('upcoming-slide')).toContainText('Connect Logseq to the Lecturer app');
  await show(14);
  await expect(notes).toContainText('Select a bar and try the 95% range.');
  await expect(preview('current-slide')).toContainText('Set content visibility');
  await speaker.keyboard.press('ArrowRight');
  await expect(current).toContainText('Open speaker view');
  await expect(notes).toContainText('Ask the audience what they can see.');
  await show(16);
  await expect(notes).toBeHidden();
  await speaker.close();
  for(let n=17;n<=18;n++) await show(n);
  await expect(deck.locator('section.present')).toContainText('Try the standalone dice App');
  await show(7);
  await expect(deck.locator('section.present')).toContainText('mounts its web components');
  await show(17);
  await expect(deck.locator('section.present .pub-sources a[href="https://logseq-lecturer.pages.dev/examples/dice/"]')).toBeVisible();
  await deck.evaluate(()=>Promise.all([...document.images].map(image=>image.decode())));
  assert.deepEqual(problems,[]);
  assert.equal((await context.request.get(base+'/examples/dice/inventory.json')).status(),404);
});

async function checkEnlargement(deck,current) {
  const grid = current.locator('.pub-lightbox');
  const dialog = deck.locator('dialog.pub-lightbox-dialog');
  await grid.click();
  await expect(dialog.locator('button')).toHaveCount(0);
  for(const [width,height] of [[390,844],[1280,720]]){
    await deck.setViewportSize({width,height});
    const bounds = await dialog.locator('img').boundingBox();
    assert.equal(bounds.width,Math.min(width,height));
    assert.equal(bounds.height,bounds.width);
  }
  await deck.keyboard.press('q');
  await deck.mouse.move(400,140);
  await expect(dialog.locator('#reveal-laserpointer-dot')).toBeVisible();
  await deck.keyboard.press('q');
  await deck.keyboard.press('r');
  await deck.mouse.down();
  await deck.mouse.move(550,250,{steps:4});
  await deck.mouse.up();
  const rectangle = dialog.locator('.reveal-rectdraw-rect');
  await expect(rectangle).toBeVisible();
  assert.deepEqual(await rectangle.boundingBox(),{x:400,y:140,width:150,height:110});
  await deck.keyboard.press('c');
  await expect(rectangle).toHaveCount(0);
  await deck.mouse.click(10,100);
  await expect(dialog).toHaveCount(0);
  await expect(grid).toBeFocused();
  await grid.click();
  await dialog.locator('img').click();
  await expect(dialog).toHaveCount(0);
  await expect(current).toContainText('Enlarge a diagram');
  await deck.keyboard.press('Shift+/');
  await expect(deck.locator('.overlay')).toContainText('Toggle rectangle drawing');
  await deck.keyboard.press('Escape');
}
