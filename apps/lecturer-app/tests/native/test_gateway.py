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
