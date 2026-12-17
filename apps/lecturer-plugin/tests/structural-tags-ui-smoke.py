"""Archived 0.7.2 -> current compiled bundle, mock SDK/DB and real Chromium.
Reproduces the supplied Page + inherited Root report. NOT a live Logseq app.
"""
from pathlib import Path
import os, re, shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
parts=[]
for name in ['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js']:
    s=(ROOT/name).read_text();s=re.sub(r'^import .*?;\n','',s,flags=re.M);s=re.sub(r'^export ','',s,flags=re.M);parts.append(s)
FIXTURE='(()=>{'+ '\n'.join(parts)+'})();'
BUNDLE=(ROOT/'dist/index.js').read_text();OLD=Path(os.environ['LECTURER_V072_BUNDLE']).read_text()
SHIM="""if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};"""
checks=[]
def passed(text):checks.append(text);print('PASS: '+text,flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    def start(bundle,opts=None):
        page=browser.new_page(viewport={'width':1160,'height':1080});page.set_default_timeout(14000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content('<!doctype html><html><head></head><body></body></html>');page.add_script_tag(content=SHIM)
        page.evaluate('(o)=>window.__fixtureOptions=o',opts or {'snapshotEvents':True,'settings':{'outlineMode':'minimal'}})
        page.add_script_tag(content=FIXTURE);page.add_script_tag(content=bundle)
        page.wait_for_function("document.getElementById('report').textContent.includes('Ready.')");return page,errors
    def mount(page):
        page.evaluate(r'''()=>{
          const g=__fixture.memory,all=()=>[...g.entities.values()],prop=k=>all().find(e=>e.apiKey==='logseq_lecturer_'+k),tag=k=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k);
          const pageTag=all().find(e=>e['db/ident']==='logseq.class/Page'),rootTag=all().find(e=>e['db/ident']==='logseq.class/Root');
          const pub=all().find(e=>e['block/title']==='PRIVATE TEST PAGE');window.__demo={g,prop,tag,pageTag,rootTag,pub};
          const h=document.createElement('section');h.className='ls-block';h.id='host-pub';h.setAttribute('blockid',pub['block/uuid']);
          h.innerHTML='<button id="title-hover">Set property</button><h2>PRIVATE TEST PAGE</h2><div class="ls-properties-area"><div class="property-pair" data-property-title="Outputs"><span class="property-k">Outputs</span><span>SECRET FIELD VALUE</span></div><div class="property-pair hidden-properties-toggle-row"><button class="hidden-properties-toggle-key"><i class="ti ti-chevron-down"></i>Show hidden properties</button></div><div class="ls-new-property"><button class="jtrigger"><i class="ti ti-plus"></i>Add property</button></div></div><div contenteditable="true" class="content">PRIVATE CONTENT</div>';
          let clicks=0;h.querySelector('#title-hover').onclick=()=>{window.__titleClicks=++clicks;};
          h.__open=false;h.__native=()=>{const t=h.querySelector('.hidden-properties-toggle-key');t.setAttribute('aria-expanded',String(h.__open));t.querySelector('i').className='ti '+(h.__open?'ti-chevron-up':'ti-chevron-down');h.querySelector('.properties-panel')?.remove();if(h.__open){const panel=document.createElement('div');panel.className='properties-panel';panel.innerHTML='<div class="property-pair" data-property-title="Author"><span class="property-k">Author</span><input value="SECRET NATIVE VALUE"></div>';t.parentElement.after(panel);}};
          h.querySelector('.hidden-properties-toggle-key').onclick=()=>{h.__open=!h.__open;h.__native();};h.__native();document.body.append(h);
          window.__mutate=fn=>{fn();h.append(document.createElement('span'));};
        }''')
        page.wait_for_selector('#host-pub .ll-outline-controls')
    def report(page):return page.locator('#native-diagnostics-report').inner_text()
    def diagnose(page):
        before=page.evaluate('JSON.stringify([...__fixture.memory.entities])')
        page.click('#footer-diagnostics');page.click('#diagnose-native-controls')
        page.wait_for_function("document.getElementById('native-diagnostics-status').textContent.includes('Snapshot complete') && !document.getElementById('diagnose-native-controls').disabled")
        assert page.evaluate('JSON.stringify([...__fixture.memory.entities])')==before
        return report(page)
    def visible(page,expected):
        page.wait_for_function('(expected)=>document.querySelector("#host-pub .ls-new-property").classList.contains("ll-outline-native-redundant") === !expected',arg=expected)
    def list_ui(page,text):
        page.click('[data-tab=styles]');page.locator('.native-structural-config').evaluate('(e)=>e.open=true')
        page.fill('#native-structural-tags',text);page.click('#apply-native-structural-tags')
    old,errors=start(OLD);old.click('#install')
    old.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.') && !document.getElementById('install').disabled")
    old.evaluate(r'''()=>{
      const g=__fixture.memory,all=()=>[...g.entities.values()],t=k=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k);
      const page=g.insert({kind:'tag','db/ident':'logseq.class/Page','block/title':'PRIVATE BUILTIN PAGE'}),root=g.insert({kind:'tag','db/ident':'logseq.class/Root','block/title':'PRIVATE BUILTIN ROOT'});
      t('Node')['logseq.property.class/extends']=[root['db/id']];
      g.insert({'block/title':'PRIVATE TEST PAGE','block/tags':[t('Lecture')['db/id'],page['db/id']]});
    }''')
    mount(old);visible(old,True);text=diagnose(old)
    assert 'Unclassified built-in tag: logseq.class/Page.' in text and 'Unmanaged or unresolved parent tag: logseq.class/Root' in text
    passed('archived 0.7.2 bundle reproduces both reported blockers: native Page and ll.Node -> Root.')
    state=old.evaluate("()=>({initialEntities:[...__fixture.memory.entities.values()],currentId:__fixture.current['db/id'],snapshotEvents:true,settings:logseq.settings})")
    owned={e['block/uuid']:e['db/id'] for e in state['initialEntities'] if str(e.get('db/ident','')).startswith('plugin.') or e.get('kind')=='choice'}
    assert len(owned)==129;assert not errors,errors;old.close()
    page,errors=start(BUNDLE,state);page.wait_for_function("document.getElementById('report').textContent.includes('Start-value tracking ready:')")
    actual=page.evaluate("Object.fromEntries([...__fixture.memory.entities.values()].map(e=>[e['block/uuid'],e['db/id']]))")
    assert all(actual[k]==v for k,v in owned.items());assert page.evaluate('__fixture.memory.writes.length')==0
    before=page.evaluate('JSON.stringify([...__fixture.memory.entities])');mount(page);visible(page,False)
    passed('current compiled bundle preserves all 129 definitions and compacts exact Page/Root case without startup writes.')
    text=diagnose(page)
    assert 'Recognized structural tag: logseq.class/Page' in text and 'Recognized structural tag: logseq.class/Root' in text
    assert 'Lecturer-only verified' in text and 'add-property: suppressed by Lecturer' in text
    assert all(x not in text for x in ['PRIVATE TEST PAGE','SECRET FIELD VALUE','PRIVATE BUILTIN','SECRET NATIVE VALUE'])
    assert page.evaluate('JSON.stringify([...__fixture.memory.entities])')==before
    passed('diagnostics report both recognized exceptions, actual suppression and no private values; all reads remain read-only.')
    page.locator('#title-hover').click();assert page.evaluate('__titleClicks')==1
    passed('title-hover Set property remains visible and clickable.')
    list_ui(page,'logseq.class/Page');visible(page,True);text=diagnose(page)
    assert 'Unmanaged or unresolved parent tag: logseq.class/Root' in text and 'Unclassified built-in tag: logseq.class/Page' not in text
    passed('Page alone leaves Root blocking; the two causes are not conflated.')
    list_ui(page,'');visible(page,True);text=diagnose(page)
    assert 'empty; strict classification' in text and 'Unclassified built-in tag: logseq.class/Page' in text
    passed('empty configurable list restores both historical conservative blockers.')
    previous=page.evaluate('logseq.settings.nativeStructuralTags')
    list_ui(page,'logseq.class/*');assert page.evaluate('logseq.settings.nativeStructuralTags')==previous
    assert 'wildcards' in page.locator('#native-structural-status').inner_text()
    passed('invalid wildcard is rejected without replacing the saved policy.')
    page.click('#reset-native-structural-tags');visible(page,False)
    assert page.evaluate('logseq.settings.nativeStructuralTags')=='logseq.class/Page\nlogseq.class/Root'
    passed('Restore Page + Root changes local UI policy only, without reinstalling schema.')
    page.evaluate("__mutate(()=>{__demo.pageTag['logseq.property.class/properties']=[9991];})");visible(page,True)
    assert 'field on an allowlisted structural tag' in diagnose(page)
    page.evaluate("__mutate(()=>{delete __demo.pageTag['logseq.property.class/properties'];})");visible(page,False)
    passed('unset custom field on allowlisted Page preserves native access after fresh schema read.')
    page.evaluate("__mutate(()=>{__demo.rootTag['logseq.property.class/properties']=[9992];})");visible(page,True)
    assert 'field on an allowlisted structural tag' in diagnose(page)
    page.evaluate("__mutate(()=>{delete __demo.rootTag['logseq.property.class/properties'];})");visible(page,False)
    passed('unset custom field inherited from allowlisted Root also preserves native access.')
    page.evaluate("__mutate(()=>{__demo.rootTag['logseq.property.class/extends']=[9993];})");visible(page,True)
    assert 'Unmanaged or unresolved parent tag' in diagnose(page)
    page.evaluate("__mutate(()=>{delete __demo.rootTag['logseq.property.class/extends'];})");visible(page,False)
    passed('a new unknown ancestor beneath Root remains a blocker; no subtree is skipped.')
    page.evaluate("__mutate(()=>{__demo.pub['user.property/private-review']='';})");visible(page,True)
    assert 'user.property/private-review' in diagnose(page)
    page.evaluate("__mutate(()=>{delete __demo.pub['user.property/private-review'];})");visible(page,False)
    passed('empty unrelated stored properties still retain native controls.')
    page.locator('#host-pub .ll-menu-button').click();page.get_by_role('menuitemcheckbox',name='Native fields',exact=True).click();visible(page,True)
    page.locator('#host-pub .hidden-properties-toggle-key').click();page.wait_for_selector('#host-pub .properties-panel input')
    page.locator('#host-pub .ll-menu-button').click();page.get_by_role('menuitemcheckbox',name='Hide native fields',exact=True).click()
    visible(page,True);assert page.locator('#host-pub .properties-panel input').is_visible()
    assert 'Native properties explicitly expanded' in diagnose(page)
    passed('Native fields opens the native UI; expanded sections remain open after manual flag is cleared.')
    page.locator('#host-pub .hidden-properties-toggle-key').click();page.locator('#title-hover').click();visible(page,False)
    page.evaluate("__mutate(()=>{document.querySelector('#host-pub .ls-properties-area').insertAdjacentHTML('beforeend','<div id=unknown-row class=property-pair><span class=property-k>PRIVATE EXTRA ROW</span></div>');})");visible(page,True)
    assert 'unrecognized/out-of-type' in diagnose(page)
    page.evaluate("__mutate(()=>document.getElementById('unknown-row').remove())");visible(page,False)
    passed('unrecognized native rows override the structural allowlist.')
    page.evaluate("logseq.updateSettings({nativeStructuralTags:'logseq.class/*'})");visible(page,True)
    assert 'Structural-tag list is invalid' in diagnose(page)
    page.evaluate("logseq.updateSettings({nativeStructuralTags:'logseq.class/Page,logseq.class/Root'})");visible(page,False)
    passed('invalid SDK-side settings fail open rather than silently applying defaults.')
    page.evaluate("()=>{const old=logseq.DB.datascriptQuery;window.__restoreRead=()=>logseq.DB.datascriptQuery=old;logseq.DB.datascriptQuery=async(...args)=>{if(args[0].includes(':in $ [?e ...]') && String(args[1]).includes(String(__demo.pageTag['db/id'])))throw new Error('PRIVATE HOST READ FAILURE');return old(...args);};__mutate(()=>{});}")
    visible(page,True);text=diagnose(page);assert 'Structural-tag definitions could not be read' in text and 'PRIVATE HOST READ FAILURE' not in text
    page.evaluate('__restoreRead();__mutate(()=>{});');visible(page,False)
    passed('failed structural lookup restores native access and reports uncertainty without leaking the host error.')
    assert page.evaluate('__fixture.memory.writes.length')==0
    assert page.evaluate('JSON.stringify([...__fixture.memory.entities])')==before
    assert not errors,errors;page.close();browser.close()
print(f'{len(checks)} structural-tag browser checks passed (fixture, not live Logseq).')
