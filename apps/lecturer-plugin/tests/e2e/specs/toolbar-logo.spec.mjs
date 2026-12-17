import {test,expect} from '@playwright/test';
import path from 'node:path';
import {withHost,outputRoot} from '../runtime.mjs';
import {readyHost} from '../host.mjs';

// adopt-lecturer-logo: Logseq keeps the inline mark in the toolbar item template.
// The toolbar item is registered at plugin start, so the host's default graph suffices.
test('toolbar button shows the Lecturer mark and keeps its accessible label',async()=>{
  test.setTimeout(180_000);
  await withHost(async context=>{
    const {page}=context;await readyHost(context);
    const button=page.locator('a.button[aria-label="Lecturer"]').first();
    await expect(button).toBeVisible({timeout:30_000});
    const mark=button.locator('svg');
    await expect(mark).toHaveCount(1);
    await expect(mark).toHaveAttribute('aria-hidden','true');
    expect(await mark.locator('rect,circle,path').count()).toBe(5);
    const [buttonColor,strokeColor]=await Promise.all([button.evaluate(e=>getComputedStyle(e).color),mark.locator('rect').evaluate(e=>getComputedStyle(e).stroke)]);
    expect(strokeColor).toBe(buttonColor);
    expect((await button.innerText()).trim()).toBe('');
    await page.screenshot({path:path.join(outputRoot,'toolbar-logo.png'),clip:await button.boundingBox().then(b=>({x:Math.max(0,b.x-40),y:Math.max(0,b.y-8),width:b.width+80,height:b.height+16}))});
  });
});
