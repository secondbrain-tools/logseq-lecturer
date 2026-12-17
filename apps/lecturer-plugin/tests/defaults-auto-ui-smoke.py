"""Run the compiled 0.6 release with a DB and DOM contract fixture.
No real Logseq desktop or DataScript engine. No web navigation required.
LECTURER_V050_BUNDLE points to the unchanged 0.5.0 compiled entry.
"""
from pathlib import Path
import json, os, re, shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def fixture():
    parts=[]
    for name in ['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js']:
        text=(ROOT/name).read_text();text=re.sub(r'^import .*?;\n','',text,flags=re.M);text=re.sub(r'^export ','',text,flags=re.M);parts.append(text)
    return '(()=>{'+ '\n'.join(parts) +'})();'
FIXTURE=fixture();BUNDLE=(ROOT/'dist/index.js').read_text();checks=[]
def passed(text):checks.append(text);print('PASS: '+text,flush=True)
SCREEN=Path(os.environ['LECTURER_SCREENSHOT_DIR']) if os.environ.get('LECTURER_SCREENSHOT_DIR') else None
if SCREEN:SCREEN.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    def start(bundle=BUNDLE,options=None):
        page=browser.new_page(viewport={'width':1180,'height':1000});page.set_default_timeout(15000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content('<!doctype html><html data-theme="light"><head></head><body></body></html>')
        page.evaluate('''()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};}''')
        page.evaluate('(options)=>window.__fixtureOptions=options',options or {})
        page.add_script_tag(content=FIXTURE);page.add_script_tag(content=bundle)
        page.wait_for_function("document.getElementById('report').textContent.includes('Ready.')")
        return page,errors
    old_path=os.environ.get('LECTURER_V050_BUNDLE');assert old_path,'Set archived 0.5.0 entry.'
    old,errors=start(Path(old_path).read_text(),{'rejectTagProperty':True,'ignorePropertyName':True})
    old.click('#install');old.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    snap=old.evaluate("()=>({initialEntities:[...__fixture.memory.entities.values()],currentId:__fixture.current['db/id'],settings:logseq.settings,rejectTagProperty:true,ignorePropertyName:true})")
    ids={e['block/uuid']:e['db/id'] for e in snap['initialEntities'] if e.get('kind')in ['tag','property','choice']};assert len(ids)==129;old.close()
    page,errors=start(options=snap);page.click('#setup-status button[data-action=review]:visible');page.click('#confirm-install');page.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    actual=page.evaluate("Object.fromEntries([...__fixture.memory.entities.values()].map(e=>[e['block/uuid'],e['db/id']]))")
    assert all(actual[k]==v for k,v in ids.items());passed('0.5.0 -> 0.6.0 compiled-bundle upgrade retains all 129 definition UUIDs and IDs, with no schema expansion.')
    page.click('[data-tab=defaults]');page.wait_for_selector('#default-mode-outputs')
    assert page.locator('#defaults-tag').input_value()=='publication';assert page.locator('#default-mode-structure').input_value()=='source'
    page.select_option('#default-mode-outputs','value');page.select_option('#default-value-outputs',['document'])
    page.select_option('#default-mode-structure','value');page.select_option('#default-value-structure','flat')
    page.select_option('#default-mode-author','value');page.fill('#default-value-author','Ada')
    page.select_option('#defaults-tag','slide');page.select_option('#default-mode-slide_layout','value');page.select_option('#default-value-slide_layout','columns')
    page.select_option('#default-mode-slide_type','value');page.select_option('#default-value-slide_type','standard')
    page.select_option('#defaults-tag','block');page.select_option('#default-mode-reveal_effect','value');page.select_option('#default-value-reveal_effect','fade-up')
    page.select_option('#defaults-tag','callout');page.select_option('#default-mode-callout_kind','value');page.select_option('#default-value-callout_kind','warning')
    page.click('#save-defaults');page.wait_for_function("document.getElementById('defaults-status').textContent.startsWith('Saved.')")
    passed('the themed Start values tab saves multi-choice, text and per-type defaults without editing source files.')
    page.evaluate("()=>{logseq.updateSettings({outlineMode:'auto'});}")
    if SCREEN:page.select_option('#defaults-tag','slide');page.screenshot(path=str(SCREEN/'start-values.png'),full_page=True)
    page.evaluate('''()=>{
      const g=__fixture.memory,all=()=>[...g.entities.values()],prop=k=>all().find(e=>e.apiKey==='logseq_lecturer_'+k),tag=k=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k);
      const choice=(key,label)=>all().find(e=>e.kind==='choice'&&e['block/parent']===prop(key)['db/id']&&e['block/title']===label)['db/id'];
      window.__demo={g,prop,tag,choice};window.__newNode=(key,title)=>{const node=g.insert({'block/title':title});__demo[key]=node;const host=document.createElement('div');host.className='ls-block';host.id='host-'+key;host.setAttribute('blockid',node['block/uuid']);const input=document.createElement('input');input.className='fixture-title';input.setAttribute('aria-label',key+' title');input.value=title;host.append(input);const native=document.createElement('div');native.className='ls-properties-area';host.append(native);document.querySelector('#demo').append(host);return node;};
      const area=document.createElement('main');area.id='demo';document.body.append(area);area.innerHTML='<p class="fixture-caption">Logseq Lecturer 0.6.0 - browser fixture, not a Logseq Desktop screenshot</p><h1>Configure once. Write without clutter.</h1>';
      document.getElementById('app').style.display='none';
      const style=document.createElement('style');style.textContent=':root{--ls-primary-background-color:#fbfaf7;--ls-primary-text-color:#302d29;--ls-secondary-text-color:#706a61;--ls-border-color:#ddd8cf;--ls-menu-hover-color:#eeebe5;--ls-link-text-color:#4d756b;--ls-secondary-background-color:#f4f2ed;--ls-font-family:Georgia,serif}body{background:var(--ls-primary-background-color);color:var(--ls-primary-text-color);font-family:Georgia,serif}#demo{max-width:1000px;margin:40px auto;padding:18px}.ls-block{margin:24px 0;padding:18px;border:1px solid var(--ls-border-color);border-radius:6px}.fixture-title{background:transparent;border:0;font:inherit;font-size:20px;color:inherit;width:100%;margin-bottom:12px}.fixture-caption{font:12px system-ui;color:var(--ls-secondary-text-color)}';document.head.append(style);
      __newNode('pub','A new publication');__newNode('slide','A newly tagged slide');__newNode('other','Continue writing here');
    }''')
    page.locator('#host-pub .fixture-title').click()
    page.evaluate("async()=>{await logseq.Editor.addBlockTag(__demo.pub['block/uuid'],__demo.tag('Lecture')['block/uuid']);}")
    page.wait_for_selector('#host-pub [data-ll-mode=edit]');page.wait_for_function("__demo.pub[__demo.prop('author')['db/ident']]==='Ada'")
    assert page.locator('#host-pub [data-ll-field=structure] select').input_value()=='flat'
    assert page.locator('#host-pub [data-ll-field=outputs] input:checked').count()==1
    assert page.evaluate("document.activeElement===document.querySelector('#host-pub .fixture-title')")
    passed('a new Lecture tag opens the visible form without stealing the text cursor and uses the saved preferences.')
    page.locator('#host-slide .fixture-title').click();page.wait_for_selector('#host-pub [data-ll-mode=minimal]')
    page.evaluate("async()=>{await logseq.Editor.addBlockTag(__demo.slide['block/uuid'],__demo.tag('Slide')['block/uuid']);}")
    page.wait_for_selector('#host-slide [data-ll-mode=edit]');page.wait_for_selector('#host-slide [data-ll-field=column_tracks] input')
    assert page.locator('#host-slide select[aria-label=Layout]').input_value()=='columns';assert page.evaluate("document.activeElement===document.querySelector('#host-slide .fixture-title')")
    passed('Slide start values and progressive disclosure apply after native tagging; leaving the Lecture collapses only its clean editor.')
    page.locator('#host-slide [data-ll-field=column_tracks] input').click();page.locator('#host-slide select[aria-label="Slide type"]').focus();page.wait_for_timeout(180)
    assert page.locator('#host-slide [data-ll-mode=edit]').count()==1
    page.locator('#host-slide .ll-menu-button').click();assert page.get_by_role('menu').is_visible();page.wait_for_timeout(180);assert page.locator('#host-slide [data-ll-mode=edit]').count()==1
    page.keyboard.press('Escape');page.locator('#host-other .fixture-title').click();page.wait_for_selector('#host-slide [data-ll-mode=minimal]')
    page.locator('#host-slide .fixture-title').click();page.wait_for_timeout(220);assert page.locator('#host-slide [data-ll-mode=minimal]').count()==1
    passed('field-to-field focus and the portalled menu keep the editor open; a different block collapses it, and returning to its text does not reopen it.')
    if SCREEN:page.locator('#demo').screenshot(path=str(SCREEN/'automatic-minimal.png'))
    page.locator('#host-slide .ll-mode-button').click();page.locator('#host-slide [data-ll-field=column_tracks] input').fill('1fr 2fr')
    page.locator('#host-other .fixture-title').click();page.wait_for_timeout(220)
    assert page.locator('#host-slide [data-ll-mode=edit]').count()==1;assert page.locator('#host-slide [data-ll-field=column_tracks] input').input_value()=='1fr 2fr'
    assert page.evaluate("__demo.slide[__demo.prop('column_tracks')['db/ident']]==null")
    passed('leaving a dirty form neither hides nor auto-saves its draft.')
    page.locator('#host-slide .ll-menu-button').click();page.get_by_role('menuitem',name='Save changes',exact=True).click()
    page.wait_for_function("__demo.slide[__demo.prop('column_tracks')['db/ident']]==='1fr 2fr'")
    page.locator('#host-other .fixture-title').click();page.wait_for_selector('#host-slide [data-ll-mode=minimal]')
    page.locator('#host-slide .ll-mode-button').click();page.locator('#host-slide .ll-menu-button').click();page.get_by_role('menuitemcheckbox',name='Keep editor open',exact=True).click()
    page.locator('#host-other .fixture-title').click();page.wait_for_timeout(220);assert page.locator('#host-slide [data-ll-mode=edit]').count()==1
    page.locator('#host-slide .ll-menu-button').click();page.get_by_role('menuitemcheckbox',name='Keep editor open',exact=True).click()
    page.locator('#host-other .fixture-title').click();page.wait_for_selector('#host-slide [data-ll-mode=minimal]')
    passed('explicit save enables later collapse; the Keep editor open action opts a form out until unpinned.')
    # Slow SDK response: do not restore focus into the old block after the user left.
    page.locator('#host-slide .ll-mode-button').click()
    page.evaluate("()=>{const old=logseq.Editor.upsertBlockProperty;logseq.Editor.upsertBlockProperty=async(...args)=>{if(args[1]==='logseq_lecturer_slide_layout')await new Promise(r=>setTimeout(r,650));return old(...args);};}")
    page.locator('#host-slide select[aria-label=Layout]').select_option('rows')
    page.locator('#host-other .fixture-title').click();page.wait_for_timeout(180)
    assert page.locator('#host-slide [data-ll-mode=edit]').count()==1
    page.wait_for_selector('#host-slide [data-ll-mode=minimal]')
    assert page.evaluate("document.activeElement===document.querySelector('#host-other .fixture-title')")
    passed('leaving during a slow save waits for read-back, then collapses without stealing focus back.')
    page.locator('#host-slide .ll-mode-button').click();page.locator('#host-slide [data-ll-field=row_tracks] input').fill('draft survives')
    page.evaluate("()=>{document.documentElement.dataset.theme='dark';document.documentElement.style.setProperty('--ls-primary-background-color','#25282e');}")
    assert page.locator('#host-slide [data-ll-field=row_tracks] input').input_value()=='draft survives'
    page.locator('#host-slide .ll-menu-button').click();page.get_by_role('menuitem',name='Discard drafts and reload').click();page.wait_for_function("document.querySelector('#host-slide [data-ll-field=row_tracks] input').value===''")
    page.locator('#host-other .fixture-title').click();page.wait_for_selector('#host-slide [data-ll-mode=minimal]')
    passed('theme changes preserve drafts; explicit discard reloads data and permits auto-collapse.')
    page.evaluate("()=>__newNode('callout','New warning')");page.locator('#host-callout .fixture-title').click()
    page.evaluate("async()=>logseq.Editor.addBlockTag(__demo.callout['block/uuid'],__demo.tag('Block.Callout')['block/uuid'])")
    page.wait_for_selector('#host-callout [data-ll-mode=edit]');page.wait_for_selector('#host-callout [data-ll-field=reveal_step] input')
    assert page.locator('#host-callout select[aria-label=Kind]').input_value()=='warning';assert page.locator('#host-callout select[aria-label="Reveal effect"]').input_value()=='fade-up'
    page.locator('#host-callout [data-ll-field=reveal_step] input').fill('-1');page.locator('#host-callout [data-ll-field=reveal_step] input').press('Enter')
    page.wait_for_function("document.querySelector('#host-callout .ll-status').textContent.includes('Invalid')")
    page.locator('#host-other .fixture-title').click();page.wait_for_timeout(180);assert page.locator('#host-callout [data-ll-mode=edit]').count()==1
    passed('subtypes inherit Block start values, and a validation error leaves the editor open with its draft.')
    # Background/import-like tag changes do not open an unrelated node's form.
    page.evaluate("()=>__newNode('background','Not currently editing')")
    page.locator('#host-other .fixture-title').click();page.evaluate("async()=>logseq.Editor.addBlockTag(__demo.background['block/uuid'],__demo.tag('Slide')['block/uuid'])")
    page.wait_for_selector('#host-background [data-ll-mode=minimal]');assert page.locator('#host-background [data-ll-mode=edit]').count()==0
    passed('a new tag on a different inactive block does not open a form or redirect focus.')
    # Native pickers are portalled, like Logseq's tag and date UI.
    page.locator('#host-slide .ll-mode-button').click()
    page.evaluate("()=>{const picker=document.createElement('div');picker.id='native-picker';picker.setAttribute('role','listbox');picker.innerHTML='<button id=pick-option>Option</button>';document.body.append(picker);}")
    page.click('#pick-option');page.wait_for_timeout(180);assert page.locator('#host-slide [data-ll-mode=edit]').count()==1
    page.evaluate("()=>document.getElementById('native-picker').remove()")
    page.locator('#host-other .fixture-title').click();page.wait_for_selector('#host-slide [data-ll-mode=minimal]')
    passed('a native listbox outside the block does not count as leaving its form.')
    # A nested child is another block, even though it sits inside its parent DOM.
    page.locator('#host-pub .ll-mode-button').click()
    page.evaluate("()=>document.getElementById('host-pub').append(document.getElementById('host-other'))")
    page.locator('#host-other .fixture-title').click();page.wait_for_selector('#host-pub [data-ll-mode=minimal]')
    page.evaluate("()=>document.getElementById('demo').append(document.getElementById('host-other'))")
    passed('moving to a nested child closes the parent editor instead of treating the whole subtree as one field.')
    # Minimal and Edit remain independent manual alternatives.
    page.evaluate("()=>logseq.updateSettings({outlineMode:'minimal'})")
    page.evaluate("()=>__newNode('manual','A manually controlled block')")
    page.locator('#host-manual .fixture-title').click();page.evaluate("async()=>logseq.Editor.addBlockTag(__demo.manual['block/uuid'],__demo.tag('Slide')['block/uuid'])")
    page.wait_for_selector('#host-manual [data-ll-mode=minimal]')
    page.evaluate("()=>logseq.updateSettings({outlineMode:'edit'})")
    page.wait_for_selector('#host-manual [data-ll-mode=edit]');page.locator('#host-other .fixture-title').click();page.wait_for_timeout(180);assert page.locator('#host-manual [data-ll-mode=edit]').count()==1
    page.evaluate("()=>logseq.updateSettings({outlineMode:'auto'})")
    passed('manual Minimal does not auto-open new tags; manual Edit stays open when leaving a block.')
    # Reload is a read-only scan; it must not count old tags as new.
    state=page.evaluate("()=>({initialEntities:[...__fixture.memory.entities.values()],currentId:__fixture.current['db/id'],settings:logseq.settings})")
    assert not errors,errors
    page2,errors2=start(options=state);page2.click('[data-tab=defaults]');page2.wait_for_selector('#default-mode-structure')
    assert page2.locator('#default-mode-structure').input_value()=='value';assert page2.locator('#default-value-structure').input_value()=='flat'
    page2.select_option('#default-mode-structure','none');page2.click('#save-defaults');page2.wait_for_function("document.getElementById('defaults-status').textContent.startsWith('Saved.')")
    page2.click('[data-tab=setup]');page2.click('#setup-status button[data-action=review]:visible');page2.click('#confirm-install');page2.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    assert page2.evaluate("(()=>{const p=[...__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_structure');return p['logseq.property/default-value']==null;})()")
    passed('graph preferences survive a reload; No start value clears the native Structure default and survives reinstall.')
    assert not errors2,errors2;page.close();page2.close();browser.close()
print(f'Completed {len(checks)} start-values/automatic-editor browser checks. Contract fixture, not live Logseq.')
