#!/usr/bin/env python3
"""M0-06 executable native-HTTP/live-generation prototype, outside production app."""
from __future__ import annotations
from concurrent.futures import ThreadPoolExecutor
import hashlib
import html
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
import threading
import time
import urllib.request
import uuid
import sys

ROOT=Path(__file__).resolve().parents[2]
sha=lambda b:hashlib.sha256(b).hexdigest()
encode=lambda v:json.dumps(v,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()

class Native:
 def __init__(self,config):self.config=config
 def call(self,method,args=None):
  req=urllib.request.Request(self.config['api']['url'],data=encode(dict(method=method,args=args or [])),headers={'Content-Type':'application/json','Authorization':'Bearer '+self.config['api']['token']})
  with urllib.request.urlopen(req,timeout=4) as response:value=json.load(response)
  if isinstance(value,dict) and value.get('error'):raise ValueError('NATIVE_API_ERROR')
  return value
 def graph_uuid(self):return self.call('logseq.DB.datascriptQuery',['[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.kv/local-graph-uuid]]'])[0][0][':kv/value']
 def snapshot(self):
  c=self.config;graph=self.graph_uuid()
  if graph!=c['graphUuid']:raise ValueError('GRAPH_MISMATCH')
  assert self.call('logseq.App.checkCurrentIsDbGraph') is True
  tag=c['publicationTag'];discovery=self.call('logseq.DB.datascriptQuery',[f'[:find (pull ?e [*]) :in $ :where [?e :block/tags ?t] [?t :block/uuid #uuid "{tag}"]]'])
  assert c['publicationUuid'] in {r[0]['uuid'] for r in discovery},'PUBLICATION_MISSING'
  def pull(value):return self.call('logseq.DB.datascriptQuery',[f'[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "{value}"]]'])[0][0]
  publication=pull(c['publicationUuid']);tree=self.call('logseq.Editor.getPageBlocksTree',[c['publicationUuid']]);rows=[]
  def add(nodes):
   for n in nodes:rows.append(pull(n['uuid']));add(n.get('children',[]))
  add(tree)
  asset=Path(c['assetPath']).resolve();graph_info=self.call('logseq.App.getCurrentGraph');assets=(Path(graph_info['path'])/'assets').resolve()
  assert asset.is_relative_to(assets),'ASSET_OUTSIDE_GRAPH'
  data=asset.read_bytes();assert data.startswith(b'\x89PNG\r\n\x1a\n'),'PNG_SIGNATURE'
  if self.graph_uuid()!=graph:raise ValueError('GRAPH_MISMATCH')
  raw=dict(graphUuid=graph,publication=publication,tree=tree,rows=rows,assetSha256=sha(data))
  enabled=[]
  raw_outputs=publication.get(c['outputsIdent'],[])
  ids=[v['id'] if isinstance(v,dict) else v for v in (raw_outputs if isinstance(raw_outputs,list) else [raw_outputs])]
  if not ids:enabled=['presentation','document']
  else:
   values=[c['outputChoices'].get(str(v),'UNKNOWN') for v in ids]
   if 'UNKNOWN' in values or 'none' in values and len(values)>1:raise ValueError('INVALID_OUTPUTS')
   enabled=[] if values==['none'] else values
  tone='neutral';first=next((r for r in rows if r['uuid']==c['textUuid']),None)
  assert first,'TEXT_NODE_MISSING'
  val=first.get(c['toneIdent'])
  if val is not None:
   key=str(val['id'] if isinstance(val,dict) else val);tone=c['toneChoices'].get(key)
   assert tone,'UNKNOWN_TONE'
  return dict(fingerprint=sha(encode(raw)),raw=raw,bytes=data,text=first['title'],tone=tone,enabled=enabled)

class Lecturer:
 def __init__(self,config_path,work):
  self.config_path=config_path;self.work=work;self.lock=threading.RLock();self.events=[];self.phase='starting';self.epoch=0;self.sequence=0;self.cancel_through=0;self.delay=0;self.fail=False;self.desired=None;self.current=None;self.config_digest=None;self.active_config=None;self.pool=ThreadPoolExecutor(max_workers=1);self.stopped=threading.Event();self.job_state='idle';self.revision=0
 def event(self,kind,**data):self.events.append(dict(time=time.time(),kind=kind,**data))
 def transition(self,phase):
  with self.lock:
   if phase!=self.phase:self.epoch+=1;self.phase=phase;self.event('connection',phase=phase,epoch=self.epoch)
 def loop(self):
  while not self.stopped.wait(.2):
   try:
    config=json.loads(self.config_path.read_text());identity=sha(encode(config['api']))
    if identity!=self.config_digest:
     with self.lock:self.config_digest=identity;self.active_config=config;self.epoch+=1;self.desired=None;self.event('endpoint-revalidated',epoch=self.epoch)
    native=Native(config);first=native.snapshot();second=native.snapshot()
    if first['fingerprint']!=second['fingerprint']:self.event('unstable-snapshot');continue
    self.transition('connected')
    with self.lock:
     if second['fingerprint']==self.desired:continue
     if self.current and second['fingerprint']==self.current['snapshotFingerprint']:
      self.desired=second['fingerprint'];self.event('snapshot-revalidated',epoch=self.epoch);continue
     self.sequence+=1;seq=self.sequence;epoch=self.epoch;self.desired=second['fingerprint'];delay,self.delay=self.delay,0;fail,self.fail=self.fail,False;self.job_state='staging';self.event('snapshot',sequence=seq,epoch=epoch,fingerprint=second['fingerprint']);self.pool.submit(self.render,config,second,seq,epoch,delay,fail)
   except Exception as error:
    self.transition('wrong-graph' if 'GRAPH_MISMATCH' in str(error) else 'disconnected')
 def render(self,config,snapshot,sequence,epoch,delay,fail):
  job=str(uuid.uuid4());staging=self.work/'.staging'/job
  try:
   staging.mkdir(parents=True);self.event('job-start',job=job,sequence=sequence,epoch=epoch)
   if delay:self.stopped.wait(delay)
   if fail:raise ValueError('INJECTED_RENDER_FAILURE')
   enabled='presentation' in snapshot['enabled'];asset_name=snapshot['raw']['assetSha256']+'.png'
   if enabled:
    (staging/asset_name).write_bytes(snapshot['bytes'])
    title=html.escape(snapshot['raw']['publication']['title']);text=html.escape(snapshot['text']);tone=html.escape(snapshot['tone'])
    page=f'<!doctype html><html><meta charset="utf-8"><title>{title}</title><style>body{{font:22px sans-serif;padding:2rem}}[data-tone=warning]{{color:#9a5600}}[data-tone=info]{{color:#174ea6}}img{{width:80px;height:80px;image-rendering:pixelated}}</style><h1>{title}</h1><p id="native-text" data-tone="{tone}">{text}</p><img id="native-image" src="{asset_name}"></html>'
    (staging/'index.html').write_text(page)
   current=Native(config).snapshot()
   with self.lock:
    if sequence<=self.cancel_through:raise ValueError('JOB_CANCELLED')
    if sequence!=self.sequence or epoch!=self.epoch or self.phase!='connected' or current['fingerprint']!=snapshot['fingerprint']:raise ValueError('JOB_SUPERSEDED')
    target=dict(status='fresh',provenance='rebuilt',entrypoint='index.html',builtGeneration=job,assetSha256=snapshot['raw']['assetSha256']) if enabled else dict(status='disabled',provenance='none')
    manifest=dict(generationId=job,graphUuid=config['graphUuid'],publicationUuid=config['publicationUuid'],snapshotFingerprint=snapshot['fingerprint'],sequence=sequence,epoch=epoch,targets=dict(presentation=target),policy=dict(enabledTargets=snapshot['enabled']))
    payload=encode(manifest);(staging/'manifest.json').write_bytes(payload)
    for file in staging.iterdir():
     with file.open('rb') as stream:os.fsync(stream.fileno())
     file.chmod(0o444)
    generation=self.work/'generations'/job;generation.parent.mkdir(parents=True,exist_ok=True);os.replace(staging,generation)
    self.revision+=1;pointer=dict(generationId=job,manifestSha256=sha(payload),snapshotFingerprint=snapshot['fingerprint'],revision=self.revision,targets=manifest['targets'])
    temp=self.work/('.current-'+job+'.json')
    with temp.open('wb') as f:f.write(encode(pointer));f.flush();os.fsync(f.fileno())
    os.replace(temp,self.work/'current.json');descriptor=os.open(self.work,os.O_DIRECTORY);os.fsync(descriptor);os.close(descriptor)
    self.current=pointer;self.job_state='committed';self.event('commit',job=job,generationId=job,sequence=sequence,epoch=epoch,graphUuid=config['graphUuid'],publicationUuid=config['publicationUuid'],targetStatus=target['status'])
  except Exception as error:
   with self.lock:
    code=str(error);self.event('job-abort',job=job,sequence=sequence,epoch=epoch,code=code)
    if sequence==self.sequence:self.job_state='cancelled' if code=='JOB_CANCELLED' else 'superseded' if code=='JOB_SUPERSEDED' else 'failed'
  finally:
   if staging.exists():shutil.rmtree(staging)
 def status(self):
  with self.lock:return dict(phase=self.phase,epoch=self.epoch,sequence=self.sequence,jobState=self.job_state,current=self.current,events=list(self.events))

SHELL='''<!doctype html><html><meta charset="utf-8"><title>Stable native preview</title><p id="status">Waiting</p><iframe id="publication" style="width:100%;height:85vh;border:0"></iframe><script>
let displayed=null;async function refresh(){try{let r=await fetch('current.json',{cache:'no-store'});if(!r.ok)return;let p=await r.json();let t=p.targets.presentation;let s=await (await fetch('/status',{cache:'no-store'})).json();document.querySelector('#status').textContent=t.status+(s.phase!=='connected'?' ('+s.phase+')':s.jobState!=='committed'?' ('+s.jobState+')':'');if(t.status==='disabled'){document.querySelector('#publication').src='about:blank';displayed=null;return;}if(p.generationId!==displayed){document.querySelector('#publication').src='/generations/'+p.generationId+'/index.html';displayed=p.generationId;}}catch(e){}}setInterval(refresh,150);refresh();
</script></html>'''

def main():
 config_path=Path(sys.argv[1]);work=Path(sys.argv[2]).resolve();work.mkdir(parents=True,exist_ok=True);publisher=Lecturer(config_path,work)
 class Handler(BaseHTTPRequestHandler):
  def log_message(self,*args):pass
  def payload(self,value,status=200,kind='application/json'):
   data=value.encode() if isinstance(value,str) else encode(value);self.send_response(status);self.send_header('Content-Type',kind);self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
  def do_GET(self):
   route=self.path.split('?')[0]
   if route=='/status':return self.payload(publisher.status())
   config=json.loads(config_path.read_text());expected='/publications/'+sha(('native-db\0'+config['graphUuid']).encode())+'/'+config['publicationUuid']+'/'
   if route==expected+'current.json':
    value=publisher.status()['current'];return self.payload(value,200 if value else 404)
   if route==expected:return self.payload(SHELL,kind='text/html; charset=utf-8')
   if route.startswith('/generations/'):
    file=(work/route.lstrip('/')).resolve()
    if not file.is_relative_to(work/'generations') or not file.is_file():return self.payload({'error':'not-found'},404)
    data=file.read_bytes();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8' if file.suffix=='.html' else 'image/png');self.send_header('Cache-Control','public,max-age=31536000,immutable');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
   return self.payload({'error':'not-found'},404)
  def do_POST(self):
   if self.path!='/control':return self.payload({},404)
   value=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
   with publisher.lock:
    if 'delayNext' in value:publisher.delay=float(value['delayNext'])
    if value.get('failNext'):publisher.fail=True
    if value.get('cancel'):publisher.cancel_through=publisher.sequence;publisher.event('cancel-request',sequence=publisher.sequence)
   self.payload(publisher.status())
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=publisher.loop,daemon=True).start()
 print(json.dumps({'url':f'http://127.0.0.1:{server.server_port}'}),flush=True);server.serve_forever()

if __name__=='__main__':main()
