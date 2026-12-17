"""Real HTTP requests: request-local credentials and redirects with reusable handlers."""
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import json
import pytest
from app.logseq.gateway import Endpoint,http_transport,GatewayError

@pytest.fixture
def server():
    seen=[]
    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            body=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
            seen.append((self.path,self.headers.get('Authorization'),body))
            if body['args']==['redirect']:
                self.send_response(302);self.send_header('Location','/sink');self.send_header('Content-Length','0');self.end_headers();return
            data=json.dumps({'authorization':self.headers.get('Authorization'),'args':body['args']}).encode()
            self.send_response(200);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
        def do_GET(self):seen.append((self.path,None,None));self.send_response(500);self.end_headers()
        def log_message(self,*_):pass
    host=ThreadingHTTPServer(('127.0.0.1',0),Handler);host.daemon_threads=True
    thread=Thread(target=host.serve_forever,daemon=True);thread.start()
    try:yield 'http://127.0.0.1:'+str(host.server_port)+'/api',seen
    finally:host.shutdown();host.server_close();thread.join(timeout=2)

def test_concurrent_and_reconfigured_requests_keep_their_own_credentials(server):
    url,seen=server
    def requests(index):
        for turn in range(8):
            token=f'private-fixture-{index}-{turn}'
            result=http_transport(Endpoint(url,token),'logseq.Editor.getPage',[index,turn])
            assert result=={'authorization':'Bearer '+token,'args':[index,turn]}
    with ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(requests,range(3)))
    assert len(seen)==24

def test_reusable_transport_never_follows_a_redirect(server):
    url,seen=server
    http_transport(Endpoint(url,'fixture'),'logseq.Editor.getPage',['first'])
    with pytest.raises(GatewayError,match='NATIVE_HTTP_ERROR'):
        http_transport(Endpoint(url,'fixture'),'logseq.Editor.getPage',['redirect'])
    assert [path for path,*_ in seen]==['/api','/api']
