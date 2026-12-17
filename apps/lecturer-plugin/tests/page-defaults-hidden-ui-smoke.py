"""Regression checks using actual bundles + snapshot-only SDK/outline fixtures.
Requires LECTURER_V060_BUNDLE pointing to the unmodified 0.6.0 entry.
This is not a running Logseq desktop or a DataScript implementation.
"""
from pathlib import Path
import json, os, re, shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
parts=[]
for name in ['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js']:
    text=(ROOT/name).read_text();text=re.sub(r'^import .*?;\n','',text,flags=re.M);text=re.sub(r'^export ','',text,flags=re.M);parts.append(text)
FIXTURE='(()=>{'+ '\n'.join(parts)+'})();'
BUNDLE=(ROOT/'dist/index.js').read_text();checks=[]
def passed(s):checks.append(s);print('PASS: '+s,flush=True)
OUTLINE=r'''()=>{
  const g=__fixture.memory,all=()=>[...g.entities.values()],prop=k=>all().find(e=>e.apiKey==='logseq_lecturer_'+k),tag=k=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k);
  const choice=(k,label)=>all().find(e=>e.kind==='choice'&&e['block/parent']===prop(k)['db/id']&&e['block/title']===label)['db/id'];
  window.__demo={g,prop,tag,choice};
  const area=document.createElement('main');area.id='demo';document.body.append(area);
  window.__host=(node,key,{pill=false,accessible=false,ambiguous=false}={})=>{
    const host=document.createElement('div');host.className='ls-block';host.id='host-'+key;host.setAttribute('blockid',node['block/uuid']);
    host.innerHTML='<input class="fixture-title" aria-label="'+key+' title"><div class="ls-properties-area"></div>';host.querySelector('input').value=node['block/title'];
    const native=host.querySelector('.ls-properties-area'),row=document.createElement('div');row.className=pill?'positioned-properties block-below':'property-pair property-panel-row hidden-properties-toggle-row';
    const button=document.createElement('button');button.type='button';button.className=pill?'bottom-property-pill bottom-property-hidden-toggle-btn':'property-key-inner hidden-properties-toggle-key';
    button.innerHTML='<i class="ti ti-chevron-down"></i><span class="property-k">Show hidden properties</span>';row.append(button);native.append(row);
    const user=document.createElement('div');user.className='ls-new-property';user.textContent='+ Property';native.append(user);
    host.__expanded=false;
    const render=()=>{
      native.querySelector('[data-native-hidden-panel]')?.remove();
      if(ambiguous)button.querySelector('i').className='unrecognized-icon';else button.querySelector('i').className='ti '+(host.__expanded?'ti-chevron-up':'ti-chevron-down');
      button.querySelector('span').textContent=host.__expanded?'Collapse hidden properties':'Show hidden properties';
      if(accessible)button.setAttribute('aria-expanded',String(host.__expanded));
      if(host.__expanded){
        const panel=document.createElement('div');panel.className='properties-panel';panel.dataset.nativeHiddenPanel='true';
        for(const k of ['outputs','structure','author','design_profile']){
          const line=document.createElement('div');line.className='property-pair property-panel-row';line.dataset.nativeField=k;
          line.innerHTML='<div class="property-key-inner"><span class="property-k"></span></div><div class="property-value-panel"></div>';
          line.querySelector('span').textContent=prop(k)['block/title'];
          const input=document.createElement('input');input.setAttribute('aria-label','Native '+prop(k)['block/title']);input.value=node[prop(k)['db/ident']]??'';
          input.addEventListener('change',()=>logseq.Editor.upsertBlockProperty(node['block/uuid'],prop(k).apiKey,input.value,{entityId:false,reset:true}));
          line.querySelector('.property-value-panel').append(input);panel.append(line);
        }
        const foreign=document.createElement('div');foreign.className='property-pair';foreign.textContent='Unrelated user property';panel.append(foreign);row.after(panel);
      }
    };
    button.addEventListener('click',()=>{host.__expanded=!host.__expanded;render();});host.__renderNative=render;
    area.append(host);return host;
  };
  window.__newPage=(key,title)=>{const node=g.insert({kind:'page','block/title':title});__demo[key]=node;__host(node,key);return node;};
}'''
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    def start(bundle=BUNDLE,options=None):
        page=browser.new_page(viewport={'width':1220,'height':1000});page.set_default_timeout(18000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content('<!doctype html><html><head></head><body></body></html>')
        page.evaluate('''()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};}''')
        page.evaluate('(opts)=>window.__fixtureOptions=opts',options or {})
        page.add_script_tag(content=FIXTURE);page.add_script_tag(content=bundle);page.wait_for_function("document.getElementById('report').textContent.includes('Ready.')")
        return page,errors
    old_path=os.environ.get('LECTURER_V060_BUNDLE');assert old_path,'Set LECTURER_V060_BUNDLE to archived entry.'
    old,old_errors=start(Path(old_path).read_text(),{'snapshotEvents':True,'settings':{'outlineMode':'edit'}})
    old.click('#install');old.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')");old.wait_for_function("!document.getElementById('install').disabled")
    old.evaluate(OUTLINE)
    old.evaluate("async()=>{__newPage('old','Existing publication missing defaults');await logseq.Editor.addBlockTag(__demo.old['block/uuid'],__demo.tag('Lecture')['block/uuid']);}")
    old.wait_for_selector('#host-old .ll-outline-controls');old.wait_for_timeout(600)
    assert old.evaluate("__demo.old[__demo.prop('outputs')['db/ident']]==null")
    passed('archived 0.6.0 bundle reproduces missing Outputs after native page tagging when txData is empty.')
    old.locator('#host-old .hidden-properties-toggle-key').click();old.wait_for_timeout(700)
    assert old.locator('#host-old [data-native-field=outputs]').is_hidden()
    assert 'Collapse hidden properties' in old.locator('#host-old .hidden-properties-toggle-key').inner_text()
    passed('archived 0.6.0 bundle reproduces disappearing native rows while Collapse hidden properties remains.')
    old.evaluate("__demo.old[__demo.prop('author')['db/ident']]='Keep this author'")
    state=old.evaluate("()=>({initialEntities:[...__fixture.memory.entities.values()],currentId:__demo.old['db/id'],settings:logseq.settings,snapshotEvents:true})")
    identities={e['block/uuid']:e['db/id'] for e in state['initialEntities'] if e.get('kind') in ['tag','property','choice']};assert len(identities)==129
    assert not old_errors,old_errors;old.close()
    # This legacy suite exercises the explicit always-visible native controls mode.
    state['settings']['compactNativeControls']=False
    page,errors=start(options=state)
    page.wait_for_function("document.getElementById('report').textContent.includes('Start-value tracking ready:')")
    assert page.evaluate("__fixture.current[[...__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_outputs')['db/ident']]==null")
    actual=page.evaluate("Object.fromEntries([...__fixture.memory.entities.values()].map(e=>[e['block/uuid'],e['db/id']]))")
    assert all(actual[k]==v for k,v in identities.items())
    passed('0.6.0 -> 0.6.1 loading preserves 129 schema identities without reinstalling or backfilling existing empty fields.')
    page.evaluate("window.__fixture.registrations.commands.get('lecturer-inspect')()");page.wait_for_selector('#inspector.active');page.click('#refresh-selection');page.click('#apply-selected-defaults')
    page.wait_for_function("__fixture.current[[...__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_outputs')['db/ident']]?.length===2")
    assert page.evaluate("__fixture.current[[...__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_author')['db/ident']]")=='Keep this author'
    passed('explicit Apply missing lecture defaults repairs the existing page while preserving its Author.')
    page.evaluate(OUTLINE);page.evaluate("document.getElementById('app').style.display='none'")
    page.evaluate("async()=>{__newPage('fresh','New publication');await logseq.Editor.addBlockTag(__demo.fresh['block/uuid'],__demo.tag('Lecture')['block/uuid']);}")
    page.wait_for_function("__demo.fresh[__demo.prop('outputs')['db/ident']]?.length===2")
    page.wait_for_selector('#host-fresh [data-ll-field=outputs] input:checked')
    assert page.locator('#host-fresh [data-ll-field=outputs] input:checked').count()==2
    assert page.evaluate("__demo.fresh[__demo.prop('structure')['db/ident']]===__demo.choice('structure','Chapters and slides')")
    assert page.evaluate("__demo.fresh[__demo.prop('date_mode')['db/ident']]===__demo.choice('date_mode','Generated')")
    passed('new native page tagging initializes and displays both Outputs, Chapters and slides, and Generated with snapshot-only events.')
    page.evaluate("async()=>{await logseq.Editor.removeBlockProperty(__demo.fresh['block/uuid'],__demo.prop('outputs').apiKey);await logseq.Editor.updateBlock(__demo.fresh['block/uuid'],'Renamed publication');}")
    page.wait_for_timeout(600);assert page.evaluate("__demo.fresh[__demo.prop('outputs')['db/ident']]==null")
    passed('clearing Outputs and editing the page title do not reapply defaults.')
    page.locator('#host-fresh .hidden-properties-toggle-key').click();page.wait_for_selector('#host-fresh [data-native-field=outputs]',state='visible');page.wait_for_timeout(900)
    assert page.locator('#host-fresh [data-native-field=design_profile]').is_visible()
    assert page.locator('#host-fresh [data-native-field=outputs]').is_visible()
    passed('expanded hidden fields remain visible past observer refreshes, including fields absent from the inline form.')
    page.locator('#host-fresh input[aria-label="Native Author"]').fill('Edited natively')
    page.locator('#host-fresh input[aria-label="Native Author"]').press('Tab')
    page.wait_for_function("__demo.fresh[__demo.prop('author')['db/ident']]==='Edited natively'")
    page.wait_for_timeout(500);assert page.locator('#host-fresh [data-native-field=author]').is_visible()
    passed('native fields remain editable across DB updates rather than flashing and disappearing.')
    page.evaluate("document.querySelector('#host-fresh').__renderNative();document.querySelector('#host-fresh .ll-outline-controls').remove()")
    page.wait_for_selector('#host-fresh .ll-outline-controls');page.wait_for_timeout(500)
    assert page.locator('#host-fresh [data-native-field=outputs]').is_visible()
    passed('native expansion survives replacement native rows and remounting the Lecturer controls.')
    page.locator('#host-fresh .hidden-properties-toggle-key').focus();page.keyboard.press('Enter')
    page.wait_for_function("!document.querySelector('#host-fresh [data-native-hidden-panel]')")
    page.locator('#host-fresh .hidden-properties-toggle-key').focus();page.keyboard.press('Enter');page.wait_for_selector('#host-fresh [data-native-field=outputs]',state='visible');page.wait_for_timeout(400)
    passed('keyboard activation and repeated collapse/reopen preserve native Logseq ownership.')
    page.evaluate("()=>{const n=__newPage('second','Independent publication');n['block/tags']=[__demo.tag('Lecture')['db/id']];}")
    page.wait_for_selector('#host-second .ll-outline-controls')
    page.evaluate("document.querySelector('#host-fresh').append(document.querySelector('#host-second'))")
    page.wait_for_timeout(400)
    assert page.locator('#host-second [data-native-hidden-panel]').count()==0
    assert page.locator('#host-fresh > .ls-properties-area [data-native-field=outputs]').is_visible()
    page.locator('#host-second .hidden-properties-toggle-key').click();page.wait_for_selector('#host-second [data-native-field=outputs]',state='visible')
    page.locator('#host-fresh > .ls-properties-area .hidden-properties-toggle-key').click();page.wait_for_timeout(350)
    assert page.locator('#host-second [data-native-field=outputs]').is_visible()
    passed('nested blocks retain independent native expansion states.')
    page.evaluate("()=>{const n=__demo.g.insert({kind:'page','block/title':'Localized','block/tags':[__demo.tag('Lecture')['db/id']]});__demo.localized=n;const h=__host(n,'localized',{pill:true});h.querySelector('span').textContent='Verborgene Eigenschaften anzeigen';}")
    page.wait_for_selector('#host-localized .ll-outline-controls')
    page.locator('#host-localized .bottom-property-hidden-toggle-btn').click()
    page.evaluate("document.querySelector('#host-localized .bottom-property-hidden-toggle-btn span').textContent='Proprietes masquees'")
    page.wait_for_timeout(500);assert page.locator('#host-localized [data-native-field=outputs]').is_visible()
    passed('bottom-row pill and translated labels work without matching English button text.')
    page.evaluate("()=>{const h=__host(__demo.localized,'accessible',{pill:true,accessible:true,ambiguous:true});h.__expanded=true;h.__renderNative();}")
    page.wait_for_selector('#host-accessible .ll-outline-controls');page.wait_for_timeout(300)
    assert page.locator('#host-accessible [data-native-field=outputs]').is_visible()
    passed('pre-expanded aria-expanded controls are respected before any Lecturer toggle click.')
    page.locator('#host-fresh .ll-menu-button').first.click();page.get_by_role('menuitemcheckbox',name='Native fields',exact=True).click()
    page.locator('#host-fresh > .ls-properties-area .hidden-properties-toggle-key').click();page.wait_for_timeout(300)
    page.locator('#host-fresh .ll-menu-button').first.click();page.get_by_role('menuitemcheckbox',name='Hide native fields',exact=True).click();page.wait_for_timeout(400)
    assert page.locator('#host-fresh > .ls-properties-area [data-native-field=outputs]').is_visible()
    passed('Lecturer Native fields preference cannot override an explicitly expanded Logseq section.')
    page.evaluate("logseq.updateSettings({inlineControls:false})");page.wait_for_function("!document.querySelector('.ll-outline-controls')")
    assert page.locator('#host-localized [data-native-field=outputs]').is_visible()
    assert not page.evaluate("Boolean(document.querySelector('.ll-outline-native-duplicate'))")
    passed('turning off inline controls releases all Lecturer row suppression without changing native expansion or data.')
    assert not errors,errors;page.close();browser.close();print(f'PASS: {len(checks)} compiled-bundle regression checks.')
