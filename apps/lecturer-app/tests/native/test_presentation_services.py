import pytest
from app.logseq.native import NativeDataError
from app.presentation.native_preview import NativePreviewService
from test_runtime_sessions import setup, generation, IDENTITY


def test_unrelated_permission_does_not_break_next_lecture(setup):
    publisher, service, tmp = setup
    committed, _ = generation(publisher, service)
    preview = NativePreviewService(publisher, sessions=service, state_root=tmp/'state')
    from app.application.presentation_services import Opening
    preview.clients['browser'] = {'authorizations': {(IDENTITY.key,committed.manifest['generationId'],None): Opening(('code-server',),{})}}
    data = preview._runtime(IDENTITY, committed.manifest['generationId'], 'browser')
    assert data['runtimes'] == {}
    with pytest.raises(NativeDataError, match='RUNTIME_NOT_IN_COMPOSITION'):
        service.open(committed, enabled=('code-server',))


def test_order_selection_and_reference_validation():
    from app.application.presentation_services import validate_references, ordered, Opening
    editor=dict(id='code-server',web=True)
    view=dict(id='vite',web=True,service={'requires':['code-server'],'project-from':'code-server'})
    runtimes=[view,editor]
    panes=[dict(sourceUuid='v',source='service',service='vite'),dict(sourceUuid='e',source='code-server',project='demo')]
    validate_references(runtimes,panes,'lecture')
    assert ordered(runtimes)==[editor,view]
    allowed=('code-server','vite','outside')
    assert Opening(allowed,{}).effective(runtimes)==['code-server','vite']
    assert Opening(allowed,{},()).effective(runtimes)==[]
    assert Opening(allowed,{},('vite',)).effective(runtimes)==[]
    with pytest.raises(NativeDataError,match='BROWSER_SERVICE_INVALID'):
        validate_references(runtimes,panes+[dict(source='code-server',project='other')],'lecture')
    with pytest.raises(ValueError,match='cyclic'):
        ordered([dict(editor,service={'requires':['vite']}),view])


def test_control_is_private_and_scoped_to_the_active_delivery(setup):
    import json
    from urllib.request import Request
    from urllib.error import HTTPError
    from app.presentation.server_registry import _request
    from app.presentation.service_catalog import control
    from test_preview import opener
    p,service,tmp=setup
    committed,_=generation(p,service)
    preview=NativePreviewService(p,sessions=service,state_root=tmp/'control').start()
    try:
        http=opener()
        pin=pin_query(http,preview.open_pinned(IDENTITY,committed.manifest['generationId'],enabled_runtimes=('fixture','other')))
        route=preview.url+'/api/session/'+committed.manifest['graphKey']+'/'+IDENTITY.publication_uuid+'/'+committed.manifest['generationId']
        route+=pin
        response=json.load(http.open(route))
        assert response['runtimes']['fixture']['healthy']
        request=dict(graphUuid=IDENTITY.graph_uuid,publicationUuid=IDENTITY.publication_uuid)
        with pytest.raises(HTTPError) as error:
            http.open(Request(preview.url+'/control/services',data=json.dumps(request).encode()))
        assert error.value.code==403
        def send(body):
            return _request(dict(url=preview.url,controlToken=preview.control_token),'/control/services',{**request,**body})
        sid=response['sessionId']
        item=send({})['sessions'][sid]
        body=dict(session=sid,delivery=item['delivery'],key='fixture',action='stop')
        with pytest.raises(HTTPError):
            send(dict(body,delivery='stale'))
        assert control(send,body)=={'done':True}
        assert json.load(http.open(route))['runtimes']=={}
        assert control(send,dict(body,action='start'))=={'done':True}
        assert json.load(http.open(route))['runtimes']['fixture']['healthy']
    finally:
        preview.close()


def test_pinned_grant_cannot_enable_another_generation(setup):
    import json
    from test_preview import opener
    p,service,tmp=setup
    first,_=generation(p,service)
    second,_=generation(p,service)
    preview=NativePreviewService(p,sessions=service,state_root=tmp/'control').start()
    try:
        http=opener()
        pin=pin_query(http,preview.open_pinned(IDENTITY,first.manifest['generationId'],enabled_runtimes=('fixture',)))
        route=preview.url+'/api/session/'+first.manifest['graphKey']+'/'+IDENTITY.publication_uuid+'/'
        assert not json.load(http.open(route+second.manifest['generationId']+pin))['runtimes']
        assert json.load(http.open(route+first.manifest['generationId']+pin))['runtimes']['fixture']['healthy']
    finally:
        preview.close()


def test_detached_session_uses_the_opening_selection_and_private_controls(setup):
    import json
    from app.presentation.server_registry import ensure_detached_server,open_publication,stop_registered_server
    from app.presentation.service_catalog import controllers,control,captured_services
    from app.presentation.sessions import RuntimeSessionService
    from test_preview import opener
    p,_,tmp=setup
    local=RuntimeSessionService(p.root.parent/'.lecturer-sessions',p)
    committed,_=generation(p,local)
    assert captured_services(p.root,None,IDENTITY)[0]['id']=='fixture'
    server=ensure_detached_server(p.root,{})
    try:
        for selected in ([],['fixture']):
            http=opener()
            url=open_publication(server,IDENTITY,enabled_runtimes=['fixture','unrelated'],selection=selected)
            http.open(url).close()
            route=server['url']+'/api/session/'+committed.manifest['graphKey']+'/'+IDENTITY.publication_uuid+'/'+committed.manifest['generationId']
            current=json.load(http.open(route))
            assert list(current['runtimes'])==selected
        (title,request),=controllers(None,p.root,None,IDENTITY)
        assert title=='Present'
        sid=current['sessionId']
        status=request({})['sessions'][sid]
        assert status['services']['fixture']['state']=='Ready'
        assert control(request,dict(session=sid,delivery=status['delivery'],key='fixture',action='stop'))=={'done':True}
        assert not json.load(http.open(route))['runtimes']
    finally:
        stop_registered_server(p.root)
        local.close()


def test_reopening_same_delivery_with_a_different_selection_applies_new_grant(setup):
    import json
    from test_preview import opener
    p,service,tmp=setup
    committed,_=generation(p,service)
    preview=NativePreviewService(p,sessions=service,state_root=tmp/'control').start()
    try:
        http=opener()
        route=preview.url+'/api/session/'+committed.manifest['graphKey']+'/'+IDENTITY.publication_uuid+'/'+committed.manifest['generationId']
        def connect(selected):
            http.open(preview.open_publication(IDENTITY,enabled_runtimes=('fixture',),selection=selected)).close()
            return json.load(http.open(route))
        first=connect(['fixture'])
        assert first['runtimes']['fixture']['healthy']
        assert connect(['fixture'])['sessionId']==first['sessionId']
        assert not connect([])['runtimes']
        assert service.sessions[first['sessionId']].state=='stopped'
        grant=preview._opening({'inputs':[]},['fixture'],{},None)
        assert not grant.effective([dict(id='fixture')])
    finally:
        preview.close()


def pin_query(http, url):
    import json, re
    from urllib.parse import urlsplit, parse_qs
    context = json.loads(re.search(rb'const context=(\{.*?\}),client=',http.open(url).read(),re.S)[1])
    return '?pin=' + parse_qs(urlsplit(context['initial']['url']).query)['pin'][0]


def test_live_and_pinned_same_generation_do_not_share_grants_or_work(setup):
    import json
    from urllib.request import Request
    from test_preview import opener
    from uuid import uuid4
    p,service,tmp=setup
    committed,_=generation(p,service)
    preview=NativePreviewService(p,sessions=service,state_root=tmp/'control').start()
    try:
        http=opener()
        gen=committed.manifest['generationId']
        scope=committed.manifest['graphKey']+'/'+IDENTITY.publication_uuid+'/'
        route=preview.url+'/api/session/'+scope+gen
        http.open(preview.open_publication(IDENTITY,enabled_runtimes=['fixture'])).close()
        live=json.load(http.open(route))
        pin=pin_query(http,preview.open_pinned(IDENTITY,gen,enabled_runtimes=['fixture'],selection=[]))
        pinned=json.load(http.open(route+pin))
        assert not pinned['runtimes'] and pinned['sessionId']!=live['sessionId']
        http.open(preview.url+'/api/publication/'+scope[:-1]+'?client='+str(uuid4())).close()
        for suffix,expected in [('',live),(pin,pinned)]:
            data=json.load(http.open(Request(route+'/renew'+suffix,method='POST')))
            assert data['sessionId']==expected['sessionId'] and data['runtimes']==expected['runtimes']
        # Older native-session.js clients identify their pin only via the
        # referring resource, even if a live grant exists for the same file.
        legacy=Request(route,headers={'Referer':preview.url+'/r/presentation/index.html'+pin})
        assert json.load(http.open(legacy))['sessionId']==pinned['sessionId']
        assert service.sessions[live['sessionId']].launches['fixture'].ready
    finally:
        preview.close()


def test_failed_start_requires_explicit_reopen(setup):
    from urllib.request import Request
    from urllib.error import HTTPError
    from test_preview import opener
    p,service,tmp=setup
    committed,_=generation(p,service,server=b'raise SystemExit(1)')
    preview=NativePreviewService(p,sessions=service,state_root=tmp/'control').start()
    try:
        http=opener()
        route=preview.url+'/api/session/'+committed.manifest['graphKey']+'/'+IDENTITY.publication_uuid+'/'+committed.manifest['generationId']
        for expected in [1,2]:
            grant, delivery = preview.prepare_opening(IDENTITY, enabled_runtimes=['fixture'])
            assert not preview.opening_received(IDENTITY, grant)
            http.open(preview.issue_opening(IDENTITY, grant)).close()
            assert preview.opening_active(IDENTITY, grant, delivery)
            for suffix in ('','/renew',''):
                with pytest.raises(HTTPError) as err:
                    http.open(Request(route+suffix,method='POST' if suffix else 'GET'))
                assert err.value.code==409
            assert not preview.opening_active(IDENTITY, grant, delivery)
            assert len(service.sessions)==expected
            assert 'RUNTIME_HEALTH_FAILED' in preview.control_services(IDENTITY,{})['failure']
    finally:
        preview.close()


def test_check_independent_service_despite_missing_or_cyclic_prerequisite():
    from app.application.presentation_services import check_services,Opening
    rows=[dict(id='vite',service={'requires':['code-server']}),dict(id='loop',service={'requires':['loop']}),dict(id='lab')]
    result=check_services(rows,Opening(('lab','vite','loop'),{}),lambda r,p:'Available')
    assert result['lab']=='Available' and 'code-server' in result['vite'] and 'loop' in result['loop']
