"""Opt-in real Docker tests only inspect local images and never pull."""
import json
import os
from types import SimpleNamespace
import pytest
from app.presentation import service_providers as provider


def test_missing_cli_and_daemon(monkeypatch):
    monkeypatch.setattr(provider.shutil,'which',lambda name:None)
    with pytest.raises(ValueError,match='CLI missing'):
        provider.local_engine()
    monkeypatch.setattr(provider.shutil,'which',lambda name:name)
    def unavailable(*args,**kwargs):
        raise OSError()
    monkeypatch.setattr(provider.subprocess,'run',unavailable)
    with pytest.raises(ValueError,match='engine access'):
        provider.local_engine()


@pytest.mark.parametrize('context,host,version',[
    ('ssh://remote','','29'),('unix:///var/run/docker.sock','tcp://other:1234','29'),
    ('unix:///var/run/docker.sock','','27')])
def test_unsupported_engine(monkeypatch,context,host,version):
    monkeypatch.setenv('DOCKER_HOST',host)
    monkeypatch.setattr(provider,'docker',lambda *args:{'context':context,'version':version}[args[0]])
    with pytest.raises(ValueError,match='Docker'):
        provider.local_engine()


def profile():
    return dict(provider='docker',docker={'image':'lab:1','identity':'sha256:local','container-port':8080,
        'args':['--bind-addr','{host}:{port}','--auth','none','{project_dir}']})


def test_container_intent_identity_and_cleanup(monkeypatch,tmp_path):
    calls=[]
    session=SimpleNamespace(directory=tmp_path,id='test')
    def docker(*args,**kwargs):
        calls.append(args)
        if args[:2]==('image','inspect'):return 'sha256:local'
        if args[0]=='create':return 'myid'
        if args[0]=='port':return '127.0.0.1:4567'
        if args[1]=='ls':return 'myid '+item.record['name']+'\nother other-name'
        if args[1]=='inspect':
            labels={'lecturer.owner':owner}
            return json.dumps([dict(Config=dict(Labels=labels),Labels=labels,Image='sha256:local')])
        return ''
    monkeypatch.setattr(provider,'docker',docker)
    monkeypatch.setattr(provider,'local_engine',lambda:'same')
    bad=profile()
    bad['docker']['identity']='other'
    with pytest.raises(ValueError,match='Review'):
        provider.Container.start(session,'lab',bad,tmp_path)
    assert 'Image changed' in provider.inspect_service({},bad,tmp_path)
    assert all(c[:2]==('image','inspect') for c in calls)
    item=provider.Container.start(session,'lab',profile(),tmp_path)
    assert item.port==4567
    command=next(c for c in calls if c[0]=='create')
    assert '--pull=never' in command and '127.0.0.1::8080' in command
    assert command.count('--mount')==1 and f'type=bind,src={tmp_path},dst=/workspace' in command
    assert command[-6:]==('sha256:local','--bind-addr','0.0.0.0:8080','--auth','none','/workspace')
    assert not {'--privileged','host','pull'}.intersection(v for c in calls for v in c)
    item=provider.Container(item.path,json.loads(item.path.read_text()))
    owner='someone else'
    with pytest.raises(ValueError,match='Ownership'):
        item.release()
    assert item.path.exists() and not any('rm' in c for c in calls)
    owner=item.record['label']
    item.release()
    assert [c for c in calls if 'rm' in c]==[('container','rm','-f','myid'),('network','rm','myid')]
    assert not item.path.exists()


@pytest.mark.skipif(os.getenv('LECTURER_TEST_DOCKER_ENGINE')!='1',reason='Needs local Docker access')
def test_real_engine_inspect_missing_image():
    assert provider.local_engine()
    with pytest.raises(ValueError,match='Image missing'):
        provider.docker_image('lecturer-qualification-missing:never-pull')


@pytest.mark.skipif(not os.getenv('LECTURER_TEST_DOCKER_IMAGE'),reason='Needs preloaded code-server image and local Vite')
def test_real_container_and_local_preview(setup):
    from app.application.presentation_services import Opening
    from app.presentation.service_catalog import catalog,reviewed
    from test_service_providers import pair_generation,hashes,IDENTITY
    from urllib.request import urlopen
    p,service,tmp=setup
    committed=pair_generation(p,service,tmp)
    before=hashes(committed)
    editor=profile()
    editor['timeout']=40
    editor['docker']['image']=os.environ['LECTURER_TEST_DOCKER_IMAGE']
    entries=catalog({})
    profiles={key:reviewed(r,editor if key=='code-server' else {}) for key,r in entries.items()}
    s=service.open(committed,enabled=Opening(('code-server','vite'),profiles))
    try:
        container=s.launches['code-server'].container
        assert '%2Fworkspace' in s.browsers[IDENTITY.publication_uuid]['url']
        assert s.launches['code-server'].base_url.startswith('http://127.0.0.1:')
        provider.docker('exec',container.record['id'],'sh','-c','echo changed > /workspace/index.html')
        assert b'changed' in urlopen(s.launches['vite'].base_url,timeout=4).read()
        assert hashes(committed)==before
        s.expires_at=0
        service.expire()
        assert s.state=='stopped' and not container.path.exists()
    finally:
        service.stop(s.id)


from test_runtime_sessions import setup


def test_incomplete_release_remains_visible_after_stop(setup):
    from app.presentation.native_preview import NativePreviewService
    from app.presentation.sessions import RuntimeLaunch
    from test_runtime_sessions import generation, IDENTITY
    p,service,tmp=setup
    committed,_=generation(p,service)
    s=service.open(committed)
    preview=NativePreviewService(p,sessions=service,state_root=tmp/'control')
    def unavailable():
        raise ValueError('Docker engine changed')
    container=SimpleNamespace(release=unavailable)
    s.launches['lab']=RuntimeLaunch('lab',None,8888,'http://127.0.0.1:8888',container=container)
    service.stop(s.id)
    data=preview.control_services(IDENTITY,{})
    assert not data['sessions']
    assert 'lab' in data['failure'] and 'cleanup' in data['failure'].lower()


def test_unresolved_journal_reports_cleanup_on_recovery(setup,monkeypatch):
    from app.presentation.sessions import RuntimeSessionService
    from test_runtime_sessions import generation, IDENTITY
    p,service,_=setup
    committed,_=generation(p,service)
    session=service.open(committed)
    service.stop(session.id)
    path=session.directory/'session.json'
    record=json.loads(path.read_text())
    record['controller']['birth']='previous process'
    path.write_text(json.dumps(record))
    journal=session.directory/'container-lab.json'
    journal.write_text('{}')
    def unavailable(self):
        raise ValueError('Docker engine changed')
    monkeypatch.setattr(provider.Container,'release',unavailable)
    recovered=RuntimeSessionService(service.root,p)
    try:
        assert journal.exists()
        assert any('lab' in note and session.id[:8] in note for note in recovered.pending_cleanup(IDENTITY))
    finally:
        recovered.close()
