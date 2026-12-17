#!/usr/bin/env python3
import sys,json,hashlib,subprocess
from pathlib import Path
from datetime import datetime,timezone
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT))
from app.logseq.gateway import Endpoint,NativeGateway
from app.logseq.repository import NativeRepository
from app.logseq.snapshot import SnapshotAcquirer
from app.logseq.assets import NativeAssetReader
from app.logseq.native import PublicationIdentity,plain
from app.authoring.structure import build_publication
from app.authoring.resolver import SettingsResolver
from app.authoring.planner import TargetPlanner
from app.authoring.serialization import model_bytes
from app.authoring.styling import ExportClock
from app.renderer.typst_renderer import DocumentRenderer
from app.compiler import compile_document,compiler_version,font_resources
config=json.load(sys.stdin)
gateway=NativeGateway(Endpoint(config['api']['url'],config['api']['token']))
session=gateway.connect(expected_graph_uuid=config['graphUuid']);repository=NativeRepository(gateway)
snapshot=SnapshotAcquirer(repository,asset_reader=NativeAssetReader(),timeout=180).acquire(PublicationIdentity(session.graph_uuid,config['publicationUuid']))
structure=build_publication(snapshot);resolver=SettingsResolver(structure.publication,target='document')
plan=TargetPlanner(snapshot,settings_for=resolver).plan(structure,'document');before=model_bytes(plan)
directory=ROOT/'output/migration-proofs/m6';directory.mkdir(parents=True,exist_ok=True);media={}
for asset in snapshot.assets:
 path='assets/'+asset.sha256+'.'+asset.kind
 (directory/path).parent.mkdir(parents=True,exist_ok=True);(directory/path).write_bytes(asset.data)
 media[asset.identity]={'path':path}
result=DocumentRenderer(media=media).render(plan,clock=ExportClock(datetime(2026,11,5,tzinfo=timezone.utc),'UTC'),theme=resolver.theme())
assert model_bytes(plan)==before
(directory/'main.typ').write_text(result.source);(directory/'plan.json').write_bytes(before)
for path,data in result.resources.items():
 (directory/path).parent.mkdir(parents=True,exist_ok=True);(directory/path).write_bytes(data)
pdf=compile_document(directory/'main.typ',font_paths=[directory/'resources/fonts'],timestamp=datetime(2026,11,5,tzinfo=timezone.utc));(directory/'main.pdf').write_bytes(pdf)
import typst
widths=json.loads(typst.eval(str(directory/'main.typ'),'query(metadata).filter(m => type(m.value) == dictionary and "width" in m.value).map(m => (node:m.value.node,width:m.value.width,x:m.location().position().x.pt()))',root=str(directory),font_paths=[str(directory/'resources/fonts')],ignore_system_fonts=True))
left=next(v['width'] for v in widths if v['node']==config['roles']['left']);right=next(v['width'] for v in widths if v['node']==config['roles']['right']);assert abs(right/left-2)<.01
(directory/'cells.json').write_text(json.dumps({'left':next(v for v in widths if v['node']==config['roles']['left']),'right':next(v for v in widths if v['node']==config['roles']['right'])}))
inspection=json.loads(subprocess.check_output([str(ROOT/'.cache/migration-proof-venv/bin/python'),str(ROOT/'scripts/verification/inspect_native_pdf.py'),str(directory/'main.pdf')],text=True,timeout=60))
files=[Path(__file__),ROOT/'scripts/verification/inspect_native_pdf.py',ROOT/'app/compiler.py',*sorted((ROOT/'app/authoring').glob('*.py')),*sorted((ROOT/'app/renderer').glob('*.py')),*sorted((ROOT/'app/renderer/resources').glob('*')),*sorted((ROOT/'app/logseq').glob('*.py')),*sorted((ROOT/'app/fonts').glob('*'))]
print(json.dumps({'status':'passed','inputFingerprint':config['inputFingerprint'],'hostVersion':session.version,'graphUuid':session.graph_uuid,'snapshotFingerprint':snapshot.fingerprint,'compiler':compiler_version(),'fontHashes':{k:hashlib.sha256(v).hexdigest() for k,v in font_resources().items()},'sourceHashes':{str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in files if p.is_file()},'pdfSha256':hashlib.sha256(pdf).hexdigest(),'widths':{'left':left,'right':right,'ratio':right/left},'diagnostics':plain(result.diagnostics),'inspection':inspection,'directory':str(directory)},indent=2))
