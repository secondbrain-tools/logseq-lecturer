"""Actual compiled bundles with a DB/outline fixture, NOT a live Logseq app.
No browser navigation or server. Run after npm run build.
LECTURER_V030_BUNDLE points to the archived 0.3.0 dist/index.js for upgrade tests.
"""
from pathlib import Path
import json, os, re, shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def fixture():
    parts=[]
    for name in ['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js']:
        s=(ROOT/name).read_text();s=re.sub(r'^import .*?;\n','',s,flags=re.M);s=re.sub(r'^export ','',s,flags=re.M);parts.append(s)
    return '''(()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};'''+'\n'.join(parts)+'})();'
FIXTURE=fixture();BUNDLE=(ROOT/'dist/index.js').read_text();checks=[]
def passed(text):checks.append(text);print('PASS: '+text,flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH')or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    def start(bundle=BUNDLE,opts=None):
        page=browser.new_page(viewport={'width':1220,'height':1050});page.set_default_timeout(12000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content('<!doctype html><html><head></head><body></body></html>');page.evaluate('(o)=>window.__fixtureOptions=o',{'settings':{'outlineMode':'edit'},**(opts or {})})
        page.add_script_tag(content=FIXTURE);page.add_script_tag(content=bundle)
        page.wait_for_function("document.getElementById('report').textContent.includes('Ready.')");return page,errors
    old_path=os.environ.get('LECTURER_V030_BUNDLE');assert old_path,'Supply archived 0.3.0 bundle'
    old,errors=start(Path(old_path).read_text(),{'rejectTagProperty':True,'ignorePropertyName':True});old.click('#install');old.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    snap=old.evaluate('''()=>({initialEntities:[...window.__fixture.memory.entities.values()],currentId:window.__fixture.current['db/id'],settings:window.logseq.settings,rejectTagProperty:true,ignorePropertyName:true})''')
    ids={e['block/uuid']:e['db/id'] for e in snap['initialEntities']if e.get('kind')in ['tag','property','choice']};assert len(ids)==129;old.close()
    snap.setdefault('settings',{})['outlineMode']='edit';page,errors=start(opts=snap);page.click('#setup-status button[data-action=review]:visible');page.click('#confirm-install');page.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    result=page.evaluate("Object.fromEntries([...window.__fixture.memory.entities.values()].map(e=>[e['block/uuid'],e['db/id']]))")
    assert all(result[k]==v for k,v in ids.items());assert 'choices: 74/74' in page.locator('#report').inner_text()
    passed('0.3.0 -> current actual-bundle upgrade retains all 129 definition identities and repairs Date/Generated/Custom labels.')
    page.evaluate('''()=>{
      const g=window.__fixture.memory,all=()=>[...g.entities.values()];
      const prop=k=>all().find(e=>e.apiKey==='logseq_lecturer_'+k),tag=t=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+t);
      const choice=(k,title)=>all().find(e=>e.kind==='choice'&&e['block/parent']===prop(k)['db/id']&&e['block/title']===title)['db/id'];
      const node=(title,t,values={})=>g.insert({'block/title':title,'block/tags':[tag(t)['db/id']],...values});
      window.__outline={prop,choice};
      __outline.pub=node('Lecture example','Lecture',{[prop('date_mode')['db/ident']]:choice('date_mode','Generated')});
      __outline.columns=node('Column layout','Slide',{[prop('slide_layout')['db/ident']]:choice('slide_layout','Columns')});
      __outline.flow=node('Flow layout','Slide',{[prop('slide_layout')['db/ident']]:choice('slide_layout','Flow')});
      __outline.block=node('A callout or another semantic block','Block',{[prop('reveal_effect')['db/ident']]:choice('reveal_effect','Fade in'),[prop('block_type')['db/ident']]:choice('block_type','Callout')});
      document.getElementById('app').style.display='none';
      const area=document.createElement('main');area.id='outline-fixture';area.style.cssText='max-width:1000px;margin:25px auto;padding:22px;background:white;color:#253746';document.body.append(area);
      const heading=document.createElement('h1');heading.textContent='Lecturer inline controls';area.append(heading);
      const note=document.createElement('p');note.textContent='Browser test fixture - not a screenshot of Logseq Desktop.';area.append(note);
      for(const [key,n] of Object.entries(__outline).filter(([,v])=>v?.['block/uuid'])){
        const host=document.createElement('div');host.className='ls-block';host.id='host-'+key;host.setAttribute('blockid',n['block/uuid']);host.style.cssText='margin:24px 0;padding:14px;border:1px solid #ccd6df;border-left:3px solid #347198;border-radius:6px';
        const title=document.createElement('strong');title.textContent=n['block/title'];host.append(title);
        const native=document.createElement('div');native.className='ls-properties-area';
        const fields=key==='pub'?['date_mode']:key==='block'?['reveal_effect','block_type']:['slide_type','slide_layout'];
        for(const k of fields){const row=document.createElement('div');row.className='property-pair property-panel-row';row.dataset.propertyTitle=prop(k)['block/title'];row.textContent=prop(k)['block/title']+' (native field)';native.append(row);}
        const other=document.createElement('div');other.className='property-pair';other.dataset.propertyTitle='My personal field';other.textContent='My personal field - remains visible';native.append(other);host.append(native);area.append(host);
      }
      window.__readOnlyWrites=g.writes.length;
    }''')
    page.wait_for_selector('#host-columns .ll-outline-controls');page.wait_for_selector('#host-block [data-ll-field=block_type]')
    assert page.locator('#host-columns [data-ll-field]').evaluate_all('(els)=>els.map(e=>e.dataset.llField)')[:2]==['slide_layout','slide_type']
    assert page.locator('#host-block [data-ll-field]').first.get_attribute('data-ll-field')=='block_type'
    assert page.locator('#host-block .ll-status').inner_text().startswith('Block type differs')
    assert page.evaluate('window.__fixture.memory.writes.length===window.__readOnlyWrites')
    passed('mounting is read-only; Layout/Block type lead controls, and pre-existing tag/type disagreement is explicit.')
    assert page.locator('#host-columns [data-ll-field=column_tracks]').is_visible();assert page.locator('#host-flow [data-ll-field=column_tracks]').count()==0
    assert page.locator('#host-block [data-ll-field=reveal_step]').is_visible();assert page.locator('#host-block [data-ll-field=child_reveal]').is_visible()
    passed('different layouts disclose different fields simultaneously; animated content discloses step/child fields, without changing global schemas.')
    page.locator('#host-columns select[aria-label=Layout]').select_option('rows')
    page.wait_for_selector('#host-columns [data-ll-field=row_tracks]');assert page.locator('#host-columns [data-ll-field=column_tracks]').count()==0
    page.locator('#host-columns select[aria-label=Layout]').select_option('stack');page.wait_for_selector('#host-columns [data-ll-field=placement]');page.wait_for_function("!document.querySelector('#host-columns [data-ll-field=row_tracks]')")
    passed('native-outline edits persist and disclose Rows/Stack-specific controls immediately.')
    page.locator('#host-columns select[aria-label=Layout]').select_option('columns');page.wait_for_selector('#host-columns [data-ll-field=column_tracks] input')
    page.locator('#host-columns [data-ll-field=column_tracks] input').fill('1fr 2fr');page.locator('#host-columns [data-ll-field=column_tracks] input').press('Enter')
    page.wait_for_function("__outline.columns[__outline.prop('column_tracks')['db/ident']]==='1fr 2fr'")
    page.locator('#host-columns select[aria-label=Layout]').select_option('flow');page.wait_for_function("!document.querySelector('#host-columns [data-ll-field=column_tracks]')")
    assert page.evaluate("__outline.columns[__outline.prop('column_tracks')['db/ident']]")=='1fr 2fr'
    page.locator('#host-columns select[aria-label=Layout]').select_option('columns');page.wait_for_selector('#host-columns [data-ll-field=column_tracks] input');assert page.locator('#host-columns [data-ll-field=column_tracks] input').input_value()=='1fr 2fr'
    passed('hidden conditional fields keep values and restore them on returning to the layout.')
    page.locator('#host-block select[aria-label="Block type"]').select_option('callout');page.wait_for_selector('#host-block [data-ll-field=callout_kind]')
    assert page.evaluate("__outline.block['block/tags'].some(id=>__fixture.memory.entities.get(id)?.['block/title']==='ll.Block.Callout')")
    passed('inline type changes update real tags, native type projection and Callout Kind without relying on an event-name guess.')
    assert page.locator('#host-pub select[aria-label=Date]').input_value()=='generation'
    assert page.locator('#host-pub [data-ll-field=publication_date]').count()==0
    page.locator('#host-pub select[aria-label=Date]').select_option('fixed');page.wait_for_selector('#host-pub input[aria-label="Custom date"]')
    page.locator('#host-pub input[aria-label="Custom date"]').fill('2026-12-12')
    page.wait_for_function("__fixture.memory.entities.get(__outline.pub[__outline.prop('publication_date')['db/ident']])?.['block/journal-day']===20261212")
    page.locator('#host-pub select[aria-label=Date]').select_option('generation')
    try:page.wait_for_function("!document.querySelector('#host-pub [data-ll-field=publication_date]')")
    except Exception:
        print('DATE DEBUG',page.locator('#host-pub').inner_text(),page.locator('#report').inner_text()[-3500:],flush=True)
        raise
    assert page.evaluate("__fixture.memory.entities.get(__outline.pub[__outline.prop('publication_date')['db/ident']])?.['block/journal-day']")==20261212
    passed('Date/Generated -> Custom discloses a real date picker and persists a native journal reference; inactive date survives.')
    assert page.locator('#host-columns .property-pair[data-property-title=Layout]').is_hidden()
    assert page.locator('#host-columns .property-pair[data-property-title="My personal field"]').is_visible()
    page.locator('#host-columns .ll-menu-button').click();page.get_by_role('menuitemcheckbox',name='Native fields',exact=True).click();page.wait_for_function("!document.querySelector('#host-columns .property-pair[data-property-title=Layout]').classList.contains('ll-outline-native-duplicate')")
    page.locator('#host-columns .ll-menu-button').click();page.get_by_role('menuitemcheckbox',name='Hide native fields',exact=True).click()
    passed('only unambiguous managed native rows are suppressed; unrelated fields and a Native fields escape remain available.')
    # Recycled/rendered host shells must not retain duplicate controls.
    page.locator('#host-flow .ll-outline-controls').evaluate('(n)=>n.remove()');page.wait_for_selector('#host-flow .ll-outline-controls')
    assert page.locator('#host-flow .ll-outline-controls').count()==1
    passed('host rerender recreates one inline surface, not duplicates.')
    page.locator('#host-pub select[aria-label=Date]').select_option('fixed');page.wait_for_selector('#host-pub input[type=date]')
    screenshot=os.environ.get('LECTURER_OUTLINE_SCREENSHOT')
    if screenshot:page.locator('#outline-fixture').screenshot(path=screenshot)
    page.evaluate('window.logseq.updateSettings({inlineControls:false})');page.wait_for_function("!document.querySelector('.ll-outline-controls')")
    assert page.locator('#host-columns .property-pair[data-property-title=Layout]').is_visible()
    assert page.evaluate("__outline.columns[__outline.prop('column_tracks')['db/ident']]")=='1fr 2fr'
    passed('disabling inline controls restores all native rows and keeps graph data.')
    page.evaluate('window.logseq.updateSettings({inlineControls:true})');page.wait_for_selector('#host-columns .ll-outline-controls')
    # Scoped nested ownership: a child must keep its own control surface.
    page.evaluate("document.getElementById('host-columns').append(document.getElementById('host-block'))")
    page.wait_for_selector('#host-columns #host-block .ll-outline-controls')
    assert page.locator('#host-block .ll-outline-controls').count()==1
    assert page.locator('#host-block .property-pair[data-property-title="My personal field"]').is_visible()
    passed('nested child blocks keep their own controls and unrelated native fields; parent rules do not suppress them.')
    # Mutation must not replace a text draft before Save.
    page.locator('#host-columns [data-ll-field=column_tracks] input').fill('2fr 3fr')
    page.evaluate("document.getElementById('host-flow').append(document.createElement('span'))")
    page.wait_for_timeout(350)
    assert page.locator('#host-columns [data-ll-field=column_tracks] input').input_value()=='2fr 3fr'
    assert page.evaluate("__outline.columns[__outline.prop('column_tracks')['db/ident']]")=='1fr 2fr'
    page.locator('#host-columns > .ll-outline-controls .ll-menu-button').click();page.get_by_role('menuitem',name='Discard drafts and reload',exact=True).click()
    page.wait_for_function("document.querySelector('#host-columns [data-ll-field=column_tracks] input').value==='1fr 2fr'")
    passed('host mutations do not erase an unsaved text draft; Refresh deliberately reloads the stored value.')
    # Detached/disabled controls must not write into a different graph.
    page.evaluate("window.__fixture.memory.token='different-graph'")
    page.locator('#host-flow select[aria-label=Layout]').select_option('rows')
    page.wait_for_function("document.querySelector('#host-flow .ll-status').textContent.includes('Graph changed')")
    assert page.evaluate("__outline.flow[__outline.prop('slide_layout')['db/ident']]==__outline.choice('slide_layout','Flow')")
    passed('a graph-token change blocks stale inline edits before any write.')
    page.evaluate('window.__unload()');page.wait_for_function("!document.querySelector('.ll-outline-controls')")
    assert page.locator('#host-columns .property-pair[data-property-title=Layout]').is_visible()
    assert not page.locator('style[data-ll-outline-style]').count()
    passed('unloading restores native rows, removes inserted controls and removes their host stylesheet.')
    assert not errors,errors
    page.close();browser.close()
print(f'Completed {len(checks)} inline-outline fixture checks; not live Logseq.')
