"""Replay exact SDK-created Logseq rows; no synthetic native-property seeding."""
import hashlib,json
from pathlib import Path
from uuid import uuid5,NAMESPACE_URL
from app.contracts import immutable
from app.logseq.native import PublicationIdentity
from app.logseq.gateway import HostSession
from app.logseq.repository import SchemaBindings
from app.logseq.snapshot import NativeSnapshot,SourceRecordInput
from app.logseq.assets import SnapshotAsset

def load_fixture():
    root=Path(__file__).parents[2];manifest=json.loads((root/'tests/fixtures/logseq2/generated-manifest.json').read_text());data=(root/manifest['fixture']['path']).read_bytes()
    assert hashlib.sha256(data).hexdigest()==manifest['fixture']['sha256'];raw=json.loads(data)
    schema=raw['schema'];bindings=SchemaBindings(immutable({int(k):v for k,v in schema['entities'].items()}),immutable(schema['types']),immutable(schema['properties']),immutable(schema['choices']))
    identity=PublicationIdentity(raw['graphUuid'],raw['roles']['publication']);session=HostSession(str(uuid5(NAMESPACE_URL,'native-generated-fixture')),identity.graph_uuid,'/unused-native-fixture',raw['hostVersion'],())
    assets=[]
    for value in raw['assets']:
        value=dict(value);data=bytes.fromhex(value.pop('dataHex'));assert hashlib.sha256(data).hexdigest()==value['sha256'];value['owner_uuids']=tuple(value['owner_uuids']);assets.append(SnapshotAsset(**value,data=data))
    sources={k:SourceRecordInput(k,immutable(v['raw']),tuple(immutable(c) for c in v['contributors'])) for k,v in raw['sources'].items()}
    snapshot=NativeSnapshot(str(uuid5(NAMESPACE_URL,manifest['fixture']['sha256'])),identity,session,identity.publication_uuid,immutable({int(k):v for k,v in raw['entities'].items()}),immutable(raw['children']),bindings,immutable({}),immutable(sources),None,(),manifest['fixture']['sha256'],1,tuple(assets))
    return snapshot,raw
