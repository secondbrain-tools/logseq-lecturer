// Exercise the generated standalone file, including the Three.js renderer and
// the same projection in a browser with WebGL disabled.
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const url = pathToFileURL('output/dice-preview/index.html').href;
const browser = await chromium.launch();
try {
  for (const renderer of ['webgl', 'canvas']) {
    const page = await browser.newPage({ viewport: {width:1280, height:720} });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message.slice(0,200)));
    page.on('request', request => {
      if (/^https?:/.test(request.url())) errors.push(request.url());
    });
    if (renderer === 'canvas') await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type === 'webgl2' ? null : original.call(this,type,...args);
      };
    });
    await page.addInitScript(() => {
      const random = Math.random;
      Math.random = () => window.draw ? window.draw() : random();
    });
    const entry = renderer === 'webgl' ? new URL('preview.html', import.meta.url).href : url;
    await page.goto(entry);
    await page.waitForURL(url, { timeout: 5000 });
    const stage = page.locator('#stage');
    const click = id => page.locator('#'+id).click();
    const switchView = async name => {
      await page.locator('a[href="#'+name+'"]').click();
      await page.locator(name === 'rolls' ? '.columns' : '#comparison').waitFor();
    };
    const choose = n => page.locator('input[name=dice][value="'+n+'"]').check();
    const wait = n => page.waitForFunction(count =>
      document.querySelectorAll('.ld-row').length === count &&
      document.querySelector('.ld-stacks').dataset.landed === 'true' &&
      document.querySelector('#stage').dataset.top, n, { timeout:8000 });
    const verify = async n => {
      await wait(n);
      const top = (await stage.getAttribute('data-top')).split(',').map(Number);
      assert.equal(Number(await page.locator('#counter b').textContent()),n);
      const last = page.locator('.ld-row').last();
      assert.deepEqual(await last.locator('.ld-die').evaluateAll(nodes =>
        nodes.map(node => node.querySelectorAll('circle').length)),top);
      const sum = top.reduce((a,b)=>a+b);
      assert.equal(await last.getAttribute('data-sum'),String(sum));
      assert.equal(await page.locator('#graph .ld-current').textContent(),String(sum));
      assert.equal((await page.locator('.tray').innerText()).trim(),'');
      return top;
    };
    assert.deepEqual(errors,[]);
    assert.equal(await stage.getAttribute('data-renderer'),renderer);
    assert.equal(await page.locator('header, h1, #result').count(),0);
    await click('roll');
    assert.equal(await stage.getAttribute('data-top'),null);
    await verify(1);
    await choose(3);
    await click('batch');
    await click('reset');
    await page.waitForTimeout(1000);
    await wait(0);
    await click('auto');
    await page.waitForFunction(()=>document.querySelectorAll('.ld-row').length >= 2);
    await click('auto');
    await wait(2);
    await choose(2);
    await page.evaluate(()=>{for(let i=0;i<3;i++) document.querySelector('#roll').click();});
    await verify(3);

    await page.emulateMedia({reducedMotion:'reduce'});
    await choose(1);
    for(let i=1;i<=6;i++){
      await page.evaluate(n=>{ window.draw = () => (n-.5)/6; },i);
      await click('roll');
      assert.deepEqual(await verify(i),[i]);
    }
    await choose(3);
    await page.evaluate(()=>{ window.draw = () => .987; });
    for (const width of [320,390,525,526,600,720,940,950,1280]) {
      await page.setViewportSize({width,height:760});
      await click('roll');
      const counter = await page.locator('#counter').boundingBox();
      const reset = await page.getByRole('button',{name:'Reset'}).boundingBox();
      assert.ok(reset.x >= counter.x + counter.width && reset.x < counter.x + counter.width + 16);
      assert.ok(Math.abs(reset.y + reset.height/2 - counter.y - counter.height/2) < 1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
      const tray = await page.locator('.tray').boundingBox();
      const plot = await page.locator('.plot').boundingBox();
      if (width <= 940) {
        assert.ok(plot.y > tray.y + tray.height);
        const share = tray.height / (tray.height + plot.height);
        assert.ok(share > .44 && share < .48, width + 'px, tray share ' + share);
      } else {
        assert.equal(plot.y,tray.y);
      }
    }
    await page.evaluate(()=>{ let seed=5; window.draw=()=> (seed=seed*16807%2147483647)/2147483647; });
    for(let i=0;i<3;i++) await click('batch');
    await verify(300);
    for(const id of ['roll','batch','auto']) assert.equal(await page.locator('#'+id).isDisabled(),true);
    const sums = () => page.locator('.ld-row').evaluateAll(rows=>rows.map(r=>Number(r.dataset.sum)));
    const recorded = await sums();
    await switchView('distribution');
    assert.equal(await page.locator('#leader, #prediction').count(),0);
    const checkExpected = async enabled => {
      assert.equal(await page.locator('#expected').isChecked(),enabled);
      assert.equal(Boolean(await page.locator('#curve').getAttribute('points')),enabled);
      assert.equal(await page.locator('#fair-share').isVisible(),enabled);
      assert.equal(await page.locator('#gap-share').isVisible(),enabled);
      assert.equal(await page.locator('#bins button').first().evaluate(
        el => getComputedStyle(el,'::after').content !== 'none'),enabled);
    };
    await checkExpected(false);
    assert.equal(await page.locator('#interpretation').isVisible(),false);
    assert.equal(await page.locator('#bins button').count(),16);
    assert.equal(await page.locator('#position').textContent(),'300 / 300 rolls');
    assert.equal(await page.locator('#add-rolls').isDisabled(),true);
    await click('variation');
    assert.ok(await page.locator('#band').getAttribute('points'));
    await checkExpected(false);
    await click('expected');
    await checkExpected(true);
    assert.ok(await page.locator('#band').getAttribute('points'));
    for (const width of [320,390,570,571,720,940,950,1280]) {
      await page.setViewportSize({width,height:820});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
      await page.locator('#bins button').nth(7).click();
      assert.equal(await page.locator('#actual-count').textContent(),String(recorded.filter(s=>s===10).length));
    }
    await page.locator('#cursor').press('Home');
    await page.locator('#bins button').nth(recorded[0]-3).click();
    assert.equal(await page.locator('#actual-count').textContent(),'1');
    assert.equal(await page.locator('#actual-share').textContent(),'100.0%');
    await click('replay');
    await page.waitForFunction(()=>Number(document.querySelector('#cursor').value)>2);
    await click('replay');
    const paused = Number(await page.locator('#cursor').inputValue());
    await page.waitForTimeout(140);
    assert.equal(await page.locator('#actual-count').textContent(),
      String(recorded.slice(0,paused).filter(s=>s===recorded[0]).length));
    assert.equal(Number(await page.locator('#cursor').inputValue()),paused);
    await switchView('rolls');
    assert.deepEqual(await sums(),recorded);
    await choose(2);
    await switchView('distribution');
    assert.equal(await page.locator('#position').textContent(),'0 / 0 rolls');
    assert.equal(await page.locator('#replay').isDisabled(),true);
    await click('add-rolls');
    assert.equal(await page.locator('#selected').textContent(),'Sum 7');
    assert.equal(await page.locator('#fair-share').textContent(),'16.7%');
    assert.match(await page.locator('#interpretation').textContent(),/10–24/);
    await click('variation');
    assert.match(await page.locator('#interpretation').textContent(),/6 of 36/);
    await click('next-sum');
    assert.equal(await page.locator('#selected').textContent(),'Sum 8');
    assert.equal(await page.locator('#interpretation').innerText(),'5 of 36 possible pairs give 8.');
    await click('expected');
    await checkExpected(false);
    await switchView('rolls');
    await verify(100);
    await click('reset');
    await wait(0);
    assert.deepEqual(errors,[]);
    console.log(renderer, 'passed');
    await page.close();
  }
} finally {
  await browser.close();
}
