import json,threading,time,re
from threading import Thread
from urllib.request import build_opener,ProxyHandler,HTTPCookieProcessor,Request
from urllib.error import HTTPError
from http.cookiejar import CookieJar
from uuid import uuid4
import pytest
from app.presentation.native_preview import NativePreviewService,compact_identity
from app.logseq.native import PublicationIdentity
from app.presentation.server_registry import ensure_detached_server,open_publication,stop_registered_server,_birth
from app.artifacts.publisher import writable_tree_remove,graph_key
from app.logseq.native import NativeDataError
from test_generation_publisher import publisher,begin,fill,commit,IDENTITY,FP

@pytest.fixture
def preview(tmp_path):
    p=publisher(tmp_path);old=commit(p);service=NativePreviewService(p,state_root=tmp_path/'state').start()
    try:yield p,service,old
    finally:service.close();writable_tree_remove(tmp_path/'artifacts')

def opener():return build_opener(ProxyHandler({}),HTTPCookieProcessor(CookieJar()))

def test_manifest_routes_history_auth_range_and_no_html_mutation(preview):
    p,service,old=preview;http=opener();original=(old.directory/'presentation/index.html').read_bytes();url=service.open_publication(IDENTITY)
    with http.open(url) as response:assert b'<iframe' in response.read()
    api=service.url+'/api/publication/'+old.manifest['graphKey']+'/'+IDENTITY.publication_uuid+'?client='+str(uuid4())
    with http.open(api) as response:data=json.load(response)
    assert data['available'] and data['freshness']=='fresh'
    with http.open(service.url+data['url']) as response:assert response.read()==original
    with http.open(Request(service.url+data['url'],headers={'Range':'bytes=0-5'})) as response:assert response.status==206 and response.read()==original[:6]
    for path in ('/index.html','/current.json',data['url']+'/../../manifest.json',data['url'].replace('presentation/index.html','manifest.json')):
        with pytest.raises(HTTPError):http.open(service.url+path)
    with pytest.raises(HTTPError) as error:http.open(Request(service.url+'/control/stop',data=b'{}'))
    assert error.value.code==403
    with p.stage(begin(p)) as stage:new=stage.commit(fill(stage,html=b'<html>B</html>'))
    assert p.generation(IDENTITY,old.manifest['generationId']).directory==old.directory
    with http.open(service.url+data['url']) as response:assert response.read()==original
    assert (old.directory/'presentation/index.html').read_bytes()==original
    pinned=service.open_pinned(IDENTITY,old.manifest['generationId']);assert '/pin/' in pinned
    assert service.leases.active()[0]['generationId']==old.manifest['generationId']


def test_only_the_redeemed_live_opening_can_be_reused(preview):
    _, server, _ = preview
    http = opener()
    grant, delivery = server.prepare_opening(IDENTITY)
    http.open(server.issue_opening(IDENTITY, grant)).close()
    assert server.opening_active(IDENTITY, grant, delivery)
    replacement, _ = server.prepare_opening(IDENTITY)
    assert grant == replacement and grant is not replacement
    assert not server.opening_active(IDENTITY, replacement, delivery)
    http.open(server.issue_opening(IDENTITY, replacement)).close()
    assert not server.opening_active(IDENTITY, grant, delivery)
    assert server.opening_active(IDENTITY, replacement, delivery)


def test_compact_live_url_serves_leased_shell_and_retains_legacy_routes(preview):
    p,service,old=preview;http=opener()
    url=service.open_publication(IDENTITY)
    assert '/preview/' in url and '/p/' not in url
    with http.open(url) as response:
        assert response.status==200
        body=response.read()
    match=re.search(rb'const context=(\{.*?\}),client=',body,re.S)
    assert match is not None
    context=json.loads(match.group(1))
    initial=context['initial']
    assert initial['available'] and initial['freshness']=='fresh'
    assert initial['url'].startswith('/r/') and 'presentation/index.html?g=' in initial['url']
    assert context['clientId'] and context['graphKey']==old.manifest['graphKey']
    assert any(lease['generationId']==old.manifest['generationId'] for lease in service.leases.active())
    # Legacy long live route keeps serving the shell without a ticket.
    legacy=service.url+'/p/'+old.manifest['graphKey']+'/'+IDENTITY.publication_uuid+'/?open=missing'
    with http.open(legacy) as response:
        assert response.status==200 and b'<iframe' in response.read()
    # Pinned links keep their /pin route and their own resource address.
    second=commit(p)
    pinned=service.open_pinned(IDENTITY,old.manifest['generationId'])
    assert '/pin/' in pinned
    with http.open(pinned) as response:
        pinned_body=response.read()
    pinned_context=json.loads(re.search(rb'const context=(\{.*?\}),client=',pinned_body,re.S).group(1))
    assert pinned_context['generationId']==old.manifest['generationId']
    assert pinned_context['initial']['url'].startswith('/r/')
    assert pinned_context['initial']['url']!=json.loads(re.search(rb'const context=(\{.*?\}),client=',http.open(service.open_publication(IDENTITY)).read(),re.S).group(1))['initial']['url']
    # Malformed or unknown compact identities are rejected without shell delivery.
    with pytest.raises(HTTPError) as malformed:http.open(service.url+'/preview/short-token/')
    assert malformed.value.code in (404,409)
    unknown=service.url+'/preview/'+compact_identity(PublicationIdentity(str(uuid4()),str(uuid4())))+'/'
    with pytest.raises(HTTPError) as missing:http.open(unknown)
    assert missing.value.code==404


def test_shell_opens_isolated_from_damaged_unrelated_publication(preview,tmp_path):
    p,service,old=preview;http=opener()
    other_key=graph_key(str(uuid4()));other_pub=tmp_path/'artifacts'/other_key/str(uuid4())
    other_pub.mkdir(parents=True);(other_pub/'current.json').write_bytes(b'{corrupted')
    url=service.open_publication(IDENTITY)
    with http.open(url) as response:
        body=response.read()
    context=json.loads(re.search(rb'const context=(\{.*?\}),client=',body,re.S).group(1))
    assert context['initial']['available']
    with pytest.raises(HTTPError) as error:
        http.open(service.url+'/api/publication/'+other_key+'/'+other_pub.name+'?client='+str(uuid4()))
    assert error.value.code in (404,409)


def test_shell_reports_unavailable_presentation(preview,tmp_path):
    p,service,old=preview;http=opener()
    with p.stage(begin(p,requested=('document',))) as stage:stage.commit(fill(stage))
    shell=service.url+'/preview/'+compact_identity(IDENTITY)+'/'
    with http.open(shell) as response:
        context=json.loads(re.search(rb'const context=(\{.*?\}),client=',response.read(),re.S).group(1))
    assert context['initial'] is not None and not context['initial']['available']
    with pytest.raises(NativeDataError):service.open_publication(IDENTITY)


def _commit_with_css(p,css):
    from test_generation_publisher import begin as _b,FP
    with p.stage(begin(p,requested=('presentation',))) as stage:
        entrypoint='presentation/index.html'
        dependencies=[stage.write(entrypoint,b'<html>Complete HTML</html>'),stage.write('presentation/style.css',css)]
        targets={'presentation':stage.built_target('presentation',entrypoint,dependencies,[{'kind':'node','identity':IDENTITY.key,'sha256':FP}],FP),
                 'document':{'status':'not-generated','provenance':'none'}}
        return stage.commit(stage.manifest(display_title='Title',desired_fingerprints={'presentation':FP,'document':FP},targets=targets))


def test_resource_route_integrity_cache_headers_ranges_and_changed_urls(preview):
    p,service,old=preview;http=opener()
    url=service.open_publication(IDENTITY)
    with http.open(url) as response:
        context=json.loads(re.search(rb'const context=(\{.*?\}),client=',response.read(),re.S).group(1))
    base=service.url+context['initial']['url'][:context['initial']['url'].rfind('/')+1]
    entry=service.url+context['initial']['url']
    with http.open(entry) as response:
        assert response.headers['Cache-Control']=='no-store'
        assert response.headers['ETag']
        original=response.read()
    name=context['initial']['url'].split('/')[-1].split('?')[0]
    with http.open(Request(base+name,headers={'Range':'bytes=0-5'})) as response:
        assert response.status==206 and response.read()==original[:6]
        assert response.headers['Cache-Control']=='no-store'
    # Undeclared paths are rejected; only declared resource paths resolve.
    with pytest.raises(HTTPError) as missing:http.open(base+'manifest.json')
    assert missing.value.code==404
    # Concurrent asset requests coalesce manifest validation: one parse, cached reuse.
    from concurrent.futures import ThreadPoolExecutor
    from unittest.mock import patch

    def request_entry(_):
        with http.open(entry) as response:
            return response.read()

    service._invalidate(IDENTITY, old.manifest['generationId'])
    with patch.object(p, 'generation', wraps=p.generation) as parse:
        with ThreadPoolExecutor(max_workers=8) as pool:
            assert list(pool.map(request_entry, range(8))) == [original] * 8
        parse.assert_called_once()
    # A text-only edit that changes the entrypoint keeps the resource set URL stable.
    with p.stage(begin(p)) as stage:new=stage.commit(fill(stage,html=b'<html>Edited</html>'))
    with http.open(service.url+'/api/publication/'+new.manifest['graphKey']+'/'+IDENTITY.publication_uuid+'?client='+str(uuid4())) as response:
        edited=json.load(response)
    assert edited['url'].split('?')[0]==context['initial']['url'].split('?')[0]
    assert edited['url']!=context['initial']['url']
    # A changed resource at the same relative path gets a different resource URL.
    with p.stage(begin(p)) as stage:changed=_commit_with_css(p,b'body{}')
    with http.open(service.url+'/api/publication/'+changed.manifest['graphKey']+'/'+IDENTITY.publication_uuid+'?client='+str(uuid4())) as response:
        changed_data=json.load(response)
    assert changed_data['url'].split('/')[3]!=context['initial']['url'].split('/')[3]
    with http.open(service.url+changed_data['url']) as response:
        assert response.read()==b'<html>Complete HTML</html>'
    # The pinned previous generation keeps its own original resource address.
    pinned=service.open_pinned(IDENTITY,old.manifest['generationId'])
    with http.open(pinned) as response:
        pinned_context=json.loads(re.search(rb'const context=(\{.*?\}),client=',response.read(),re.S).group(1))
    assert pinned_context['initial']['url']==context['initial']['url']


def test_history_resource_limit_and_pin_recovery_after_missed_updates(preview):
    publisher, service, _ = preview
    service.resource_capacity = 2
    http = opener()

    def stylesheet(shell):
        with http.open(shell) as response:
            context = json.loads(re.search(rb'const context=(\{.*?\}),client=', response.read(), re.S).group(1))
        return service.url + context['initial']['url'].rsplit('/', 1)[0] + '/style.css'

    first = _commit_with_css(publisher, b'body{color:red}')
    pinned = service.open_pinned(IDENTITY, first.manifest['generationId'])
    old_url = stylesheet(pinned)
    for color in (b'blue', b'green'):
        css = b'body{color:' + color + b'}'
        _commit_with_css(publisher, css)
        current_url = stylesheet(service.open_publication(IDENTITY))
        assert current_url != old_url
        with http.open(current_url) as response:
            assert response.headers['Cache-Control'] == 'private, max-age=86400'
            assert response.read() == css

    with pytest.raises(HTTPError) as evicted:
        http.open(old_url)
    assert evicted.value.code == 404
    assert stylesheet(pinned) == old_url
    with http.open(old_url) as response:
        assert response.read() == b'body{color:red}'


@pytest.mark.parametrize('damage', ['corrupt', 'remove'])
def test_cached_history_rechecks_manifest_before_serving(preview, damage):
    publisher, service, first = preview
    http = opener()
    with http.open(service.open_pinned(IDENTITY, first.manifest['generationId'])) as response:
        context = json.loads(re.search(rb'const context=(\{.*?\}),client=', response.read(), re.S).group(1))
    entry = service.url + context['initial']['url']
    with http.open(entry) as response:
        assert response.read() == b'<html>Complete HTML</html>'
    commit(publisher)
    manifest = first.directory / 'manifest.json'
    if damage == 'corrupt':
        manifest.chmod(0o600)
        manifest.write_bytes(b'!' + manifest.read_bytes()[1:])
        manifest.chmod(0o444)
    else:
        first.directory.chmod(0o755)
        manifest.unlink()
        first.directory.chmod(0o555)
    with pytest.raises(HTTPError) as invalid:
        http.open(entry)
    assert invalid.value.code in (404, 409)


def test_resource_route_rejects_missing_or_mutated_files(preview):
    import os
    p,service,old=preview;http=opener()
    with http.open(service.open_publication(IDENTITY)) as response:
        context=json.loads(re.search(rb'const context=(\{.*?\}),client=',response.read(),re.S).group(1))
    entry=service.url+context['initial']['url']
    with http.open(entry) as response:entry_body=response.read()
    dependency_path=old.directory/context['initial']['url'].split('?')[0].split('/',4)[4]
    mode=dependency_path.stat().st_mode
    os.chmod(dependency_path,mode|0o200)
    dependency_path.write_bytes(dependency_path.read_bytes()+b'x')
    with pytest.raises(HTTPError) as error:http.open(entry)
    assert error.value.code==409
    dependency_path.write_bytes(entry_body)  # restore exact bytes
    os.chmod(dependency_path,mode)
    with http.open(entry) as response:assert response.read()==entry_body


def test_unpublished_finalized_generation_has_no_history_route(preview):
    p,service,old=preview
    p.fault_hook=lambda point:(_ for _ in ()).throw(RuntimeError('crash')) if point=='after-finalize' else None
    with pytest.raises(RuntimeError):
        with p.stage(begin(p)) as stage:
            unpublished=stage.generation_id;stage.commit(fill(stage))
    assert p.generation(IDENTITY,unpublished) is None
    assert p.current(IDENTITY).directory==old.directory


def test_detached_server_survives_caller_and_registry_is_root_scoped(tmp_path):
    p=publisher(tmp_path);generation=commit(p)
    server=ensure_detached_server(p.root,{})
    try:
        assert _birth(server['pid'])==server['birth']
        again=ensure_detached_server(p.root,{})
        assert server['serverId']==again['serverId']
        url=open_publication(server,IDENTITY)
        with opener().open(url) as response:assert response.status==200
        path=p.root.parent/'.lecturer-preview';assert not path.is_relative_to(generation.directory)
        assert 'controlToken' not in json.loads(build_opener(ProxyHandler({})).open(server['url']+'/health').read())
    finally:
        stop_registered_server(p.root)
        deadline=time.monotonic()+5
        while time.monotonic()<deadline and _birth(server['pid'])==server['birth']:time.sleep(.05)
        writable_tree_remove(p.root)


def test_commit_wakeup_advances_events_before_periodic_tick(preview):
    import urllib.request
    p,service,old=preview
    opener_ = opener()
    with opener_.open(service.open_publication(IDENTITY)) as response:
        context=json.loads(re.search(rb'const context=(\{.*?\}),client=',response.read(),re.S).group(1))
    stream_url=service.url+'/events/'+old.manifest['graphKey']+'/'+IDENTITY.publication_uuid
    lines=[]
    def reader():
        try:
            with opener_.open(stream_url,timeout=10) as stream:
                for raw in stream:
                    lines.append(raw.strip());break
        except Exception:pass
    from threading import Thread
    thread=Thread(target=reader,daemon=True);thread.start()
    wait=lambda:thread.join(timeout=5)
    # Wake exactly like the composition does after a successful commit.
    service.commit_wake.wait(.3);service.commit_wake.clear()
    with p.stage(begin(p)) as stage:new=stage.commit(fill(stage,html=b'<html>B</html>'))
    service.notify_commit(IDENTITY,new.pointer['revision'])
    wait()
    assert lines and b'"revision"' in lines[0],lines


def test_preview_resolves_readable_generation_and_legacy_pin(preview):
    p, service, old = preview
    old_url = service.open_pinned(IDENTITY, old.manifest['generationId'])
    live_url = service.open_publication(IDENTITY)
    placement = (None, ((str(uuid4()), 'Lectures'),), 'Graph theory')
    with p.stage(begin(p, placement=placement)) as stage:
        new = stage.commit(fill(stage, html=b'<html>New</html>'))
    assert new.directory.relative_to(p.root).as_posix() == 'lectures/graph-theory/generations/generation-1'
    http = opener()
    for url, expected in ((old_url, b'<html>Complete HTML</html>'), (live_url, b'<html>New</html>')):
        with http.open(url) as response:
            context = json.loads(re.search(rb'const context=(\{.*?\}),client=', response.read(), re.S).group(1))
        with http.open(service.url + context['initial']['url']) as response:
            assert response.read() == expected


def test_direct_http_updates_verified_resources_runtime_and_retained_pins(tmp_path, monkeypatch):
    from app.artifacts.current_build import CurrentBuildWriter
    from app.artifacts.direct import DirectPublisher
    from app.artifacts.publisher import GenerationPublisher
    from app.presentation.sessions import RuntimeSessionService

    root = tmp_path / 'artifacts'
    p = GenerationPublisher(root, session_validator=lambda *_: True, build_writer=CurrentBuildWriter(tmp_path, root))
    sessions = RuntimeSessionService(tmp_path / 'session-storage', p)
    service = NativePreviewService(p, sessions=sessions, state_root=tmp_path / 'preview').start()
    http = opener()

    def direct(image, title):
        with DirectPublisher(p, lambda: None).stage(begin(p, enabled=('presentation',), requested=('presentation',))) as stage:
            deps = [stage.write('presentation/index.html', ('<html>' + title + '</html>').encode()),
                    stage.write('presentation/assets/image.png', image),
                    stage.write('presentation/assets/model.bin', b'model for a later Slide'),
                    stage.write('presentation/assets/theme.css', b'body{}')]
            target = stage.built_target('presentation', deps[0]['path'], deps,
                                        [{'kind': 'node', 'identity': IDENTITY.key, 'sha256': FP}], FP)
            return stage.commit(stage.manifest(display_title=title, desired_fingerprints={'presentation': FP, 'document': FP},
                                               targets={'presentation': target, 'document': {'status': 'disabled', 'provenance': 'none'}}))

    try:
        archived = commit(p)
        first = direct(b'first image', 'First')
        assert p.generation(IDENTITY, first.manifest['generationId']) is None
        with pytest.raises(NativeDataError, match='PRESENTATION_UNAVAILABLE'):
            service.open_pinned(IDENTITY, first.manifest['generationId'])
        open_resource = service._open_resource
        opened = []

        def watch_resource(generation, dependency):
            opened.append(dependency['path'])
            return open_resource(generation, dependency)

        monkeypatch.setattr(service, '_open_resource', watch_resource)
        with http.open(service.open_publication(IDENTITY)) as response:
            context = json.loads(re.search(rb'const context=(\{.*?\}),client=', response.read(), re.S).group(1))
        assert opened == ['presentation/index.html']
        old_url = service.url + context['initial']['url']
        old_base = old_url.rsplit('/', 1)[0]
        with http.open(old_base + '/assets/image.png') as response:
            assert response.read() == b'first image'
        image_path = first.directory / 'presentation/assets/image.png'
        image_path.write_bytes(b'damaged image')
        with http.open(service.open_publication(IDENTITY)) as response:
            assert b'/direct/' in response.read()
        with http.open(old_url) as response:
            assert b'First' in response.read()
        with pytest.raises(HTTPError) as response:
            http.open(old_base + '/assets/image.png')
        assert response.value.code == 409
        image_path.write_bytes(b'first image')
        runtime = service.url + '/api/session/' + graph_key(IDENTITY.graph_uuid) + '/' + IDENTITY.publication_uuid + '/'
        token = first.manifest['targets']['presentation']['builtGeneration']
        with http.open(runtime + token) as response:
            assert json.load(response)['generationId'] == token

        second = direct(b'updated image', 'Second')
        for earlier in (old_url, old_base + '/assets/image.png'):
            with pytest.raises(HTTPError) as response:
                http.open(earlier)
            assert response.value.code == 404
        with http.open(old_base + '/assets/theme.css') as response:
            assert response.read() == b'body{}'
        with pytest.raises(HTTPError):
            http.open(runtime + token)
        with http.open(service.url + '/api/publication/' + graph_key(IDENTITY.graph_uuid) + '/' +
                       IDENTITY.publication_uuid + '?client=' + context['clientId']) as response:
            data = json.load(response)
        assert data['revision'] == second.pointer['revision']
        with http.open((service.url + data['url']).rsplit('/', 1)[0] + '/assets/image.png') as response:
            assert response.read() == b'updated image'
        with http.open(service.open_pinned(IDENTITY, archived.manifest['generationId'])) as response:
            assert b'/r/' in response.read()

        output = p.build_writer.root.parent
        server = ensure_detached_server(root, {}, output_directory=output)
        try:
            with opener().open(open_publication(server, IDENTITY)) as response:
                assert b'/direct/' in response.read()
        finally:
            stop_registered_server(root, output_directory=output)
    finally:
        service.close()
        writable_tree_remove(root)


def test_shell_reports_reduced_slide_content_below_problem_messages():
    from app.presentation.native_preview import SHELL
    assert 'FIT_NOTICE_BELOW=0.95' in SHELL
    assert "'Slide content reduced to '" in SHELL
    # Problem messages render first; the fitting notice is only the fallback.
    assert 'problem??fitNotice' in SHELL


def test_opening_a_second_output_keeps_first_server_cookie(preview, tmp_path):
    publisher, first, _ = preview
    second = NativePreviewService(publisher, state_root=tmp_path / 'other-state').start()
    try:
        http = opener()
        for server in (first, second):
            with http.open(server.open_publication(IDENTITY)) as response:
                shell = json.loads(re.search(rb'const context=(\{.*?\}),client=', response.read(), re.S)[1])
                if server is first:
                    resource = first.url + shell['initial']['url']
        with http.open(resource) as response:
            assert response.status == 200
    finally:
        second.close()
