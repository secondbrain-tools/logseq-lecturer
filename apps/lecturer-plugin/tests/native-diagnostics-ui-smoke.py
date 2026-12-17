"""Compiled 0.7.1 -> current bundle, mock SDK/DB and real Chromium DOM.
Not live Logseq. Set LECTURER_V071_BUNDLE to the archived entry.
"""
from pathlib import Path
import os, re, shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
parts=[]
for name in ['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js']:
    s=(ROOT/name).read_text();s=re.sub(r'^import .*?;\n','',s,flags=re.M);s=re.sub(r'^export ','',s,flags=re.M);parts.append(s)
FIXTURE='(()=>{'+ '\n'.join(parts)+'})();'
BUNDLE=(ROOT/'dist/index.js').read_text()
SHIM="""if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};"""
checks=[]
def passed(s):checks.append(s);print('PASS: '+s,flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    def start(bundle,opts=None):
        page=browser.new_page(viewport={'width':1160,'height':1080});page.set_default_timeout(14000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content('<!doctype html><html><head></head><body></body></html>');page.add_script_tag(content=SHIM)
        page.evaluate('(o)=>window.__fixtureOptions=o',opts or {'snapshotEvents':True,'settings':{'outlineMode':'minimal'}})
        page.add_script_tag(content=FIXTURE);page.add_script_tag(content=bundle)
        page.wait_for_function("document.getElementById('report').textContent.includes('Ready.')");return page,errors
    seed,errors=start(Path(os.environ['LECTURER_V071_BUNDLE']).read_text())
    seed.click('#install');seed.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.') && !document.getElementById('install').disabled")
    state=seed.evaluate("()=>({initialEntities:[...__fixture.memory.entities.values()],currentId:__fixture.current['db/id'],snapshotEvents:true,settings:logseq.settings})")
    ids={e['block/uuid']:e['db/id'] for e in state['initialEntities'] if e.get('kind') in ['tag','property','choice']};assert len(ids)==129
    assert not errors,errors;seed.close()
    state['settings']['nativeStructuralTags']=''  # Explicit strict policy for this historical diagnostics suite.
    page,errors=start(BUNDLE,state);page.wait_for_function("document.getElementById('report').textContent.includes('Start-value tracking ready:')")
    actual=page.evaluate("Object.fromEntries([...__fixture.memory.entities.values()].map(e=>[e['block/uuid'],e['db/id']]))")
    assert all(actual[k]==v for k,v in ids.items());assert page.evaluate('__fixture.memory.writes.length')==0
    passed('actual compiled 0.7.1 -> current upgrade (strict-list mode) preserves all 129 identities and performs no startup writes.')
    page.evaluate(r'''()=>{
      const g=__fixture.memory,all=()=>[...g.entities.values()],prop=k=>all().find(e=>e.apiKey==='logseq_lecturer_'+k),tag=k=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k);
      window.__demo={g,prop,tag};__demo.pub=g.insert({'block/title':'SECRET PAGE TITLE','block/tags':[tag('Lecture')['db/id']],[prop('author')['db/ident']]:'SECRET AUTHOR VALUE'});
      __demo.pageTag=g.insert({kind:'tag','db/ident':'logseq.class/Page','block/title':'PRIVATE BUILTIN LABEL'});
      const style=document.createElement('style');style.textContent='#demo{padding:20px}.ls-block{padding:15px}.ls-new-property button,.hidden-properties-toggle-key{font:inherit;padding:8px}';document.head.append(style);
      const area=document.createElement('main');area.id='demo';document.body.append(area);
      const h=document.createElement('section');h.className='ls-block';h.id='host-pub';h.setAttribute('blockid',__demo.pub['block/uuid']);
      h.innerHTML='<button id="title-hover">Set property</button><div class="title">SECRET PAGE TITLE</div><div class="ls-properties-area"><div class="property-pair hidden-properties-toggle-row"><button class="hidden-properties-toggle-key"><i class="ti ti-chevron-down"></i>Show hidden properties</button></div><div class="ls-new-property"><button class="jtrigger"><i class="ti ti-plus"></i>Add property</button></div></div><div contenteditable="true" class="content">PRIVATE CONTENT</div>';
      let clicks=0;h.querySelector('#title-hover').onclick=()=>{clicks++;window.__titleClicks=clicks;};
      h.__open=false;h.__native=()=>{const t=h.querySelector('.hidden-properties-toggle-key');t.setAttribute('aria-expanded',String(h.__open));t.querySelector('i').className='ti '+(h.__open?'ti-chevron-up':'ti-chevron-down');h.querySelector('.properties-panel')?.remove();if(h.__open){const panel=document.createElement('div');panel.className='properties-panel';panel.innerHTML='<div class="property-pair" data-property-title="Author"><span class="property-k">Author</span><input value="SECRET NATIVE VALUE"></div>';t.parentElement.after(panel);}};
      h.querySelector('.hidden-properties-toggle-key').onclick=()=>{h.__open=!h.__open;h.__native();};h.__native();area.append(h);
      window.__mutate=fn=>{fn();h.append(document.createElement('span'));};
    }''')
    page.wait_for_selector('#host-pub .ll-outline-controls')
    page.wait_for_function("document.querySelector('#host-pub .ls-new-property').classList.contains('ll-outline-native-redundant')")
    page.click('#footer-diagnostics')
    def report():return page.locator('#native-diagnostics-report').inner_text()
    def diagnose():
        before=page.evaluate('JSON.stringify([...__fixture.memory.entities])')
        page.click('#diagnose-native-controls');page.wait_for_function("document.getElementById('native-diagnostics-status').textContent.includes('Snapshot complete') && !document.getElementById('diagnose-native-controls').disabled")
        assert page.evaluate('JSON.stringify([...__fixture.memory.entities])')==before
        return report()
    text=diagnose();assert 'Lecturer-only verified' in text and 'add-property: suppressed by Lecturer' in text
    passed('panel diagnostics reports actual suppressed controls and performs no graph mutation.')
    assert all(s not in text for s in ['SECRET PAGE TITLE','SECRET AUTHOR VALUE','PRIVATE CONTENT','PRIVATE BUILTIN LABEL','SECRET NATIVE VALUE'])
    passed('dedicated report excludes node titles, property values, raw DOM and private labels.')
    page.evaluate("__mutate(()=>__demo.pub['block/tags'].push(__demo.pageTag['db/id']))")
    page.wait_for_selector('#host-pub .ls-new-property',state='visible')
    text=diagnose();assert 'Unclassified built-in tag: logseq.class/Page.' in text and 'add-property: not suppressed by Lecturer' in text
    passed('built-in Page is identified as the actual conservative blocker, without relaxing the guard.')
    page.evaluate("__mutate(()=>{__demo.pub['logseq.property/created-by-ref']='SECRET CREATOR';__demo.pub['user.property/review']='SECRET REVIEW';})")
    text=diagnose();assert 'Unclassified built-in attribute: logseq.property/created-by-ref (value omitted)' in text
    assert 'Unclassified property/attribute: user.property/review (value omitted)' in text
    assert 'SECRET CREATOR' not in text and 'SECRET REVIEW' not in text
    passed('multiple built-in and user-property blockers are reported together without their values.')
    page.evaluate("__mutate(()=>{__demo.foreign=__demo.g.insert({kind:'property','db/ident':'user.property/review-empty','block/title':'PRIVATE FIELD TITLE'});__demo.tag('Lecture')['logseq.property.class/properties'].push(__demo.foreign['db/id']);})")
    text=diagnose();assert 'Non-Lecturer or unresolved field on a managed tag: user.property/review-empty' in text
    assert 'PRIVATE FIELD TITLE' not in text
    passed('fresh tag schema reveals an unset foreign field; cached Lecturer inventory is not trusted.')
    page.locator('#host-pub .hidden-properties-toggle-key').click();page.wait_for_selector('#host-pub .properties-panel input')
    text=diagnose();assert 'Native properties explicitly expanded.' in text
    page.wait_for_timeout(400);assert page.locator('#host-pub .properties-panel input').is_visible()
    passed('explicit native expansion is diagnosed and stays open after inspection.')
    page.evaluate("document.querySelector('#host-pub .ls-properties-area').insertAdjacentHTML('beforeend','<div class=\"property-pair\"><span class=\"property-k\">PRIVATE UNKNOWN FIELD</span><span>SECRET RAW VALUE</span></div>')")
    text=diagnose();assert 'unresolved-or-ambiguous-label' in text and 'PRIVATE UNKNOWN FIELD' not in text and 'SECRET RAW VALUE' not in text
    passed('unknown native rows are counted without exporting their text.')
    page.locator('#host-pub .ll-menu-button').click();page.get_by_role('menuitem',name='Diagnose native controls',exact=True).click()
    page.wait_for_function("document.getElementById('diagnostics').classList.contains('active')")
    assert 'Surface 1:' in report() and 'Surface 2:' not in report()
    passed('three-dot diagnostic action targets only that block and opens the report.')
    page.locator('#title-hover').click();assert page.evaluate('__titleClicks')==1
    assert page.locator('#title-hover').is_visible()
    passed('native Set property hover-equivalent control remains present and functional.')
    # Drafts must survive opening Diagnostics; switch to Edit explicitly.
    page.locator('#host-pub .ll-mode-button').click();page.locator('#host-pub .ll-add-property').click()
    page.locator('[data-ll-add-field=subtitle]').click()
    page.locator('#host-pub [data-ll-field=subtitle] input').fill('UNSAVED PRIVATE DRAFT')
    page.locator('#host-pub .ll-menu-button').click();page.get_by_role('menuitem',name='Diagnose native controls',exact=True).click()
    page.wait_for_timeout(350)
    assert page.locator('#host-pub [data-ll-field=subtitle] input').input_value()=='UNSAVED PRIVATE DRAFT'
    assert 'UNSAVED PRIVATE DRAFT' not in report()
    assert page.evaluate("__demo.pub[__demo.prop('subtitle')['db/ident']]==null")
    passed('diagnostics preserve dirty text drafts without saving or exporting them.')
    # Native-report export only, not wider journal or startup history.
    with page.expect_download() as download:
        page.click('#save-native-diagnostics')
    exported=Path(download.value.path()).read_text()
    assert exported==report() and 'Ready. Logseq Lecturer' not in exported
    passed('dedicated Save native report exports exactly the value-free snapshot, not other operation history.')
    # Markup selector removed: do not claim absence.
    page.evaluate("__mutate(()=>{document.querySelector('#host-pub .ls-properties-area').replaceChildren();})")
    text=diagnose();assert 'may be absent or use different markup' in text
    passed('unrecognized/absent native markup is explicitly uncertain, not guessed from translated labels.')
    # Force a graph switch during a read; reject snapshot publication.
    previous=report()
    page.evaluate("""()=>{const old=logseq.DB.datascriptQuery;let armed=true;logseq.DB.datascriptQuery=async(...args)=>{const r=await old(...args);if(armed&&args[0].includes(':in $ [?e ...]')){armed=false;__fixture.memory.token='db_switched';}return r;};}""")
    page.click('#diagnose-native-controls');page.wait_for_function("document.getElementById('native-diagnostics-status').textContent.includes('Inspection failed')")
    assert report()==previous
    passed('graph change during read rejects the snapshot and preserves the last timestamped report.')
    assert not errors,errors;page.close()
    # Disabled inline controls: successful explanatory report, no new reads.
    disabled=dict(state);disabled['settings']={**state['settings'],'inlineControls':False}
    page,errors=start(BUNDLE,disabled);page.wait_for_function("document.getElementById('report').textContent.includes('Start-value tracking ready:')")
    page.click('#footer-diagnostics');page.click('#diagnose-native-controls')
    page.wait_for_function("document.getElementById('native-diagnostics-status').textContent.includes('Snapshot complete')")
    assert 'Inline Lecturer controls are disabled' in report()
    assert page.evaluate('__fixture.memory.writes.length')==0
    passed('disabled inline mode gives an explanation instead of enabling controls or touching graph data.')
    assert not errors,errors;page.close();browser.close()
print(f'{len(checks)} native diagnostics browser checks passed (fixture, not live Logseq).')
