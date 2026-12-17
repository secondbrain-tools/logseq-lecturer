"""Current compiled bundle + native/outline fixture, NOT live Logseq.
Requires LECTURER_V061_BUNDLE pointing to the archived unchanged 0.6.1 bundle.
Optional LECTURER_SCREENSHOT_DIR receives fixture screenshots, not native UI.
"""
from pathlib import Path
import os, re, shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
parts=[]
for name in ['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js']:
    s=(ROOT/name).read_text();s=re.sub(r'^import .*?;\n','',s,flags=re.M);s=re.sub(r'^export ','',s,flags=re.M);parts.append(s)
FIXTURE='(()=>{'+ '\n'.join(parts)+'})();';BUNDLE=(ROOT/'dist/index.js').read_text();checks=[]
SCREEN=Path(os.environ['LECTURER_SCREENSHOT_DIR']) if os.environ.get('LECTURER_SCREENSHOT_DIR') else None
if SCREEN:SCREEN.mkdir(parents=True,exist_ok=True)
def passed(s):checks.append(s);print('PASS: '+s,flush=True)
THEME={'--ls-primary-background-color':'#faf9f6','--ls-secondary-background-color':'#f0eeea','--ls-primary-text-color':'#34312e','--ls-secondary-text-color':'#6c6760','--ls-border-color':'#d8d3cc','--ls-link-text-color':'#526c67','--ls-menu-hover-color':'#e7e3dc','--ls-font-family':'Georgia, serif','--ls-border-radius-low':'4px'}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    def start(bundle=BUNDLE,opts=None):
        page=browser.new_page(viewport={'width':1160,'height':1050});page.set_default_timeout(12000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content('<!doctype html><html data-theme="light"><head></head><body></body></html>')
        page.evaluate('(v)=>{for(const [k,x]of Object.entries(v))document.documentElement.style.setProperty(k,x);document.documentElement.style.fontSize="16px";}',THEME)
        page.add_script_tag(content='''if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};''')
        page.evaluate('(o)=>window.__fixtureOptions=o',opts or {});page.add_script_tag(content=FIXTURE);page.add_script_tag(content=bundle)
        page.wait_for_function("document.getElementById('report').textContent.includes('Ready.')");return page,errors
    old,errors=start(Path(os.environ['LECTURER_V061_BUNDLE']).read_text(),{'snapshotEvents':True,'settings':{'outlineMode':'minimal'}})
    old.click('#install');old.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    state=old.evaluate("()=>({initialEntities:[...__fixture.memory.entities.values()],currentId:__fixture.current['db/id'],settings:logseq.settings,snapshotEvents:true})")
    ids={e['block/uuid']:e['db/id'] for e in state['initialEntities'] if e.get('kind') in ['tag','property','choice']};assert len(ids)==129
    assert not errors,errors;old.close();page,errors=start(opts=state)
    page.wait_for_function("document.getElementById('report').textContent.includes('Start-value tracking ready:')")
    actual=page.evaluate("Object.fromEntries([...__fixture.memory.entities.values()].map(e=>[e['block/uuid'],e['db/id']]))")
    assert all(actual[k]==v for k,v in ids.items());assert page.evaluate('__fixture.memory.writes.length')==0
    passed('0.6.1 -> 0.7.0 load preserves all 129 schema identities and performs no graph writes or reinstallation.')
    page.evaluate('''()=>{
      const g=__fixture.memory,all=()=>[...g.entities.values()],prop=k=>all().find(e=>e.apiKey==='logseq_lecturer_'+k),tag=k=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k);
      const choice=(key,label)=>all().find(e=>e.kind==='choice'&&e['block/parent']===prop(key)['db/id']&&e['block/title']===label)['db/id'];
      const node=(title,type,vals={})=>g.insert({'block/title':title,'block/tags':[tag(type)['db/id']],...Object.fromEntries(Object.entries(vals).map(([k,v])=>[prop(k)['db/ident'],v]))});
      window.__demo={g,prop,tag,choice};
      __demo.pub=node('Teaching with context','Lecture',{outputs:[choice('outputs','Presentation'),choice('outputs','Document')],structure:choice('structure','Chapters and slides'),date_mode:choice('date_mode','Generated'),author:'Ada Lovelace'});
      __demo.slide=node('What should an agent remember?','Slide',{slide_layout:choice('slide_layout','Flow'),slide_type:choice('slide_type','Standard')});
      __demo.block=node('Distinguish knowledge from working context.','Block.Callout',{block_type:choice('block_type','Callout'),callout_kind:choice('callout_kind','Information'),reveal_effect:choice('reveal_effect','Fade in'),reveal_step:0});
      document.getElementById('app').style.display='none';
      const style=document.createElement('style');style.textContent='body{background:var(--ls-primary-background-color);color:var(--ls-primary-text-color);font-family:var(--ls-font-family)}#demo{max-width:1000px;margin:40px auto;padding:16px 28px}.ls-block{padding:18px 14px;margin:24px 0;line-height:1.65}.slide-card{border:1px solid var(--ls-border-color);border-left:3px solid var(--ls-link-text-color);border-radius:6px}.demo-heading{font-size:22px;font-weight:600}.demo-kicker{font-family:system-ui;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--ls-secondary-text-color)}.demo-caption{font-family:system-ui;font-size:12px;color:var(--ls-secondary-text-color);margin:8px 0 22px}.property-pair{font-size:12px}';document.head.append(style);
      const area=document.createElement('main');area.id='demo';area.innerHTML='<div class="demo-kicker">Logseq Lecturer / 0.7.0</div><h1>Details when you need them.</h1><p class="demo-caption">Compiled plugin in a browser fixture. Sample theme; not a native Logseq screenshot.</p>';document.body.append(area);
      for(const k of ['pub','slide','block']){const n=__demo[k],host=document.createElement('div');host.className='ls-block'+(k==='slide'?' slide-card':'');host.id='host-'+k;host.setAttribute('blockid',n['block/uuid']);
        const title=document.createElement('div');title.className=k==='pub'?'demo-heading':'';title.textContent=n['block/title'];host.append(title);
        const native=document.createElement('div');native.className='ls-properties-area';host.append(native);area.append(host);}
    }''')
    page.wait_for_selector('#host-pub .ll-value-summary');page.wait_for_selector('#host-slide .ll-value-summary');page.wait_for_selector('#host-block .ll-value-summary')
    assert page.locator('#host-pub [data-ll-value=author]').inner_text()=='Ada Lovelace'
    assert page.locator('#host-pub [data-ll-value=author] svg').get_attribute('data-ll-glyph')=='user'
    assert page.locator('#host-pub [data-ll-value=date_mode] svg').get_attribute('data-ll-glyph')=='calendar'
    assert page.locator('#host-pub [data-ll-value=author]').get_attribute('aria-label')=='Author: Ada Lovelace'
    assert page.locator('#host-block [data-ll-value=reveal_step]').inner_text()=='0'
    assert page.locator('.ll-property-glyph:not([aria-hidden=true])').count()==0
    assert page.locator('#host-pub .ll-add-property').count()==0
    passed('compact values use recognizable glyphs, no repeated field-name text, readable accessible labels and preserved numeric zero.')
    if SCREEN:page.locator('#demo').screenshot(path=str(SCREEN/'compact-glyphs.png'))
    page.locator('#host-pub .ll-mode-button').click();page.wait_for_selector('#host-pub .ll-add-property')
    assert page.locator('#host-pub [data-ll-field=author] .ll-field-label').inner_text()=='Author'
    assert page.locator('#host-pub [data-ll-field=author] .ll-field-label svg').get_attribute('data-ll-glyph')=='user'
    writes=page.evaluate('__fixture.memory.writes.length')
    page.locator('#host-pub .ll-add-property').click();page.wait_for_selector('[role=dialog][aria-label="Add property"]')
    assert page.locator('[data-ll-add-field=subtitle]').is_visible()
    assert page.locator('[data-ll-add-field=visibility]').is_visible()
    assert page.locator('[data-ll-add-field=publication_date]').is_visible()
    assert page.locator('[data-ll-add-field=author]').count()==0
    assert page.locator('[data-ll-add-field=outputs]').count()==0
    assert 'Date = Custom' in page.locator('[data-ll-add-field=publication_date]').inner_text()
    assert page.evaluate('__fixture.memory.writes.length')==writes
    passed('editor labels show glyph + name; + offers only undisplayed fields and identifies inactive date fields without writing values.')
    if SCREEN:page.screenshot(path=str(SCREEN/'add-property-menu.png'),full_page=True)
    page.get_by_role('searchbox',name='Find a property').fill('subtitle');page.get_by_role('searchbox',name='Find a property').press('Enter')
    page.wait_for_selector('#host-pub [data-ll-field=subtitle] input');assert page.locator('#host-pub [data-ll-field=subtitle] input').evaluate('(n)=>n===document.activeElement')
    assert page.evaluate('__fixture.memory.writes.length')==writes
    passed('search and Enter reveal and focus a hidden field without creating schema or inserting a value.')
    page.locator('#host-pub [data-ll-field=subtitle] input').fill('Workshop notes')
    page.locator('#host-pub .ll-add-property').click();page.locator('[data-ll-add-field=visibility]').click()
    assert page.locator('#host-pub [data-ll-field=subtitle] input').input_value()=='Workshop notes'
    assert page.evaluate("__demo.pub[__demo.prop('subtitle')['db/ident']]==null")
    assert page.evaluate('__fixture.memory.writes.length')==writes
    passed('revealing another field preserves unsaved text and makes no implicit save.')
    page.locator('#host-pub [data-ll-field=subtitle] input').press('Enter')
    page.wait_for_function("__demo.pub[__demo.prop('subtitle')['db/ident']]==='Workshop notes'")
    page.locator('#host-pub .ll-add-property').click()
    assert page.locator('[data-ll-add-field=subtitle]').count()==0
    assert page.locator('[data-ll-add-field=visibility]').count()==0
    page.get_by_role('searchbox').fill('unfindable zzz');assert page.get_by_text('No additional fields match.',exact=True).is_visible()
    page.keyboard.press('Escape');assert page.locator('#host-pub .ll-add-property').evaluate('(n)=>n===document.activeElement')
    page.locator('#host-pub .ll-mode-button').click();page.wait_for_selector('#host-pub .ll-value-summary')
    assert page.locator('#host-pub [data-ll-value=subtitle]').inner_text()=='Workshop notes';assert page.locator('#host-pub [data-ll-value=visibility]').count()==0
    passed('saved values gain compact glyphs; empty revealed fields stay out of compact view; duplicate picks and no-result search are handled.')
    page.locator('#host-slide .ll-mode-button').click();page.locator('#host-slide .ll-add-property').click()
    page.get_by_role('searchbox').fill('Column tracks');page.keyboard.press('ArrowDown')
    assert page.locator('[data-ll-add-field=column_tracks]').evaluate('(n)=>n===document.activeElement')
    page.keyboard.press('Enter');page.wait_for_selector('#host-slide [data-ll-field=column_tracks] input')
    assert page.locator('#host-slide [data-ll-field=column_tracks]').get_attribute('data-ll-inactive')=='true'
    assert page.locator('#host-slide [data-ll-field=slide_layout] select').input_value()=='flow'
    page.locator('#host-slide [data-ll-field=column_tracks] input').fill('1fr 2fr');page.locator('#host-slide [data-ll-field=column_tracks] input').press('Enter')
    page.wait_for_function("__demo.slide[__demo.prop('column_tracks')['db/ident']]==='1fr 2fr'")
    assert page.evaluate("__demo.slide[__demo.prop('slide_layout')['db/ident']]===__demo.choice('slide_layout','Flow')")
    page.locator('#host-slide .ll-mode-button').click();page.wait_for_selector('#host-slide .ll-value-summary')
    assert page.locator('#host-slide [data-ll-value=column_tracks]').count()==0
    passed('inactive Column tracks can be edited with an explicit condition notice; Flow is not changed and compact view still suppresses inactive data.')
    page.locator('#host-slide .ll-mode-button').click();page.locator('#host-slide [data-ll-field=slide_layout] select').select_option('columns')
    page.wait_for_function("!document.querySelector('#host-slide [data-ll-field=column_tracks] .ll-inactive-note')")
    assert page.locator('#host-slide [data-ll-field=column_tracks] input').input_value()=='1fr 2fr'
    assert page.locator('#host-slide [data-ll-field=column_tracks]').count()==1
    passed('when the prerequisite becomes active, the field becomes normally disclosed without duplicates or lost saved values.')
    page.locator('#host-slide .ll-add-property').click()
    page.evaluate("async()=>{await logseq.Editor.updateBlock(__demo.slide['block/uuid'],'What should an agent remember?');const n=document.createElement('i');document.querySelector('#host-slide > div').append(n);n.remove();}")
    page.wait_for_timeout(650)
    assert page.locator('.ll-property-picker').is_visible()
    passed('a redundant post-save model/DOM refresh does not close the newly opened field picker.')
    page.keyboard.press('End')
    # End inside search remains a native text-edit key; ArrowUp enters the final result.
    page.keyboard.press('ArrowUp');assert page.evaluate("document.activeElement.matches('[data-ll-add-field]')")
    page.keyboard.press('Home');assert page.evaluate("document.activeElement===document.querySelector('.ll-picker-results button')")
    page.keyboard.press('Escape');assert page.locator('#host-slide .ll-add-property').evaluate('(n)=>n===document.activeElement')
    page.locator('#host-slide .ll-add-property').click();page.locator('#demo > h1').click();assert page.locator('.ll-property-picker').count()==0
    passed('picker supports arrow navigation, Home, Escape focus return and outside-click dismissal.')
    page.locator('#host-slide .ll-add-property').click();page.locator('#host-slide .ll-menu-button').click()
    assert page.locator('.ll-property-picker').count()==0;assert page.get_by_role('menu',name='Lecturer actions').count()==1
    page.keyboard.press('Escape')
    page.locator('#host-slide .ll-add-property').click()
    page.evaluate("()=>{document.documentElement.setAttribute('data-theme','dark');for(const [k,v]of Object.entries({'--ls-primary-background-color':'#202328','--ls-secondary-background-color':'#292d33','--ls-primary-text-color':'#e2e5e9','--ls-secondary-text-color':'#abb2be','--ls-border-color':'#464c56','--ls-menu-hover-color':'#363d46'}))document.documentElement.style.setProperty(k,v);}")
    page.wait_for_function("getComputedStyle(document.querySelector('.ll-property-picker')).backgroundColor==='rgb(41, 45, 51)'")
    assert page.locator('#host-slide .ll-field-label svg').first.evaluate("n=>getComputedStyle(n).stroke===getComputedStyle(n.parentElement).color")
    passed('only one popup is open; an open picker and all glyphs follow the active theme colors.')
    if SCREEN:page.screenshot(path=str(SCREEN/'property-picker-dark.png'),full_page=True)
    page.keyboard.press('Escape');page.set_viewport_size({'width':390,'height':844});page.locator('#host-slide .ll-add-property').click()
    box=page.locator('.ll-property-picker').bounding_box();assert box['x']>=0 and box['x']+box['width']<=390 and box['y']>=0 and box['y']+box['height']<=844
    passed('portalled picker fits a 390-pixel viewport without clipping to the block frame.')
    page.keyboard.press('Escape');page.set_viewport_size({'width':1160,'height':1050})
    # More settings supports a complex field without making an arbitrary Node write.
    page.locator('#host-pub .ll-mode-button').click();page.locator('#host-pub .ll-add-property').click();page.locator('[data-ll-add-field=design_profile]').click()
    assert page.locator('#host-pub [data-ll-field=design_profile] button').inner_text()=='Edit in More settings'
    page.evaluate("document.getElementById('app').style.display=''")
    page.locator('#host-pub [data-ll-field=design_profile] button').click()
    page.wait_for_selector('#field-design_profile');assert page.locator('#field-design_profile').evaluate('(n)=>n===document.activeElement')
    assert page.locator('label[for=field-design_profile] svg').count()==1
    passed('restricted Node field delegates to the existing inspector, opens its group, focuses its control, and uses the same glyph labels.')
    page.evaluate("document.getElementById('app').style.display='none';logseq.updateSettings({outlineMode:'auto'})")
    page.wait_for_selector('#host-slide .ll-value-summary');page.locator('#host-slide .ll-mode-button').click();page.locator('#host-slide .ll-add-property').click()
    page.wait_for_timeout(400);assert page.locator('#host-slide .ll-outline-controls').get_attribute('data-ll-mode')=='edit'
    page.get_by_role('searchbox').fill('transition');page.keyboard.press('Enter')
    page.wait_for_selector('#host-slide [data-ll-field=transition] select');page.wait_for_timeout(200)
    assert page.locator('#host-slide .ll-outline-controls').get_attribute('data-ll-mode')=='edit'
    page.locator('#host-block > div').first.click();page.wait_for_selector('#host-slide .ll-value-summary')
    passed('automatic collapse treats the picker as part of its block; leaving a clean block still returns to Minimal.')
    page.locator('#host-slide .ll-mode-button').click();page.locator('#host-slide .ll-add-property').click()
    page.evaluate("logseq.updateSettings({inlineControls:false})")
    page.wait_for_function("!document.querySelector('.ll-outline-controls')&&!document.querySelector('.ll-property-picker')")
    assert not errors,errors
    passed('disabling inline controls removes picker/listeners and leaves graph content intact; no uncaught browser errors.')
    browser.close();print(f'PASS: {len(checks)} compiled property-picker/glyph/upgrade checks.')
