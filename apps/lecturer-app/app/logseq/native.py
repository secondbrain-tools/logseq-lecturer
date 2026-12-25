"""Small native boundary values shared by repository and immutable snapshots."""
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
import hashlib,json
from uuid import UUID

def plain(value):
    # Most leaves in a publication manifest are strings or byte counts.
    if type(value) is str or type(value) is int or value is None:
        return value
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


# ignore-irrelevant-watch-changes: when Logseq recorded a row says nothing about its
# content, and no export reads these fields. Every other field still counts.
VOLATILE_FIELDS=frozenset({'updated-at','created-at'})

def _volatile(field):
    return str(field).rsplit('/',1)[-1].lstrip(':') in VOLATILE_FIELDS

def stable(value):
    """The value without volatile fields, at every depth."""
    if isinstance(value,Mapping):
        return {key:stable(item) for key,item in value.items() if not _volatile(key)}
    if isinstance(value,(list,tuple)):
        return [stable(item) for item in value]
    return value


@dataclass(frozen=True)
class ConfirmedEdit:
    key: str
    session: object
    previous_hash: str | None
    row: Mapping
    outline: Mapping | None = field(default=None, repr=False, compare=False)
    # Additional rows from the same complete observation. None denotes insertion.
    additional: tuple[tuple[int, str | None], ...] = field(default=(), repr=False)


@dataclass(frozen=True)
class AutoUpdate:
    """Process-local observation with a bounded tuple of cancelled worker inputs."""
    token: object = field(default_factory=object)
    previous: object = None
    edit: ConfirmedEdit | None = None
    template_revision: object = None
    pending_template_revision: Callable[[], object | None] | None = field(default=None, repr=False, compare=False)
    # A full scan can confirm the same observation across a notice interruption.
    reconciled_previous: object | None = None
    superseded: tuple["AutoUpdate", ...] = field(default=(), repr=False, compare=False)

    def follows(self, token):
        return token is not None and (token is self.previous or token is self.reconciled_previous)

    def edits_since(self, token):
        edits = []
        expected = self.token
        for observation in (self, *reversed(self.superseded)):
            if observation.token is not expected or observation.edit is None:
                break
            edits.append(observation.edit)
            if observation.follows(token):
                return tuple(reversed(edits))
            expected = observation.previous
        return ()
