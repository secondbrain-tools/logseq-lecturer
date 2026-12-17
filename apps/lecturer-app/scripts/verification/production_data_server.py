#!/usr/bin/env python3
"""Test control around real production readers; no renderer or graph writes."""
import hashlib,json,signal,sys,threading,time
from dataclasses import asdict
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT))
from app.logseq.gateway import Endpoint,NativeGateway,GatewayError
from app.logseq.repository import NativeRepository
from app.logseq.snapshot import SnapshotAcquirer
from app.logseq.assets import NativeAssetReader
from app.logseq.selection import NativeSelection
from app.logseq.decoding import NativeDecoder
from app.logseq.native import PublicationIdentity,NativeDataError,plain
from app.authoring.sources import read_sources
class Monitor:
 def __init__(self,path):
  self.path=path;self.lock=threading.RLock();self.stop=threading.Event();self.cancel=threading.Event();self.hold=False;self.gateway=None;self.config_hash=None;self.current=None;self.phase='starting';self.events=[];self.sequence=0
 def event(self,kind,**data):
  with self.lock:self.events.append(dict(kind=kind,time=time.time(),**data));self.events=self.events[-1500:]
 def status(self):
  with self.lock:return dict(phase=self.phase,current=self.current,events=list(self.events),sequence=self.sequence)
 def control(self,data):
  with self.lock:
   if 'hold' in data:self.hold=bool(data['hold'])
   if data.get('cancel'):self.cancel.set()
   if data.get('invalidate') and self.gateway:self.gateway.invalidate();self.event('explicit-revalidate')
 def run(self):
  while not self.stop.is_set():
   try:
    config=json.loads(self.path.read_text());config_hash=hashlib.sha256(json.dumps(config,sort_keys=True).encode()).hexdigest()
    if config_hash!=self.config_hash:
     if self.gateway:self.gateway.invalidate()
     self.gateway=NativeGateway(Endpoint(config['api']['url'],config['api']['token']));self.config_hash=config_hash;self.event('endpoint-change')
    gateway=self.gateway
    try:session=gateway.session
    except GatewayError:session=gateway.connect(expected_graph_uuid=config['graphUuid'])
    with self.lock:self.cancel=threading.Event();cancel=self.cancel;self.phase='acquiring'
    repository=NativeRepository(gateway);selection=NativeSelection(repository).refresh()
    snapshot=SnapshotAcquirer(repository,asset_reader=NativeAssetReader(),timeout=90).acquire(PublicationIdentity(config['graphUuid'],config['publicationUuid']),cancel=cancel)
    with self.lock:held=self.hold;self.phase='held' if held else 'acquiring'
    if held:self.event('capture-held',fingerprint=snapshot.fingerprint,epoch=session.epoch)
    while self.hold and not self.stop.is_set() and not cancel.wait(.05):pass
    gateway.assert_current(session,cancel=cancel)
    sources=read_sources(snapshot);decoder=NativeDecoder(snapshot);by_uuid={r['uuid']:r for r in snapshot.entities.values()}
    text=by_uuid[config['textUuid']];tone=decoder.field(text,'tone');profile=decoder.field(snapshot.profile,'default_block_view') if snapshot.profile else {'state':'missing'}
    data=dict(graphUuid=session.graph_uuid,publicationUuid=config['publicationUuid'],epoch=session.epoch,fingerprint=snapshot.fingerprint,text=text.get('title',''),tone=plain(tone),profile=plain(profile),sources=plain(sources),assets={a.logical_address:a.sha256 for a in snapshot.assets},publications=list(selection.options),requestCount=gateway.request_count,dependencyCount=len(snapshot.dependencies))
    with self.lock:
     gateway.assert_current(session,cancel=cancel,validate_host=False)
     if self.current is None or self.current['fingerprint']!=data['fingerprint'] or self.current['epoch']!=data['epoch'] or self.current['publications']!=data['publications']:
      self.sequence+=1;self.current=data;self.event('accept',epoch=session.epoch,sequence=self.sequence,graphUuid=session.graph_uuid,fingerprint=snapshot.fingerprint)
     self.phase='ready'
   except (GatewayError,NativeDataError,OSError,ValueError,KeyError) as error:
    code=getattr(error,'code',type(error).__name__)
    with self.lock:self.phase='wrong-graph' if code in ('NATIVE_GRAPH_MISMATCH','NATIVE_GRAPH_CHANGED') else 'cancelled' if code=='NATIVE_CANCELLED' else 'disconnected'
    self.event('reject',code=code)
   self.stop.wait(.2)
monitor=Monitor(Path(sys.argv[1]))
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  if self.path!='/status':self.send_error(404);return
  data=json.dumps(monitor.status()).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_POST(self):
  if self.path!='/control':self.send_error(404);return
  length=int(self.headers.get('Content-Length','0'))
  if length>10000:self.send_error(413);return
  monitor.control(json.loads(self.rfile.read(length)));self.send_response(204);self.end_headers()
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
def stop(*args):monitor.stop.set();monitor.cancel.set();monitor.hold=False
signal.signal(signal.SIGTERM,stop);signal.signal(signal.SIGINT,stop)
reader=threading.Thread(target=monitor.run,daemon=True);reader.start();http=threading.Thread(target=server.serve_forever,daemon=True);http.start();print(json.dumps({'url':'http://127.0.0.1:'+str(server.server_port)}),flush=True)
try:monitor.stop.wait()
finally:stop();server.shutdown();reader.join(timeout=10);server.server_close()
