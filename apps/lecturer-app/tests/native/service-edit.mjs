import {chromium,expect} from '@playwright/test';

const browser=await chromium.launch({args:['--no-sandbox']});
try {
  const page=await browser.newPage();
  const view=await browser.newPage();
  await view.goto(process.argv[3]);
  await page.goto(process.argv[2]);
  await page.locator('.monaco-workbench').waitFor({timeout:30000});
  const article=page.locator('.explorer-folders-view .monaco-list-row').filter({hasText:'index.html'}).first();
  const trust=page.getByText('Yes, I trust the authors',{exact:false}).first();
  // The trust dialog can appear after the explorer has rendered its first row.
  await page.addLocatorHandler(trust, async () => trust.click());
  await article.dblclick({timeout:10000});
  const editor=page.locator('.editor-instance .monaco-editor').first();
  await editor.waitFor();
  await editor.click();
  await page.keyboard.press('Control+a');
  await page.keyboard.insertText('<h1>Edited live</h1>');
  await page.keyboard.press('Control+s');
  await expect(view.locator('h1')).toHaveText('Edited live',{timeout:15000});
 } catch(error) {
  console.error((await browser.contexts()[0].pages()[0].locator('body').innerText()).slice(0,1200));
  throw error;
} finally {
  await browser.close();
}
