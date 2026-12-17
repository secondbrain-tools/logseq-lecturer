"""Actual archived 0.7.0 and new bundles with a delayed-authoring SDK fixture.
No live Logseq, no general DataScript interpreter. Actual generated CSS is
injected into Chromium, NOT substituted with a static demo slide frame.
"""
from pathlib import Path
import os, re, shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
parts=[]
for name in ['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js']:
    text=(ROOT/name).read_text();text=re.sub(r'^import .*?;\n','',text,flags=re.M);text=re.sub(r'^export ','',text,flags=re.M);parts.append(text)
FIXTURE='(()=>{'+ '\n'.join(parts)+'})();'
BUNDLE=(ROOT/'dist/index.js').read_text()
OLD=Path(os.environ['LECTURER_V070_BUNDLE']).read_text(); checks=[]
def passed(s):checks.append(s);print('PASS: '+s,flush=True)
SHIM="""if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};"""
STYLE_HOST="""()=>{
 window.__styleCalls=[];const original=logseq.provideStyle;
 logseq.provideStyle=s=>{original(s);__styleCalls.push(s.style);let e=document.getElementById('fixture-style-'+s.key);if(!e){e=document.createElement('style');e.id='fixture-style-'+s.key;document.head.append(e);}e.textContent=s.style;};
}"""
MOUNT=r'''()=>{
 document.getElementById('app').style.display='none';
 const g=__fixture.memory,all=()=>[...g.entities.values()],prop=k=>all().find(e=>e.apiKey==='logseq_lecturer_'+k),tag=k=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k);
 window.__demo={g,prop,tag};for(const key of ['pub','slide','plain'])__demo[key]=all().find(n=>n.demo===key);
 const css=document.createElement('style');css.textContent='body{font-family:system-ui;margin:0;background:#fff;color:#222}#demo{max-width:960px;margin:40px auto;padding:20px}.title{font-size:24px;margin:12px 0}.ls-properties-area{padding:4px 0}.ls-new-property button,.hidden-properties-toggle-key{font:inherit;background:#f7f7f7;border:0;padding:6px 10px}.ls-block{margin:24px 0}.content{padding:14px;min-height:28px}';document.head.append(css);
 const area=document.createElement('main');area.id='demo';document.body.append(area);
 window.__host=(node,key)=>{
  const h=document.createElement('section');h.className='ls-block';h.id='host-'+key;h.setAttribute('blockid',node['block/uuid']);
  h.innerHTML='<div class="title"></div><div class="ls-properties-area ls-page-properties"><div class="property-pair hidden-properties-toggle-row"><button class="property-key-inner hidden-properties-toggle-key"><i class="ti ti-chevron-down"></i><span class="property-k">Show hidden properties</span></button></div><div class="ls-new-property"><button class="jtrigger"><i class="ti ti-plus"></i>Add property</button></div></div><div class="content" contenteditable="true">Write here</div>';
  h.querySelector('.title').textContent=node['block/title'];
  const toggle=h.querySelector('.hidden-properties-toggle-key'),row=toggle.parentElement;
  h.__open=false;h.__native=()=>{
   h.querySelector(':scope > .ls-properties-area > .properties-panel')?.remove();
   toggle.setAttribute('aria-expanded',String(h.__open));toggle.querySelector('i').className='ti '+(h.__open?'ti-chevron-up':'ti-chevron-down');toggle.querySelector('span').textContent=h.__open?'Collapse hidden properties':'Show hidden properties';
   if(h.__open){const panel=document.createElement('div');panel.className='properties-panel';panel.innerHTML='<div class="property-pair" data-property-title="Author"><span class="property-key-inner"><span class="property-k">Author</span></span><input aria-label="Native author"></div>';row.after(panel);}
  };
  toggle.addEventListener('click',()=>{h.__open=!h.__open;h.__native();});h.__native();
  area.append(h);return h;
 };
 for(const key of ['pub','slide','plain'])__host(__demo[key],key);
}'''
DELAY=r'''()=>{
 const original=logseq.App.checkCurrentIsDbGraph;window.__entered=0;
 const gate=new Promise(resolve=>window.__release=()=>{logseq.App.checkCurrentIsDbGraph=original;resolve();});
 logseq.App.checkCurrentIsDbGraph=async()=>{__entered++;await gate;return true;};
 return logseq.Editor.updateBlock(__demo.slide['block/uuid'],'slide 1 - ordinary typing');
}'''
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH')or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
 def start(bundle,opts=None):
  page=browser.new_page(viewport={'width':1160,'height':1050});page.set_default_timeout(16000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content('<!doctype html><html><head></head><body></body></html>');page.add_script_tag(content=SHIM)
  page.evaluate('(o)=>window.__fixtureOptions=o',opts or {'snapshotEvents':True,'settings':{'outlineMode':'minimal'}})
  page.add_script_tag(content=FIXTURE);page.evaluate(STYLE_HOST);page.add_script_tag(content=bundle)
  page.wait_for_function("document.getElementById('report').textContent.includes('Ready.')")
  return page,errors
 seed,errors=start(OLD);seed.click('#install');seed.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.') && !document.getElementById('install').disabled")
 seed.evaluate("""()=>{const g=__fixture.memory,tag=s=>[...g.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.'+s);g.insert({demo:'pub','block/title':'test presentation','block/tags':[tag('Lecture')['db/id']]});g.insert({demo:'slide','block/title':'slide 1','block/tags':[tag('Slide')['db/id']]});g.insert({demo:'plain','block/title':'An unrelated page'});}""")
 state=seed.evaluate("()=>({initialEntities:[...__fixture.memory.entities.values()],currentId:__fixture.current['db/id'],snapshotEvents:true,settings:logseq.settings})")
 ids={e['block/uuid']:e['db/id'] for e in state['initialEntities'] if e.get('kind')in['tag','property','choice']};assert len(ids)==129
 assert not errors,errors;seed.close()
 old,errors=start(OLD,state);old.wait_for_function("document.getElementById('report').textContent.includes('Start-value tracking ready:')")
 old.evaluate(MOUNT);old.wait_for_function("getComputedStyle(document.getElementById('host-slide')).borderLeftWidth==='4px'")
 old.evaluate(DELAY);old.wait_for_function('__entered>0');old.wait_for_function("getComputedStyle(document.getElementById('host-slide')).borderLeftWidth==='0px'")
 assert old.evaluate("__styleCalls.at(-1).includes('disabled')")
 assert old.evaluate("getComputedStyle(document.getElementById('host-pub'),'::before').content")in ['none','normal']
 passed('actual 0.7.0 bundle removes both slide and publication decoration during a delayed authoring lock caused by typing (snapshot-only event).')
 old.evaluate('__release()');old.wait_for_function("getComputedStyle(document.getElementById('host-slide')).borderLeftWidth==='4px'")
 passed('old bundle reapplies the same decoration when authoring completes, reproducing the disappear/reappear cycle.')
 assert not errors,errors;old.close()
 page,errors=start(BUNDLE,state);page.wait_for_function("document.getElementById('report').textContent.includes('Start-value tracking ready:')")
 actual=page.evaluate("Object.fromEntries([...__fixture.memory.entities.values()].map(e=>[e['block/uuid'],e['db/id']]))")
 assert all(actual[k]==v for k,v in ids.items());assert page.evaluate('__fixture.memory.writes.length')==0
 passed('0.7.0 -> 0.7.1 preserves 129 existing schema identities and performs no startup graph writes or installation.')
 page.evaluate(MOUNT);page.wait_for_selector('#host-slide .ll-outline-controls');page.wait_for_function("getComputedStyle(document.getElementById('host-slide')).borderLeftWidth==='4px'")
 page.evaluate("""()=>{window.__samples=[];window.__sampling=true;const frame=()=>{__samples.push({slide:getComputedStyle(document.getElementById('host-slide')).borderLeftWidth,pub:getComputedStyle(document.getElementById('host-pub'),'::before').content});if(__sampling)requestAnimationFrame(frame);};frame();}""")
 before=page.evaluate('__styleCalls.length');page.evaluate(DELAY);page.wait_for_function('__entered>0');page.wait_for_timeout(1500)
 assert page.evaluate('__styleCalls.length')==before
 page.evaluate('__release()');page.wait_for_timeout(1300);page.evaluate('__sampling=false')
 samples=page.evaluate('__samples');assert len(samples)>30
 assert all(x['slide']=='4px' and 'Lecture'in x['pub'] for x in samples),samples
 passed('new bundle retains slide/publication CSS across every sampled frame during the same delayed authoring lock; no blank stylesheet or duplicate injection.')
 page.wait_for_function("document.querySelector('#host-pub .hidden-properties-toggle-row').classList.contains('ll-outline-native-redundant')")
 assert page.locator('#host-pub .ls-new-property').is_hidden()
 assert page.locator('#host-plain .ls-new-property').is_visible()
 assert page.locator('#host-plain .hidden-properties-toggle-row').is_visible()
 passed('native top-level Add property and collapsed disclosure are hidden on Lecturer-only nodes; unrelated pages remain untouched.')
 # Native escape route restores both entry points. Native expansion stays authoritative.
 page.locator('#host-pub .ll-menu-button').click();page.get_by_role('menuitemcheckbox',name='Native fields',exact=True).click()
 page.wait_for_selector('#host-pub .ls-new-property',state='visible');page.locator('#host-pub .hidden-properties-toggle-key').click()
 page.wait_for_selector('#host-pub input[aria-label="Native author"]');page.wait_for_timeout(600)
 assert page.locator('#host-pub input[aria-label="Native author"]').is_visible()
 page.locator('#host-pub .ll-menu-button').click();page.get_by_role('menuitemcheckbox',name='Hide native fields',exact=True).click();page.wait_for_timeout(500)
 assert page.locator('#host-pub .hidden-properties-toggle-key').is_visible()
 assert page.locator('#host-pub input[aria-label="Native author"]').is_visible()
 passed('three-dot Native fields restores native creation/disclosure; explicitly expanded fields cannot be rehidden by Lecturer.')
 page.locator('#host-pub .hidden-properties-toggle-key').click();page.locator('#host-slide .content').click();page.wait_for_timeout(700)
 # An explicit foreign tag protects native controls without any foreign values.
 page.evaluate("""async()=>{const t=__fixture.memory.insert({kind:'tag','block/title':'Research','db/ident':'user.class/Research'});window.__foreignTag=t;await logseq.Editor.addBlockTag(__demo.pub['block/uuid'],t['block/uuid']);}""")
 page.wait_for_selector('#host-pub .ls-new-property',state='visible')
 assert page.locator('#host-pub .hidden-properties-toggle-key').is_visible()
 page.evaluate("logseq.Editor.removeBlockTag(__demo.pub['block/uuid'],__foreignTag['block/uuid'])");page.wait_for_selector('#host-pub .ls-new-property',state='hidden')
 passed('extra user tags keep native controls visible automatically, even with no stored user field values.')
 # Direct stored unknown values, including deliberately empty ones.
 page.evaluate("""async()=>{__demo.pub['user.property/custom']='';await logseq.Editor.updateBlock(__demo.pub['block/uuid'],'Custom metadata');}""")
 page.wait_for_selector('#host-pub .ls-new-property',state='visible')
 page.evaluate("""async()=>{delete __demo.pub['user.property/custom'];await logseq.Editor.updateBlock(__demo.pub['block/uuid'],'test presentation');}""")
 page.wait_for_selector('#host-pub .ls-new-property',state='hidden')
 passed('unknown or third-party property data, including an empty string, keeps the native entry points accessible.')
 # Modify actual Lecturer tag schema after inventory has been cached.
 page.evaluate("""async()=>{const p=__fixture.memory.insert({kind:'property','block/title':'Review status','db/ident':'user.property/review'});window.__foreignProp=p;await logseq.Editor.addTagProperty(__demo.tag('Lecture')['block/uuid'],p['block/uuid']);}""")
 page.wait_for_selector('#host-pub .ls-new-property',state='visible')
 page.evaluate("logseq.Editor.removeTagProperty(__demo.tag('Lecture')['block/uuid'],__foreignProp['block/uuid'])");page.wait_for_selector('#host-pub .ls-new-property',state='hidden')
 passed('a foreign field attached to a Lecturer tag is noticed through live schema rereads, not missed by the cached inventory.')
 page.evaluate("""()=>{const row=document.createElement('div');row.className='property-pair';row.id='unknown';row.textContent='Unrecognized custom renderer';document.querySelector('#host-pub .ls-properties-area').append(row);}""")
 page.wait_for_selector('#host-pub .ls-new-property',state='visible');assert page.locator('#unknown').is_visible()
 page.evaluate("document.getElementById('unknown').remove()");page.wait_for_selector('#host-pub .ls-new-property',state='hidden')
 passed('unrecognized native rows fail open; custom renderer content is not hidden.')
 page.evaluate("logseq.updateSettings({compactNativeControls:false})");page.wait_for_selector('#host-pub .ls-new-property',state='visible')
 page.evaluate("logseq.updateSettings({compactNativeControls:true})");page.wait_for_selector('#host-pub .ls-new-property',state='hidden')
 passed('native-control cleanup can be disabled globally without disabling the minimal Lecturer editor.')

 # Icon-only native disclosure uses the same container class as Add property.
 page.evaluate("""()=>{const h=__host(__demo.pub,'icon'),row=h.querySelector('.hidden-properties-toggle-row'),b=row.querySelector('button');row.className='ls-new-property';b.className='jtrigger bottom-property-add-btn';b.querySelector('span').remove();h.__open=true;b.setAttribute('aria-expanded','true');b.querySelector('i').className='ti ti-chevron-up';const panel=document.createElement('div');panel.className='properties-panel';panel.innerHTML='<div class="property-pair" data-property-title="Author"><span class="property-k">Author</span><input aria-label="Icon native author"></div>';row.after(panel);}""")
 page.wait_for_selector('#host-icon .ll-outline-controls');page.wait_for_timeout(500)
 assert page.locator('#host-icon input[aria-label="Icon native author"]').is_visible()
 assert page.locator('#host-icon .bottom-property-add-btn').is_visible()
 passed('icon-only native disclosure retains expanded fields despite sharing the Add-property container class.')
 page.evaluate("""()=>{const h=__host(__demo.pub,'unknown-control');const b=h.querySelector('.ls-new-property button');b.querySelector('i').className='unknown-icon';}""")
 page.wait_for_selector('#host-unknown-control .ll-outline-controls');page.wait_for_timeout(350)
 assert page.locator('#host-unknown-control .ls-new-property').is_visible()
 passed('an unrecognized native add-control icon fails open rather than guessing from translated button text.')
 page.evaluate("document.getElementById('host-icon').remove();document.getElementById('host-unknown-control').remove()")

 # Style DOM replacement need not wait for plugin reads; selector targets UUID.
 page.evaluate("""()=>{const host=document.getElementById('host-slide');const clone=host.cloneNode(true);clone.querySelector('.ll-outline-controls')?.remove();host.replaceWith(clone);}""")
 assert page.locator('#host-slide').evaluate("e=>getComputedStyle(e).borderLeftWidth")=='4px'
 page.wait_for_selector('#host-slide .ll-outline-controls')
 passed('replacement of a slide DOM element with the same UUID retains its frame immediately and remounts only Lecturer controls.')
 # Simulate query failure without destroying the last successful CSS snapshot.
 page.evaluate("""async()=>{window.__origQuery=logseq.DB.datascriptQuery;logseq.DB.datascriptQuery=async(q,...a)=>{if(q.includes(':block/tags ?tag'))throw Error('temporary tagged-node read');return __origQuery(q,...a);};await logseq.Editor.updateBlock(__demo.slide['block/uuid'],'another keystroke');}""")
 page.wait_for_function("document.getElementById('style-status').textContent.includes('keeping previous decorations')")
 assert page.locator('#host-slide').evaluate("e=>getComputedStyle(e).borderLeftWidth")=='4px'
 page.evaluate("""async()=>{logseq.DB.datascriptQuery=__origQuery;await logseq.Editor.updateBlock(__demo.slide['block/uuid'],'slide 1');}""")
 page.wait_for_function("document.getElementById('style-status').textContent.includes('Decorating')")
 passed('a transient style-read error keeps same-graph decoration and reports stale state; a later successful refresh recovers.')
 # Remove the actual tag: successful empty snapshot MUST remove its frame.
 page.evaluate("logseq.Editor.removeBlockTag(__demo.slide['block/uuid'],__demo.tag('Slide')['block/uuid'])")
 page.wait_for_function("getComputedStyle(document.getElementById('host-slide')).borderLeftWidth==='0px'")
 page.evaluate("logseq.Editor.addBlockTag(__demo.slide['block/uuid'],__demo.tag('Slide')['block/uuid'])")
 page.wait_for_function("getComputedStyle(document.getElementById('host-slide')).borderLeftWidth==='4px'")
 passed('successful tag removal still removes the decoration; reapplying the tag restores it without preserving stale styles forever.')
 # Event-free graph switch detection, failing new graph snapshot.
 page.evaluate("logseq.updateSettings({enableStyles:false})");page.wait_for_function("getComputedStyle(document.getElementById('host-slide')).borderLeftWidth==='0px'")
 page.evaluate("logseq.updateSettings({enableStyles:true})");page.wait_for_function("getComputedStyle(document.getElementById('host-slide')).borderLeftWidth==='4px'")
 passed('explicit style disable/enable still clears and restores all decoration.')
 page.evaluate("logseq.updateSettings({inlineControls:false})");page.wait_for_function("!document.querySelector('.ll-outline-controls')")
 assert page.locator('#host-pub .ls-new-property').is_visible()
 assert page.locator('#host-pub .hidden-properties-toggle-key').is_visible()
 assert page.locator('.ll-outline-native-redundant').count()==0
 passed('disabling inline controls restores native controls and removes all suppression markers.')
 page.evaluate('__unload()');assert not errors,errors;page.close();browser.close()
 print(f'PASS: {len(checks)} compiled-bundle browser stability/compatibility checks (fixture only).')
