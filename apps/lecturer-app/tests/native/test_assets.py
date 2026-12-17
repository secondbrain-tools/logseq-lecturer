import hashlib,tempfile,unittest
from dataclasses import replace
from pathlib import Path
from app.logseq.assets import NativeAssetReader,SnapshotAssetStore
from app.logseq.gateway import HostSession
from app.logseq.native import NativeDataError
class AssetTests(unittest.TestCase):
    def test_explicit_contents_url_is_captured_bounded_and_never_redirected(self):
        import threading,time
        from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
        class Handler(BaseHTTPRequestHandler):
            data=b'first captured bytes';requests=[]
            def log_message(self,*args):pass
            def do_GET(self):
                self.requests.append(self.path)
                if self.path=='/redirect.png':self.send_response(302);self.send_header('Location','/forbidden.png');self.end_headers();return
                self.send_response(200);self.send_header('Content-Length',str(len(self.data)));self.end_headers()
                if self.path=='/slow.png':time.sleep(.2)
                try:self.wfile.write(self.data)
                except OSError:pass
        server=ThreadingHTTPServer(('127.0.0.1',0),Handler);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        try:
            with tempfile.TemporaryDirectory() as directory:
                session=HostSession('epoch','graph',directory,'2.0.2',());url='http://127.0.0.1:'+str(server.server_port)
                def read(path,reader=None):return (reader or NativeAssetReader())(session,{1:{'uuid':'owner','title':'![Image]('+url+path+')'}},{'owner':()})
                first=read('/image.png')[0];self.assertEqual(first.data,Handler.data);self.assertEqual(first.logical_address,url+'/image.png')
                Handler.data=b'changed captured bytes';self.assertNotEqual(first.sha256,read('/image.png')[0].sha256)
                with self.assertRaisesRegex(NativeDataError,'ASSET_SIZE_OR_TYPE_INVALID'):read('/image.png',NativeAssetReader(max_bytes=3))
                with self.assertRaisesRegex(NativeDataError,'REMOTE_ASSET_BYTES_UNAVAILABLE'):read('/redirect.png')
                self.assertNotIn('/forbidden.png',Handler.requests)
                started=time.monotonic()
                with self.assertRaises(NativeDataError):read('/slow.png',NativeAssetReader(max_seconds=.05))
                self.assertLess(time.monotonic()-started,.5)
        finally:server.shutdown();server.server_close();thread.join(timeout=2)
    def test_snapshot_bytes_unchanged_after_same_address_replace_and_cache_validation(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'assets').mkdir();path=root/'assets/example.png';path.write_bytes(b'original image bytes')
            session=HostSession('epoch','graph',str(root),'2.0.2',());rows={1:{'uuid':'owner','title':'![Image](../assets/example.png)'}}
            reader=NativeAssetReader();original=reader(session,rows,{'owner':()})[0];store=SnapshotAssetStore(root/'cache');accepted=store.materialize(original)
            path.write_bytes(b'replacement bytes');changed=reader(session,rows,{'owner':()})[0]
            self.assertNotEqual(original.sha256,changed.sha256);self.assertEqual(accepted.read_bytes(),original.data)
            self.assertNotEqual(original.derivative_key('converter','1',{}),changed.derivative_key('converter','1',{}))
            accepted.chmod(0o644);accepted.write_bytes(b'corrupt')
            with self.assertRaisesRegex(NativeDataError,'ASSET_CACHE_INTEGRITY_ERROR'):store.materialize(original)
    def test_native_checksum_size_and_rooted_reads(self):
        with tempfile.TemporaryDirectory() as directory:
            graph=Path(directory);(graph/'assets').mkdir();uuid='00000000-0000-0000-0000-000000000001';data=b'native';(graph/'assets'/f'{uuid}.png').write_bytes(data)
            rows={1:{'uuid':'owner','title':'Native asset','refs':[{'id':2}]},2:{'uuid':uuid,':logseq.property.asset/type':'png',':logseq.property.asset/checksum':hashlib.sha256(data).hexdigest(),':logseq.property.asset/size':len(data)}}
            session=HostSession('epoch','graph',str(graph),'2.0.2',());reader=NativeAssetReader();self.assertEqual(reader(session,rows,{'owner':()})[0].data,data)
            rows[2][':logseq.property.asset/checksum']='0'*64
            with self.assertRaisesRegex(NativeDataError,'NATIVE_ASSET_CHECKSUM_MISMATCH'):reader(session,rows,{'owner':()})
            rows[1]['title']='![escape](../assets/../secret.png)';rows[1]['refs']=[]
            with self.assertRaisesRegex(NativeDataError,'ASSET_PATH_INVALID'):reader(session,rows,{'owner':()})
            (graph/'assets/link.png').symlink_to(graph/'secret.png');rows[1]['title']='![escape](../assets/link.png)'
            with self.assertRaisesRegex(NativeDataError,'ASSET_BYTES_UNAVAILABLE'):reader(session,rows,{'owner':()})
if __name__=='__main__':unittest.main()
