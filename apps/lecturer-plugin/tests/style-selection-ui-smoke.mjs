/** Render generated decorations against Logseq's native highlight rule. No graph writes. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import definition from '../config/schema.js';
import styles from '../config/styles.js';
import {resolveSchema} from '../src/model.js';
import {compileCss} from '../src/style-engine.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const schema=await resolveSchema(definition);
const uuid='11111111-1111-5111-8111-111111111111';
const child='22222222-2222-5222-8222-222222222222';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:820,height:650}});
const output=new URL('../output/playwright/selection/',import.meta.url);
await fs.mkdir(output,{recursive:true});
try {
  for(const theme of ['light','dark']) {
    const dark=theme==='dark';
    await page.setContent(`<!doctype html><style>
      :root{--ls-primary-background-color:${dark?'#202328':'#faf9f6'};--ls-secondary-background-color:${dark?'#292d33':'#f0eeea'};--ls-border-color:${dark?'#464c56':'#d8d3cc'};--ls-link-text-color:${dark?'#9bbfba':'#526c67'};--ls-block-highlight-color:${dark?'#30464f':'#d8eaf3'}}
      body{background:var(--ls-primary-background-color);color:${dark?'#e2e5e9':'#34312e'};font:17px/1.6 system-ui;padding:24px}
      /* Native Logseq rule, in a layer as in the bundled stylesheet. */
      @layer logseq{.block-highlight,.ls-block.selected,.ls-table-cell.selected{background-color:var(--ls-block-highlight-color,var(--rx-gray-04))}}
      </style><h1>Slide selection · ${theme}</h1>
      <section id="slide" class="ls-block" blockid="${uuid}">Selected slide
        <div id="child" class="ls-block" blockid="${child}">Independent child block</div>
      </section>
      <section id="reference" class="ls-block" originalblockid="${uuid}">Linked outline block</section>
      <div id="table-row" class="ls-block ls-table-row" blockid="${uuid}">Table title</div>
      <div class="ls-view-body"><div id="view-result" class="ls-block" blockid="${uuid}">View result</div></div>
      <div class="ls-preview-popup"><div id="preview" class="ls-block" originalblockid="${uuid}">Preview</div></div>
      <div class="property-value-container"><div id="property-reference" class="ls-block" originalblockid="${uuid}">Property reference</div></div>`);
    await page.addStyleTag({content:compileCss([
      {uuid,tagKeys:['slide'],values:{slide_type:'title'}},
      {uuid:child,tagKeys:['block'],values:{}}
    ],schema,styles)});
    const read=id=>page.locator('#'+id).evaluate(e=>({background:getComputedStyle(e).backgroundColor,border:getComputedStyle(e).borderLeftWidth,label:getComputedStyle(e,'::before').content}));
    const normal=await read('slide'),nested=await read('child');
    assert.equal(normal.border,'4px');
    assert.match(normal.label,/Title slide/);
    for(const id of ['table-row','view-result','preview','property-reference']){
      const surface=await read(id);
      assert.equal(surface.border,'0px',id);
      assert.equal(surface.background,'rgba(0, 0, 0, 0)',id);
      assert.equal(surface.label,'none',id);
    }
    for(const id of ['slide','reference','child']) {
      const baseline=await read(id);
      for(const state of ['selected','block-highlight','selected block-highlight']) {
        await page.locator('#'+id).evaluate((e,state)=>e.className='ls-block '+state,state);
        const highlighted=await read(id);
        assert.equal(highlighted.background,dark?'rgb(48, 70, 79)':'rgb(216, 234, 243)');
        assert.equal(highlighted.border,baseline.border);
        assert.equal(highlighted.label,baseline.label);
        if(id==='slide')assert.deepEqual(await read('child'),nested,'parent selection must preserve the child background');
      }
      await page.locator('#'+id).evaluate(e=>e.className='ls-block');
      assert.deepEqual(await read(id),baseline,'clearing selection restores the decoration');
    }
    await page.locator('#slide').evaluate(e=>e.classList.add('selected'));
    await page.locator('#reference').evaluate(e=>e.classList.add('block-highlight'));
    await page.screenshot({path:new URL(`${theme}.png`,output).pathname});
    console.log(`PASS: ${theme} selection, navigation highlight, references, nested blocks and deselection`);
  }
} finally {await browser.close();}
