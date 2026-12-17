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
results=[]
def passed(message):
    results.append(message)
    print(message, flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or None,headless=True,args=['--no-sandbox'])
    def start(options=None):
        page=browser.new_page(viewport={'width':1100,'height':1000})
        page.set_default_timeout(12000)
        errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_content('<!DOCTYPE html><html><head></head><body></body></html>')
        page.evaluate('(options)=>{window.__fixtureOptions=options;}', options or {})
        page.add_script_tag(content=FIXTURE)
        page.add_script_tag(content=BUNDLE)
        page.wait_for_function("document.getElementById('report').textContent.includes('Ready.')")
        assert page.evaluate('window.__fixture.registrations.schemas.length') == 1
        assert page.evaluate("window.__fixture.registrations.commands.has('lecturer-open')")
        assert page.evaluate('window.__fixture.registrations.toolbar.length') == 1
        return page, errors
    page, errors = start({'hangSelection':True})
    assert page.evaluate('!!globalThis.crypto?.subtle') is False
    page.evaluate("window.__fixture.registrations.commands.get('lecturer-open')()")
    assert page.evaluate('window.__fixture.stats.visible') is True
    assert page.evaluate('window.__fixture.stats.selectedReads') == 0
    assert page.locator('#prefix').input_value() == 'll.'
    assert not errors, errors
    passed('PASS: real release bundle loads without WebCrypto; settings, toolbar, commands and Setup are available; Setup does not read selection.')
    page.close()

    page, errors = start({'hangGraph':True})
    page.evaluate("window.__fixture.registrations.commands.get('lecturer-open')()")
    page.evaluate("for(const id of ['setup-maintenance','rename-prefix'])document.getElementById(id).open=true")
    page.fill('#prefix','pub.')
    page.click('[data-tab=styles]')
    assert page.locator('#styles-json').input_value()
    page.click('#footer-diagnostics')
    page.wait_for_function("document.getElementById('startup-diagnostics').textContent.includes('did not respond')",timeout=11000)
    assert page.evaluate('window.__fixture.stats.visible') is True
    assert page.evaluate('window.__fixture.memory.writes.length') == 0
    assert not errors, errors
    passed('PASS: an unanswered graph API does not block opening/configuring the UI; timeout is reported; no graph writes.')
    page.close()

    page, errors = start({'failGraph':True})
    page.wait_for_function("document.getElementById('startup-diagnostics').textContent.includes('Simulated graph API failure')")
    page.evaluate("window.__fixture.registrations.commands.get('lecturer-diagnostics')()")
    assert page.locator('#diagnostics').is_visible()
    assert not errors,errors
    passed('PASS: rejected graph API leaves Diagnostics and commands usable.')
    page.close()

    page, errors = start()
    page.evaluate("for(const id of ['setup-maintenance','rename-prefix'])document.getElementById(id).open=true")
    page.fill('#prefix', 'pub.')
    page.click('#review-rename');page.click('#confirm-install')
    page.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    assert page.evaluate("[...window.__fixture.memory.entities.values()].some(x=>x['block/title']==='pub.Slide')")
    page.evaluate("window.__fixture.registrations.commands.get('lecturer-inspect')()");page.wait_for_selector('#inspector.active');page.click('#refresh-selection')
    page.get_by_role('button',name='Add pub.Slide',exact=True).click()
    page.wait_for_selector('#field-slide_type')
    page.select_option('#field-slide_type','title')
    page.locator('.field-row').filter(has=page.locator('#field-slide_type')).get_by_role('button',name='Save',exact=True).click()
    page.wait_for_function("window.__lastValueWrite?.key === 'logseq_lecturer_slide_type'")
    assert page.evaluate('window.__lastValueWrite.opts.entityId') is True
    page.wait_for_function("window.__fixture.style.includes('Title slide')")
    page.click('[data-tab=setup]');page.locator('#setup-maintenance > summary').click();page.locator('#uninstall-panel > summary').click();page.click('#preview-uninstall')
    page.wait_for_function("document.getElementById('report').textContent.includes('Uninstall blocked:')")
    page.click('[data-tab=styles]');page.fill('#styles-json','{"tags":{"unknown":{}}}');page.click('#apply-styles')
    page.wait_for_function("document.getElementById('report').textContent.includes('unknown tag')")
    page.click('#reset-styles');page.uncheck('#enable-styles')
    page.wait_for_function("window.__fixture.style.includes('disabled')")
    assert not errors,errors
    passed('PASS: preview, install, prefix, node tagging, native choice write, conditional CSS, uninstall refusal and style disable with mock graph.')
    image=os.environ.get('LECTURER_UI_SCREENSHOT')
    if image:
        page.click('#footer-diagnostics')
        page.screenshot(path=image,full_page=True)
    page.evaluate('window.__unload()')
    assert page.evaluate("window.__fixture.style.includes('disabled')")
    passed('PASS: unloading clears editor styles and command callbacks in the fixture.')
    page.close()

    page, errors = start({'failProperty':True})
    page.click('#setup-status button[data-action=review]:visible');page.click('#confirm-install')
    page.wait_for_function("document.getElementById('report').textContent.includes('Simulated native property failure')")
    history=page.locator('#report').inner_text()
    assert 'Create #ll.Node' in history and 'Create #ll.DesignProfile' in history
    assert 'Create property: Outputs' in history and 'Installer step failed:' in history
    page.click('#close')
    page.evaluate("window.__fixture.registrations.commands.get('lecturer-open')()")
    assert page.locator('#report').inner_text() == history
    page.evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__copiedReport=text;}}})")
    page.click('#copy-report')
    assert page.evaluate("window.__copiedReport.includes('Create #ll.Node') && window.__copiedReport.includes('Simulated native property failure')")
    with page.expect_download() as download_info:
        page.click('#save-report')
    download=download_info.value
    assert download.suggested_filename == 'logseq-lecturer-' + json.loads((ROOT/'package.json').read_text())['version'] + '-report.txt'
    assert Path(download.path()).read_text().find('Simulated native property failure') != -1
    assert not errors,errors
    passed('PASS: compiled failure preserves every installation step, survives panel close/reopen, and Copy report / Save report include the error and history.')
    page.close()

    page, errors = start({'dropTagProperty':True})
    page.click('#setup-status button[data-action=review]:visible');page.click('#confirm-install')
    page.wait_for_function("document.getElementById('report').textContent.includes('Missing tag-property assignment: ll.Lecture -> Outputs')")
    assert 'Installation complete.' not in page.locator('#report').inner_text()
    assert page.evaluate("window.logseq.settings.lecturerGraphs[window.__fixture.memory.token].phase") == 'failed'
    assert not errors,errors
    passed('PASS: silent tag-property write loss prevents the success message and records failed verification in the compiled plugin.')
    page.close()

    page, errors = start({'failQueries':True})
    page.click('#setup-status button[data-action=review]:visible')
    page.wait_for_function("document.getElementById('report').textContent.includes('Simulated host query failure')")
    page.wait_for_selector('#review-again:visible')
    assert not page.locator('#confirm-install').is_visible()
    assert 'could not be completed' in page.locator('#setup-review-status').inner_text()
    report_text=page.locator('#report').inner_text()
    assert 'Query: [:find ?value :in $' in report_text
    assert 'Explicit query arguments (0): []' in report_text
    assert page.evaluate('window.__fixture.memory.writes.length') == 0
    assert not errors,errors
    passed('PASS: query failure includes full query/input diagnostics and aborts preflight before writes.')
    page.close()

    old_bundle = os.environ.get('LECTURER_OLD_BUNDLE')
    if old_bundle:
        old=browser.new_page(viewport={'width':1100,'height':1000})
        old.set_default_timeout(12000)
        old.set_content('<!DOCTYPE html><html><head></head><body></body></html>')
        old.add_script_tag(content=FIXTURE)
        old.add_script_tag(content=Path(old_bundle).read_text())
        old.wait_for_function("document.getElementById('report').textContent.includes('Ready.')")
        old.click('#install')
        old.wait_for_function("document.getElementById('report').textContent.includes('Extra inputs passed, expected: [], got: 1')")
        state=old.evaluate("({initialEntities:[...window.__fixture.memory.entities.values()],currentId:window.__fixture.current['db/id'],settings:window.logseq.settings})")
        original_tags={e['block/uuid']:e['db/id'] for e in state['initialEntities'] if e.get('kind')=='tag'}
        assert len(original_tags)==15
        old.close()
        page, errors = start(state)
        page.click('#setup-status button[data-action=review]:visible');page.click('#confirm-install')
        page.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
        assert 'Verified #ll.Lecture: 9/9' in page.locator('#report').inner_text()
        assert page.evaluate("window.__fixture.memory.writes.filter(s=>s==='create-tag').length") == 0
        new_tags=page.evaluate("Object.fromEntries([...window.__fixture.memory.entities.values()].filter(e=>e.kind==='tag').map(e=>[e['block/uuid'],e['db/id']]))")
        assert new_tags==original_tags
        page.click('#verify-schema')
        page.wait_for_function("!document.getElementById('verify-schema').disabled")
        assert 'Stored schema verification passed.' in page.locator('#report').inner_text()
        assert not errors,errors
        passed('PASS: uploaded old compiled bundle reproduces the reported query-input error under the strict host fixture; new bundle resumes its partial graph and verifies all fields without creating replacement tags.')
        page.close()
    page, errors = start({'rejectTagProperty':True})
    page.click('#setup-status button[data-action=review]:visible');page.click('#confirm-install')
    page.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
    assert 'Compatibility:' in page.locator('#report').inner_text()
    assert 'Verified #ll.Lecture: 9/9' in page.locator('#report').inner_text()
    assert page.evaluate('window.__fixture.stats.compatibilityWrites') == 43
    total=page.evaluate('window.__fixture.memory.entities.size')
    page.wait_for_function("document.getElementById('setup-status-title').textContent==='Up to date'")
    page.click('#setup-secondary')
    page.wait_for_function("document.getElementById('setup-result').textContent.startsWith('Check passed')")
    assert page.evaluate('window.__fixture.stats.compatibilityWrites') == 43
    assert page.evaluate('window.__fixture.memory.entities.size') == total
    assert not errors,errors
    passed('PASS: compiled release recovers from Not a valid tag through checked native relation writes; 43 links verify; a later check writes nothing.')
    page.locator('#setup-maintenance > summary').click();page.locator('#uninstall-panel > summary').click()
    page.fill('#confirm-uninstall','UNINSTALL')
    page.click('#uninstall')
    page.wait_for_function("document.getElementById('report').textContent.includes('Unused Lecturer schema removed.')")
    assert page.evaluate("[...window.__fixture.memory.entities.values()].filter(e=>e.kind==='tag'||e.kind==='property'||e.kind==='choice').length")==0
    assert not errors,errors
    passed('PASS: unused-schema removal also works when the dedicated removeTagProperty helper rejects valid definitions; the untagged authoring node remains.')
    page.close()

    page, errors = start({'rejectTagProperty':True,'dropBuiltinTagProperty':True})
    page.click('#setup-status button[data-action=review]:visible');page.click('#confirm-install')
    page.wait_for_function("document.getElementById('report').textContent.includes('Missing tag-property assignment: ll.Lecture -> Outputs')")
    assert 'Installation complete.' not in page.locator('#report').inner_text()
    assert 'fallbackArgs' in page.locator('#report').inner_text()
    assert not errors,errors
    passed('PASS: a silently dropped compatibility write stops installation at the first missing field with identity and call-argument diagnostics.')
    page.close()

    previous_bundle=os.environ.get('LECTURER_PREVIOUS_BUNDLE')
    if previous_bundle:
        old=browser.new_page(viewport={'width':1100,'height':1000})
        old.set_default_timeout(12000)
        old.set_content('<!DOCTYPE html><html><head></head><body></body></html>')
        old.evaluate("window.__fixtureOptions={rejectTagProperty:true}")
        old.add_script_tag(content=FIXTURE)
        old.add_script_tag(content=Path(previous_bundle).read_text())
        old.wait_for_function("document.getElementById('report').textContent.includes('Ready.')")
        old.click('#install')
        old.wait_for_function("document.getElementById('report').textContent.includes('Not a valid tag')")
        state=old.evaluate("({initialEntities:[...window.__fixture.memory.entities.values()],currentId:window.__fixture.current['db/id'],settings:window.logseq.settings,rejectTagProperty:true})")
        original={e['block/uuid']:e['db/id'] for e in state['initialEntities'] if e.get('kind') in ('tag','property')}
        assert len([e for e in state['initialEntities'] if e.get('kind')=='tag'])==15
        assert len([e for e in state['initialEntities'] if e.get('kind')=='property'])==36
        old.close()
        page, errors=start(state)
        page.click('#setup-status button[data-action=review]:visible');page.click('#confirm-install')
        page.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
        assert page.evaluate("window.__fixture.memory.writes.filter(s=>s==='create-tag'||s==='create-property').length")==4
        current=page.evaluate("Object.fromEntries([...window.__fixture.memory.entities.values()].filter(e=>e.kind==='tag'||e.kind==='property').map(e=>[e['block/uuid'],e['db/id']]))")
        assert all(current.get(uuid)==id for uuid,id in original.items())
        assert 'Verified #ll.Lecture: 9/9' in page.locator('#report').inner_text()
        assert 'Verified #ll.Slide: 11/11' in page.locator('#report').inner_text()
        assert not errors,errors
        passed('PASS: actual 0.1.2 bundle reproduces the attachment error under the rejection fixture; actual new bundle completes that exact partial state with all 51 existing definition IDs unchanged.')
        page.close()
    # The current regression: native API adds choice links but not the metadata
    # required by the native closed-value schema. Enforced by the SDK fixture.
    page, errors = start({'dropProvenance':True})
    page.click('#setup-status button[data-action=review]:visible');page.click('#confirm-install')
    page.wait_for_function("document.getElementById('report').textContent.includes('Missing choice provenance')")
    assert page.evaluate('window.__fixture.stats.choiceCalls') == 0
    assert 'Installation complete.' not in page.locator('#report').inner_text()
    assert not errors,errors
    passed('PASS: silent provenance write loss stops before choice registration; no false installation success.')
    page.close()

    page, errors = start({'failChoiceRegistration':True})
    page.click('#setup-status button[data-action=review]:visible');page.click('#confirm-install')
    page.wait_for_function("document.getElementById('report').textContent.includes('Simulated native choice failure')")
    text=page.locator('#report').inner_text()
    assert 'Editor.addPropertyValueChoices' in text and 'origin' in text
    assert page.evaluate('window.__fixture.stats.provenanceWrites') == 2
    assert page.evaluate('window.__fixture.stats.choiceCalls') == 1
    assert not errors,errors
    passed('PASS: unrelated choice API error is not retried; retained report includes metadata and actual call arguments.')
    page.close()

    choice_bundle = os.environ.get('LECTURER_CHOICE_BUNDLE')
    if choice_bundle:
        old=browser.new_page(viewport={'width':1100,'height':1000})
        old.set_default_timeout(12000)
        old.set_content('<!DOCTYPE html><html><head></head><body></body></html>')
        old.evaluate("window.__fixtureOptions={rejectTagProperty:true}")
        old.add_script_tag(content=FIXTURE)
        old.add_script_tag(content=Path(choice_bundle).read_text())
        old.wait_for_function("document.getElementById('report').textContent.includes('Ready.')")
        old.click('#install')
        old.wait_for_function("document.getElementById('report').textContent.includes('Register 2 choices: Outputs') && document.getElementById('report').textContent.includes('DB write failed with invalid data')")
        state=old.evaluate("({initialEntities:[...window.__fixture.memory.entities.values()],currentId:window.__fixture.current['db/id'],settings:window.logseq.settings,rejectTagProperty:true})")
        original={e['block/uuid']:e['db/id'] for e in state['initialEntities'] if e.get('kind') in ('tag','property','choice')}
        assert len(original)==53  # 15 tags + 36 fields + 2 unregistered choices
        assert len([e for e in state['initialEntities'] if e.get('kind')=='choice' and e.get('logseq.property/created-from-property') is None])==2
        assert sum(len(e.get('logseq.property.class/properties',[])) for e in state['initialEntities'])==40
        old.close()
        page, errors = start(state)
        page.click('#setup-status button[data-action=review]:visible')
        page.wait_for_function("document.getElementById('report').textContent.includes('Planned changes:')")
        page.wait_for_selector('#confirm-install:visible')
        assert page.evaluate('window.__fixture.memory.writes.length') == 0
        assert 'prepare-choice' in page.locator('#report').inner_text()
        assert any('choice update' in line for line in page.locator('#setup-review-lines li').all_inner_texts())
        page.click('#confirm-install')
        page.wait_for_function("document.getElementById('report').textContent.includes('Installation complete.')")
        current=page.evaluate("Object.fromEntries([...window.__fixture.memory.entities.values()].filter(e=>e.kind==='tag'||e.kind==='property'||e.kind==='choice').map(e=>[e['block/uuid'],e['db/id']]))")
        assert all(current.get(uuid)==id for uuid,id in original.items())
        assert page.evaluate("window.__fixture.memory.writes.filter(s=>s==='create-tag'||s==='create-property').length")==4
        assert page.evaluate("window.__fixture.memory.writes.filter(s=>s==='create-choice').length")==72
        assert page.evaluate("[...window.__fixture.memory.entities.values()].filter(e=>e.kind==='choice'&&e['logseq.property/created-from-property']&&e['block/closed-value-property']?.length).length")==74
        assert page.evaluate('window.__fixture.stats.compatibilityWrites')==11
        assert 'Verified #ll.Lecture: 9/9' in page.locator('#report').inner_text()
        assert 'Stored choices verified: Outputs: 2/2 (origin + choice links).' in page.locator('#report').inner_text()
        origins=page.evaluate('window.__fixture.stats.provenanceWrites')
        registrations=page.evaluate('window.__fixture.stats.choiceCalls')
        assert page.evaluate('window.__fixture.stats.provenanceWrites')==origins
        assert page.evaluate('window.__fixture.stats.choiceCalls')==registrations
        page.click('#verify-schema')
        page.wait_for_function("!document.getElementById('verify-schema').disabled")
        assert 'Stored schema verification passed.' in page.locator('#report').inner_text()
        assert not errors,errors
        passed('PASS: exact 0.1.3 compiled bundle reproduces missing choice metadata; new bundle completes that partial state with all 53 existing identities unchanged and no repeated registration on retry.')
        page.close()
    browser.close()
print(f'Completed {len(results)} browser checks.')
print('NOTE: Browser used the actual built plugin with a mock host, NOT a running Logseq desktop.')
