import {test, expect, chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs/promises';
import {root} from '../runtime.mjs';
import {serveDirectory} from '../serve-directory.mjs';

test('neutral theme renders captured defaults, profile overrides and local decoration', async () => {
  test.setTimeout(180000);
  execFileSync(path.join(root,'.venv/bin/python'), ['scripts/neutral_theme_fixture.py'], {cwd:root});
  const browser=await chromium.launch({headless:true, executablePath:process.env.LECTURER_TEST_CHROMIUM || path.join(process.env.HOME,'.cache/ms-playwright/chromium-1208/chrome-linux64/chrome'), args:['--no-sandbox']});
  const results={};
  try {
    for (const variant of ['default','profile','custom']) {
      const dir=path.join(root,'output/playwright/neutral-theme',variant);
      const server=await serveDirectory(path.join(dir,'presentation'));
      const page=await browser.newPage({viewport:{width:1440,height:1000}});
      const errors=[];
      page.on('pageerror', e=>errors.push(e.message));
      page.on('response',r=>{if(r.status()>=400 && !r.url().endsWith('/favicon.ico'))errors.push(`${r.status()} ${r.url()}`)});
      try {
        await page.goto(server.url+'/index.html', {waitUntil:'networkidle'});
        await page.waitForFunction(()=>window.LecturerDeck?.isReady());
        await page.evaluate(()=>document.fonts.ready);
        await expect(page.locator('.brand-chrome,.right-rail,.bottom-rail')).toHaveCount(0);
        const title=await page.locator('section.present').evaluate(e=>({background:getComputedStyle(e).backgroundImage, color:getComputedStyle(e.querySelector('.title-banner'),'::before').backgroundColor}));
        expect(title.background).toBe(variant==='custom'?`url("${server.url}/template/cover.svg")`:'none');
        // The accent-bearing mark of a Plain Title Slide; the title itself has the text colour (refresh-suite-default-slides).
        expect(title.color).toBe(variant==='profile'?'rgb(36, 91, 120)':'rgb(27, 95, 122)');
        if(variant==='profile')expect(await page.locator('section.present .pub-meta-author').evaluate(e=>getComputedStyle(e).fontFamily)).toContain('DejaVu Sans Mono');
        await expect(page.locator('section.present .pub-title-content')).toContainText('A clear starting point');
        expect((await page.locator('section.present .pub-title-content').boundingBox()).height).toBeGreaterThan(20);
        await page.screenshot({path:path.join(dir,'title.png')});
        await page.evaluate(()=>window.LecturerDeck.slide(1));
        await page.waitForFunction(()=>getComputedStyle(document.querySelector('section.present')).transform==='none');
        const list=await page.locator('section.present').evaluate(e=>{
          const css=(selector,pseudo=null)=>getComputedStyle(e.querySelector(selector),pseudo);
          return {
            marker:css('.pub-slide-title','::before').content,
            list:css('.pub-bullets>.pub-cell').listStyleType,
            nested:css('.pub-bullets .pub-bullets>.pub-cell').listStyleType,
            ordered:css('ol').listStyleType,
            hiddenCells:[...e.querySelectorAll('.pub-children:not(.pub-bullets)>.pub-cell')].map(c=>getComputedStyle(c).display),
            link:css('a').color,
            surface:getComputedStyle(e).backgroundColor,
            font:getComputedStyle(e).fontFamily,
            text:getComputedStyle(e).color,
          };
        });
        expect(list.marker).toBe(variant==='custom'?'"—"':'""');
        expect(list.list).toBe(variant==='custom'?'square':'disc');
        expect(list.nested).toBe('circle');
        expect(list.ordered).toBe('decimal');
        expect(list.hiddenCells.every(display=>display!=='list-item')).toBe(true);
        expect(list.link).toBe(title.color);
        expect(list.surface).toBe(variant==='profile'?'rgb(250, 250, 250)':'rgb(255, 255, 255)');
        expect(list.text).toBe('rgb(32, 37, 43)');
        if(variant==='profile')expect(list.font).toContain('DejaVu Sans Mono');
        const sizes=variant==='default'?[{width:1440,height:1000},{width:940,height:712},{width:900,height:1200}]:[{width:1440,height:1000}];
        for(const size of sizes){
          await page.setViewportSize(size);
          await page.screenshot({path:path.join(dir,`lists-${size.width}.png`)});
          const bounds=await page.locator('section.present').boundingBox();
          expect(bounds.x).toBeGreaterThanOrEqual(-1);
          expect(bounds.y).toBeGreaterThanOrEqual(-1);
          expect(bounds.x+bounds.width).toBeLessThanOrEqual(size.width+1);
          expect(bounds.y+bounds.height).toBeLessThanOrEqual(size.height+1);
        }
        await page.setViewportSize({width:1440,height:1000});
        await page.evaluate(()=>window.LecturerDeck.slide(2));
        await page.waitForFunction(()=>getComputedStyle(document.querySelector('section.present')).transform==='none');
        const card=await page.locator('section.present .pub-view-card').evaluate(e=>({radius:getComputedStyle(e).borderRadius}));
        if(variant==='profile')expect(card.radius).toBe('0px');
        await page.screenshot({path:path.join(dir,'columns.png')});
        const tables=[];
        for(let slide=3;slide<11;slide++){
          await page.evaluate(n=>window.LecturerDeck.slide(n),slide);
          const styles=await page.locator('section.present table th').first().evaluate(e=>({color:getComputedStyle(e).color,border:getComputedStyle(e).borderTopColor}));
          tables.push(styles);
          expect(['rgb(32, 37, 43)',title.color,'rgb(255, 255, 255)']).toContain(styles.color);
          if(slide===3)expect(styles.border).toBe(title.color);
        }
        await page.evaluate(()=>window.LecturerDeck.slide(3));
        await page.waitForFunction(()=>getComputedStyle(document.querySelector('section.present')).transform==='none');
        await page.screenshot({path:path.join(dir,'table.png')});
        await page.evaluate(()=>window.LecturerDeck.slide(11));
        expect(await page.locator('section.present').evaluate(e=>getComputedStyle(e).backgroundImage)).toBe('none');
        expect(await page.locator('section.present>.pub-slide-background').evaluate(e=>getComputedStyle(e).backgroundColor)).toBe('rgb(230, 238, 241)');
        await page.evaluate(()=>window.LecturerDeck.slide(12));
        await expect(page.locator('[data-template-footer]')).toBeHidden();
        expect(errors).toEqual([]);
        results[variant]={title,list,card,tables,errors};
      } finally { await page.close(); await server.close(); }
    }
    await fs.writeFile(path.join(root,'output/playwright/neutral-theme/results.json'),JSON.stringify(results,null,2));
  } finally {await browser.close()}
});
