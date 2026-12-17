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
def passed(msg):
    checks.append(msg)
    print('PASS: '+msg,flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or None,headless=True,args=['--no-sandbox'])
    def start(bundle=BUNDLE,options=None):
        page=browser.new_page(viewport={'width':1120,'height':1080})
        page.set_default_timeout(15000)
        errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_content('<!doctype html><html><head></head><body></body></html>')
        page.evaluate('(opts)=>window.__fixtureOptions=opts',options or {})
        page.add_script_tag(content=FIXTURE);page.add_script_tag(content=bundle)
        page.wait_for_function("document.getElementById('report').textContent.includes('Ready.')")
        return page,errors
    old_path=os.environ.get('LECTURER_V020_BUNDLE')
    if not old_path:raise RuntimeError('Set LECTURER_V020_BUNDLE to the archived actual 0.2.0 bundle.')
    old,errors=start(Path(old_path).read_text(),{'rejectTagProperty':True,'ignorePropertyName':True})
    old.click('#install');old.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    state=old.evaluate('''() => {
      const g=window.__fixture.memory,user=window.__fixture.current;
      const prop=k=>[...g.entities.values()].find(e=>e.apiKey==='logseq_lecturer_'+k);
      const tag=name=>[...g.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.'+name);
      const choice=(p,label)=>[...g.entities.values()].find(e=>e.kind==='choice'&&e['block/title']===label&&e['block/parent']===prop(p)['db/id'])['db/id'];
      user['block/title']='Existing publication';user['block/tags']=[tag('Lecture')['db/id']];
      user[prop('date_label')['db/ident']]='Winter semester 2026/27';
      user[prop('outputs')['db/ident']]=[choice('outputs','Presentation')];
      return {initialEntities:[...g.entities.values()],currentId:user['db/id'],settings:window.logseq.settings,rejectTagProperty:true,ignorePropertyName:true};
    }''')
    identities={e['block/uuid']:e['db/id'] for e in state['initialEntities'] if e.get('kind') in ('tag','property','choice')}
    assert len(identities)==115
    old.close()
    page,errors=start(options=state)
    page.click('#setup-status button[data-action=review]:visible');page.click('#confirm-install');page.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    assert 'properties: 40/40' in page.locator('#report').inner_text()
    assert 'choices: 74/74' in page.locator('#report').inner_text()
    actual=page.evaluate("Object.fromEntries([...window.__fixture.memory.entities.values()].map(e=>[e['block/uuid'],e['db/id']]))")
    assert all(actual.get(k)==v for k,v in identities.items())
    assert page.evaluate("window.__fixture.memory.writes.filter(x=>x==='create-tag').length")==0
    passed('actual 0.2.0 -> current upgrade preserves all 115 existing UUIDs and numeric identities; no tags recreated.')
    flags=page.evaluate("Object.fromEntries([...window.__fixture.memory.entities.values()].filter(e=>e.apiKey).map(e=>[e.apiKey,e['logseq.property/hide-empty-value']]))")
    assert flags['logseq_lecturer_visibility'] is True
    for key in ['slide_type','slide_layout','block_type','reveal_effect']:assert flags['logseq_lecturer_'+key] is False
    passed('native visibility metadata hides empty Visibility and reveals essential Slide/Block fields, including native Block type.')
    page.evaluate("window.__fixture.registrations.commands.get('lecturer-inspect')()");page.wait_for_selector('#inspector.active');page.click('#refresh-selection')
    assert page.locator('#field-date_label').input_value()=='Winter semester 2026/27'
    assert 'Winter semester 2026/27' in page.locator('#date-preview').inner_text()
    page.click('#apply-selected-defaults')
    page.wait_for_function("document.getElementById('field-date_mode').value==='custom'")
    assert page.locator('#field-structure').input_value()=='chapters'
    assert page.locator('#field-outputs').evaluate('(e)=>[...e.selectedOptions].map(o=>o.value)')==['presentation']
    passed('explicit existing-publication defaults preserve a custom date label and Presentation-only outputs, filling only missing Structure/Date source.')
    # Native tag addition (not the Lecturer inspector) must initialize multi-select outputs.
    page.evaluate('''async() => {
      const g=window.__fixture.memory;
      window.__newPub=g.insert({'block/title':'Fresh publication'});
      const tag=[...g.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.Lecture');
      await window.logseq.Editor.addBlockTag(window.__newPub['block/uuid'],tag['block/uuid']);
    }''')
    page.wait_for_function("(()=>{const g=window.__fixture.memory,p=[...g.entities.values()].find(e=>e.apiKey==='logseq_lecturer_date_mode');return window.__newPub[p['db/ident']]!=null})()")
    actual_defaults=page.evaluate('''()=>{const g=window.__fixture.memory,p=k=>[...g.entities.values()].find(e=>e.apiKey==='logseq_lecturer_'+k);return Object.fromEntries(['outputs','structure','date_mode','date_label','publication_date'].map(k=>{const value=window.__newPub[p(k)['db/ident']];return[k,Array.isArray(value)?value.map(id=>g.entities.get(id)['block/title']):value==null?null:g.entities.get(value)?.['block/title']??value];}));}''')
    assert actual_defaults=={'outputs':['Presentation','Document'],'structure':'Chapters and slides','date_mode':'Generated','date_label':None,'publication_date':None}
    passed('new native Lecture tag initializes both outputs and chapters; generation remains a symbolic choice, with no literal date written.')
    # Native Block type edit is an event-driven tag-change command.
    page.evaluate('''async()=>{const g=window.__fixture.memory;window.__newBlock=g.insert({'block/title':'Preserve this content','block/tags':[9999]});const tag=[...g.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.Block');await window.logseq.Editor.addBlockTag(window.__newBlock['block/uuid'],tag['block/uuid']);}''')
    page.wait_for_function("(()=>{const p=[...window.__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_block_type');return window.__newBlock[p['db/ident']]!=null})()")
    page.evaluate('''async()=>{const g=window.__fixture.memory,p=[...g.entities.values()].find(e=>e.apiKey==='logseq_lecturer_block_type'),choice=[...g.entities.values()].find(e=>e.kind==='choice'&&e['block/title']==='Callout'&&e['block/parent']===p['db/id']);await window.logseq.Editor.upsertBlockProperty(window.__newBlock['block/uuid'],p.apiKey,choice['db/id'],{entityId:true,reset:true});}''')
    page.wait_for_function("window.__newBlock['block/tags'].some(id=>window.__fixture.memory.entities.get(id)?.['block/title']==='ll.Block.Callout')")
    assert page.evaluate("window.__newBlock['block/tags'].includes(9999)")
    assert page.evaluate("window.__newBlock['block/title']")=='Preserve this content'
    passed('native Block type choice changes the actual tag from generic Block to Callout while preserving unrelated tags and text.')
    page.evaluate('''async()=>{const g=window.__fixture.memory,callout=[...g.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.Block.Callout'),quote=[...g.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.Block.Quote');await window.logseq.Editor.addBlockTag(window.__newBlock['block/uuid'],quote['block/uuid']);await window.logseq.Editor.removeBlockTag(window.__newBlock['block/uuid'],callout['block/uuid']);}''')
    page.wait_for_function("(()=>{const g=window.__fixture.memory,p=[...g.entities.values()].find(e=>e.apiKey==='logseq_lecturer_block_type');return g.entities.get(window.__newBlock[p['db/ident']])?.['block/title']==='Quote'})()")
    passed('changing actual native tags synchronizes the native Block type projection without a second source of export truth.')
    page.select_option('#field-date_mode','fixed')
    page.locator('.field-row').filter(has=page.locator('#field-date_mode')).get_by_role('button',name='Save',exact=True).click()
    page.wait_for_function("document.getElementById('field-date_mode').value==='fixed'")
    page.fill('#field-publication_date','2026-12-15')
    page.locator('.field-row').filter(has=page.locator('#field-publication_date')).get_by_role('button',name='Save',exact=True).click()
    page.wait_for_function("document.getElementById('date-preview').textContent.includes('2026-12-15')")
    assert page.evaluate("(()=>{const g=window.__fixture.memory,p=[...g.entities.values()].find(e=>e.apiKey==='logseq_lecturer_publication_date');return g.entities.get(window.__fixture.current[p['db/ident']])?.['block/journal-day']})()") == 20261215
    passed('native Date property uses a verified journal reference, and the panel date picker/preview round-trips the fixed date.')
    page.select_option('#field-date_mode','generation')
    page.locator('.field-row').filter(has=page.locator('#field-date_mode')).get_by_role('button',name='Save',exact=True).click()
    page.wait_for_function("document.getElementById('field-date_mode').value==='generation'")
    assert not page.locator('#field-publication_date').is_visible()
    assert not page.locator('#field-date_label').is_visible()
    assert 'recalculated by the exporter' in page.locator('#date-preview').inner_text()
    page.check('#show-all-fields')
    assert page.locator('#field-publication_date').input_value()=='2026-12-15'
    assert page.locator('#field-date_label').input_value()=='Winter semester 2026/27'
    page.uncheck('#show-all-fields')
    passed('switching date modes hides irrelevant controls without deleting fixed dates/custom labels; generation preview is explicitly non-persistent.')
    if os.environ.get('LECTURER_DATE_SCREENSHOT'):page.screenshot(path=os.environ['LECTURER_DATE_SCREENSHOT'],full_page=True)
    assert not errors,errors
    page.close();browser.close()
print(f'Completed {len(checks)} native authoring/upgrade browser checks. Contract fixture, not live Logseq desktop.')
