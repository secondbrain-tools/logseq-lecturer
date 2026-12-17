#!/usr/bin/env python3
"""Real authenticated native snapshot -> both target table outputs."""
import sys,json,hashlib,subprocess
from pathlib import Path
from datetime import datetime,timezone
from proof_logs import proof_log_dir
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT))
from app.logseq.gateway import Endpoint,NativeGateway
from app.logseq.repository import NativeRepository
from app.logseq.snapshot import SnapshotAcquirer
from app.logseq.assets import NativeAssetReader
from app.logseq.native import PublicationIdentity,plain
from app.authoring.structure import build_publication
from app.authoring.resolver import SettingsResolver
from app.authoring.planner import TargetPlanner
from app.authoring.tables import normalize_table
from app.authoring.serialization import model_bytes
from app.authoring.styling import ExportClock
from app.renderer.typst_renderer import DocumentRenderer
from app.renderer.presentation import PresentationRenderer
from app.compiler import compile_document
c=json.load(sys.stdin);g=NativeGateway(Endpoint(c['api']['url'],c['api']['token']));session=g.connect(expected_graph_uuid=c['graphUuid'])
snapshot=SnapshotAcquirer(NativeRepository(g),asset_reader=NativeAssetReader(),timeout=180).acquire(PublicationIdentity(session.graph_uuid,c['publicationUuid']))
structure=build_publication(snapshot);out=ROOT/'output/migration-proofs/m704';out.mkdir(parents=True,exist_ok=True);media={}
for asset in snapshot.assets:
 path='assets/'+asset.sha256+'.'+asset.kind;(out/path).parent.mkdir(parents=True,exist_ok=True);(out/path).write_bytes(asset.data);media[asset.identity]={'path':path,'url':path}
targets={};clock=ExportClock(datetime(2026,11,5,tzinfo=timezone.utc),'UTC')
for target in ['presentation','document']:
 resolver=SettingsResolver(structure.publication,target=target);plan=TargetPlanner(snapshot,settings_for=resolver).plan(structure,target);before=model_bytes(plan)
 renderer=PresentationRenderer(media=media) if target=='presentation' else DocumentRenderer(media=media)
 result=renderer.render(plan,clock=clock,theme=resolver.theme());assert before==model_bytes(plan)
 for path,data in result.resources.items():
  (out/path).parent.mkdir(parents=True,exist_ok=True);(out/path).write_bytes(data)
 name='index.html' if target=='presentation' else 'main.typ';(out/name).write_text(result.html if target=='presentation' else result.source);(out/(target+'-plan.json')).write_bytes(before)
 tables={}
 def visit(n):
  if n.source.kind=='table':
   model=normalize_table(n) if n.settings.get('table.convert') else None
   tables[n.source.source_uuid]={'converted':model is not None,'orientation':model.orientation if model else None,'rows':len(model.rows) if model else None,'columns':model.columns if model else None,'operations':model.operations if model else (), 'occurrences':model.source_occurrences() if model else ()}
  for child in (*n.children,*n.notes):visit(child)
 for n in plan.roots:visit(n)
 targets[target]={'tables':tables,'anchors':dict(plan.canonical_occurrences),'diagnostics':plain(result.diagnostics)}
pdf=compile_document(out/'main.typ',font_paths=[out/'resources/fonts'],timestamp=datetime(2026,11,5,tzinfo=timezone.utc));(out/'main.pdf').write_bytes(pdf)
visible=subprocess.check_output(['/usr/bin/pdftotext','-raw',str(out/'main.pdf'),'-'],text=True);(out/'text.txt').write_text(visible)
compact=''.join(visible.replace('\u200b','').split())
for token in c['tokens']:assert compact.count(token)==1,(token,compact.count(token))
assert 'NATIVE-HIDDEN-CELL' not in visible
report={'status':'passed','inputFingerprint':c['inputFingerprint'],'hostVersion':session.version,'graphUuid':session.graph_uuid,'snapshotFingerprint':snapshot.fingerprint,'fixtureHashes':{'snapshot':snapshot.fingerprint,'assets':{a.identity:a.sha256 for a in snapshot.assets}},'roles':c['roles'],'targets':targets,'pdfSha256':hashlib.sha256(pdf).hexdigest(),'tokens':c['tokens'],'sourceHashes':{str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in [Path(__file__),*sorted((ROOT/'app/authoring').glob('*.py')),*sorted((ROOT/'app/renderer').rglob('*')),*sorted((ROOT/'app/logseq').glob('*.py'))] if p.is_file() and '__pycache__' not in p.parts}}
dest=proof_log_dir('M7-04');dest.mkdir(parents=True,exist_ok=True);(dest/'host.json').write_text(json.dumps(report,indent=2)+'\n');(out/'fixture.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'status':'passed','tables':len(targets['document']['tables']),'pdfSha256':report['pdfSha256']}))
