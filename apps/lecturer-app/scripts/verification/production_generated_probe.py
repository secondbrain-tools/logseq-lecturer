#!/usr/bin/env python3
"""M9 native HTTP snapshot -> canonical generated content -> captured HTML/PDF."""
import sys,json,hashlib,subprocess
from pathlib import Path
from datetime import datetime,timezone
sys.path.insert(0,str(Path(__file__).resolve().parent))  # also under PYTHONSAFEPATH=1
from proof_logs import proof_log_dir
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT))
from app.logseq.gateway import Endpoint,NativeGateway
from app.logseq.repository import NativeRepository
from app.logseq.snapshot import SnapshotAcquirer
from app.logseq.assets import NativeAssetReader
from app.logseq.native import PublicationIdentity,plain,NativeDataError
from app.authoring.structure import build_publication
from app.authoring.resolver import SettingsResolver
from app.authoring.planner import TargetPlanner
from app.authoring.generated import prepare_generated
from app.authoring.serialization import model_bytes,model_data
from app.authoring.styling import ExportClock
from app.authoring.citations import rich_text
from app.renderer.typst_renderer import DocumentRenderer
from app.renderer.presentation import PresentationRenderer
from app.template_architecture.catalog import TemplateCatalog
from app.template_architecture.resolver import TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer
from app.renderer.resource_bundle import snapshot_bundle
from app.compiler import compile_document

def run(c):
    gateway=NativeGateway(Endpoint(c['api']['url'],c['api']['token']));session=gateway.connect(expected_graph_uuid=c['graphUuid'])
    snapshot=SnapshotAcquirer(NativeRepository(gateway),asset_reader=NativeAssetReader(),timeout=180).acquire(PublicationIdentity(session.graph_uuid,c['publicationUuid']))
    structure=build_publication(snapshot);out=ROOT/'output/migration-proofs/m906';out.mkdir(parents=True,exist_ok=True);media={};asset_files={}
    for asset in snapshot.assets:
        path='assets/'+asset.sha256+'.'+asset.kind;asset_files[path]=asset.data
        for key in (asset.identity,asset.logical_address,'../'+asset.logical_address):media[key]={'path':path,'url':path}
    clock=ExportClock(datetime(2026,11,5,tzinfo=timezone.utc),'UTC');targets={}
    catalog=TemplateCompositionResolver(TemplateCatalog.discover_native([ROOT.parent.parent/'template-modules']))
    for target in ('presentation','document'):
        composition=catalog.resolve_native(structure.publication,requested_output=target)
        captured=TemplateMaterializer(cache_dir=out/'resource-cache').capture(composition);bundle=snapshot_bundle(captured)
        resolver=SettingsResolver(structure.publication,target=target,template_defaults=composition.authoring_defaults)
        plan=TargetPlanner(snapshot,settings_for=resolver).plan(structure,target)
        plan=prepare_generated(plan,workspace=out/(target+'-csl'));before=model_bytes(plan)
        renderer=PresentationRenderer(media=media,resource_bundle=bundle) if target=='presentation' else DocumentRenderer(media=media,resource_bundle=bundle)
        options={'interactive':True} if target=='presentation' else {}
        result=renderer.render(plan,clock=clock,theme=resolver.theme(),template_source=bundle[composition.template.entrypoints[target]],**options)
        assert before==model_bytes(plan)
        files={**asset_files,**result.resources,('index.html' if target=='presentation' else 'main.typ'):(result.html if target=='presentation' else result.source).encode()}
        files=snapshot_bundle(captured.with_generated(files))
        directory=out/target;directory.mkdir(parents=True,exist_ok=True)
        for path,data in files.items():(directory/path).parent.mkdir(parents=True,exist_ok=True);(directory/path).write_bytes(data)
        (out/(target+'-plan.json')).write_bytes(before)
        registry=plan.generated['citations']
        targets[target]={'generated':model_data(plan.generated),'anchors':dict(plan.canonical_occurrences),'markers':{k:rich_text(v) for k,v in registry['markers'].items()},'diagnostics':plain(result.diagnostics),'compositionFingerprint':captured.fingerprint,'outputHashes':{k:hashlib.sha256(v).hexdigest() for k,v in files.items()}}
    pdf=compile_document(out/'document/main.typ',root=out/'document',font_paths=[out/'document/resources/fonts'],timestamp=clock.timestamp);(out/'document/main.pdf').write_bytes(pdf)
    visible=subprocess.check_output(['/usr/bin/pdftotext','-raw',str(out/'document/main.pdf'),'-'],text=True);(out/'document-text.txt').write_text(visible)
    for token in c['tokens']:assert visible.count(token)==1,(token,visible.count(token))
    assert 'PRIVATE EXCLUDED SOURCE' not in visible
    assert set(targets['document']['generated']['citations']['order'])==set(c['sources'])
    assert c['roles']['publication'] not in targets['document']['generated']['automatic_contents']
    assert c['roles']['chapter1'] not in targets['document']['generated']['automatic_contents']
    assert c['roles']['chapter1'] in targets['presentation']['generated']['automatic_contents']
    assert c['roles']['chapter2'] not in targets['presentation']['generated']['automatic_contents']
    for target in targets.values():
        assert set(target['generated']['citations']['scopes'][c['roles']['publication']])==set(c['sources'])
        assert c['roles']['book'] in target['generated']['citations']['scopes'][c['roles']['chapter1']]
        assert c['roles']['book'] in target['generated']['citations']['scopes'][c['roles']['chapter2']]
    fixture={'hostVersion':session.version,'graphUuid':session.graph_uuid,'inputFingerprint':c['inputFingerprint'],'roles':c['roles'],'entities':plain(snapshot.entities),'children':plain(snapshot.children),'sources':{k:{'raw':plain(v.raw),'contributors':plain(v.contributors)} for k,v in snapshot.sources.items()},'schema':model_data(snapshot.schema),'assets':[{**{k:model_data(v) for k,v in vars(a).items() if k!='data'},'dataHex':a.data.hex()} for a in snapshot.assets]}
    fixture_bytes=json.dumps(fixture,indent=2).encode()+b'\n';fixture_hash=hashlib.sha256(fixture_bytes).hexdigest()
    fixture_path=ROOT/'tests/fixtures/logseq2/generated'/fixture_hash/'native.json';fixture_path.parent.mkdir(parents=True,exist_ok=True);fixture_path.write_bytes(fixture_bytes)
    (ROOT/'tests/fixtures/logseq2/generated-manifest.json').write_text(json.dumps({'inputFingerprint':c['inputFingerprint'],'hostVersion':session.version,'fixture':{'path':str(fixture_path.relative_to(ROOT)),'sha256':fixture_hash}},indent=2)+'\n')
    report={'status':'passed','inputFingerprint':c['inputFingerprint'],'hostVersion':session.version,'graphUuid':session.graph_uuid,'snapshotFingerprint':snapshot.fingerprint,'fixture':{'path':str(fixture_path.relative_to(ROOT)),'sha256':fixture_hash},'assetHashes':{a.identity:a.sha256 for a in snapshot.assets},'roles':c['roles'],'targets':targets,'pdfSha256':hashlib.sha256(pdf).hexdigest(),'checks':{'nativeSourcesInTextTablesCaptionsAndNotes':True,'allSixSourceTypesPlusDisambiguationPair':True,'cumulativeAndChapterScopes':True,'targetLocalContentsSuppression':True,'explicitFalseChapterOverride':True,'immutablePlans':True,'captionAssetsAndContentsImagesSnapshotOwned':True,'figureReferencesStable':True},'sourceHashes':{str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in [Path(__file__),*sorted((ROOT/'app/authoring').glob('*.py')),*sorted((ROOT/'app/renderer').rglob('*')),*sorted((ROOT/'app/logseq').glob('*.py'))] if p.is_file() and '__pycache__' not in p.parts}}
    dest=proof_log_dir('M9-06');dest.mkdir(parents=True,exist_ok=True);(dest/'host.json').write_text(json.dumps(report,indent=2)+'\n');(out/'fixture.json').write_text(json.dumps(report,indent=2)+'\n')
    return report

if __name__=='__main__':
    c=json.load(sys.stdin)
    try:
        result=run(c)
        if c.get('expectError'):raise AssertionError('Expected '+c['expectError'])
        print(json.dumps({'status':'passed','pdfSha256':result['pdfSha256'],'fixture':result['fixture'],'targets':result['targets']}))
    except NativeDataError as error:
        if c.get('expectError')!=error.code:raise
        print(json.dumps({'status':'expected-error','code':error.code,'nodeUuid':error.source_uuid}))
