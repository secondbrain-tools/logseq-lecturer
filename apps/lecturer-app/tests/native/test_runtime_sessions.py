from pathlib import Path
from urllib.request import urlopen
import json,sys,time,os
import pytest
from app.presentation.sessions import RuntimeSessionService
from app.artifacts.publisher import sha,writable_tree_remove
from app.logseq.native import NativeDataError,PublicationIdentity
from test_generation_publisher import publisher,begin,fill,FP,IDENTITY

SERVER=b'''from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import sys,os,pathlib
pathlib.Path('runtime-started.txt').write_text(os.environ['HOME'])
print(os.environ.get('ACCESS_TOKEN',''),flush=True)
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  data=b'APP FIXTURE';self.send_response(200);self.end_headers();self.wfile.write(data)
 def log_message(self,*args):pass
ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),Handler).serve_forever()
'''
TOOL=b'''import sys,pathlib,subprocess,time,os
if sys.argv[1]=='timeout':
 child=subprocess.Popen([sys.executable,'-c','import time;time.sleep(60)'])
 pathlib.Path('owned-child.pid').write_text(str(child.pid));time.sleep(60)
else:
 pathlib.Path(sys.argv[1],'tool-output.txt').write_text('session-only output')
 print(sys.argv[2])
'''

@pytest.fixture
def setup(tmp_path):
 p=publisher(tmp_path);service=RuntimeSessionService(tmp_path/'sessions',p,environment={'ACCESS_TOKEN':'private-fixture-secret'},domains={'fixture':{'runtime':'fixture'}},start_timeout=2)
 yield p,service,tmp_path
 service.close();writable_tree_remove(tmp_path/'artifacts')

def generation(p,service,*,server=SERVER,start_timeout_tool=.2):
 files={'runtimes/fixture/server.py':server,'runtimes/fixture/tool.py':TOOL}
 runtime={'id':'fixture','start':[sys.executable,'{runtime_dir}/server.py','{port}'],'healthUrl':'/health','env':{},'resources':[{'path':path,'runtimePath':Path(path).name,'sha256':sha(data)} for path,data in files.items()],'tools':{
 'write':{'binary':sys.executable,'args':['{runtime_dir}/tool.py','{presentation_dir}','{env.ACCESS_TOKEN}'],'timeout':3},
 'timeout':{'binary':sys.executable,'args':['{runtime_dir}/tool.py','timeout'],'timeout':start_timeout_tool}}}
 spec={'schemaVersion':1,'compositionFingerprint':FP,'runtimes':[runtime],'browsers':[{'sourceUuid':IDENTITY.publication_uuid,'domainPreset':'fixture','project':'<script>data only</script>'}]}
 digest=service.specs.put(spec)
 with p.stage(begin(p,enabled=('presentation',),requested=('presentation',))) as stage:
  manifest=fill(stage);target=manifest['targets']['presentation']
  for name,data in files.items():target['dependencies'].append(stage.write('presentation/'+name,data))
  target['inputs'].append({'kind':'composition','identity':'native-runtime-spec','sha256':digest})
  committed=stage.commit(manifest)
 return committed,digest

def hashes(committed):return {p.relative_to(committed.directory).as_posix():sha(p.read_bytes()) for p in committed.directory.rglob('*') if p.is_file()}
def params(s):return {'identity':s.identity,'generation_id':s.generation_id,'token':s.token}

def test_open_health_browser_metadata_tool_reconnect_and_stop_keep_generation_unchanged(setup):
 p,service,tmp=setup;committed,digest=generation(p,service);before=hashes(committed)
 s=service.open(committed,enabled=('fixture',));config=service.config(s.id,**params(s))
 assert config['runtimes']['fixture']['healthy']
 with urlopen(config['browsers'][IDENTITY.publication_uuid]['url'],timeout=2) as response:assert response.read()==b'APP FIXTURE'
 assert config['browsers'][IDENTITY.publication_uuid]['project']=='<script>data only</script>'
 assert json.loads((s.directory/'client-config.json').read_text())==config
 assert 'private-fixture-secret' not in json.dumps(config) and s.token not in repr(s)
 result=service.tool(s.id,'fixture','write',**params(s));assert result['returncode']==0 and '[redacted]' in result['output']
 assert (s.directory/'work/presentation/tool-output.txt').read_text()=='session-only output'
 assert not (committed.directory/'presentation/tool-output.txt').exists()
 service.renew(s.id,**params(s));assert service.config(s.id,**params(s))['generationId']==s.generation_id
 service.stop(s.id);assert hashes(committed)==before and s.launches['fixture'].process.poll() is not None
 with pytest.raises(NativeDataError,match='RUNTIME_SESSION_UNAVAILABLE'):service.config(s.id,**params(s))
 assert '[redacted]' in ''.join(s.launches['fixture'].log)

def test_browser_pane_project_and_url_are_data_not_executable_markup():
 from html_fixture import node,plan
 from app.renderer.browser import browser_pane
 from app.renderer.presentation import PresentationRenderer
 p=plan([node('slide','slide',children=[node('browser','browser-pane','Native browser',{'browser_url':'http://127.0.0.1:1947/app?name=%22safe%22','project_directory':'"><script>BAD()</script>'})])])
 html=PresentationRenderer(browser_renderer=browser_pane).render(p).html
 assert 'referrerpolicy="no-referrer"' in html and 'class="pub-browser-frame"' in html
 assert '<script>BAD()</script>' not in html and '&lt;script&gt;BAD()&lt;/script&gt;' in html

def test_publication_generation_token_and_expiry_are_fenced_and_old_sessions_remain_independent(setup):
 p,service,tmp=setup;a,digest=generation(p,service);first=service.open(a,enabled=('fixture',));b,_=generation(p,service,server=SERVER.replace(b'APP FIXTURE',b'APP SECOND'));second=service.open(b,enabled=('fixture',))
 assert first.generation_id!=second.generation_id and first.launches['fixture'].port!=second.launches['fixture'].port
 assert service.config(first.id,**params(first))['generationId']==first.generation_id
 for invalid in [{**params(first),'generation_id':second.generation_id},{**params(first),'identity':PublicationIdentity(IDENTITY.publication_uuid,IDENTITY.graph_uuid)},{**params(first),'token':'wrong'}]:
  with pytest.raises(NativeDataError,match='RUNTIME_SESSION_UNAVAILABLE'):service.config(first.id,**invalid)
 first.expires_at=time.time()-1;service.expire();assert first.state=='stopped' and service.config(second.id,**params(second))['runtimes']['fixture']['healthy']
 assert service.active_leases()[0]['generationId']==second.generation_id
 with pytest.raises(NativeDataError,match='RUNTIME_SPEC_NOT_BOUND'):service.open(b,spec_sha=digest)

def test_tool_timeout_terminates_owned_children_and_never_changes_committed_files(setup):
 p,service,tmp=setup;committed,_=generation(p,service);before=hashes(committed);s=service.open(committed,enabled=('fixture',))
 with pytest.raises(NativeDataError,match='RUNTIME_TOOL_TIMEOUT'):service.tool(s.id,'fixture','timeout',**params(s))
 pid=int((s.directory/'work/runtimes/fixture/owned-child.pid').read_text())
 stat=Path('/proc')/str(pid)/'stat'
 assert not stat.exists() or stat.read_text().rsplit(')',1)[1].split()[0]=='Z'
 assert hashes(committed)==before and not s.tools_running

def test_start_failure_is_bounded_and_terminates_the_private_process(setup):
 p,service,tmp=setup;service.start_timeout=.2
 code=b'import time,pathlib,os;pathlib.Path("started.pid").write_text(str(os.getpid()));time.sleep(60)'
 committed,_=generation(p,service,server=code);before=hashes(committed);start=time.monotonic()
 with pytest.raises(NativeDataError,match='RUNTIME_HEALTH_FAILED'):service.open(committed,enabled=('fixture',))
 assert time.monotonic()-start<5
 session=next(iter(service.sessions.values()));pid=int((session.directory/'work/runtimes/fixture/started.pid').read_text())
 assert RuntimeSessionService._birth(pid) is None and session.state=='stopped' and hashes(committed)==before
 assert (session.directory/'runtime-fixture.log').is_file()

def test_unknown_runtime_and_unbound_browser_data_are_not_started(setup):
 p,service,tmp=setup;committed,_=generation(p,service)
 with pytest.raises(NativeDataError,match='RUNTIME_NOT_IN_COMPOSITION'):service.open(committed,enabled=('foreign',))
 with pytest.raises(NativeDataError,match='RUNTIME_BROWSER_SPEC_MISMATCH'):service.open(committed,browsers=[])


def test_real_editor_opens_only_the_session_copy_and_keeps_one_launch(setup):
    import shutil
    import yaml
    from urllib.parse import parse_qs, urlsplit
    if not shutil.which('code-server'):
        pytest.skip('code-server is not installed')
    p,service,tmp=setup
    service.start_timeout=30
    manifest_path=Path(__file__).parents[2]/'app/builtin_artifacts/runtimes/code-server/manifest.yaml'
    manifest=yaml.safe_load(manifest_path.read_bytes())
    payload=b'print(42)'
    path='runtimes/code-server/sample project/lesson.py'
    runtime=dict(id=manifest['id'],start=manifest['start'],healthUrl=manifest['health-url'],
                 resources=[dict(path=path,runtimePath='sample project/lesson.py',sha256=sha(payload))])
    editor=dict(sourceUuid=IDENTITY.publication_uuid,source='code-server',project='sample project',port=9999)
    preview=dict(sourceUuid=IDENTITY.graph_uuid,source='preview',port=8080)
    digest=service.specs.put(dict(schemaVersion=1,compositionFingerprint=FP,runtimes=[runtime],browsers=[editor,preview]))
    with p.stage(begin(p,enabled=('presentation',),requested=('presentation',))) as stage:
        output=fill(stage)
        target=output['targets']['presentation']
        target['dependencies'].append(stage.write('presentation/'+path,payload))
        target['inputs'].append({'kind':'composition','identity':'native-runtime-spec','sha256':digest})
        committed=stage.commit(output)
    before=hashes(committed)
    disabled=service.open(committed)
    assert not disabled.launches and not disabled.browsers[IDENTITY.publication_uuid]['url']
    service.stop(disabled.id)
    from app.application.presentation_services import Opening
    from app.presentation.service_catalog import opening_options
    config={'presentation-frontend':{'artifact-enabled-runtimes':['code-server']}}
    session=service.open(committed,enabled=Opening(('code-server',),**opening_options(config,IDENTITY)))
    launch,=session.launches.values()
    try:
        config=service.config(session.id,**params(session))
        url=config['browsers'][IDENTITY.publication_uuid]['url']
        assert url.startswith(launch.base_url.rstrip('/')+'/?')
        assert config['browsers'][IDENTITY.graph_uuid]['url']=='http://127.0.0.1:8080'
        folder=Path(parse_qs(urlsplit(url).query)['folder'][0])
        assert folder==session.directory/'work/runtimes/code-server/sample project'
        assert (folder/'lesson.py').read_bytes()==payload
        with urlopen(url,timeout=10) as response:
            assert response.status==200
        assert service.config(session.id,**params(session))['browsers']==config['browsers']
        assert session.launches['code-server'] is launch
        (folder.parent/'escape').symlink_to(tmp)
        for project in ['escape','../','/tmp','absent']:
            with pytest.raises(NativeDataError,match='BROWSER_PROJECT_INVALID'):
                service._browser_config(session,[dict(editor,project=project)])
    finally:
        service.stop(session.id)
    assert launch.process.poll() is not None
    assert hashes(committed)==before
