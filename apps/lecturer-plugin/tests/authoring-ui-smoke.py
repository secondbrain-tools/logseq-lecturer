"""Exercise the actual classic release bundle in Chromium with a TEST-ONLY host.
No Logseq desktop or real SDK is simulated beyond the documented call shapes.
No navigation/server is needed: about:blank permits testing crypto.subtle absence.
Run: npm run build && python tests/ui-smoke.py
Dependencies: Python Playwright plus Chromium (or CHROMIUM_PATH).
"""
from pathlib import Path
import json
import os
import re
import shutil
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]
BUNDLE = (ROOT / 'dist/index.js').read_text()
# These four test inputs use named ES exports only. The production bundle is built
# separately by TypeScript; it is NOT modified or substituted in this browser test.
def fixture_script():
    parts = []
    for name in ['src/sha1.js', 'src/conditions.js', 'src/model.js', 'tests/mock-gateway.js', 'tests/browser-fixture.js']:
        source = (ROOT / name).read_text()
        source = re.sub(r'^import .*?;\n', '', source, flags=re.M)
        source = re.sub(r'^export ', '', source, flags=re.M)
        parts.append(source)
    return '''(() => {
      if (!crypto.randomUUID) crypto.randomUUID = () => {
        const bytes=crypto.getRandomValues(new Uint8Array(16));
        bytes[6]=(bytes[6]&15)|64; bytes[8]=(bytes[8]&63)|128;
        const hex=[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');
        return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
      };
    ''' + '\n'.join(parts) + '\n})();'
FIXTURE = fixture_script()

checks=[]
def passed(text):
    checks.append(text)
    print('PASS: '+text,flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or None,headless=True,args=['--no-sandbox'])
    def start(bundle=BUNDLE,options=None):
        page=browser.new_page(viewport={'width':1100,'height':1100})
        page.set_default_timeout(12000)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content('<!doctype html><html><head></head><body></body></html>')
        page.evaluate('(opts)=>window.__fixtureOptions=opts',options or {})
        page.add_script_tag(content=FIXTURE);page.add_script_tag(content=bundle)
        page.wait_for_function("document.getElementById('report').textContent.includes('Ready.')")
        return page,errors
    old_bundle=os.environ.get('LECTURER_V014_BUNDLE')
    if not old_bundle: raise RuntimeError('Set LECTURER_V014_BUNDLE to the actual archived 0.1.4 dist/index.js for the upgrade regression.')
    old,errors=start(Path(old_bundle).read_text(),{'rejectTagProperty':True,'ignorePropertyName':True})
    old.click('#install');old.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    state=old.evaluate('''() => {
      const g=window.__fixture.memory, user=window.__fixture.current;
      const prop=k=>[...g.entities.values()].find(e=>e.apiKey==='logseq_lecturer_'+k);
      const tag=k=>[...g.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k);
      const choice=(p,label)=>[...g.entities.values()].find(e=>e.kind==='choice'&&e['block/title']===label&&e['block/parent']===prop(p)['db/id'])['db/id'];
      prop('author')['block/title']='Writer';
      const custom=g.insert({kind:'tag','block/title':'Research','db/ident':'user.class/research'});
      user['block/title']='Remember the audience'; user['block/tags']=[tag('Block')['db/id'],custom['db/id']];
      const oldPres=prop('presentation_visibility')['db/ident'],oldDoc=prop('document_visibility')['db/ident'];
      g.insert({'block/title':'Exact conversion',[oldPres]:choice('presentation_visibility','Show'),[oldDoc]:choice('document_visibility','Hide'),'block/tags':[tag('Slide')['db/id']]});
      g.insert({'block/title':'Review this mixed value',[oldPres]:choice('presentation_visibility','Show'),[oldDoc]:choice('document_visibility','Inherit'),'block/tags':[tag('Slide')['db/id']]});
      return {initialEntities:[...g.entities.values()],currentId:user['db/id'],settings:window.logseq.settings,rejectTagProperty:true,ignorePropertyName:true};
    }''')
    original={e['block/uuid']:e['db/id'] for e in state['initialEntities'] if e.get('kind') in ('tag','property','choice') and not str(e.get('db/ident','')).startswith('user.')}
    assert len(original)==110
    old.close()
    page,errors=start(options=state)
    page.click('#setup-status button[data-action=review]:visible');page.wait_for_selector('#confirm-install:visible')
    assert page.evaluate('window.__fixture.memory.writes.length')==0
    assert 'rename-property' in page.locator('#report').inner_text()
    page.click('#confirm-install');page.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    assert 'properties: 40/40' in page.locator('#report').inner_text()
    current=page.evaluate("Object.fromEntries([...window.__fixture.memory.entities.values()].map(e=>[e['block/uuid'],e['db/id']]))")
    assert all(current.get(uuid)==eid for uuid,eid in original.items())
    assert page.evaluate("[...window.__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_outputs')['block/title']")=='Outputs'
    assert page.evaluate("[...window.__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_author')['block/title']")=='Writer'
    assert page.evaluate("window.__fixture.memory.writes.filter(x=>x==='create-tag').length")==0
    passed('actual 0.1.4 bundle upgrades to actual current bundle: all 110 existing definitions retain UUIDs and IDs; technical titles are shortened and custom Writer label survives.')
    page.evaluate("window.__fixture.registrations.commands.get('lecturer-inspect')()");page.wait_for_selector('#inspector.active');page.click('#refresh-selection')
    assert page.locator('#selector-block-type').input_value()=='block'
    page.select_option('#selector-block-type','callout');page.get_by_role('button',name='Apply type',exact=True).click()
    page.wait_for_selector('#field-callout_kind')
    assert page.locator('#selector-block-type').input_value()=='callout'
    page.select_option('#field-callout_kind','warning')
    page.locator('.field-row').filter(has=page.locator('#field-callout_kind')).get_by_role('button',name='Save',exact=True).click()
    page.wait_for_function("window.__fixture.style.includes('Warning')")
    assert page.evaluate("window.__fixture.current['block/tags'].some(id=>window.__fixture.memory.entities.get(id)?.['block/title']==='Research')")
    assert page.evaluate("window.__fixture.current['block/title']")=='Remember the audience'
    passed('tag-backed Block type selector applies Callout, inherits common fields, stores Kind and preserves unrelated Research tag/content.')
    page.select_option('#selector-block-type','quote');page.get_by_role('button',name='Apply type',exact=True).click();page.wait_for_selector('#field-quote_author')
    assert page.locator('#field-callout_kind').count()==0
    page.select_option('#selector-block-type','callout');page.get_by_role('button',name='Apply type',exact=True).click();page.wait_for_selector('#field-callout_kind')
    assert page.locator('#field-callout_kind').input_value()=='warning'
    passed('switching Callout to Quote and back changes contextual fields and restores the retained Kind value.')
    page.select_option('#field-visibility','document');page.locator('.field-row').filter(has=page.locator('#field-visibility')).get_by_role('button',name='Save',exact=True).click()
    page.wait_for_function("window.__fixture.style.includes('Document only')")
    assert page.locator('#field-presentation_visibility').count()==0
    if os.environ.get('LECTURER_AUTHORING_SCREENSHOT'):
        page.screenshot(path=os.environ['LECTURER_AUTHORING_SCREENSHOT'],full_page=True)
    passed('single Visibility field writes Document-only native choice and updates the authoring badge without hiding content.')
    # Work on a fresh slide to test property-dependent fields independently.
    page.evaluate('''() => {
      const g=window.__fixture.memory,user=window.__fixture.current;
      user['block/tags']=[[...g.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.Slide')['db/id']];
    }''')
    page.click('#refresh-selection');page.wait_for_selector('#field-slide_layout')
    assert not page.locator('#field-column_tracks').is_visible()
    page.select_option('#field-slide_layout','columns')
    assert page.locator('#field-column_tracks').is_visible()
    page.locator('.field-row').filter(has=page.locator('#field-slide_layout')).get_by_role('button',name='Save',exact=True).click()
    page.fill('#field-column_tracks','1fr 2fr');page.locator('.field-row').filter(has=page.locator('#field-column_tracks')).get_by_role('button',name='Save',exact=True).click()
    page.wait_for_function("window.__lastValueWrite?.key==='logseq_lecturer_column_tracks'")
    page.select_option('#field-slide_layout','flow');page.locator('.field-row').filter(has=page.locator('#field-slide_layout')).get_by_role('button',name='Save',exact=True).click()
    page.wait_for_function("document.getElementById('field-slide_layout').value==='flow' && document.querySelector('#field-column_tracks').closest('.field-row').hidden")
    page.check('#show-all-fields');assert page.locator('#field-column_tracks').input_value()=='1fr 2fr'
    passed('layout conditions update immediately, save explicitly, hide irrelevant fields without deleting Column tracks, and Show all reveals them.')
    # Safe graph-wide conversion with review links and verified local backups.
    page.click('[data-tab=setup]');page.locator('#setup-maintenance > summary').click();page.locator('#visibility-migration > summary').click();page.click('#preview-visibility')
    page.wait_for_function("document.getElementById('migration-status').textContent.includes('1 exact conversions')")
    assert '1 need review' in page.locator('#migration-status').inner_text()
    assert page.locator('#migration-review button').count()==1
    page.check('#migration-backup');page.click('#apply-visibility')
    page.wait_for_function("document.getElementById('report').textContent.includes('Visibility migration complete: 1')")
    outcomes=page.evaluate('''() => {
      const g=window.__fixture.memory,prop=k=>[...g.entities.values()].find(e=>e.apiKey==='logseq_lecturer_'+k)['db/ident'];
      const exact=[...g.entities.values()].find(e=>e['block/title']==='Exact conversion'),mixed=[...g.entities.values()].find(e=>e['block/title']==='Review this mixed value');
      return {exact:exact[prop('visibility')],oldExact:exact[prop('presentation_visibility')]??null,mixed:mixed[prop('presentation_visibility')],mixedNew:mixed[prop('visibility')]??null,backups:window.logseq.settings.lecturerGraphs[g.token].visibilityBackups.length};
    }''')
    assert outcomes['exact'] and outcomes['oldExact'] is None and outcomes['mixed'] and outcomes['mixedNew'] is None and outcomes['backups']>=1
    passed('visibility migration converts exact pairs with read-back and backups, retains ambiguous mixed values, and supplies review-node controls.')
    page.evaluate("[...window.__fixture.memory.entities.values()].find(e=>e['block/title']==='Review this mixed value')['block/tags']=[]")
    page.locator('#migration-review button').click()
    page.wait_for_selector('#field-visibility')
    assert page.locator('#selected-title').inner_text()=='Review this mixed value'
    assert page.locator('#field-presentation_visibility').count()==1
    passed('a legacy-only untagged node can be opened from the review list and resolved with unified Visibility without forcing a new tag.')
    assert not errors,errors
    page.close();browser.close()
print(f'Completed {len(checks)} new authoring/upgrade browser checks. Mock host, not a live Logseq desktop.')
