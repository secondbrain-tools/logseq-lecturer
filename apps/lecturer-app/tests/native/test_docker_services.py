"""Opt-in real Docker tests only inspect local images and never pull."""
import json
import os
from types import SimpleNamespace
import pytest
from app.presentation import service_providers as provider
from test_runtime_sessions import setup as _runtime_fixture

setup = _runtime_fixture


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
        if args[:2]==('image','inspect'):
            return 'sha256:local'
        if args[0]=='create':
            return 'myid'
        if args[0]=='port':
            return '127.0.0.1:4567'
        if args[1]=='ls':
            return 'myid '+item.record['name']+'\nother other-name'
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
    with pytest.raises(ValueError,match='Image changed'):
        provider.inspect_service({},bad,tmp_path)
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


@pytest.fixture
def docker_editor():
    from app.presentation.service_catalog import catalog, reviewed
    image = os.environ.get('LECTURER_TEST_DOCKER_IMAGE')
    if not image:
        pytest.skip('Needs a preloaded code-server image')
    editor = profile()
    editor['timeout'] = 40
    editor['docker']['image'] = image
    return reviewed(catalog({})['code-server'], editor)


def assert_released(container):
    label = 'label=lecturer.owner=' + container.record['label']
    assert not provider.docker('container', 'ls', '-aq', '--filter', label)
    assert not provider.docker('network', 'ls', '-q', '--filter', label)
    assert not container.path.exists()


def test_real_container_and_local_preview(setup, docker_editor):
    from pathlib import Path
    import subprocess
    from app.application.presentation_services import Opening
    from app.presentation.service_catalog import catalog, reviewed
    from test_service_providers import pair_generation, hashes, IDENTITY
    from urllib.request import urlopen

    p, service, tmp = setup
    committed = pair_generation(p, service, tmp)
    before = hashes(committed)
    profiles = {'code-server': docker_editor, 'vite': reviewed(catalog({})['vite'], {'timeout': 30})}
    s = service.open(committed, enabled=Opening(('code-server', 'vite'), profiles))
    try:
        editor, preview = s.launches['code-server'], s.launches['vite']
        container = editor.container
        url = s.browsers[IDENTITY.publication_uuid]['url']
        assert '%2Fworkspace' in url
        assert editor.base_url == f'http://127.0.0.1:{editor.port}' and editor.port != preview.port
        instance = json.loads(provider.docker('container', 'inspect', container.record['id']))[0]
        assert instance['Image'] == docker_editor['docker']['identity']
        assert instance['Config']['User'] == f'{os.getuid()}:{os.getgid()}'
        assert not instance['HostConfig']['Privileged']
        assert list(instance['NetworkSettings']['Networks']) == [container.record['name']]
        assert instance['NetworkSettings']['Ports']['8080/tcp'] == [
            {'HostIp': '127.0.0.1', 'HostPort': str(editor.port)}
        ]
        project = s.directory / 'work/runtimes/code-server/demo'
        mount, = instance['Mounts']
        assert mount['Type'] == 'bind' and mount['RW']
        assert mount['Source'] == str(project) and mount['Destination'] == '/workspace'
        if os.environ.get('LECTURER_TEST_LIVE_EDIT') == '1':
            subprocess.run(['node', Path(__file__).with_name('service-edit.mjs'), url, preview.base_url],
                           check=True, timeout=90)
            assert 'Edited live' in (project / 'index.html').read_text()
        provider.docker('exec', container.record['id'], 'sh', '-c', 'echo changed > /workspace/index.html')
        assert b'changed' in urlopen(preview.base_url, timeout=4).read()
        assert hashes(committed) == before
        s.expires_at = 0
        service.expire()
        assert s.state == 'stopped' and preview.process.poll() is not None
        assert_released(container)
    finally:
        service.stop(s.id)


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


@pytest.mark.parametrize('cancel_start', [False, True])
def test_real_docker_trial_releases_resources(docker_editor, monkeypatch, cancel_start):
    from threading import Event
    from app.presentation.service_catalog import catalog, trial

    cancel = Event()
    started = []
    start = provider.Container.start

    def observe_start(*args):
        container = start(*args)
        started.append(container)
        if cancel_start:
            cancel.set()
        return container

    monkeypatch.setattr(provider.Container, 'start', staticmethod(observe_start))
    runtimes = list(catalog({}).values())
    if cancel_start:
        with pytest.raises(ValueError, match='RUNTIME_SESSION_STOPPED'):
            trial(runtimes, 'code-server', {'code-server': docker_editor}, cancel)
    else:
        assert trial(runtimes, 'code-server', {'code-server': docker_editor}, cancel).startswith('Ready')
    container, = started
    assert_released(container)


def interrupted_editor(tmp, identity, editor, phase):
    """Run the actual controller in a child that exits without its cleanup handlers."""
    from app.application.presentation_services import Opening
    from app.presentation.sessions import RuntimeSessionService
    from app.artifacts.published import reader

    if phase == 'created':
        docker = provider.docker

        def interrupt_after_create(*args, **kwargs):
            result = docker(*args, **kwargs)
            if args[0] == 'create':
                os._exit(73)  # The journal still contains only the launch intent.
            return result

        provider.docker = interrupt_after_create
    p = reader(tmp / "artifacts")
    service = RuntimeSessionService(tmp / 'sessions', p)
    service.open(p.current(identity), enabled=Opening(('code-server',), {'code-server': editor}))
    os._exit(74)


@pytest.mark.parametrize('phase', ['created', 'active'])
def test_real_docker_recovery_preserves_unrelated_container(setup, docker_editor, phase):
    import multiprocessing
    from app.presentation.sessions import RuntimeSessionService
    from test_service_providers import pair_generation, hashes, IDENTITY

    p, service, tmp = setup
    committed = pair_generation(p, service, tmp)
    before = hashes(committed)
    # This separate test container has the same image but no Lecturer ownership.
    other = provider.docker('run', '--detach', '--rm', '--pull=never', '--network=none',
                            '--user', f'{os.getuid()}:{os.getgid()}', '--entrypoint', 'sleep',
                            docker_editor['docker']['identity'], '240', timeout=30)
    try:
        child = multiprocessing.get_context('spawn').Process(target=interrupted_editor,
                                                              args=(tmp, IDENTITY, docker_editor, phase))
        child.start()
        child.join(100)
        if child.is_alive():
            child.kill()
            child.join()
            pytest.fail('Docker test controller did not finish in time')
        assert child.exitcode == (73 if phase == 'created' else 74)
        journal, = service.root.rglob('container-code-server.json')
        record = json.loads(journal.read_text())
        assert ('id' in record) == (phase == 'active')
        container = provider.Container(journal, record)
        state = provider.docker('container', 'inspect', '--format', '{{.State.Status}}', record['name'])
        assert state == ('running' if phase == 'active' else 'created')
        recovered = RuntimeSessionService(service.root, p)
        try:
            assert not recovered.recovery_diagnostics
            assert_released(container)
            session = json.loads((journal.parent / 'session.json').read_text())
            assert session['recovered'] and session['state'] == 'stopped'
            assert provider.docker('container', 'inspect', '--format', '{{.State.Running}}', other) == 'true'
            assert hashes(committed) == before
        finally:
            recovered.close()
    finally:
        try:
            for journal in service.root.rglob('container-code-server.json'):
                provider.Container(journal, json.loads(journal.read_text())).release()
        finally:
            provider.docker('container', 'rm', '-f', other)
