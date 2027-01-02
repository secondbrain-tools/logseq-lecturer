import os
from pathlib import Path
import shutil
import subprocess
import threading
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.request import urlopen
import pytest
from app.application.presentation_services import Opening, validate_profile
from app.presentation.service_catalog import catalog, reviewed, check, trial
from app.presentation.session_specs import capture_runtime_spec
from app.presentation.service_providers import reserve_port, require_approval
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver,PageHeaderSelection
from app.template_architecture.materializer import TemplateMaterializer
from app.logseq.native import NativeDataError
from test_generation_publisher import begin, fill, IDENTITY
from test_runtime_sessions import setup, params, hashes, generation


def pair_generation(publisher, service, tmp, project='demo', instructions=None):
    import app.template_architecture as installed
    root = Path(installed.__file__).resolve().parents[1]/'builtin_artifacts'
    composition = TemplateCompositionResolver(TemplateCatalog.discover_native([root])).resolve(
        PageHeaderSelection(template='suite-default',runtimes=('code-server','vite')),requested_output='presentation')
    capture = TemplateMaterializer(cache_dir=tmp/'cache').capture(composition)
    panes = [dict(sourceUuid=IDENTITY.publication_uuid,source='code-server',project=project),
             dict(sourceUuid=IDENTITY.graph_uuid,source='service',service='vite')]
    if instructions:
        panes[:1]=instructions
    spec = capture_runtime_spec(composition,capture,browsers=panes)
    digest = service.specs.put(spec)
    with publisher.stage(begin(publisher,enabled=('presentation',),requested=('presentation',))) as stage:
        output = fill(stage)
        target = output['targets']['presentation']
        for r in spec['runtimes']:
            for resource in r['resources']:
                data = (root/resource['path']).read_bytes()
                target['dependencies'].append(stage.write('presentation/'+resource['path'],data))
        target['inputs'].append(dict(kind='composition',identity='native-runtime-spec',sha256=digest))
        return stage.commit(output)


def test_real_local_pair_shares_one_copy_and_restarts_independently(setup):
    if not all(shutil.which(exe) for exe in ('code-server','vite')):
        pytest.skip('Requires installed code-server and Vite')
    p,service,tmp=setup
    service.start_timeout=30
    committed=pair_generation(p,service,tmp)
    before=hashes(committed)
    profiles={k:reviewed(r,{'timeout':30}) for k,r in catalog({}).items()}
    session=service.open(committed,enabled=Opening(('vite','code-server'),profiles))
    editor,preview=session.launches.values()
    assert session.browsers[IDENTITY.graph_uuid]['url']==preview.base_url
    assert preview.port!=editor.port
    path=session.directory/'work/runtimes/code-server/demo/index.html'
    assert b'Hello, class!' in urlopen(preview.base_url,timeout=4).read()
    if os.environ.get('LECTURER_TEST_LIVE_EDIT')=='1':
        subprocess.run(['node',Path(__file__).with_name('service-edit.mjs'),
                        session.browsers[IDENTITY.publication_uuid]['url'],preview.base_url],check=True,timeout=90)
        assert 'Edited live' in path.read_text()
    else:
        path.write_text('<h1>Edited live</h1>')
    assert b'Edited live' in urlopen(preview.base_url,timeout=4).read()
    assert service.operate(session.id,'code-server','stop')=={'confirm':['code-server','vite']}
    service.operate(session.id,'vite','restart')
    assert session.launches['code-server'] is editor and session.launches['vite'] is not preview
    assert preview.process.poll() is not None
    service.operate(session.id,'vite','stop')
    assert service.config(session.id,**params(session))['browsers'][IDENTITY.graph_uuid]['url'] is None
    assert hashes(committed)==before
    service.stop(session.id)
    assert editor.process.poll() is not None


def test_external_disconnect_and_failed_probe_leave_independent_server_running(setup):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            self.send_response(self.server.code)
            self.end_headers()
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    server.code=200
    thread=threading.Thread(target=server.serve_forever,daemon=True)
    thread.start()
    p,service,tmp=setup
    try:
        base='http://127.0.0.1:'+str(server.server_port)
        committed,digest=generation(p,service)
        runtime=service.specs.get(digest)['runtimes'][0]
        profile=reviewed(dict(runtime,directory=tmp),dict(provider='external',external=dict(url=base)))
        s=service.open(committed,enabled=Opening(('fixture',),{'fixture':profile}))
        assert s.launches['fixture'].base_url==base
        server.code=503
        assert not service.config(s.id,**params(s))['runtimes']['fixture']['healthy']
        with pytest.raises(ValueError,match='external'):
            service.operate(s.id,'fixture','restart')
        service.operate(s.id,'fixture','stop')
        server.code=200
        service.stop(s.id)
        assert urlopen(base,timeout=2).status==200
        with pytest.raises(ValueError,match='SERVICE_PORT_UNAVAILABLE'):
            reserve_port(server.server_port)
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


def test_check_never_launches_script_and_changes_need_review(tmp_path):
    script=tmp_path/'start.sh'
    marker=tmp_path/'started'
    script.write_text('#!/bin/sh\ntouch started\n')
    script.chmod(0o700)
    r=dict(id='lab',directory=tmp_path,service={},start=['./start.sh'])
    profile=reviewed(r,{})
    assert 'Available' in check([r],['lab'],{'lab':profile})['lab']
    assert not marker.exists()
    script.write_text('exit 1')
    with pytest.raises(NativeDataError,match='SERVICE_REVIEW_REQUIRED'):
        require_approval(r,profile,tmp_path)
    assert 'Review changed' in check([r],['lab'],{'lab':profile})['lab']


@pytest.mark.parametrize('bad',[{'provider':'shell'}, {'timeout':0},{'port':65536},
    {'provider':'external','external':{'url':'https://user:pass@example.com'}},
    {'provider':'docker','docker':{'image':'--privileged','container-port':8080}},
    {'health-path':'//other.host/path'}])
def test_bad_profiles(bad):
    with pytest.raises(ValueError):
        validate_profile(bad)


def test_trial_checks_permissions_for_every_dependency_before_inspection():
    rows=[dict(id='editor'),dict(id='preview',service={'requires':['editor']})]
    saved={key:dict(approval='reviewed') for key in ('preview','editor')}
    with pytest.raises(ValueError,match='Enable editor'):
        Opening(('preview',),saved).trial_services(rows,'preview')
    with pytest.raises(ValueError,match='editor · Select Use for this Lecture'):
        Opening(tuple(saved),saved,('preview',)).trial_services(rows,'preview')
    with pytest.raises(ValueError,match='Review and save for editor'):
        Opening(tuple(saved),{'preview':saved['preview']}).trial_services(rows,'preview')
    with pytest.raises(ValueError,match='both use port 8080'):
        Opening(tuple(saved),{k:dict(p,port=8080) for k,p in saved.items()}).trial_services(rows,'preview')
    assert Opening(tuple(saved),saved).trial_services(rows,'preview')==rows


@pytest.mark.parametrize('missing',[True,False])
def test_trial_checks_last_program_before_launching_first_service(tmp_path,missing,monkeypatch):
    import sys
    from app.presentation.sessions import RuntimeSessionService
    editor=tmp_path/'editor'
    preview=tmp_path/'preview'
    editor.mkdir()
    preview.mkdir()
    runtime=dict(id='preview',directory=preview,service={'requires':['editor']},
                 start=['./absent' if missing else sys.executable])
    rows=[dict(id='editor',directory=editor,service={},start=[sys.executable]),runtime]
    profiles={'editor':reviewed(rows[0],{}),
              'preview':reviewed(runtime,{'local':{'version-args':['-c','raise SystemExit(1)']}})}
    monkeypatch.setattr(RuntimeSessionService,'_start',lambda *_:pytest.fail('started a service before checking the chain'))
    with pytest.raises(ValueError,match='preview · '+('Executable missing' if missing else 'Version check failed')):
        trial(rows,'preview',profiles,threading.Event())


def test_cancel_test_start(tmp_path):
    r=dict(id='lab',directory=tmp_path,service={},start=['./wait.sh'],healthUrl='/')
    script=tmp_path/'wait.sh'
    script.write_text('#!/bin/sh\nexec sleep 25\n')
    script.chmod(0o700)
    cancel=threading.Event()
    cancel.set()
    with pytest.raises(NativeDataError,match='RUNTIME_SESSION_STOPPED'):
        trial([r],'lab',{'lab':reviewed(r,{})},cancel)


def test_custom_module_review_launch_and_cleanup(tmp_path):
    import sys
    root=tmp_path/'runtimes/lab-viewer'
    root.mkdir(parents=True)
    (root/'manifest.yaml').write_text("""id: lab-viewer
name: Lab viewer
type: runtime
scope: presentation
outputs: [presentation]
output-root: runtimes/lab-viewer
start: ["./start.sh", "{host}", "{port}", "{project_dir}"]
health-url: /
stop-mode: terminate
""")
    script=root/'start.sh'
    script.write_text(f'#!/bin/sh\nexec "{sys.executable}" -m http.server "$2" --bind "$1" --directory "$3"\n')
    entry=catalog({'templates':{'root-directories':[str(tmp_path)]}})['lab-viewer']
    profile=reviewed(entry,{})
    assert 'stopped' in trial([entry],'lab-viewer',{'lab-viewer':profile},threading.Event())
    assert not os.access(script,os.X_OK)
    script.write_text('#!/bin/sh\nexit 0\n')
    with pytest.raises(NativeDataError,match='SERVICE_REVIEW_REQUIRED'):
        trial([entry],'lab-viewer',{'lab-viewer':profile},threading.Event())


def test_failed_preview_cleans_up_editor_and_allows_retry(setup):
    if not shutil.which('code-server'):
        pytest.skip('Needs local editor')
    p,service,tmp=setup
    committed=pair_generation(p,service,tmp)
    entries=catalog({})
    profiles={'code-server':reviewed(entries['code-server'],{'timeout':30}),
              'vite':reviewed(entries['vite'],{'local':{'executable':'sleep','args':['15']},'timeout':.4})}
    with pytest.raises(NativeDataError,match='RUNTIME_HEALTH_FAILED .*vite'):
        service.open(committed,enabled=Opening(('code-server','vite'),profiles))
    failed=next(iter(service.sessions.values()))
    assert failed.state=='stopped' and failed.launches['code-server'].process.poll() is not None
    assert not failed.browsers
    retry=service.open(committed,enabled=Opening(('code-server','vite'),profiles,('code-server',)))
    assert retry.launches['code-server'].ready and not retry.browsers[IDENTITY.graph_uuid]['url']


def test_automatic_port_collision_retries_a_clean_launch(setup):
    from test_runtime_sessions import SERVER
    p,service,tmp=setup
    script=b"""from pathlib import Path
attempt=Path('attempt')
if not attempt.exists():
    attempt.touch()
    raise SystemExit('EADDRINUSE')
"""+SERVER
    committed,_=generation(p,service,server=script)
    session=service.open(committed,enabled=('fixture',))
    assert session.launches['fixture'].ready
    assert (session.directory/'work/runtimes/fixture/attempt').exists()


def test_unhealthy_domain_preset_is_revoked_and_recovers(setup,monkeypatch):
    p,service,_=setup
    committed,_=generation(p,service)
    s=service.open(committed,enabled=('fixture',))
    def url():
        return service.config(s.id,**params(s))['browsers'][IDENTITY.publication_uuid]['url']
    original=url()
    assert original
    monkeypatch.setattr('app.presentation.sessions.healthy',lambda *_:False)
    assert url() is None
    monkeypatch.setattr('app.presentation.sessions.healthy',lambda *_:True)
    assert url()==original


@pytest.mark.parametrize('folder,error',[('.', 'dedicated web folder'),('missing','BROWSER_PROJECT_INVALID')])
def test_lecture_trial_checks_captured_editor_folder_before_starting(setup,folder,error,monkeypatch):
    from app.presentation.service_catalog import captured_services
    from app.presentation.sessions import RuntimeSessionService
    from app.presentation.session_specs import RuntimeSpecStore
    p,service,tmp=setup
    service.specs=RuntimeSpecStore(p.root.parent/'.lecturer-sessions')
    pair_generation(p,service,tmp,folder)
    entries=catalog({})
    rows=[dict(entries[r['id']],captured=r) for r in captured_services(p.root,None,IDENTITY)]
    profiles={r['id']:reviewed(r,{}) for r in rows}
    monkeypatch.setattr(RuntimeSessionService,'_start',lambda *_:pytest.fail('started before checking the captured project'))
    with pytest.raises(ValueError,match=error):
        trial(rows,'vite',profiles,threading.Event())


def test_lecture_trial_starts_captured_pair_and_checks_resource_integrity(setup):
    from app.presentation.service_catalog import captured_services
    from app.presentation.session_specs import RuntimeSpecStore
    if not all(shutil.which(exe) for exe in ('code-server','vite')):
        pytest.skip('Requires installed code-server and Vite')
    p,service,tmp=setup
    service.specs=RuntimeSpecStore(p.root.parent/'.lecturer-sessions')
    committed=pair_generation(p,service,tmp)
    before=hashes(committed)
    entries=catalog({})
    rows=[dict(entries[r['id']],captured=r) for r in captured_services(p.root,None,IDENTITY)]
    profiles={r['id']:reviewed(r,{'timeout':30}) for r in rows}
    assert trial(rows,'vite',profiles,threading.Event())=='Ready · test finished and stopped'
    assert hashes(committed)==before
    rows[0]['captured']['resources'][0]['sha256']='0'*64
    with pytest.raises(NativeDataError,match='RUNTIME_RESOURCE_INTEGRITY_ERROR'):
        trial(rows,'vite',profiles,threading.Event())
