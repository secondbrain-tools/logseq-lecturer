import pytest
from app.authoring.planner import PlanErrors
from app.renderer.browser import browser_pane
from app.renderer.presentation import PresentationRenderer
from html_fixture import node, plan, uuid
from test_document_renderer import compile_plan


def page(name, **fields):
    return node(name, 'browser-pane', name, {'browser_url':'https://example.org/doc', **fields})


def browser(children, **fields):
    return node('lab', 'browser', 'Browser', fields, children)


def deck(*children):
    return plan([node('slide','slide',children=children)])


def test_visibility_capacity_and_tracks():
    group = node('demo','group',fields={'slide_layout':'rows','row_tracks':'2:1'},
                 children=[page('Sampling'),page('Console')])
    with pytest.raises(PlanErrors, match='4 pages') as errors:
        deck(browser([page('Editor'),group,page('Docs')]))
    assert errors.value.errors[0].source_uuid == uuid('lab')
    p = deck(browser([page('Editor',browser_locked=True),group,page('Docs',browser_initial='tab')]))
    data = p.roots[0].children[0].children[0].settings['__browser__']
    a,b,c = data['tabs']
    assert data['locks']==(a,) and data['tree']['children']==(a,b)
    assert data['entries'][b]['tree']['weights']==(2,1)
    hidden = node('hidden','group',children=[page('Gone',visibility='document')])
    assert not deck(browser([hidden])).roots[0].children[0].children


@pytest.mark.parametrize('bad,code', [
    (browser([node('unexpected')]), 'BROWSER_MEMBER_INVALID'),
    (browser([page('a')],slide_layout='stack'), 'BROWSER_LAYOUT_INVALID'),
    (browser([page('a'),page('b')],slide_layout='columns',column_tracks='1:1:1'), 'BROWSER_TRACKS_INVALID'),
    (browser([page('a',browser_initial='tab',browser_locked=True)]), 'BROWSER_LOCK_INVALID'),
    (browser([page('a',browser_initial='tab')]), 'BROWSER_CAPACITY'),
    (browser([page('a'),page('b')],browser_display='embed'), 'BROWSER_EMBED_INVALID'),
    (page('a',browser_page_key='sample'), 'BROWSER_SESSION_REQUIRED'),
    (page('a',browser_size='custom',browser_height='0px'), 'BROWSER_HEIGHT_INVALID'),
    (page('a',browser_source='code-server',project_directory='../secret'), 'BROWSER_PROJECT_INVALID'),
    *[(page('a',browser_url=url),'BROWSER_URL_INVALID') for url in
      ['https://[::1]junk/','http://127.0.0.999/','https://example.net|bad/', 'https://example..net/', 'https://who@site.example','javascript:alert(1)','https://example.org:90000','https://[broken','https://bad host']]
])
def test_bad_plan_is_located(bad,code):
    with pytest.raises(PlanErrors,match=code) as exc:
        deck(bad)
    assert exc.value.errors[0].source_uuid


@pytest.mark.parametrize('source,field,action',[
    ('website','browser_url','HTTP or HTTPS address'),
    ('preview','port','Port or choose a Domain preset'),
])
def test_missing_destination_identifies_the_selected_source(source,field,action):
    from app.authoring.diagnostics import Diagnostic, SourceLocation
    from app.authoring.diagnostic_text import describe
    with pytest.raises(PlanErrors) as exc:
        deck(node('web','browser-pane','Docs',{'browser_source':source}))
    error,=exc.value.errors
    assert (error.code,error.field)==('BROWSER_DESTINATION_REQUIRED',field)
    view=describe(Diagnostic(error.code,'g','p',error.source_uuid,error.field,'presentation',
                             location=SourceLocation(error.source_uuid,excerpt='Docs')))
    assert action in view.action and view.location_text=='"Docs"'
    assert view.summary.startswith('This Browser Pane') and '?' not in view.summary


def test_page_keys_require_compatible_non_overlapping_occurrences():
    key=dict(browser_session='live',browser_page_key='sample')
    a,b=page('one',**key),page('two',**key)
    with pytest.raises(PlanErrors,match='BROWSER_PAGE_CONFLICT'):
        deck(a,b)
    def pair(second):
        return plan([node('s1','slide',children=[a]),node('s2','slide',children=[second])])
    pair(b)
    with pytest.raises(PlanErrors,match='BROWSER_PAGE_CONFLICT'):
        pair(page('two',**key,browser_url='https://other.example'))


def test_static_order_and_private_binding(tmp_path):
    editor=node('editor','browser-pane','Editor',{'browser_source':'code-server','project_directory':'private-name',
        'browser_url':'https://stale.example'},[node('note',text='First explanation')])
    slide=node('s','slide',children=[browser([editor,page('Docs',browser_initial='tab')])])
    result=PresentationRenderer(browser_renderer=browser_pane).render(plan([slide]),interactive=True)
    assert 'private-name' not in result.html and 'stale.example' not in result.html
    assert result.html.index('browser-layout.js')<result.html.index('browser-view.js')<result.html.index('native-runtime.js')
    doc,text=compile_plan(plan([slide],target='document'),tmp_path)
    assert text.index('First explanation') < text.index('https://example.org/doc')
    assert all(v not in text for v in ('private-name','stale.example','Maximize'))
    assert sum(d['code']=='DOCUMENT_BROWSER_STATIC' for d in doc.diagnostics)==2


def test_browser_commands():
    from pathlib import Path
    import subprocess
    subprocess.run(['node','--test',Path(__file__).parents[1]/'browser_layout.test.cjs'],check=True)


@pytest.mark.parametrize('direct',[True,False])
def test_native_browser_revision_preserves_last_good_output(tmp_path,direct):
    from pathlib import Path
    from app.application.diagnostics import readable_problems
    from app.authoring.diagnostic_text import support_text
    from app.authoring.diagnostics import PreflightError
    from app.contracts import load_contracts
    from app.native_processor import NativeProcessor
    from catalog_roots import PUBLIC_CATALOG
    import test_target_snapshot as fixtures
    case=fixtures.TargetSnapshotTests()
    case.setUp()
    try:
        types={v['key']:v['uuid'] for v in load_contracts(verify_hashes=True)['authoring-contract.json']['types']}
        host=case.host
        def add(row):
            host.rows[row['id']]=host.by_uuid[row['uuid']]=row
        base=host.by_uuid[types['block']]
        add(dict(base,id=900001,uuid=types['browser'],ident=':plugin.class.logseq-lecturer/labBrowser',
                 **{':logseq.property.class/extends':[{'id':base['id']}]}))
        address=':plugin.property.logseq-lecturer/'+case.fields['browser_url']['apiKey']
        add({'id':900002,'uuid':uuid('browser_url'),'ident':address,'title':'URL',
             ':logseq.property/type':'url','cardinality':':db.cardinality/one'})
        host.responses['logseq.Editor.getAllProperties'].append(host.rows[900002])
        host.responses['logseq.Editor.getAllTags'].append(host.rows[900001])
        case.add_choice_field('browser_display')
        slide=host.by_uuid[case.roles['slide1']]
        lab={'id':900013,'uuid':uuid('live'),'title':'Browser','tags':[{'id':900001}],
             'parent':{'id':slide['id']},'page':slide['page'],'order':'b10'}
        case.choice(lab,'browser_display','focus')
        add(lab)
        leaf={'id':900014,'uuid':uuid('web'),'title':'Sampling','tags':[{'id':host.by_uuid[types['browser-pane']]['id']}],
             'parent':{'id':lab['id']},'page':slide['page'],'order':'a0',address:'https://example.org/one'}
        add(leaf)
        case.add_choice_field('browser_source')
        case.add_choice_field('project_source')
        case.add_choice_field('project_action')
        keys={}
        for name in ('project_key','project_step'):
            keys[name]=':plugin.property.logseq-lecturer/'+case.fields[name]['apiKey']
            setting=dict(id=max(host.rows)+1,uuid=uuid(name),ident=keys[name],title=name,
                         **{':logseq.property/type':'default','cardinality':':db.cardinality/one'})
            add(setting)
            host.responses['logseq.Editor.getAllProperties'].append(setting)
        service=':plugin.property.logseq-lecturer/'+case.fields['browser_service']['apiKey']
        field={'id':max(host.rows)+1,'uuid':uuid('browser_service'),'ident':service,'title':'Service ID',
               ':logseq.property/type':'default','cardinality':':db.cardinality/one'}
        add(field)
        host.responses['logseq.Editor.getAllProperties'].append(field)
        processor=NativeProcessor(case.repo,tmp_path/'data',template_roots=[PUBLIC_CATALOG],
                                  output_directory=tmp_path/'current' if direct else None)
        def publish():
            output=processor.export(case.identity,requested=('presentation',),changed_only=True)
            return Path(output.build.entrypoints['presentation']) if direct else output.generation.directory/output.generation.manifest['targets']['presentation']['entrypoint']
        first=publish().read_text()
        assert 'browser-view.js' in first and 'https://example.org/one' in first
        siblings=[]
        for index,title in enumerate(('Docs','Example',''),start=2):
            sibling=dict(leaf,id=900100+index,uuid=uuid(f'pane-{index}'),title=title,order=f'a{index}')
            siblings.append(sibling)
            add(sibling)
        del siblings[-1][address]
        with pytest.raises(PreflightError,match='BROWSER_DESTINATION_REQUIRED') as missing:
            publish()
        report=missing.value.report
        issue=next(p for p in readable_problems(report) if p['technical']['node']==siblings[-1]['uuid'])
        assert issue['summary']=='Browser Pane 4 (untitled) has no destination.'
        assert issue['technical']['field']=='browser_source'
        assert 'Slide' in issue['location'] and 'Page source' in issue['action']
        assert 'remove the unused pane' in issue['action']
        assert 'Sampling' not in support_text(report.errors,'1.0')
        for sibling in siblings:
            del host.rows[sibling['id']],host.by_uuid[sibling['uuid']]
        case.choice(lab,'browser_display','embed')
        path=publish()
        before=path.read_bytes()
        assert before!=first.encode() and b'&quot;embed&quot;' in before
        leaf[address]='https://user@example.org'
        with pytest.raises(PreflightError,match='BROWSER_URL_INVALID'):
            publish()
        assert path.read_bytes()==before
        case.choice(leaf,'browser_source','service')
        leaf[service]='absent-runtime'
        with pytest.raises(PreflightError, match='BROWSER_SERVICE_INVALID') as error:
            publish()
        assert any(issue.node_uuid==leaf['uuid'] for issue in error.value.report.diagnostics)
        assert path.read_bytes()==before
        from app.ui.ui_calls import UiCalls
        from types import SimpleNamespace
        case.choice(leaf,'browser_source','code-server')
        case.choice(leaf,'project_source','project')
        case.choice(leaf,'project_action','replace')
        leaf[keys['project_key']]='private-sentinel'
        leaf[keys['project_step']]='secret-starter'
        requested,=UiCalls.workspace_pages(SimpleNamespace(repository=case.repo),case.identity)
        assert requested['projectKey']=='private-sentinel' and requested['step']=='secret-starter'
        first=publish().read_bytes()
        assert b'private-sentinel' not in first and b'secret-starter' not in first
        leaf[keys['project_step']]='secret-solution'
        second=publish().read_bytes()
        assert second!=first and b'secret-solution' not in second
        leaf[keys['project_key']]='../escape'
        with pytest.raises(PreflightError,match='PROJECT_KEY_INVALID'):
            publish()
    finally:
        case.doCleanups()


@pytest.mark.parametrize('address',['http://localhost:3000','https://例子.测试/demo','http://[::1]:8080/','https://example.org./path?q=1'])
def test_browser_hosts_retained(address):
    assert deck(browser([page('web',browser_url=address)])).roots
