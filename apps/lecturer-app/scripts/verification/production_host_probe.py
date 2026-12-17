#!/usr/bin/env python3
"""Real production imports/default HTTP; credentials arrive only on private stdin."""
import json,sys,signal
def terminate(signum,frame):raise SystemExit(128+signum)
signal.signal(signal.SIGTERM,terminate)
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT))
from app.logseq.gateway import Endpoint,NativeGateway
from app.logseq.repository import NativeRepository
from app.logseq.native import plain
config=json.load(sys.stdin)
gateway=NativeGateway(Endpoint(config['api']['url'],config['api']['token']))
session=gateway.connect(expected_graph_uuid=config['graphUuid']);repository=NativeRepository(gateway)
publications=repository.discover();roles=config['roles'];identities={p.identity.publication_uuid for p in publications}
assert {roles[k] for k in ['publication','blockPublication','duplicatePublication']}<=identities
members=repository.group_members(roles['publicationGroup'])
assert [p.identity.publication_uuid for p in members.publications]==[roles['blockPublication'],roles['publication']]
assert [d.code for d in members.diagnostics]==['GROUP_DUPLICATE']
children=repository.children(roles['publication']);assert len(children)>0
from app.logseq.snapshot import SnapshotAcquirer
from app.logseq.assets import NativeAssetReader,SnapshotAssetStore
from app.logseq.native import PublicationIdentity
from app.media.converters import NativeMediaProcessor
snapshot=SnapshotAcquirer(repository,asset_reader=NativeAssetReader(),timeout=180).acquire(PublicationIdentity(session.graph_uuid,config['publicationUuid']))
assert len(snapshot.sources)==1 and len(next(iter(snapshot.sources.values())).contributors)==3
assert snapshot.profile is not None and len(snapshot.assets)==6
from app.authoring.sources import read_sources
sources=read_sources(snapshot)
assert len(sources)==1 and [c.get('family',c.get('organization')) for c in next(iter(sources.values()))['authors']]==['Zeta','Fixture Research Group','Alpha']
cache=ROOT/'output/migration-proofs/m2/media';store=SnapshotAssetStore(cache/'accepted')
converter=NativeMediaProcessor(cache,drawio=ROOT/'.cache/drawio-proof/squashfs-root/drawio',drawio_version='32.6.1')
assets=[]
for asset in snapshot.assets:
    materialized=store.materialize(asset);derived=converter.convert(asset)
    assets.append(dict(identity=asset.identity,logicalAddress=asset.logical_address,sha256=asset.sha256,materialized=str(materialized),derivativeKey=derived.key,derivativeSha256=derived.sha256))
from app.authoring.boundary import validate_model
from app.authoring.serialization import model_bytes
boundary=validate_model(snapshot,['document']);again=validate_model(snapshot,['document'])
assert model_bytes(boundary)==model_bytes(again) and not boundary.report.errors
assert len(boundary.plans['document'].roots[0].children)==7
assert 'PRESENTATION_SLIDE_REQUIRED' in [d.code for d in validate_model(snapshot,['presentation'],strict=False).report.errors]
source_hashes={str(path.relative_to(ROOT)):__import__('hashlib').sha256(path.read_bytes()).hexdigest() for path in [ROOT/'scripts/verification/production_host_probe.py',*sorted((ROOT/'app/logseq').glob('*.py')),ROOT/'app/media/converters.py',*sorted((ROOT/'app/authoring').glob('*.py'))]}
print(json.dumps({'status':'PASS','checks':{'productionDefaultHttp':True,'nativePageAndBlockDiscovery':True,'nativeSchemaBatchQueries':True,'orderedGroupsAndDeduplication':True,'freshEpochAndGraphUuid':True,'immutableDoubleCollectedSnapshot':True,'nativeOrderedSourceContributors':True,'profileAndReferenceDependencies':True,'snapshotOwnedImageVideoDrawioConversions':True,'actualSnapshotToModelToDocumentPlan':True,'deterministicCanonicalBoundary':True,'explicitPresentationPlacementDiagnostic':True},'sourceHashes':source_hashes,'requestCount':gateway.request_count,'graphUuid':session.graph_uuid,'hostVersion':session.version,'publications':[{'identity':p.identity.key,'title':p.title,'objectKind':p.object_kind} for p in publications],'groupOrder':[p.identity.key for p in members.publications],'snapshot':dict(fingerprint=snapshot.fingerprint,attempts=snapshot.attempts,dependencies=len(snapshot.dependencies),sources=list(snapshot.sources),assets=assets)},indent=2))
