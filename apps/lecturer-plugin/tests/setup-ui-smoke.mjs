/** Setup status, guided review/confirmation, database deadlines and panel navigation
 * in the actual compiled plugin with the DB SDK fixture; no live Logseq writes.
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
const REVIEW='#setup-status button[data-action=review]:visible';
async function start(options={}){
  const page=await browser.newPage({viewport:{width:1100,height:1000}});page.setDefaultTimeout(15000);
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.setContent('<!doctype html><html><head></head><body></body></html>');
  await page.evaluate(options=>{
    if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};
    window.__fixtureOptions=options;
  },options);
  await page.addScriptTag({content:fixture});await page.addScriptTag({content:bundle});
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Ready.'));
  return {page,errors};
}
const title=page=>page.locator('#setup-status-title').innerText();
const writes=page=>page.evaluate(()=>__fixture.memory.writes.length);
try{
  {
    const {page,errors}=await start();
    await page.waitForFunction(()=>document.getElementById('setup-status-title').textContent==='Not checked on this device');
    await page.waitForTimeout(800);
    const queries=await page.evaluate(()=>__fixture.stats.queries);
    await page.evaluate(()=>__fixture.registrations.commands.get('lecturer-open')());
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(()=>__fixture.stats.queries),queries,'opening Setup must not query the graph');
    assert.equal(await page.locator('#setup-primary').innerText(),'Review and install');
    assert.equal(await page.locator('#setup-status .primary:visible').count(),1,'exactly one primary action');
    assert.match(await page.locator('#setup-status-text').innerText(),/may already contain Lecturer tags/);
    assert.equal(await page.locator('#setup-options').evaluate(e=>e.open),false);
    assert.equal(await page.locator('#setup-maintenance').evaluate(e=>e.open),false);
    assert.equal(await page.locator('#uninstall').isVisible(),false);
    assert.deepEqual(await page.locator('nav [data-tab]:visible').allInnerTexts(),['Setup','Start values','Appearance','Help']);
    assert.equal(await page.locator('#setup p.note').count(),0,'no release or background paragraphs in Setup');
    pass('Setup shows its status without graph queries, one primary action, collapsed Options/Maintenance and four task tabs');

    await page.click('#setup-primary');
    await page.locator('#confirm-install').waitFor();
    const lines=await page.locator('#setup-review-lines li').allInnerTexts();
    assert.ok(lines.length>0&&lines.every(line=>/^\d+ /.test(line)),lines.join('|'));
    assert.ok(lines.some(line=>/new tags$/.test(line))&&lines.some(line=>/new fields$/.test(line)),lines.join('|'));
    assert.ok(!lines.some(line=>/uuid|cardinality|[0-9a-f]{8}-/i.test(line)),lines.join('|'));
    assert.equal(await page.locator('#confirm-install').innerText(),'Install now');
    assert.ok(await page.locator('#setup-review-safe').isVisible());
    assert.ok(await page.locator('#setup-backup-note').isVisible());
    assert.equal(await page.locator('#setup-review-details').evaluate(e=>e.open),false,'full report stays collapsed');
    assert.equal(await page.locator('#setup-primary').isVisible(),false);
    assert.equal(await writes(page),0);
    await page.click('#cancel-review');
    assert.equal(await page.locator('#setup-review').isVisible(),false);
    assert.ok(await page.locator('#setup-primary').isVisible());
    assert.equal(await title(page),'Not checked on this device');
    pass('the review summary is concise in author terms, keeps details collapsed, and cancel returns without writes');

    await page.click('#setup-primary');await page.locator('#confirm-install').waitFor();
    await page.locator('#setup-options > summary').click();
    await page.click('#reset-names');
    await page.locator('#confirm-install').waitFor({state:'hidden'});
    assert.match(await page.locator('#setup-review-status').innerText(),/Review the changes again/);
    assert.ok(await page.locator('#options-changed').isVisible());
    assert.equal(await writes(page),0);
    pass('changing an option after the review invalidates the confirmation and marks Options as changed');

    await page.click('#reset-names');
    await page.click('#review-again');await page.locator('#confirm-install').waitFor();
    await page.evaluate(()=>{window.__longTasks=[];new PerformanceObserver(list=>{for(const entry of list.getEntries())__longTasks.push(entry.duration);}).observe({type:'longtask'});});
    await page.click('#confirm-install');
    await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Installation complete.'));
    // Before report rendering was coalesced, this install blocked the main thread for 20-40 s
    // in the same fixture, delaying host replies. The remaining time is fixture event work.
    const longest=Math.max(0,...await page.evaluate(()=>__longTasks));
    assert.ok(longest<10000,`longest main-thread task during install: ${Math.round(longest)} ms`);
    await page.waitForFunction(()=>document.getElementById('setup-status-title').textContent==='Up to date');
    assert.ok(await page.evaluate(()=>[...__fixture.memory.entities.values()].some(x=>x['block/title']==='ll.Slide')));
    assert.equal(await page.locator('#setup-primary').isVisible(),false);
    assert.equal(await page.locator('#setup-secondary').innerText(),'Check installation');
    assert.equal(await page.locator('#install-progress-status').innerText(),'Installation complete');
    pass('confirming the reviewed changes installs the schema and the status becomes Up to date');

    await page.locator('#setup-maintenance > summary').click();
    await page.locator('#rename-prefix > summary').click();
    assert.equal(await page.locator('#current-prefix').innerText(),'ll.');
    const slideUuid=await page.evaluate(()=>[...__fixture.memory.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.Slide')['block/uuid']);
    const renameQueries=await page.evaluate(()=>__fixture.stats.queries);
    await page.fill('#prefix','ll.');await page.click('#review-rename');
    assert.match(await page.locator('#prefix-error').innerText(),/differs from the current one/);
    await page.fill('#prefix','Bad Prefix');await page.click('#review-rename');
    assert.match(await page.locator('#prefix-error').innerText(),/lowercase letters/);
    assert.equal(await page.locator('#setup-review').isVisible(),false);
    assert.equal(await page.evaluate(()=>__fixture.stats.queries),renameQueries,'a rejected prefix issues no query');
    await page.fill('#prefix','pub.');
    assert.equal(await page.locator('#prefix-error').isVisible(),false);
    const renameWrites=await writes(page);
    await page.click('#review-rename');
    await page.locator('#confirm-install').waitFor();
    assert.deepEqual(await page.locator('#setup-review-lines li').allInnerTexts(),['23 renamed tags, for example ll.Node → pub.Node']);
    assert.equal(await page.locator('#confirm-install').innerText(),'Rename now');
    assert.equal(await writes(page),renameWrites,'reviewing a rename writes nothing');
    await page.click('#confirm-install');
    await page.waitForFunction(()=>document.getElementById('current-prefix').textContent==='pub.');
    await page.waitForFunction(()=>document.getElementById('setup-status-title').textContent==='Up to date');
    const renamed=await page.evaluate(uuid=>[...__fixture.memory.entities.values()].find(e=>e['block/uuid']===uuid)['block/title'],slideUuid);
    assert.equal(renamed,'pub.Slide','the same tag entity carries the new title');
    assert.ok(!(await page.evaluate(()=>[...__fixture.memory.entities.values()].some(e=>e.kind==='tag'&&String(e['block/title']).startsWith('ll.')))));
    pass('Rename tag prefix rejects unchanged or invalid input without queries, reviews 23 renames with an example, and renames tags with stable UUIDs');

    await page.locator('#setup-options').evaluate(e=>{e.open=true;});
    await page.click('#hide-empty-lecturer');
    assert.ok(await page.locator('#options-changed').isVisible());
    await page.click('#apply-options');
    await page.waitForFunction(()=>['ready','empty'].includes(document.getElementById('setup-review').dataset.state));
    await page.click('#cancel-review');
    await page.click('#hide-empty-lecturer');
    pass('Options can be reviewed and applied while the status is Up to date');

    const before=await writes(page);
    await page.click('#setup-secondary');
    await page.waitForFunction(()=>document.getElementById('setup-result').textContent.startsWith('Check passed'));
    assert.equal(await writes(page),before,'checking writes no graph data');
    await page.evaluate(()=>{const tag=[...__fixture.memory.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='pub.Lecture');tag['logseq.property.class/properties']=[];});
    await page.click('#setup-secondary');
    await page.waitForFunction(()=>document.getElementById('setup-result').textContent.startsWith('Check found'));
    assert.equal(await title(page),'Up to date');
    assert.match(await page.locator('#setup-status-text').innerText(),/last check found problems/);
    assert.equal(await page.locator('#setup-primary').innerText(),'Review changes');
    await page.click('#setup-primary');await page.locator('#confirm-install').waitFor();
    assert.equal(await page.locator('#confirm-install').innerText(),'Update now');
    await page.click('#confirm-install');
    await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Installation complete.'));
    await page.waitForFunction(()=>!document.getElementById('setup-status-text').textContent.includes('problems'));
    assert.equal(await page.locator('#setup-primary').isVisible(),false);
    pass('a failed check keeps the status, offers Review changes, and a repair installation clears the problem');

    await page.click('[data-tab=help]');
    await page.locator('#catalogue-panel > summary').click();
    await page.waitForFunction(()=>document.querySelectorAll('#catalogue-tree .tag-entry').length>10);
    await page.click('#help-diagnostics');
    assert.ok(await page.locator('#diagnostics').isVisible());
    await page.click('[data-tab=setup]');
    await page.click('#footer-diagnostics');
    assert.ok(await page.locator('#diagnostics').isVisible());
    assert.match(await page.locator('.panel-footer #loaded-build').innerText(),/^Version /);
    await page.evaluate(()=>__fixture.registrations.commands.get('lecturer-inspect')());
    await page.locator('#inspector.active').waitFor();
    assert.ok(await page.locator('#inspector-tab').isVisible(),'Selected node becomes a contextual tab');
    await page.evaluate(()=>__fixture.registrations.commands.get('lecturer-diagnostics')());
    assert.ok(await page.locator('#diagnostics').isVisible());
    assert.deepEqual(errors,[]);
    pass('Help holds the tag catalogue and Diagnostics; footer, commands and the contextual Selected node tab reach their views');
    await page.evaluate(()=>{
      document.getElementById('app').hidden=true;
      __fixture.current['block/name']='test page';
      document.body.insertAdjacentHTML('beforeend',__fixture.registrations.toolbar[0].template+'<textarea id="editor"></textarea>');
      window.openDelayedMenu=()=>{
        logseq.Editor.getCurrentPage=()=>new Promise(resolve=>{
          window.finishRead=()=>{
            logseq.Editor.getCurrentPage=async()=>__fixture.current;
            resolve(__fixture.current);
          };
        });
        window.opening=__models.openLecturer();
      };
    });
    const menu=page.locator('.ll-outline-menu');
    for(const cancel of ['Escape','focus']){
      await page.evaluate(()=>{window.finishRead=null;openDelayedMenu();});
      await page.waitForFunction(()=>window.finishRead);
      assert.equal(await menu.locator('button:enabled').innerText(),'Settings…');
      if(cancel==='Escape')await page.keyboard.press('Escape');
      await page.locator('#editor').focus();
      await page.evaluate(async()=>{finishRead();await opening;});
      assert.equal(await menu.count(),0);
      assert.equal(await page.evaluate(()=>document.activeElement.id),'editor');
      await page.keyboard.press('Enter');
    }
    assert.equal(await page.locator('#editor').inputValue(),'\n\n');
    assert.deepEqual(errors,[]);
    pass('a delayed toolbar lookup cannot reopen a dismissed menu or steal Enter from the editor');
    await page.close();
  }
  {
    const {page,errors}=await start();
    await page.locator('#setup-primary').waitFor();
    await page.evaluate(()=>{__fixture.hangQueries=true;});
    await page.click('#setup-primary');
    assert.match(await page.locator('#setup-review-status').innerText(),/Nothing is written yet/);
    await page.waitForFunction(()=>document.getElementById('setup-review-status').textContent.startsWith('Still waiting for Logseq'),null,{timeout:11000});
    assert.equal(await page.locator('#confirm-install').isVisible(),false);
    assert.equal(await title(page),'Not checked on this device');
    assert.equal(await writes(page),0);
    assert.deepEqual(errors,[]);
    pass('a slow review shows that Setup is still waiting for Logseq, offers no confirmation and writes nothing');
    await page.close();
  }
  {
    const {page,errors}=await start();
    await page.locator('#setup-primary').waitFor();
    await page.evaluate(()=>{__fixture.expireQueries=true;});
    await page.click('#setup-primary');
    await page.locator('#review-again').waitFor();
    assert.match(await page.locator('#setup-review-status').innerText(),/could not be completed/);
    assert.equal(await page.locator('#confirm-install').isVisible(),false);
    assert.equal(await title(page),'Not checked on this device');
    await page.waitForFunction(()=>document.getElementById('report').textContent.includes('30000 ms'));
    assert.equal(await writes(page),0);
    pass('an expired query fails the review without writes and leaves the status unchanged');

    await page.evaluate(()=>{__fixture.expireQueries=false;});
    await page.click('#review-again');
    await page.locator('#confirm-install').waitFor();
    await page.evaluate(()=>{const original=logseq.Editor.upsertBlockProperty;logseq.Editor.upsertBlockProperty=async(...args)=>{if(args[1]==='logseq.property.class/properties'){__fixture.expireQueries=true;logseq.Editor.upsertBlockProperty=original;}return original(...args);};});
    await page.click('#confirm-install');
    await page.waitForFunction(()=>document.getElementById('setup-status-title').textContent==='Installation stopped');
    assert.equal(await page.locator('#setup-primary').innerText(),'Review changes');
    assert.match(await page.locator('#setup-status-text').innerText(),/^Stopped at: /);
    const card=page.locator('#setup-status');
    assert.equal(await card.getByText('Installation stopped',{exact:true}).count(),1);
    assert.equal((await card.innerText()).match(/Earlier changes may already be stored/g)?.length,1);
    const bar=page.locator('#install-progress-bar');
    assert.ok(await bar.isVisible() && await bar.evaluate(el=>el.value>0 && el.value<el.max));
    await page.evaluate(()=>__fixture.registrations.commands.get('lecturer-open')());
    assert.equal(await title(page),'Installation stopped','reopening keeps the stopped status');
    await page.evaluate(()=>{__fixture.expireQueries=false;});
    await page.click('#setup-primary');await page.locator('#confirm-install').waitFor();
    // Hold the first query so the retry can be inspected before any new checkpoint.
    await page.evaluate(()=>{
      const query=logseq.DB.datascriptQuery;
      logseq.DB.datascriptQuery=async(...args)=>{
        logseq.DB.datascriptQuery=query;
        await new Promise(resolve=>{window.resumeInstall=resolve;});
        return query(...args);
      };
    });
    await page.click('#confirm-install');
    await page.waitForFunction(()=>window.resumeInstall !== undefined);
    assert.equal(await title(page),'Installing schema');
    assert.doesNotMatch(await card.innerText(),/Installation stopped|Stopped at:|Earlier changes/);
    assert.match(await page.locator('#install-progress-status').innerText(),/^Phase 1 of /);
    assert.equal(await bar.evaluate(el=>el.value),0);
    await page.evaluate(()=>window.resumeInstall());
    await page.waitForFunction(()=>document.getElementById('setup-status-title').textContent==='Up to date');
    assert.deepEqual(errors,[]);
    pass('an update stopped by an expired query shows Installation stopped with Review changes, and a later review completes it');
    await page.close();
  }
  {
    const {page,errors}=await start();
    await page.evaluate(()=>{__fixture.memory.insert({kind:'tag','block/title':'ll.Slide','db/ident':'user.class/Slide'});});
    await page.click('#setup-primary');
    await page.locator('#setup-review-conflicts li').first().waitFor();
    const conflicts=await page.locator('#setup-review-conflicts li').allInnerTexts();
    assert.ok(conflicts.some(c=>/^"ll\.Slide" is already used by another tag\. Rename that tag or choose another prefix/.test(c)),conflicts.join('|'));
    assert.equal(await page.locator('#confirm-install').isVisible(),false);
    assert.ok(await page.locator('#setup-review-details').isVisible());
    assert.equal(await writes(page),0);
    assert.deepEqual(errors,[]);
    pass('a blocking conflict is stated with its title and a next step, without a confirmation action');
    await page.close();
  }
  {
    const {page,errors}=await start();
    await page.click('#setup-primary');await page.click('#confirm-install');
    await page.waitForFunction(()=>document.getElementById('setup-status-title').textContent==='Up to date');
    await page.evaluate(()=>{__fixture.memory.insert({kind:'tag','block/title':'pub.Slide','db/ident':'user.class/Slide'});});
    await page.locator('#setup-maintenance > summary').click();await page.locator('#rename-prefix > summary').click();
    await page.fill('#prefix','pub.');await page.click('#review-rename');
    await page.locator('#setup-review-conflicts li').first().waitFor();
    assert.ok((await page.locator('#setup-review-conflicts li').allInnerTexts()).some(c=>c.startsWith('"pub.Slide" is already used by another tag')));
    assert.equal(await page.locator('#confirm-install').isVisible(),false);
    assert.equal(await page.locator('#current-prefix').innerText(),'ll.');
    assert.deepEqual(errors,[]);
    pass('a prefix rename that collides with an existing tag title is blocked before any write');
    await page.close();
  }
  {
    const {page,errors}=await start();
    await page.click('#setup-primary');await page.click('#confirm-install');
    await page.waitForFunction(()=>document.getElementById('setup-status-title').textContent==='Up to date');
    await page.evaluate(()=>{const s=structuredClone(logseq.settings.lecturerGraphs);for(const g of Object.values(s)){g.schemaFingerprint='older';}logseq.updateSettings({lecturerGraphs:s});});
    await page.evaluate(()=>__fixture.registrations.commands.get('lecturer-open')());
    // The store reads its snapshot at startup; a reload models a plugin update.
    const state=await page.evaluate(()=>({initialEntities:[...__fixture.memory.entities.values()],currentId:__fixture.current['db/id'],settings:logseq.settings}));
    await page.close();
    const next=await start(state);
    await next.page.waitForFunction(()=>document.getElementById('setup-status-title').textContent==='Update available');
    assert.equal(await next.page.locator('#setup-primary').innerText(),'Review and update');
    await next.page.click('#setup-primary');
    await next.page.locator('#review-verify').waitFor();
    assert.equal(await next.page.locator('#setup-review-status').innerText(),'Nothing needs to change.');
    assert.equal(await next.page.locator('#confirm-install').isVisible(),false);
    await next.page.click('#review-verify');
    await next.page.waitForFunction(()=>document.getElementById('setup-status-title').textContent==='Up to date');
    assert.deepEqual([...errors,...next.errors],[]);
    pass('an update without schema changes reports nothing to change and a check records the graph as up to date');
    await next.page.close();
  }
}finally{await browser.close();}
console.log(`Completed ${checks.length} Setup browser checks.`);
