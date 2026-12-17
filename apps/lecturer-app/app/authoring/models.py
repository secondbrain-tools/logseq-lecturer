"""Immutable canonical models. Native numeric entity IDs stop at the snapshot."""
from __future__ import annotations
from dataclasses import dataclass,field
from enum import Enum
import hashlib,json
from collections.abc import Mapping
from app.contracts import immutable
from app.logseq.native import PublicationIdentity,native_uuid,NativeDataError

class Target(str,Enum):
    PRESENTATION='presentation'
    DOCUMENT='document'

class Presence(str,Enum):
    MISSING='missing'
    INHERIT='inherit'
    VALUE='value'

@dataclass(frozen=True)
class Provenance:
    source_uuid:str
    field_key:str
    level:str='local-shared'
    def __post_init__(self):object.__setattr__(self,'source_uuid',native_uuid(self.source_uuid))

@dataclass(frozen=True)
class FieldValue:
    state:Presence
    value:object=None
    provenance:Provenance|None=None
    def __post_init__(self):
        object.__setattr__(self,'state',Presence(self.state));object.__setattr__(self,'value',immutable(self.value))
        if self.state!=Presence.VALUE and self.value is not None:raise ValueError('NONVALUE_PAYLOAD')

@dataclass(frozen=True)
class InvalidField:
    code:str
    provenance:Provenance

class PartKind(str,Enum):
    MARKDOWN='markdown'
    CODE='code'
    MATH='math'
    IMAGE='image'
    VIDEO='video'
    DIAGRAM='diagram'
    REFERENCE='reference'
    CITATION='citation'
    MACRO='macro'

@dataclass(frozen=True)
class ContentPart:
    kind:PartKind
    text:str=''
    target_uuid:str|None=None
    asset_identity:str|None=None
    language:str|None=None
    block:bool=False
    source_range:tuple[int,int]|None=None
    macro:str|None=None
    href:str|None=None
    authored_label:bool=False
    def __post_init__(self):
        object.__setattr__(self,'kind',PartKind(self.kind))
        if self.target_uuid is not None:object.__setattr__(self,'target_uuid',native_uuid(self.target_uuid))
        if self.kind in (PartKind.REFERENCE,PartKind.CITATION) and self.target_uuid is None:raise ValueError('REFERENCE_IDENTITY_REQUIRED')
        if self.kind in (PartKind.IMAGE,PartKind.VIDEO,PartKind.DIAGRAM) and not self.asset_identity:raise ValueError('ASSET_IDENTITY_REQUIRED')

@dataclass(frozen=True)
class ContentNode:
    source_uuid:str
    kind:str
    title:str
    fields:Mapping=field(default_factory=dict)
    parts:tuple[ContentPart,...]=()
    children:tuple[ContentNode,...]=()
    def __post_init__(self):
        object.__setattr__(self,'source_uuid',native_uuid(self.source_uuid));object.__setattr__(self,'fields',immutable(dict(self.fields)));object.__setattr__(self,'parts',tuple(self.parts));object.__setattr__(self,'children',tuple(self.children))
        if any(not isinstance(v,(FieldValue,InvalidField)) for v in self.fields.values()) or any(not isinstance(v,ContentPart) for v in self.parts) or any(not isinstance(v,ContentNode) for v in self.children):raise TypeError('CANONICAL_NODE_TYPES_REQUIRED')
        if len({c.source_uuid for c in self.children})!=len(self.children):raise ValueError('DUPLICATE_AUTHORED_CHILD')

@dataclass(frozen=True)
class AuthoringPublication:
    identity:PublicationIdentity
    root:ContentNode
    snapshot_id:str
    snapshot_fingerprint:str
    metadata:Mapping=field(default_factory=dict)
    sources:Mapping=field(default_factory=dict)
    def __post_init__(self):
        if self.root.source_uuid!=self.identity.publication_uuid or self.root.kind!='publication':raise ValueError('PUBLICATION_ROOT_IDENTITY')
        object.__setattr__(self,'metadata',immutable(dict(self.metadata)));object.__setattr__(self,'sources',immutable(dict(self.sources)))
        def visit(node,ancestors,seen):
            if node.source_uuid in ancestors:raise NativeDataError('AUTHORING_CONTAINMENT_CYCLE',node.source_uuid)
            if node.source_uuid in seen:raise NativeDataError('AUTHORING_DUPLICATE_SOURCE',node.source_uuid)
            seen.add(node.source_uuid)
            for child in node.children:visit(child,ancestors|{node.source_uuid},seen)
        visit(self.root,set(),set())

@dataclass(frozen=True)
class OccurrenceIdentity:
    publication:PublicationIdentity
    target:Target
    source_uuid:str
    placement_chain:tuple[str,...]
    generated_step_key:str='authored'
    def __post_init__(self):
        object.__setattr__(self,'target',Target(self.target));object.__setattr__(self,'source_uuid',native_uuid(self.source_uuid));object.__setattr__(self,'placement_chain',tuple(native_uuid(v) for v in self.placement_chain))
        if not self.placement_chain or self.placement_chain[0]!=self.publication.publication_uuid or self.placement_chain[-1]!=self.source_uuid or not self.generated_step_key:raise ValueError('OCCURRENCE_PLACEMENT_INVALID')
    @property
    def anchor(self):
        value=['logseq-lecturer-occurrence-v1',self.publication.graph_uuid,self.publication.publication_uuid,self.target.value,self.source_uuid,list(self.placement_chain),self.generated_step_key]
        return 'occ-'+hashlib.sha256(json.dumps(value,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()

@dataclass(frozen=True)
class PlannedNode:
    source:ContentNode
    occurrence:OccurrenceIdentity
    settings:Mapping=field(default_factory=dict)
    children:tuple[PlannedNode,...]=()
    notes:tuple[PlannedNode,...]=()
    def __post_init__(self):
        if self.source.source_uuid!=self.occurrence.source_uuid:raise ValueError('PLANNED_SOURCE_IDENTITY')
        object.__setattr__(self,'settings',immutable(dict(self.settings)));object.__setattr__(self,'children',tuple(self.children));object.__setattr__(self,'notes',tuple(self.notes))

@dataclass(frozen=True)
class OutputPlan:
    publication:AuthoringPublication
    target:Target
    roots:tuple[PlannedNode,...]
    canonical_occurrences:Mapping=field(default_factory=dict)
    generated:Mapping=field(default_factory=dict)
    diagnostics:tuple=()
    enabled:bool=True
    def __post_init__(self):
        object.__setattr__(self,'target',Target(self.target));object.__setattr__(self,'roots',tuple(self.roots));object.__setattr__(self,'canonical_occurrences',immutable(dict(self.canonical_occurrences)));object.__setattr__(self,'generated',immutable(dict(self.generated)));object.__setattr__(self,'diagnostics',tuple(self.diagnostics))
        seen=set()
        def visit(node):
            if node.occurrence.publication!=self.publication.identity or node.occurrence.target!=self.target:raise ValueError('OUTPUT_OCCURRENCE_SCOPE')
            key=node.occurrence.anchor
            if key in seen:raise NativeDataError('OCCURRENCE_COLLISION',node.source.source_uuid)
            seen.add(key)
            for child in (*node.children,*node.notes):visit(child)
        for node in self.roots:visit(node)
