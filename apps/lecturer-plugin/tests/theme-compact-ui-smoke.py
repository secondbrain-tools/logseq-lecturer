"""Execute the prebuilt bundle in Chromium fixtures. No Logseq desktop or network.
LECTURER_V040_BUNDLE: archived 0.4.0 bundle for identity-preserving upgrade.
LECTURER_SCREENSHOT_DIR: optional folder for actual fixture UI screenshots.
"""
from pathlib import Path
import json, os, re, shutil
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]

def fixture():
    parts=[]
    for name in ['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js']:
        s=(ROOT/name).read_text();s=re.sub(r'^import .*?;\n','',s,flags=re.M);s=re.sub(r'^export ','',s,flags=re.M);parts.append(s)
    return '''(()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};'''+'\n'.join(parts)+'})();'
FIXTURE=fixture();BUNDLE=(ROOT/'dist/index.js').read_text();checks=[]
SCREEN=Path(os.environ['LECTURER_SCREENSHOT_DIR']) if os.environ.get('LECTURER_SCREENSHOT_DIR') else None
if SCREEN: SCREEN.mkdir(parents=True,exist_ok=True)
def passed(text): checks.append(text); print('PASS: '+text,flush=True)
LIGHT={'--ls-primary-background-color':'#faf9f6','--ls-secondary-background-color':'#f0eeea','--ls-primary-text-color':'#34312e','--ls-secondary-text-color':'#6c6760','--ls-border-color':'#d8d3cc','--ls-link-text-color':'#526c67','--ls-menu-hover-color':'#e7e3dc','--ls-font-family':'Georgia, serif','--ls-border-radius-low':'4px'}
DARK={'--ls-primary-background-color':'#202328','--ls-secondary-background-color':'#292d33','--ls-primary-text-color':'#e2e5e9','--ls-secondary-text-color':'#abb2be','--ls-border-color':'#464c56','--ls-link-text-color':'#9bbfba','--ls-menu-hover-color':'#363d46','--ls-font-family':'Georgia, serif','--ls-border-radius-low':'4px','--ls-error-text-color':'#eca3a3'}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    def start(bundle=BUNDLE,opts=None,iframe=False):
        page=browser.new_page(viewport={'width':1180,'height':1000});page.set_default_timeout(12000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content('<!doctype html><html data-theme="light"><head></head><body></body></html>')
        page.evaluate('(v)=>{for(const [k,x]of Object.entries(v))document.documentElement.style.setProperty(k,x);document.documentElement.style.fontSize="16px";}',LIGHT)
        if iframe:
            page.evaluate('''()=>{const f=document.createElement('iframe');f.id='plugin';f.style.cssText='width:100%;height:980px;border:0;margin:0';f.srcdoc='<!doctype html><html><head></head><body></body></html>';document.body.append(f);}''')
            page.wait_for_selector('#plugin');frame=page.frames[1];frame.wait_for_function('document.body!=null')
        else: frame=page
        frame.evaluate('(o)=>window.__fixtureOptions=o',opts or {})
        frame.add_script_tag(content=FIXTURE);frame.add_script_tag(content=BUNDLE if bundle is None else bundle)
        frame.wait_for_function("document.getElementById('report').textContent.includes('Ready.')")
        return page,frame,errors
    old_path=os.environ.get('LECTURER_V040_BUNDLE');assert old_path,'Provide the archived 0.4.0 compiled bundle.'
    old,frame,errors=start(Path(old_path).read_text(),{'rejectTagProperty':True,'ignorePropertyName':True})
    frame.click('#setup-status button[data-action=review]:visible');frame.click('#confirm-install');frame.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    snap=frame.evaluate('''()=>({initialEntities:[...__fixture.memory.entities.values()],currentId:__fixture.current['db/id'],settings:logseq.settings,rejectTagProperty:true,ignorePropertyName:true})''')
    ids={e['block/uuid']:e['db/id'] for e in snap['initialEntities'] if e.get('kind') in ['tag','property','choice']};assert len(ids)==129
    old.close();snap.setdefault('settings',{})['outlineMode']='minimal';page,frame,errors=start(opts=snap)
    frame.click('#setup-status button[data-action=review]:visible');frame.click('#confirm-install');frame.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    actual=frame.evaluate("Object.fromEntries([...__fixture.memory.entities.values()].map(e=>[e['block/uuid'],e['db/id']]))")
    assert all(actual[k]==v for k,v in ids.items());passed('0.4.0 -> current compiled-bundle upgrade (manual Minimal preference retained) preserves all 129 definition IDs and UUIDs; no schema expansion.')
    page.evaluate('''()=>{
      const g=__fixture.memory,all=()=>[...g.entities.values()],prop=k=>all().find(e=>e.apiKey==='logseq_lecturer_'+k),tag=k=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k);
      const choice=(key,label)=>all().find(e=>e.kind==='choice'&&e['block/parent']===prop(key)['db/id']&&e['block/title']===label)['db/id'];
      const node=(title,type,vals={})=>g.insert({'block/title':title,'block/tags':[tag(type)['db/id']],...Object.fromEntries(Object.entries(vals).map(([k,v])=>[prop(k)['db/ident'],v]))});
      window.__demo={prop,choice};
      __demo.publication=node('Memory and context','Lecture',{outputs:[choice('outputs','Presentation'),choice('outputs','Document')],structure:choice('structure','Chapters and slides'),date_mode:choice('date_mode','Generated')});
      __demo.slide=node('What should an agent remember?','Slide',{slide_layout:choice('slide_layout','Columns'),slide_type:choice('slide_type','Standard'),column_tracks:'1fr 2fr'});
      __demo.callout=node('Keep durable facts separate from temporary context.','Block.Callout',{block_type:choice('block_type','Callout'),callout_kind:choice('callout_kind','Warning'),reveal_effect:choice('reveal_effect','Fade in'),reveal_step:0});
      __demo.empty=node('A new content block','Block');
      document.getElementById('app').style.display='none';
      const style=document.createElement('style');style.textContent='body{background:var(--ls-primary-background-color);color:var(--ls-primary-text-color);font-family:var(--ls-font-family)}#demo{max-width:1000px;margin:40px auto;padding:16px 28px}.ls-block{padding:18px 14px;margin:24px 0;line-height:1.65}.slide-card{border:1px solid var(--ls-border-color);border-left:3px solid var(--ls-link-text-color);border-radius:6px}.demo-heading{font:inherit;font-size:22px;font-weight:600}.demo-kicker{font-family:system-ui;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--ls-secondary-text-color)}.demo-caption{font-family:system-ui;font-size:12px;color:var(--ls-secondary-text-color);margin:8px 0 22px}.property-pair{font-size:12px}';document.head.append(style);
      const area=document.createElement('div');area.id='demo';document.body.append(area);area.innerHTML='<div class="demo-kicker">Logseq Lecturer / 0.5.0</div><h1>Write first. Adjust when needed.</h1><p class="demo-caption">Browser fixture using the compiled plugin and sample theme tokens. Not a Logseq Desktop screenshot.</p>';
      for(const k of ['publication','slide','callout','empty']){const n=__demo[k],host=document.createElement('div');host.className='ls-block'+(k==='slide'?' slide-card':'');host.id='demo-'+k;host.setAttribute('blockid',n['block/uuid']);
        const title=document.createElement('div');title.className=k==='publication'?'demo-heading':'';title.textContent=n['block/title'];host.append(title);
        const native=document.createElement('div');native.className='ls-properties-area';const row=document.createElement('div');row.className='property-pair';row.dataset.propertyTitle=k==='slide'?'Layout':k==='publication'?'Date':'Block type';row.textContent=row.dataset.propertyTitle+' (native)';native.append(row);host.append(native);area.append(host);}
      window.__before=g.writes.length;
    }''')
    page.wait_for_selector('#demo-slide .ll-value-summary');page.wait_for_selector('#demo-empty .ll-mode-button')
    assert page.locator('#demo-slide select').count()==0
    assert page.locator('#demo-slide .ll-value-item').all_text_contents()==['Columns','Standard','1fr 2fr']
    assert page.locator('#demo-empty .ll-value-item').count()==0
    assert page.locator('#demo-callout [data-ll-value=reveal_step]').inner_text()=='0'
    assert page.evaluate('__fixture.memory.writes.length===__before')
    passed('default Minimal view shows stored values only, includes numeric zero, excludes empty/inferred values and performs no writes.')
    assert page.locator('#demo-slide [data-ll-value=slide_layout]').get_attribute('title')=='Layout: Columns'
    assert page.locator('#demo-slide .property-pair').is_hidden()
    assert page.locator('#demo-slide .ll-inline-actions button').count()==2
    if SCREEN: page.locator('#demo').screenshot(path=str(SCREEN/'minimal-light.png'))
    passed('value-only summary keeps labels in accessible descriptions/tooltips; only a pencil and one actions trigger remain.')
    page.locator('#demo-slide .ll-mode-button').click();page.wait_for_selector('#demo-slide [data-ll-field=column_tracks] input')
    assert page.locator('#demo-slide [data-ll-field]').evaluate_all('(a)=>a.map(n=>n.dataset.llField)')[:2]==['slide_layout','slide_type']
    assert page.locator('#demo-slide [data-ll-field] button').count()==0
    page.locator('#demo-slide select[aria-label=Layout]').select_option('rows');page.wait_for_selector('#demo-slide [data-ll-field=row_tracks]')
    page.locator('#demo-slide select[aria-label=Layout]').select_option('columns');page.wait_for_selector('#demo-slide [data-ll-field=column_tracks] input')
    assert page.locator('#demo-slide [data-ll-field=column_tracks] input').input_value()=='1fr 2fr'
    passed('pencil opens ordered fields and existing progressive disclosure; inactive values survive; per-field Save buttons are removed.')
    page.locator('#demo-slide .ll-menu-button').click();page.wait_for_selector('.ll-outline-menu')
    assert page.get_by_role('menuitem',name='More settings',exact=True).is_visible()
    # Diagnostics is deliberately the new last action; Refresh remains available.
    assert page.get_by_role('menuitem',name='Refresh',exact=True).is_visible()
    page.keyboard.press('End');assert page.evaluate("document.activeElement.textContent==='Diagnose native controls'")
    page.keyboard.press('Home');assert page.evaluate("document.activeElement.textContent==='Minimal view'")
    page.keyboard.press('ArrowDown');assert page.evaluate("document.activeElement.textContent==='More settings'")
    page.keyboard.press('Escape');assert not page.locator('.ll-outline-menu').count();assert page.locator('#demo-slide .ll-menu-button').evaluate('(n)=>n===document.activeElement')
    passed('three-dot menu supports arrows, Home/End, Escape and returns focus to its trigger.')
    page.locator('#demo-slide .ll-menu-button').click();page.get_by_role('menuitemcheckbox',name='Native fields',exact=True).click();page.wait_for_function("!document.querySelector('#demo-slide .property-pair').classList.contains('ll-outline-native-duplicate')")
    page.locator('#demo-slide .ll-menu-button').click();page.get_by_role('menuitemcheckbox',name='Hide native fields',exact=True).click()
    page.locator('#demo-slide .ll-menu-button').click();page.locator('#demo > h1').click();assert not page.locator('.ll-outline-menu').count()
    passed('native-field escape and outside-click dismissal work from the actions menu.')
    page.locator('#demo-slide [data-ll-field=column_tracks] input').fill('2fr 5fr')
    page.locator('#demo-slide .ll-menu-button').click();assert page.get_by_role('menuitem',name='Save changes',exact=True).is_visible()
    page.keyboard.press('Escape');assert page.locator('#demo-slide [data-ll-field=column_tracks] input').input_value()=='2fr 5fr'
    page.evaluate('(vars)=>{document.documentElement.setAttribute("data-theme","dark");for(const[k,v]of Object.entries(vars))document.documentElement.style.setProperty(k,v);}',DARK)
    page.wait_for_function("document.getElementById('app').dataset.llTheme==='dark'")
    assert page.locator('#demo-slide select').first.evaluate('(n)=>getComputedStyle(n).backgroundColor')=='rgb(32, 35, 40)'
    assert page.locator('#demo-slide [data-ll-field=column_tracks] input').input_value()=='2fr 5fr'
    assert page.evaluate("__demo.slide[__demo.prop('column_tracks')['db/ident']]")=='1fr 2fr'
    passed('theme change updates the live form without replacing or saving its unsaved draft.')
    page.locator('#demo-slide .ll-menu-button').click();assert page.locator('.ll-outline-menu').evaluate('(n)=>getComputedStyle(n).backgroundColor')=='rgb(41, 45, 51)'
    if SCREEN: page.locator('#demo').screenshot(path=str(SCREEN/'editor-dark.png'))
    page.get_by_role('menuitem',name='Save changes',exact=True).click()
    page.wait_for_function("__demo.slide[__demo.prop('column_tracks')['db/ident']]==='2fr 5fr'")
    page.locator('#demo-slide .ll-mode-button').click();page.wait_for_selector('#demo-slide .ll-value-summary')
    assert page.locator('#demo-slide [data-ll-value=column_tracks]').inner_text()=='2fr 5fr'
    passed('menu Save writes and verifies the draft; Finish editing returns to a compact stored-value summary.')
    page.locator('#demo-slide .ll-mode-button').click();page.locator('#demo-slide [data-ll-field=column_tracks] input').fill('discard this')
    page.locator('#demo-slide .ll-menu-button').click();page.get_by_role('menuitem',name='Discard drafts and reload',exact=True).click()
    page.wait_for_function("document.querySelector('#demo-slide [data-ll-field=column_tracks] input').value==='2fr 5fr'")
    passed('explicit discard reloads stored values without changing the graph.')
    page.locator('#demo-slide [data-ll-field=column_tracks] input').fill('stale draft')
    page.evaluate("__demo.slide[__demo.prop('column_tracks')['db/ident']]='external value'")
    page.locator('#demo-slide .ll-mode-button').click();page.wait_for_function("document.querySelector('#demo-slide .ll-status').textContent.includes('changed elsewhere')")
    assert page.locator('#demo-slide').locator('[data-ll-mode=edit]').count()==1
    assert page.locator('#demo-slide [data-ll-field=column_tracks] input').input_value()=='stale draft'
    assert page.evaluate("__demo.slide[__demo.prop('column_tracks')['db/ident']]")=='external value'
    passed('Finish editing refuses stale writes, keeps the editor/draft visible and does not hide the error.')
    page.locator('#demo-slide .ll-menu-button').click();page.get_by_role('menuitem',name='Discard drafts and reload',exact=True).click()
    page.wait_for_function("document.querySelector('#demo-slide [data-ll-field=column_tracks] input').value==='external value'")
    page.locator('#demo-slide .ll-mode-button').click();page.wait_for_selector('#demo-slide .ll-value-summary')
    page.evaluate('logseq.updateSettings({outlineMode:"edit"})');page.wait_for_selector('#demo-empty select[aria-label="Block type"]')
    page.evaluate('logseq.updateSettings({outlineMode:"minimal"})');page.wait_for_function("!document.querySelector('#demo-empty select')")
    passed('default Minimal/Edit setting changes UI only and is available through plugin settings.')
    page.locator('#demo-callout .ll-mode-button').click();page.locator('#demo-callout select[aria-label="Block type"]').select_option('quote');page.wait_for_selector('#demo-callout [data-ll-field=quote_author] input')
    page.locator('#demo-callout [data-ll-field=quote_author] input').fill('Ada')
    page.locator('#demo-callout [data-ll-field=reveal_step] input').fill('2')
    page.locator('#demo-callout .ll-menu-button').click();page.get_by_role('menuitem',name='Save changes',exact=True).click()
    page.wait_for_function("__demo.callout[__demo.prop('quote_author')['db/ident']]==='Ada' && __demo.callout[__demo.prop('reveal_step')['db/ident']]===2")
    passed('two pending text/number edits are saved explicitly through one menu action, without losing either draft.')
    page.locator('#demo-callout .ll-mode-button').click();page.wait_for_selector('#demo-callout .ll-value-summary')
    page.set_viewport_size({'width':390,'height':844})
    page.locator('#demo-slide .ll-menu-button').click()
    assert page.locator('.ll-outline-menu').evaluate('(n)=>{const r=n.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.keyboard.press('Tab');assert not page.locator('.ll-outline-menu').count()
    passed('menu remains within a narrow viewport and Tab dismisses it without a focus trap.')
    page.set_viewport_size({'width':1180,'height':1000})
    page.locator('#demo-slide .ll-menu-button').click()
    page.evaluate('(vars)=>{document.documentElement.dataset.theme="light";for(const[k,v]of Object.entries(vars))document.documentElement.style.setProperty(k,v);}',LIGHT)
    page.wait_for_function("getComputedStyle(document.querySelector('.ll-outline-menu')).backgroundColor==='rgb(240, 238, 234)'")
    passed('an already-open actions menu follows a light/dark token change as well.')
    page.evaluate('window.__unload()');page.wait_for_function("!document.querySelector('.ll-outline-controls')")
    assert not page.locator('.ll-outline-menu').count();assert page.locator('#demo-slide .property-pair').is_visible()
    assert not page.locator('style[data-ll-outline-style]').count();assert not errors,errors
    passed('unload removes menus, controls and owned styles and restores native fields.')
    page.close()
    # Real iframe boundary: host styles do not cascade into the plugin document.
    page,frame,errors=start(iframe=True)
    frame.wait_for_function("document.documentElement.style.getPropertyValue('--ll-ui-bg')==='#faf9f6'")
    assert frame.locator('body').evaluate('(n)=>getComputedStyle(n).backgroundColor')=='rgb(250, 249, 246)'
    assert 'Georgia' in frame.locator('#app').evaluate('(n)=>getComputedStyle(n).fontFamily')
    frame.evaluate("for(const id of ['setup-maintenance','rename-prefix'])document.getElementById(id).open=true")
    frame.fill('#prefix','my-prefix')
    page.evaluate('(vars)=>{document.documentElement.dataset.theme="dark";for(const[k,v]of Object.entries(vars))document.documentElement.style.setProperty(k,v);}',DARK)
    frame.wait_for_function("document.documentElement.dataset.llTheme==='dark'")
    assert frame.locator('body').evaluate('(n)=>getComputedStyle(n).backgroundColor')=='rgb(32, 35, 40)'
    assert frame.locator('#prefix').input_value()=='my-prefix'
    assert frame.locator('#prefix').evaluate('(n)=>getComputedStyle(n).color')=='rgb(226, 229, 233)'
    if SCREEN:
        page.set_viewport_size({'width':1180,'height':1450})
        page.locator('#plugin').evaluate("n=>n.style.height='1400px'")
        frame.locator('#app').screenshot(path=str(SCREEN/'installer-dark.png'))
    passed('installer panel follows host tokens across a real iframe boundary, including dark mode and font family; draft settings remain intact.')
    # Current lx palette takes priority over legacy values, then source removal reverts.
    page.evaluate("document.documentElement.style.setProperty('--lx-gray-01','#161b19')")
    frame.wait_for_function("getComputedStyle(document.body).backgroundColor==='rgb(22, 27, 25)'")
    page.evaluate("document.documentElement.style.removeProperty('--lx-gray-01')")
    frame.wait_for_function("getComputedStyle(document.body).backgroundColor==='rgb(32, 35, 40)'")
    passed('current lx palette overrides legacy tokens, and removing it restores the legacy theme without stale cached colors.')
    page.evaluate("()=>{document.documentElement.style.removeProperty('--ls-link-text-color');const css=document.createElement('style');css.id='custom-accent';css.textContent='html{--ls-link-text-color:#bbaa88}';document.head.append(css);}")
    frame.wait_for_function("getComputedStyle(document.querySelector('#setup-primary')).backgroundColor==='rgb(187, 170, 136)'")
    page.locator('#custom-accent').evaluate("n=>n.textContent='html{--ls-link-text-color:#99bbcc}'")
    frame.wait_for_function("getComputedStyle(document.querySelector('#setup-primary')).backgroundColor==='rgb(153, 187, 204)'")
    passed('custom stylesheet insertion and edits update the panel accent without changing the light/dark mode or reloading.')
    frame.evaluate('__unload()')
    assert not frame.evaluate("document.documentElement.style.getPropertyValue('--ll-ui-bg')")
    assert page.evaluate("document.documentElement.style.getPropertyValue('--ls-primary-background-color')")=='#202328'
    assert not errors,errors
    passed('theme bridge cleanup leaves the parent theme untouched and removes only its own panel overrides.')
    page.close();browser.close()
print(f'Completed {len(checks)} theme/minimal/menu browser checks. Fixture only, not live Logseq.')
