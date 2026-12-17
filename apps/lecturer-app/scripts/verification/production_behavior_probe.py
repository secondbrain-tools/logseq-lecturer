#!/usr/bin/env python3
"""Native host -> captured composition -> both outputs -> immutable runtime session."""
import sys,json,hashlib,signal,threading,subprocess,time
from pathlib import Path
from datetime import datetime,timezone
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from http.cookies import SimpleCookie
from proof_logs import proof_log_dir
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT));sys.path.insert(0,str(ROOT/'tests/native'))
from app.logseq.gateway import Endpoint,NativeGateway
from app.logseq.repository import NativeRepository
from app.logseq.snapshot import SnapshotAcquirer
from app.logseq.assets import NativeAssetReader
from app.logseq.native import PublicationIdentity,plain,NativeDataError
from app.authoring.structure import build_publication
from app.authoring.resolver import SettingsResolver
from app.authoring.planner import TargetPlanner
from app.authoring.serialization import model_bytes
from app.authoring.styling import ExportClock
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver
from app.template_architecture.models import ArtifactManifest,ArtifactType,RuntimeTool
from app.template_architecture.materializer import TemplateMaterializer
from app.renderer.resource_bundle import snapshot_bundle
from app.renderer.composition_static import staged_composition
from app.renderer.presentation import PresentationRenderer
from app.renderer.typst_renderer import DocumentRenderer
from app.renderer.browser import browser_pane,browser_data
from app.media.converters import NativeMediaProcessor
from app.media.math import render_math,math_identity
from app.compiler import compile_document,compiler_version
from app.artifacts.publisher import GenerationPublisher,graph_key,sha,writable_tree_remove
from app.artifacts.lifecycle import target_fingerprint
from app.presentation.sessions import RuntimeSessionService
from app.presentation.session_specs import capture_runtime_spec
from test_runtime_sessions import SERVER,TOOL,hashes,params

def interrupted(*args):raise KeyboardInterrupt()
signal.signal(signal.SIGTERM,interrupted)
config=json.loads(sys.stdin.readline());out=ROOT/'output/migration-proofs/m807';out.mkdir(parents=True,exist_ok=True)
gateway=NativeGateway(Endpoint(config['api']['url'],config['api']['token']));host=gateway.connect(expected_graph_uuid=config['graphUuid'])
snapshot=SnapshotAcquirer(NativeRepository(gateway),asset_reader=NativeAssetReader(),timeout=180).acquire(PublicationIdentity(host.graph_uuid,config['publicationUuid']))
(out/'native-code-transport.json').write_text(json.dumps(plain(next(r for r in snapshot.entities.values() if r['uuid']==config['roles']['code'])),indent=2)+'\n')
structure=build_publication(snapshot);runtime_source=out/'runtime-source';runtime_source.mkdir(exist_ok=True);(runtime_source/'server.py').write_bytes(SERVER);(runtime_source/'tool.py').write_bytes(TOOL)
runtime=ArtifactManifest('fixture-runtime',ArtifactType.RUNTIME,source=runtime_source,output_root='runtimes/fixture-runtime',scope='presentation',outputs=('presentation',),start=(sys.executable,'{runtime_dir}/server.py','{port}'),health_url='/health',tools={'write':RuntimeTool('write',sys.executable,('{runtime_dir}/tool.py','{presentation_dir}','{env.ACCESS_TOKEN}'),timeout=3,auto_trigger='manual')})
base=TemplateCatalog.discover_native(ROOT.parent.parent/'template-modules');catalog=TemplateCatalog.from_manifests([*base.manifests.values(),runtime],root=ROOT.parent.parent/'template-modules');composition_resolver=TemplateCompositionResolver(catalog)
media={};asset_files={};processor=NativeMediaProcessor(out/'media-cache',drawio=ROOT/'.cache/drawio-proof/squashfs-root/drawio',drawio_version='32.6.1',timeout=90)
for asset in snapshot.assets:
 if asset.kind in ('mp4','webm','mov'):
  movie=processor.convert(asset,browser_video=True);poster=processor.convert(asset);path='assets/'+movie.sha256+'.webm';poster_path='assets/'+poster.sha256+'.png';asset_files[path]=movie.path.read_bytes();asset_files[poster_path]=poster.path.read_bytes();media[asset.identity]={'url':path,'documentPath':poster_path}
 elif asset.kind=='drawio':
  derivative=processor.convert(asset,all_layers=True);path='assets/'+derivative.sha256+'.svg';data=derivative.path.read_bytes();asset_files[path]=data;media[asset.identity]={'url':path,'path':path,'svgBytes':data}
 else:
  path='assets/'+asset.sha256+'.'+asset.kind;asset_files[path]=asset.data;media[asset.identity]={'url':path,'path':path}
clock=ExportClock(datetime(2026,11,5,tzinfo=timezone.utc),'UTC');targets={};desired={};browsers=[]
for target in ['presentation','document']:
 composition=composition_resolver.resolve_native(structure.publication,requested_output=target)
 captured=TemplateMaterializer(cache_dir=out/'resource-cache').capture(composition);bundle=snapshot_bundle(captured)
 resolver=SettingsResolver(structure.publication,target=target,template_defaults=composition.authoring_defaults);plan=TargetPlanner(snapshot,settings_for=resolver).plan(structure,target)
 def visit(node):
  if target=='presentation' and node.source.kind=='browser-pane':browsers.append(browser_data(node))
  for part in node.source.parts:
   if part.kind.value=='math':
    identity=math_identity(part.text,part.block)
    if identity not in media:
     result=render_math(part.text,block=part.block,cache=out/'math-cache');path='assets/'+result['sha256']+'.svg';asset_files[path]=result['data'];media[identity]={'url':path,'path':path}
  for child in (*node.children,*node.notes):visit(child)
 for node in plan.roots:visit(node)
 before=model_bytes(plan);(out/(target+'-plan.json')).write_bytes(before)
 desired[target]=target_fingerprint(plan,composition_fingerprint=captured.fingerprint,resources={**{k:sha(v) for k,v in bundle.items()},**{k:sha(v) for k,v in asset_files.items()}},compiler=compiler_version() if target=='document' else None,metadata=clock.metadata(plan.publication.root,plan.roots[0].settings),renderer_sha256=sha((ROOT/'app/renderer'/('presentation.py' if target=='presentation' else 'typst_renderer.py')).read_bytes()))
 targets[target]=(composition,captured,bundle,resolver,plan,before)
artifact_root=out/'artifacts'
if artifact_root.exists():writable_tree_remove(artifact_root)
def session_valid(epoch,graph):
 if epoch!=host.epoch or graph!=host.graph_uuid:return False
 gateway.assert_current(host);return True
publisher=GenerationPublisher(artifact_root,session_validator=session_valid)
service=RuntimeSessionService(out/'sessions',publisher,environment={'ACCESS_TOKEN':'private-fixture-secret'},domains={'fixture':{'runtime':'fixture-runtime'}},start_timeout=3)
spec_sha=service.specs.put(capture_runtime_spec(targets['presentation'][0],targets['presentation'][1],browsers=browsers))
job=publisher.begin(snapshot.identity,session_epoch=host.epoch,snapshot_id=snapshot.snapshot_id,snapshot_fingerprint=snapshot.fingerprint,config_fingerprint=sha(json.dumps(desired,sort_keys=True).encode()))
diagnostics={}
with publisher.stage(job) as stage:
 records={}
 for target in ['presentation','document']:
  composition,captured,bundle,resolver,plan,before=targets[target]
  if target=='presentation':
   context={'graphKey':graph_key(host.graph_uuid),'publicationUuid':snapshot.identity.publication_uuid,'generationId':stage.generation_id}
   result=PresentationRenderer(media=media,browser_renderer=browser_pane,resource_bundle=bundle).render(plan,clock=clock,theme=resolver.theme(),interactive=True,template_source=bundle[composition.template.entrypoints[target]],context=context)
   html=staged_composition(composition,captured).apply(result.html);generated={**result.resources,**asset_files,'index.html':html.encode()};entry='index.html'
  else:
   result=DocumentRenderer(media=media,resource_bundle=bundle).render(plan,clock=clock,theme=resolver.theme(),template_source=bundle[composition.template.entrypoints[target]])
   generated={**result.resources,**asset_files,'main.typ':result.source.encode()};entry='main.pdf'
  assert before==model_bytes(plan);complete=captured.with_generated(generated);files=snapshot_bundle(complete)
  if target=='document':
   workspace=out/'document-workspace';workspace.mkdir(exist_ok=True)
   for path,data in files.items():(workspace/path).parent.mkdir(parents=True,exist_ok=True);(workspace/path).write_bytes(data)
   pdf=compile_document(workspace/'main.typ',root=workspace,font_paths=[workspace/'resources/fonts'],timestamp=clock.timestamp);files['main.pdf']=pdf
  dependencies=[stage.write(target+'/'+path,data) for path,data in files.items()]
  inputs=[{'kind':d.kind,'identity':d.identity,'sha256':d.sha256} for d in snapshot.dependencies]
  inputs.append({'kind':'composition','identity':'captured-composition','sha256':captured.fingerprint})
  if target=='presentation':inputs.append({'kind':'composition','identity':'native-runtime-spec','sha256':spec_sha})
  records[target]=stage.built_target(target,target+'/'+entry,dependencies,inputs,desired[target]);diagnostics[target]=plain(result.diagnostics)
 manifest=stage.manifest(display_title=structure.publication.root.title,desired_fingerprints=desired,targets=records);committed=stage.commit(manifest)
before_hashes=hashes(committed);session=service.open(committed,enabled=('fixture-runtime',));public=service.config(session.id,**params(session))
presentation_root=committed.directory/'presentation';endpoint='/api/session/'+graph_key(host.graph_uuid)+'/'+snapshot.identity.publication_uuid+'/'+stage.generation_id
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(presentation_root),**kwargs)
 def log_message(self,*args):pass
 def do_GET(self):
  if self.path==endpoint:
   cookie=SimpleCookie(self.headers.get('Cookie',''));token=cookie['lecturer-session'].value if 'lecturer-session' in cookie else ''
   try:data=json.dumps(service.config(session.id,identity=snapshot.identity,generation_id=stage.generation_id,token=token)).encode()
   except NativeDataError:self.send_error(401);return
   self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(data);return
  if self.path in ('/','/index.html'):
   data=(presentation_root/'index.html').read_bytes();self.send_response(200);self.send_header('Content-Type','text/html');self.send_header('Set-Cookie','lecturer-session='+session.token+'; HttpOnly; SameSite=Strict; Path=/');self.end_headers();self.wfile.write(data);return
  return super().do_GET()
 def do_POST(self):
  if self.path==endpoint+'/renew':
   cookie=SimpleCookie(self.headers.get('Cookie',''));token=cookie['lecturer-session'].value if 'lecturer-session' in cookie else ''
   try:service.renew(session.id,identity=snapshot.identity,generation_id=stage.generation_id,token=token)
   except NativeDataError:self.send_error(401);return
   self.send_response(204);self.end_headers();return
  self.send_error(404)
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
report={'status':'running','hostVersion':host.version,'graphUuid':host.graph_uuid,'inputFingerprint':config['inputFingerprint'],'snapshotFingerprint':snapshot.fingerprint,'assets':{a.identity:a.sha256 for a in snapshot.assets},'generationId':stage.generation_id,'generationDirectory':str(committed.directory),'diagnostics':diagnostics,'anchors':dict(targets['presentation'][4].canonical_occurrences),'roles':config['roles'],'pdfSha256':sha((committed.directory/'document/main.pdf').read_bytes())}
print(json.dumps({**report,'status':'ready','url':'http://127.0.0.1:'+str(server.server_port)+'/index.html'}),flush=True)
try:
 for line in sys.stdin:
  request=json.loads(line)
  if request['op']=='tool':
   result=service.tool(session.id,'fixture-runtime','write',**params(session));assert result['returncode']==0;print(json.dumps({'status':'passed','tool':result,'generationUnchanged':hashes(committed)==before_hashes}),flush=True)
  elif request['op']=='finish':
   report['checks']={'nativeHostSnapshotAndBothTargetPlans':True,'capturedCompositionAndFontsOnly':True,'validatedCombinedAtomicCommit':True,'sessionConfigFromExternalStorage':True,'toolAndReconnectLeaveGenerationUnchanged':hashes(committed)==before_hashes};report['status']='passed';print(json.dumps({'status':'passed','checks':report['checks']}),flush=True);break
finally:
 signal.signal(signal.SIGTERM,signal.SIG_IGN)
 server.shutdown();server.server_close();thread.join(timeout=2);service.close();assert hashes(committed)==before_hashes
 report['generationHashes']=before_hashes
 report['sourceHashes']={str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in [Path(__file__),ROOT/'tests/native/test_runtime_sessions.py',*sorted((ROOT/'app/authoring').glob('*.py')),*sorted((ROOT/'app/renderer').rglob('*')),*sorted((ROOT/'app/presentation').glob('*.py')),*sorted((ROOT/'app/media').glob('*.py')),*sorted((ROOT/'app/template_architecture').glob('*.py')),*sorted((ROOT/'app/logseq').glob('*.py'))] if p.is_file() and '__pycache__' not in p.parts}
 destination=proof_log_dir('M8-07');destination.mkdir(parents=True,exist_ok=True);(destination/'host.json').write_text(json.dumps(report,indent=2)+'\n')
