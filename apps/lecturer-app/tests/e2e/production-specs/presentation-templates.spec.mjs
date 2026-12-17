import {test,expect,chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {root} from '../runtime.mjs';
import {serveDirectory} from '../serve-directory.mjs';

test('Suite Default renders authored content and navigation in the shared frame', async()=>{
 test.setTimeout(120000);
 execFileSync(path.join(root,'.venv/bin/python'),['scripts/presentation_template_fixture.py'],{cwd:root});
 const browser=await chromium.launch({
  executablePath:process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(),
  args:['--no-sandbox'],
 });
 const server=await serveDirectory(path.join(root,'output/playwright/PT/suite-default'));
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&!response.url().endsWith('/favicon.ico'))missing.push(response.url());});
  await page.goto(server.url+'/index.html',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.LecturerDeck?.isReady());
  await expect(page.locator('.reveal')).toHaveCount(1);
  expect(await page.evaluate(()=>LecturerDeck.getConfig().width)).toBe(1600);
  const ids=await page.locator('[id]').evaluateAll(elements=>elements.map(element=>element.id));
  expect(new Set(ids).size).toBe(ids.length);
  await expect(page.locator('section.pub-slide')).toHaveCount(6);
  await expect(page.locator('.title-banner .pub-title-content')).toContainText('LLM-assisted software development');
  await expect(page.locator('[data-template-footer]')).toBeHidden();
  await page.evaluate(()=>LecturerDeck.slide(1));
  for (const token of ['LEFT COLUMN','NESTED A','NESTED B','RIGHT COLUMN']) {
   await expect(page.locator('section.present .pub-content')).toContainText(token);
  }
  await expect(page.locator('[data-template-footer]')).toBeVisible();
  await page.evaluate(()=>LecturerDeck.slide(2));
  await expect(page.locator('section.present .pub-content')).toContainText('SEQUENCE ZERO');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('section.present .pub-content')).toContainText('SEQUENCE ONE');
  await expect(page.locator('[data-template-footer] .right')).toHaveText('4 / 6');
  await page.evaluate(()=>LecturerDeck.slide(5));
  await expect(page.locator('section.present')).toHaveAttribute('data-hide-chrome','true');
  await expect(page.locator('[data-template-footer]')).toBeHidden();
  expect(errors).toEqual([]);
  expect(missing).toEqual([]);
 } finally {
  await server.close();
  await browser.close();
 }
});

test('presentation contents fit their placement and preserve link and focus order', async ({}, info) => {
 test.setTimeout(120000);
 const output=info.outputPath('contents');
 execFileSync(path.join(root,'.venv/bin/python'),['scripts/presentation_contents_fixture.py', output],{cwd:root});
 const browser=await chromium.launch({
  executablePath:process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(), args:['--no-sandbox'],
 });
 try {
  for (const variant of ['shared','themed','static']) {
   const server=await serveDirectory(path.join(output,variant));
   const page=await browser.newPage({viewport:{width:1440,height:1000}});
   try {
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(server.url+'/index.html',{waitUntil:'networkidle'});
    const automatic=page.locator('.pub-generated-slide .pub-toc-lists');
    const initialRoadmap=automatic.getByRole('navigation',{name:'Presentation roadmap'});
    const initialChapter=automatic.getByRole('navigation',{name:'Chapter contents'});
    const placement=page.locator('section').filter({hasText:'Authored body'}).filter({has:page.locator('.pub-toc-lists')}).last();
    const navigate=async locator=>locator.evaluate(node=>{
     const slide=node.closest('section.pub-slide');
     if (window.LecturerDeck) {
      const {h,v}=LecturerDeck.getIndices(slide);
      LecturerDeck.slide(h,v);
     }
    });
    if (variant!=='static') await page.waitForFunction(()=>window.LecturerDeck?.isReady());
    await expect(initialRoadmap.locator('a')).toHaveText(['Introduction','Methods','Results']);
    await expect(initialChapter.locator('a')).toHaveCount(24);
    if (variant==='themed') {
     const headingStyle=heading=>heading.evaluate(el=>({
      color:getComputedStyle(el).color,
      marker:getComputedStyle(el,'::before').content,
     }));
     const themedStyle=await headingStyle(placement.locator('.pub-toc-list h2').first());
     expect(themedStyle).toEqual({color:'rgb(215, 25, 60)',marker:'"I"'});
     expect(await headingStyle(initialRoadmap.locator('h2'))).toEqual(themedStyle);
     expect(await headingStyle(initialChapter.locator('h2'))).toEqual(themedStyle);
     await page.screenshot({path:info.outputPath('themed-generated.png')});
    }
    const bounds=async lists=>lists.locator('nav').evaluateAll(navs=>navs.map(nav=>{
     const {x,y,width}=nav.getBoundingClientRect();
     return {x,y,width};
    }));
    const [left,right]=await bounds(automatic);
    expect(Math.abs(right.y-left.y)).toBeLessThan(2);
    expect(right.x).toBeGreaterThan(left.x+left.width);
    await initialRoadmap.getByRole('link',{name:'Results'}).focus();
    await page.keyboard.press('Tab');
    await expect(initialChapter.locator('a').first()).toBeFocused();
    await initialChapter.locator('a').last().focus();
    await expect(initialChapter.locator('a').last()).toBeFocused();
    await expect(initialChapter.locator('a').last()).toBeInViewport();
    const methodsLink=initialRoadmap.getByRole('link',{name:'Methods'});
    const destination=await methodsLink.getAttribute('href');
    await methodsLink.click();
    if (variant==='static') {
     await expect.poll(()=>page.evaluate(()=>location.hash)).toBe(destination);
    } else {
     await expect(page.locator('section.present')).toHaveAttribute('id',destination.slice(1));
     await page.goBack();
     await expect(initialRoadmap).toBeVisible();
    }
    await navigate(placement.locator('.pub-toc-lists'));
    const narrow = placement.locator('.pub-toc-lists');
    const [first,second]=await bounds(narrow);
    expect(second.y).toBeGreaterThan(first.y);
    expect(Math.abs(second.x-first.x)).toBeLessThan(2);
    await expect(placement.getByRole('link',{name:'Methods',exact:true})).toHaveAttribute('aria-current','location');
    await expect(placement.getByRole('navigation',{name:'Chapter contents'}).locator('a')).toHaveText(['Methods details']);
    const stacked=page.locator('section').filter({has:page.locator('h1.pub-slide-title',{hasText:'Methods details'})}).last().locator('.pub-toc-lists');
    await navigate(stacked);
    const [upper,lower]=await bounds(stacked);
    expect(lower.y).toBeGreaterThan(upper.y);
    await expect(stacked.locator('[aria-current]')).toHaveCount(0);
    if (variant==='themed') {
     await expect(page.locator('link[href="themes/fixture-banner/appearance.css"]')).toHaveCount(1);
    }
    await page.screenshot({path:info.outputPath(variant+'.png')});
    expect(errors).toEqual([]);
   } finally {
    await page.close();
    await server.close();
   }
  }
 } finally {
  await browser.close();
 }
});

test('generated contents participate in Reveal transitions in both directions', async ({}, info) => {
 test.setTimeout(120000);
 const output=info.outputPath('contents-transitions');
 execFileSync(path.join(root,'.venv/bin/python'),['scripts/presentation_contents_fixture.py', output, '--transitions'],{cwd:root});
 const browser=await chromium.launch({
  executablePath:process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(), args:['--no-sandbox'],
 });
 try {
  for (const effect of ['slide','fade','none']) {
   const server=await serveDirectory(path.join(output,effect));
   const page=await browser.newPage({reducedMotion:'no-preference'});
   try {
    await page.goto(server.url+'/index.html');
    await page.waitForFunction(()=>window.LecturerDeck?.isReady());
    const generated=page.locator('section.pub-generated-slide');
    await expect(generated).toHaveCount(2);
    await expect(generated.and(page.locator('.pub-slide-standard[data-slide-type="standard"]'))).toHaveCount(2);
    await expect(generated.first()).toHaveAttribute('data-transition',effect);
    await expect(generated.last()).toHaveAttribute('data-transition',effect);
    await expect(page.locator('section').filter({has:page.getByRole('navigation',{name:'Inline roadmap',includeHidden:true})}))
     .toHaveAttribute('data-transition','fade');
    for (const [from,to] of [[0,1],[1,2],[2,1],[1,0],[2,3],[3,4],[4,3],[3,2]]) {
     const observed=await page.evaluate(async ({from,to})=>{
      const deck=window.LecturerDeck, slides=deck.getSlides();
      const navigate=index=>{const {h,v}=deck.getIndices(slides[index]);deck.slide(h,v);};
      const frames=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const settle=async()=>{
       await frames();
       await Promise.allSettled(slides.flatMap(slide=>slide.getAnimations().map(animation=>animation.finished)));
      };
      navigate(from);
      await settle();
      const generated=[slides[from],slides[to]].find(slide=>slide.classList.contains('pub-generated-slide'));
      navigate(to);
      await frames();
      const properties=generated.getAnimations().map(animation=>animation.transitionProperty);
      await settle();
      return {properties,destination:slides.indexOf(deck.getCurrentSlide())};
     },{from,to});
     expect(observed.destination).toBe(to);
     if (effect==='none') expect(observed.properties).toEqual([]);
     else expect(observed.properties).toContain(effect==='fade'?'opacity':'transform');
    }
   } finally {
    await page.close();
    await server.close();
   }
  }
 } finally {
  await browser.close();
 }
});

// retire-image-text-fields: a picture with a contents list is a block of its own.
test('a picture stands beside a contents list in Columns, or lies behind it as a Block background', async ({}, info) => {
 const output=info.outputPath('contents-pictures');
 execFileSync(path.join(root,'.venv/bin/python'),['scripts/presentation_contents_fixture.py', output],{cwd:root});
 const server=await serveDirectory(path.join(output,'shared'));
 const browser=await chromium.launch({executablePath:process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(), args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:1600,height:900}});
  await page.goto(server.url+'/index.html',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.LecturerDeck?.isReady());
  await page.evaluate(()=>LecturerDeck.configure({transition:'none',backgroundTransition:'none'}));
  await page.addStyleTag({content:'.reveal .slides section{transition:none!important;animation:none!important}'});
  const open=async title=>{
   await page.evaluate(title=>{
    const slide=[...document.querySelectorAll('section.pub-slide')].find(node=>node.querySelector('h1.pub-slide-title')?.textContent.trim()===title);
    const {h,v}=LecturerDeck.getIndices(slide);LecturerDeck.slide(h,v);
   },title);
   return page.locator('section.present').last();
  };
  let slide=await open('Results first');
  const image=await slide.locator('img').boundingBox(), list=await slide.locator('.pub-toc-lists').boundingBox();
  expect(image.width).toBeGreaterThan(50);
  expect(image.x+image.width).toBeLessThanOrEqual(list.x+1);
  slide=await open('Results on paper');
  const behind=await slide.evaluate(node=>{
   const layer=node.querySelector('.pub-block-background'), media=layer.querySelector('img'), lists=node.querySelector('.pub-toc-lists');
   const box=lists.getBoundingClientRect(), link=lists.querySelector('a'), point=link.getBoundingClientRect(), area=layer.getBoundingClientRect();
   let dimmed=1;for(let item=lists;item&&item!==node;item=item.parentElement)dimmed*=Number(getComputedStyle(item).opacity);
   let shown=1;for(let item=media;item&&item!==node;item=item.parentElement)shown*=Number(getComputedStyle(item).opacity);
   return {covers:area.left<=box.left+1&&area.right>=box.right-1&&area.top<=box.top+1&&area.bottom>=box.bottom-1,
    top:document.elementFromPoint(point.x+point.width/2,point.y+point.height/2)===link||link.contains(document.elementFromPoint(point.x+point.width/2,point.y+point.height/2)),list:dimmed,image:shown,loaded:media.naturalWidth>0};
  });
  expect(behind).toEqual({covers:true,top:true,list:1,image:expect.closeTo(.3,2),loaded:true});
 } finally { await browser.close(); await server.close(); }
});
