"""Small native boundary values shared by repository and immutable snapshots."""
from collections.abc import Mapping
from dataclasses import dataclass
import hashlib,json
from uuid import UUID

def plain(value):
    if isinstance(value,Mapping):return {k:plain(v) for k,v in value.items()}
    if isinstance(value,(list,tuple)):return [plain(v) for v in value]
    return value

def canonical(value):return json.dumps(plain(value),sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def fingerprint(value):return hashlib.sha256(canonical(value)).hexdigest()
def native_uuid(value):return str(UUID(str(value)))
def entity_id(value):return value.get('id') if isinstance(value,Mapping) else value

@dataclass(frozen=True,order=True)
class PublicationIdentity:
    graph_uuid:str
    publication_uuid:str
    def __post_init__(self):
        object.__setattr__(self,'graph_uuid',native_uuid(self.graph_uuid));object.__setattr__(self,'publication_uuid',native_uuid(self.publication_uuid))
    @property
    def key(self):return self.graph_uuid+'/'+self.publication_uuid

@dataclass(frozen=True)
class NativeDiagnostic:
    code:str
    source_uuid:str|None=None
    severity:str='error'
    message:str=''

class NativeDataError(ValueError):
    def __init__(self,code,source_uuid=None,*,field=None,target=None,detail=None):
        self.code,self.source_uuid,self.field,self.target=code,source_uuid,field,target
        super().__init__(code+(' ('+source_uuid+')' if source_uuid else '')+(': '+detail if detail else ''))

def native_display_type(row):
    """DB display semantics survive Logseq's removal of imported Markdown fences."""
    value=row.get(':logseq.property.node/display-type')
    return value.removeprefix(':') if isinstance(value,str) else None
