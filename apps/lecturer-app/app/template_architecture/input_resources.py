"""The native inputs of one job as owned resources of its composition."""
from dataclasses import replace
from importlib import resources
import hashlib
import json
from app.contracts import load_contracts
from app.authoring.serialization import model_bytes
from app.authoring.models import OutputPlan
from app.logseq.snapshot import NativeSnapshot
from app.logseq.native import NativeDataError
from .models import ArtifactManifest,ArtifactType

def bind_native_inputs(composition,captured,snapshot,plan,*,tools=None,verify_hashes=False):
    if not isinstance(snapshot,NativeSnapshot) or not isinstance(plan,OutputPlan) or snapshot.identity!=plan.publication.identity or snapshot.fingerprint!=plan.publication.snapshot_fingerprint:raise NativeDataError('NATIVE_INPUT_PLAN_SNAPSHOT_MISMATCH')
    files={};roles={};static={};static_roles={}
    def add(role,path,data):
        files[path]=data;roles.setdefault(role,[]).append(path)
    registry=plan.generated.get('citations',{})
    if registry.get('order'):
        if set(registry['order'])!=set(plan.generated['source_records']) or set(registry['markers'])!=set(registry['order']) or set(registry['entries'])!=set(registry['order']):raise NativeDataError('CITATION_REGISTRY_MEMBERSHIP')
        add('citation-registry','resources/inputs/citation-registry.json',model_bytes({k:v for k,v in registry.items() if k!='entries'}))
        add('formatted-entries','resources/inputs/formatted-entries.json',model_bytes(registry['entries']))
        data=resources.files('app.contracts').joinpath('source-record-contract.json').read_bytes()
        if verify_hashes and hashlib.sha256(data).hexdigest()!=load_contracts()['manifest']['files']['source-record-contract.json']:raise NativeDataError('CONTRACT_DIGEST_MISMATCH')
        static['resources/producers/source-record-contract.json']=data;static_roles['source-contract']='resources/producers/source-record-contract.json'
    if plan.target.value=='document':
        for asset in snapshot.assets:
            role='video-snapshot' if asset.kind in ('mp4','webm','mov') else 'drawio-snapshot' if asset.kind=='drawio' else None
            if role is None:continue
            if hashlib.sha256(asset.data).hexdigest()!=asset.sha256:raise NativeDataError('ASSET_CACHE_INTEGRITY_ERROR')
            add(role,'resources/inputs/assets/'+asset.sha256+'.'+asset.kind,asset.data)
            converter_role='poster-converter' if role=='video-snapshot' else 'diagram-converter'
            tool='ffmpeg' if role=='video-snapshot' else 'drawio'
            if tools is None or tool not in tools:raise NativeDataError('QUALIFIED_TOOL_DESCRIPTOR_REQUIRED')
            descriptor='resources/producers/'+tool+'-tool.json';static[descriptor]=json.dumps(tools[tool],sort_keys=True,separators=(',',':')).encode()
            static['resources/producers/media-converters.py']=resources.files('app.media').joinpath('converters.py').read_bytes();static_roles[converter_role]=['resources/producers/media-converters.py',descriptor]
    if not files:return composition,captured
    manifests=[]
    if static:
        producer=ArtifactManifest('lecturer-native-producers',ArtifactType.APP,resources=static_roles)
        captured=captured.with_owned(producer,static);manifests.append(producer)
    inputs=ArtifactManifest('lecturer-native-inputs',ArtifactType.APP,resources=roles)
    captured=captured.with_owned(inputs,files,generated=True);manifests.append(inputs)
    composition=replace(composition,core_artifacts=(*composition.core_artifacts,*manifests))
    return composition,captured
