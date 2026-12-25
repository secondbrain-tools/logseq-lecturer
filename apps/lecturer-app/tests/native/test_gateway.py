"""Native gateway tests run via unittest, outside the legacy pytest module stubs."""
import copy,json,threading,unittest
from pathlib import Path
from app.logseq.gateway import Endpoint,NativeGateway,GatewayError,GRAPH_QUERY
ROOT=Path(__file__).resolve().parents[2]
GRAPH='00000000-7994-40a3-92c4-5429f1103a6a'
OTHER='10000000-7994-40a3-92c4-5429f1103a6a'
class Host:
    def __init__(self):
        report=json.loads((ROOT/'tests/fixtures/logseq2/derived/M0-02-result.json').read_text())
        self.responses={k:v['body'] for k,v in report['http']['observations'].items() if isinstance(v,dict) and 'body' in v}
        self.graph=self.responses['nativeGraphIdentity'][0][0][':kv/value'];self.calls=[];self.db=True;self.hook=None;self.fail=None
    def __call__(self,endpoint,method,args):
        self.calls.append(method)
        if self.fail:raise GatewayError(self.fail)
        if method=='logseq.App.checkCurrentIsDbGraph':return self.db
        if method=='logseq.DB.datascriptQuery' and args==[GRAPH_QUERY]:return [[{':kv/value':self.graph}]]
        if self.hook:self.hook(method)
        return copy.deepcopy(self.responses.get(method))
class GatewayTests(unittest.TestCase):
    def setUp(self):self.host=Host();self.gateway=NativeGateway(Endpoint('http://127.0.0.1:1234/api','private-token'),transport=self.host)
    def assertCode(self,code,call):
        with self.assertRaisesRegex(GatewayError,code):call()
    def test_identity_timing_counts_concurrent_reads_without_extra_calls(self):
        from concurrent.futures import ThreadPoolExecutor
        from unittest.mock import patch

        session = self.gateway.connect()
        started, release = threading.Event(), threading.Event()

        def hold(method):
            started.set()
            self.assertTrue(release.wait(5))

        self.host.hook = hold
        with ThreadPoolExecutor(1) as pool:
            other = pool.submit(self.gateway._call, 'logseq.Editor.getPage', ['test'])
            try:
                self.assertTrue(started.wait(5))
                count = self.gateway.request_count
                clock = [0]
                def timed_host(endpoint, method, args):
                    clock[0] += 2 if method == 'logseq.App.checkCurrentIsDbGraph' else 5
                    return self.host(endpoint, method, args)

                with patch('app.logseq.gateway.monotonic', side_effect=lambda: clock[0]), \
                     patch.object(self.gateway, '_transport', timed_host):
                    with self.gateway.measure_identity() as timing:
                        self.gateway.assert_current(session)
                self.assertEqual(self.gateway.request_count, count + 2)
                self.assertEqual(timing, {'db': 2, 'uuid': 5, 'other': 1, 'own': 2, 'shared': 0})
            finally:
                release.set()
            other.result()
        with self.gateway.measure_identity() as isolated:
            self.gateway.assert_current(session)
        self.assertEqual(isolated['other'], 0)

    def test_live_check_does_not_wait_for_an_older_graph_response(self):
        from concurrent.futures import ThreadPoolExecutor

        for method in ('logseq.App.checkCurrentIsDbGraph', 'logseq.DB.datascriptQuery'):
            with self.subTest(method=method):
                self.host.graph = GRAPH
                session = self.gateway.connect()
                captured, release = threading.Event(), threading.Event()

                def delayed(endpoint, name, args):
                    value = self.host(endpoint, name, args)
                    if name == method and not captured.is_set():
                        captured.set()
                        self.assertTrue(release.wait(5))
                    return value

                self.gateway._transport = delayed
                with ThreadPoolExecutor(2) as pool:
                    older = pool.submit(self.gateway.assert_current, session)
                    try:
                        self.assertTrue(captured.wait(5))
                        self.host.graph = OTHER
                        current = pool.submit(self.gateway.assert_current, session)
                        self.assertCode('NATIVE_GRAPH_CHANGED', lambda: current.result(timeout=2))
                        self.assertFalse(older.done())
                    finally:
                        release.set()
                    # A delayed DB-type response still has its UUID read ahead.
                    expected = ('NATIVE_GRAPH_CHANGED' if method == 'logseq.App.checkCurrentIsDbGraph'
                                else 'NATIVE_SESSION_STALE')
                    self.assertCode(expected, older.result)
                self.gateway._transport = self.host

    def test_late_timeout_does_not_invalidate_reconnected_session(self):
        from concurrent.futures import ThreadPoolExecutor
        old = self.gateway.connect()
        started, release = threading.Event(), threading.Event()

        def delayed(endpoint, method, args):
            if method == 'logseq.DB.datascriptQuery' and not started.is_set():
                started.set()
                self.assertTrue(release.wait(5))
                raise GatewayError('NATIVE_TIMEOUT', method=method)
            return self.host(endpoint, method, args)

        self.gateway._transport = delayed
        with ThreadPoolExecutor(1) as pool:
            check = pool.submit(self.gateway.assert_current, old)
            try:
                self.assertTrue(started.wait(5))
                new = self.gateway.connect()
            finally:
                release.set()
            self.assertCode('NATIVE_TIMEOUT', check.result)
        self.assertIs(self.gateway.session, new)
        self.assertEqual(self.gateway.last_disconnect, 'reconnect requested')

    def test_periodic_connection_check_joins_live_notice_but_manual_check_stays_fresh(self):
        from concurrent.futures import ThreadPoolExecutor
        from types import SimpleNamespace
        from unittest.mock import patch
        from app.ui.ui_calls import UiCalls

        session = self.gateway.connect()
        started, waiting, release = threading.Event(), threading.Event(), threading.Event()
        method = 'logseq.DB.datascriptQuery'
        self.host.responses[method] = [[{':kv/value': session.graph_uuid}], [{'uuid': OTHER, 'id': 42}]]
        def hold(_):
            started.set()
            self.assertTrue(release.wait(5))
        self.host.hook = hold
        endpoint = self.gateway.endpoint
        config = SimpleNamespace(config={'logseq': {'url': endpoint.url, 'token': endpoint.token}})
        ui = SimpleNamespace(gateway=self.gateway, yaml_config=config)
        count = self.gateway.request_count
        with ThreadPoolExecutor(2) as pool:
            probe = pool.submit(self.gateway.confirm_blocks, [OTHER], session=session)
            try:
                self.assertTrue(started.wait(5))
                observation = self.gateway._last_observation
                result = observation.result
                def joined(*args, **kwargs):
                    waiting.set()
                    return result(*args, **kwargs)
                with patch.object(observation, 'result', side_effect=joined):
                    indicator = pool.submit(UiCalls.is_connected, ui, observation_interval=1)
                    self.assertTrue(waiting.wait(5))
                    self.assertFalse(indicator.done())
            finally:
                release.set()
            self.assertEqual(probe.result()[OTHER]['id'], 42)
            self.assertTrue(indicator.result())
        self.assertTrue(UiCalls.is_connected(ui, observation_interval=1))
        self.assertEqual(self.gateway.request_count, count + 1)
        self.assertTrue(UiCalls.is_connected(ui))
        self.assertEqual(self.gateway.request_count, count + 3)
        with patch('app.logseq.gateway.monotonic', return_value=observation.result() + 1):
            self.assertTrue(UiCalls.is_connected(ui, observation_interval=1))
        self.assertEqual(self.gateway.request_count, count + 5)
        fresh = self.gateway.connect()
        self.assertFalse(self.gateway.recently_observed(fresh, 1))

    def test_notice_query_checks_identity_epoch_and_cancellation(self):
        session = self.gateway.connect()
        def probe():
            return self.gateway.confirm_blocks([OTHER], session=session, cancel=stop)
        stop = threading.Event()
        method = 'logseq.DB.datascriptQuery'
        self.host.responses[method] = [[{':kv/value': session.graph_uuid}], [{'uuid': OTHER, 'id': 42}]]
        self.assertEqual(probe()[OTHER]['id'], 42)
        self.host.hook = lambda _: stop.set()
        self.assertCode('NATIVE_CANCELLED', probe)
        self.assertFalse(self.gateway.recently_observed(session, 1))
        stop.clear()
        self.host.hook = lambda _: self.gateway.invalidate()
        self.assertCode('NATIVE_SESSION_STALE', probe)
        self.host.hook = None
        session = self.gateway.connect()
        self.host.responses[method] = [[{':kv/value': OTHER}]]
        self.assertCode('NATIVE_GRAPH_CHANGED', probe)
        session = self.gateway.connect()
        self.host.responses[method] = []
        self.assertCode('NATIVE_GRAPH_IDENTITY_UNAVAILABLE', probe)

    def test_real_fixture_response_and_immutable_result(self):
        session=self.gateway.connect();result=self.gateway.read('logseq.Editor.getPage',[self.host.responses['logseq.Editor.getPage']['uuid']])
        self.assertEqual(session.graph_uuid,self.host.graph);self.assertEqual(result.value['uuid'],self.host.responses['logseq.Editor.getPage']['uuid'])
        with self.assertRaises(TypeError):result.value['title']='mutate'
    def test_logseq_db_2x_can_establish_a_session_and_read_a_page(self):
        info = self.host.responses['logseq.App.getAppInfo']
        page = self.host.responses['logseq.Editor.getPage']
        for version in ('2.0.0', '2.0.1', '2.0.2', '2.0.3', '2.1.0', '2.99.99'):
            with self.subTest(version=version):
                info['version'] = version
                session = self.gateway.connect()
                self.assertEqual(session.version, version)
                self.assertEqual(session.graph_uuid, self.host.graph)
                result = self.gateway.read('logseq.Editor.getPage', [page['uuid']], session=session)
                self.assertEqual(result.value['uuid'], page['uuid'])
                self.assertIn('logseq.DB.datascriptQuery', session.capabilities)
                self.assertNotIn('logseq.Assets.makeUrl', session.capabilities)

    def test_incompatible_reconnect_clears_the_previous_session(self):
        info = self.host.responses['logseq.App.getAppInfo']
        for version in ('1.99.0', '3.0.0', '2.0', '2.0.3-rc.1', None, 2):
            with self.subTest(version=version):
                info['version'] = '2.0.2'
                self.gateway.connect()
                info['version'] = version
                self.assertCode('NATIVE_HOST_INCOMPATIBLE', self.gateway.connect)
                self.assertCode('NATIVE_NOT_CONNECTED', lambda: self.gateway.session)

    def test_eligible_version_still_requires_a_db_host_graph_and_capabilities(self):
        info = self.host.responses['logseq.App.getAppInfo']
        info.update(version='2.0.3', supportDb=False)
        self.assertCode('NATIVE_HOST_INCOMPATIBLE', self.gateway.connect)
        info['supportDb'] = True
        self.host.db = False
        self.assertCode('NATIVE_DB_GRAPH_REQUIRED', self.gateway.connect)
        self.host.db = True
        self.host.responses['logseq.Editor.getAllProperties'] = None
        self.assertCode('NATIVE_CAPABILITY_UNAVAILABLE', self.gateway.connect)
        self.assertCode('NATIVE_NOT_CONNECTED', lambda: self.gateway.session)
    def test_no_write_dispatch_and_no_rest_fallback(self):
        self.assertCode('NATIVE_WRITE_OR_METHOD_FORBIDDEN',lambda:self.gateway.read('logseq.Editor.updateBlock',['uuid','text']))
        self.assertEqual(self.host.calls,[])
    def test_graph_switch_during_read_never_returns_data(self):
        self.gateway.connect()
        def switch(method):
            if method=='logseq.Editor.getPage':self.host.graph=OTHER
        self.host.hook=switch;self.assertCode('NATIVE_GRAPH_CHANGED',lambda:self.gateway.read('logseq.Editor.getPage',['uuid']))
        self.assertCode('NATIVE_NOT_CONNECTED',lambda:self.gateway.session)
    def test_batch_checks_host_at_boundaries_and_rejects_graph_switch(self):
        session=self.gateway.connect();self.host.calls.clear()
        with self.gateway.read_batch(session):
            self.gateway.read('logseq.Editor.getPage',['uuid'])
            with self.gateway.read_batch(session):self.gateway.read('logseq.Editor.getPage',['uuid'])
        self.assertEqual(self.host.calls.count('logseq.App.checkCurrentIsDbGraph'),2)
        def switch(method):
            if method=='logseq.Editor.getPage':self.host.graph=OTHER
        self.host.hook=switch
        def capture():
            with self.gateway.read_batch(session):self.gateway.read('logseq.Editor.getPage',['uuid'])
        self.assertCode('NATIVE_GRAPH_CHANGED',capture)
    def test_batch_cancellation_and_failures_restore_per_read_checks(self):
        session=self.gateway.connect();cancel=threading.Event()
        with self.gateway.read_batch(session,cancel=cancel):
            cancel.set()
            self.assertCode('NATIVE_CANCELLED',lambda:self.gateway.read('logseq.Editor.getPage',['uuid'],cancel=cancel))
            cancel.clear()
        with self.assertRaisesRegex(ValueError,'aborted'):
            with self.gateway.read_batch(session):raise ValueError('aborted')
        self.host.calls.clear();self.gateway.read('logseq.Editor.getPage',['uuid'])
        self.assertEqual(self.host.calls.count('logseq.App.checkCurrentIsDbGraph'),2)
    def test_batch_does_not_disable_other_threads_host_checks(self):
        session=self.gateway.connect()
        with self.gateway.read_batch(session):
            self.host.calls.clear();errors=[]
            def read():
                try:self.gateway.read('logseq.Editor.getPage',['uuid'])
                except Exception as error:errors.append(error)
            thread=threading.Thread(target=read);thread.start();thread.join()
            self.assertEqual(errors,[])
            self.assertEqual(self.host.calls.count('logseq.App.checkCurrentIsDbGraph'),2)
    def test_cancelled_or_reloaded_epoch_rejects_old_response(self):
        session=self.gateway.connect();cancel=threading.Event();cancel.set()
        self.assertCode('NATIVE_CANCELLED',lambda:self.gateway.read('logseq.Editor.getPage',['uuid'],cancel=cancel))
        def reload(method):
            if method=='logseq.Editor.getPage':self.gateway.invalidate()
        self.host.hook=reload;self.assertCode('NATIVE_SESSION_STALE',lambda:self.gateway.read('logseq.Editor.getPage',['uuid'],session=session))
    def test_reconnect_and_network_failures_invalidate_old_session(self):
        old=self.gateway.connect();self.host.fail='NATIVE_TIMEOUT';self.assertCode('NATIVE_TIMEOUT',lambda:self.gateway.read('logseq.Editor.getPage',['uuid']))
        self.host.fail=None;fresh=self.gateway.connect();self.assertNotEqual(old.epoch,fresh.epoch)
        self.assertEqual(self.gateway.last_disconnect, 'NATIVE_TIMEOUT during logseq.App.checkCurrentIsDbGraph')
        self.assertCode('NATIVE_SESSION_STALE',lambda:self.gateway.read('logseq.Editor.getPage',['uuid'],session=old))
    def test_missing_credentials_dispatch_nothing_and_reconfigure_invalidates_session(self):
        empty=NativeGateway(Endpoint('http://127.0.0.1:1234/api',''),transport=self.host)
        self.assertCode('NATIVE_AUTH_REQUIRED',empty.connect);self.assertEqual(self.host.calls,[])
        old=self.gateway.connect();self.gateway.reconfigure(Endpoint('http://127.0.0.1:1234/api','new-token'))
        self.assertCode('NATIVE_SESSION_STALE',lambda:self.gateway.assert_current(old))
    def test_endpoint_cannot_leak_credentials_in_repr_or_redirect(self):
        endpoint=Endpoint('http://127.0.0.1:1234/api','private-token');self.assertNotIn('private-token',repr(endpoint))
        for url in ['http://user:password@localhost/api','http://localhost/block','file:///api','http://localhost/api?token=x']:
            with self.assertRaises(ValueError):Endpoint(url,'token')
if __name__=='__main__':unittest.main()
