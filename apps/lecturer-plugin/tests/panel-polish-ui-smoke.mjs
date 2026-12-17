/** Panel polish: maintenance outcomes at their actions, guarded removal and conversion,
 * the collapsed operation report, appearance recovery and tab semantics, exercised in the
 * compiled plugin with the DB SDK fixture; no live Logseq writes.
 * Optional PLAYWRIGHT_MODULE and CHROMIUM_PATH select an installed runtime.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const parts=await Promise.all(['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js'].map(async name=>(await fs.readFile(path.join(root,name),'utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'')));
const fixture='(()=>{'+parts.join('\n')+'})();';
const bundle=await fs.readFile(path.join(root,'dist/index.js'),'utf8');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const checks=[];const pass=s=>{checks.push(s);console.log('PASS: '+s);};
async function start(page){
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.evaluate(()=>{
    if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};
    window.__fixtureOptions={};
  });
  await page.addScriptTag({content:fixture});await page.addScriptTag({content:bundle});
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Ready.'));
  await page.waitForFunction(()=>document.getElementById('setup-status-title').textContent==='Not checked on this device');
  await page.evaluate(()=>__fixture.registrations.commands.get('lecturer-open')());
  return errors;
}
const STORAGE_KEY='logseq-lecturer-operation-history-v1';
try{
  const context=await browser.newContext({viewport:{width:1100,height:1000}});
  const page=await context.newPage();page.setDefaultTimeout(60000);
  // A real origin gives the report its local storage, so persistence can be checked.
  await page.route('http://lecturer.test/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><head></head><body></body></html>'}));
  await page.goto('http://lecturer.test/');
  let errors=await start(page);

  // Collapsed report with a current summary and visible export actions.
  assert.equal(await page.locator('#report-body').isVisible(),false,'report starts collapsed');
  assert.equal(await page.locator('#toggle-report').getAttribute('aria-expanded'),'false');
  assert.doesNotMatch(await page.locator('#report-latest').innerText(),/Start-value tracking ready|Ready\. Lecturer/);
  assert.ok(await page.locator('#copy-report').isVisible()&&await page.locator('#save-report').isVisible());
  assert.equal(await page.locator('#clear-report').isVisible(),false,'Clear history lives in the expanded report');
  await page.click('#toggle-report');
  assert.ok(await page.locator('#clear-report').isVisible());
  assert.equal(await page.locator('#report-latest').isVisible(),false,'summary hides while the history is shown');
  await page.click('#toggle-report');
  pass('the report is collapsed with a meaningful summary; Copy and Save stay available and Clear history moves into the expanded report');

  // Tab semantics and Diagnostics return.
  assert.equal(await page.locator('nav').getAttribute('role'),'tablist');
  assert.equal(await page.locator('#tab-setup').getAttribute('aria-selected'),'true');
  await page.locator('#tab-setup').focus();await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#tab-defaults').getAttribute('aria-selected'),'true');
  assert.ok(await page.locator('#defaults').isVisible());
  await page.keyboard.press('End');assert.equal(await page.locator('#tab-help').getAttribute('aria-selected'),'true');
  await page.click('#help-diagnostics');
  assert.ok(await page.locator('#diagnostics').isVisible());
  assert.match(await page.locator('#build-identity').innerText(),/build /);
  assert.doesNotMatch(await page.locator('#loaded-build').innerText(),/build /,'footer shows the version, not the build hash');
  await page.click('#diagnostics-back');
  assert.ok(await page.locator('#help').isVisible());
  assert.equal(await page.locator('#tab-help').getAttribute('aria-selected'),'true');
  pass('navigation exposes tabs with selection state and arrow keys; Diagnostics shows the build and returns to the previous tab');

  // Guarded removal and its outcome at the action.
  await page.click('[data-tab=setup]');
  await page.locator('#setup-status button[data-action=review]:visible').click();await page.click('#confirm-install');
  await page.waitForFunction(()=>document.getElementById('setup-status-title').textContent==='Up to date');
  await page.locator('#setup-maintenance > summary').click();await page.locator('#uninstall-panel > summary').click();
  assert.equal(await page.locator('#confirm-uninstall').getAttribute('placeholder'),null,'no placeholder that looks typed');
  assert.ok(await page.locator('#uninstall').isDisabled(),'removal disabled before confirmation');
  await page.fill('#confirm-uninstall','uninstall');assert.ok(await page.locator('#uninstall').isDisabled());
  await page.click('#preview-uninstall');
  await page.locator('#uninstall-check-result').waitFor();
  assert.match(await page.locator('#uninstall-check-result').innerText(),/No uses found\. \d+ unused definitions can be removed\. Nothing was deleted\./);
  assert.ok(await page.locator('#uninstall').isDisabled(),'the operation does not re-enable the guarded button');
  await page.fill('#confirm-uninstall','UNINSTALL');assert.ok(await page.locator('#uninstall').isEnabled());
  await page.click('#uninstall');
  await page.locator('#uninstall-result').waitFor();
  assert.match(await page.locator('#uninstall-result').innerText(),/removed\. The extension remains installed/);
  assert.equal(await page.locator('#uninstall-panel').evaluate(e=>e.open),false,'removal section collapses');
  assert.equal(await page.locator('#confirm-uninstall').inputValue(),'');
  pass('removal is enabled only by the exact confirmation; the blocker check and the removal report their outcome at the action and the section collapses');

  // Conversion requires a preview and the acknowledgment.
  await page.locator('#visibility-migration > summary').click();
  await page.check('#migration-backup');
  assert.ok(await page.locator('#apply-visibility').isDisabled(),'no conversion before a preview');
  await page.uncheck('#migration-backup');
  pass('the exact conversion stays disabled without a preview in the current graph');

  // Appearance: invalid JSON, undo restore and Escape in fields.
  await page.click('[data-tab=styles]');
  const shipped=await page.locator('#styles-json').inputValue();
  const lines=shipped.split('\n');lines[3]=lines[3]+' @';
  await page.fill('#styles-json',lines.join('\n'));
  assert.ok(await page.locator('#styles-dirty').isVisible(),'edited styles show unsaved state');
  await page.click('#apply-styles');
  await page.locator('#styles-error').waitFor();
  assert.match(await page.locator('#styles-error').innerText(),/at line 4, column \d+/);
  assert.equal(await page.locator('#toggle-report').getAttribute('aria-expanded'),'true','a failure expands the report');
  const custom=JSON.parse(shipped);custom.version=custom.version??3;
  await page.fill('#styles-json',JSON.stringify(custom,null,1));
  await page.locator('#styles-json').press('Control+Enter');
  await page.locator('#styles-result').waitFor();
  assert.equal(await page.locator('#styles-error').isVisible(),false);
  await page.click('#reset-styles');
  assert.ok(await page.locator('#undo-reset-styles').isVisible(),'Undo offered after restoring shipped styles');
  await page.click('#undo-reset-styles');
  assert.equal(await page.locator('#undo-reset-styles').isVisible(),false);
  assert.match(await page.locator('#styles-result').innerText(),/Previous style configuration restored/);
  await page.locator('#styles-json').focus();await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>__fixture.stats.visible),true,'Escape in the editor keeps the panel open');
  await page.locator('#tab-styles').focus();await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>__fixture.stats.visible),false,'Escape outside fields closes the panel');
  pass('invalid JSON is located under the editor, Ctrl+Enter applies, Restore offers Undo, and Escape only closes outside form fields');

  // Routine start-up lines are not persisted across loads.
  const stored=await page.evaluate(key=>localStorage.getItem(key)||'',STORAGE_KEY);
  assert.doesNotMatch(stored,/Ready\. Lecturer|Start-value tracking ready/);
  assert.match(stored,/Uninstall unused schema/);
  pass('routine start-up messages stay out of the persisted history while operations remain');

  // Start values: family groups and the filter.
  await page.evaluate(()=>__fixture.registrations.commands.get('lecturer-open')());
  await page.click('[data-tab=defaults]');await page.waitForSelector('#default-mode-outputs');
  assert.ok(await page.locator('#defaults-tag optgroup').count()>1,'content types are grouped by family');
  await page.check('#defaults-only-set');
  assert.equal(await page.locator('.default-row:visible').count(),0);
  assert.ok(await page.locator('#defaults-empty').isVisible());
  await page.uncheck('#defaults-only-set');
  assert.ok(await page.locator('.default-row:visible').count()>0);
  const bar=await page.locator('.sticky-actions').evaluate(e=>getComputedStyle(e).position);
  assert.equal(bar,'sticky');
  pass('Start values groups content types, filters to fields with a start value, and keeps the save bar in view');

  assert.deepEqual(errors,[]);
  await context.close();
  console.log(`Completed ${checks.length} panel polish browser checks.`);
}finally{await browser.close();}
