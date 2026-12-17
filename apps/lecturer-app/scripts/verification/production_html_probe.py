#!/usr/bin/env python3
"""Native HTTP → snapshot → resolved target plan → production HTML acceptance."""
import sys,json,hashlib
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
from app.renderer.presentation import PresentationRenderer
config=json.load(sys.stdin)
gateway=NativeGateway(Endpoint(config['api']['url'],config['api']['token']))
session=gateway.connect(expected_graph_uuid=config['graphUuid']);repository=NativeRepository(gateway)
snapshot=SnapshotAcquirer(repository,asset_reader=NativeAssetReader()).acquire(PublicationIdentity(session.graph_uuid,config['publicationUuid']))
structure=build_publication(snapshot)
resolver=SettingsResolver(structure.publication,target='presentation')
plan=TargetPlanner(snapshot,settings_for=resolver).plan(structure,'presentation')
before=model_bytes(plan);directory=ROOT/'output/migration-proofs/m5';directory.mkdir(parents=True,exist_ok=True)
media={}
for asset in snapshot.assets:
 path='assets/'+asset.sha256+'.'+asset.kind
 (directory/path).parent.mkdir(parents=True,exist_ok=True);(directory/path).write_bytes(asset.data)
 media[asset.identity]={'url':path}
clock=ExportClock(datetime(2026,11,4,tzinfo=timezone.utc),'UTC')
result=PresentationRenderer(media=media).render(plan,clock=clock,theme=resolver.theme())
assert model_bytes(plan)==before
(directory/'index.html').write_text(result.html)
for path,data in result.resources.items():
 (directory/path).parent.mkdir(parents=True,exist_ok=True);(directory/path).write_bytes(data)
(directory/'plan.json').write_bytes(before)
source_hashes={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in [Path(__file__),*sorted((ROOT/'app/authoring').glob('*.py')),*sorted((ROOT/'app/renderer').glob('*.py')),*sorted((ROOT/'app/renderer/resources').glob('*')),*sorted((ROOT/'app/logseq').glob('*.py'))]}
print(json.dumps({'status':'passed','graphUuid':session.graph_uuid,'hostVersion':session.version,'snapshotFingerprint':snapshot.fingerprint,'planSha256':hashlib.sha256(before).hexdigest(),'htmlSha256':hashlib.sha256(result.html.encode()).hexdigest(),'sourceHashes':source_hashes,'anchors':plain(plan.canonical_occurrences),'diagnostics':plain(result.diagnostics),'directory':str(directory),'assetHashes':[a.sha256 for a in snapshot.assets]},indent=2))
