"""Build authored containment without title slicing or implicit slide creation."""
from dataclasses import dataclass,replace
from app.contracts import load_contracts
from app.logseq.native import NativeDataError
from .models import AuthoringPublication
from .native_adapter import NativeAdapter
from .sources import read_sources

@dataclass(frozen=True)
class PublicationStructure:
    publication:AuthoringPublication
    diagnostics:tuple
    presentation_placement_required:tuple[str,...]

def build_publication(snapshot,normalized=None):
    normalized=normalized or NativeAdapter(snapshot).normalize();types={t['key']:t for t in load_contracts()['authoring-contract.json']['types']};seen=set();placement=[]
    def build(uuid,nearest_structure,ancestors):
        if uuid in ancestors:raise NativeDataError('AUTHORING_CONTAINMENT_CYCLE',uuid)
        if uuid in seen:raise NativeDataError('AUTHORING_DUPLICATE_SOURCE',uuid)
        if len(ancestors)>=128:raise NativeDataError('AUTHORING_DEPTH_LIMIT',uuid)
        seen.add(uuid);node=normalized.nodes.get(uuid)
        if node is None:raise NativeDataError('AUTHORING_NODE_MISSING',uuid)
        contexts=types[node.kind]['contexts']
        # A Logo outside its Design profile is left out with a notice (TargetPlanner).
        if uuid!=snapshot.root_uuid and contexts and nearest_structure not in contexts and node.kind!='logo':raise NativeDataError('AUTHORING_CONTEXT_INVALID',uuid)
        if node.kind=='publication' and uuid!=snapshot.root_uuid:raise NativeDataError('NESTED_PUBLICATION_UNSUPPORTED',uuid)
        if node.kind in ('publication-group','source','source-contributor','design-profile'):raise NativeDataError('AUTHORING_CONTENT_TYPE_UNSUPPORTED',uuid)
        if node.kind not in ('publication','chapter','slide') and nearest_structure in ('publication','chapter'):placement.append(uuid)
        next_structure=node.kind if node.kind in ('publication','chapter','slide') else nearest_structure
        children=tuple(build(child,next_structure,ancestors|{uuid}) for child in snapshot.children.get(uuid,()))
        return replace(node,children=children)
    root=build(snapshot.root_uuid,None,set())
    metadata={'title':root.title,'authored':{key:value for key,value in root.fields.items() if key in ('author','subtitle','description','date_mode','publication_date','date_label','structure','numbering')}}
    publication=AuthoringPublication(snapshot.identity,root,snapshot.snapshot_id,snapshot.fingerprint,metadata=metadata,sources={uuid:{'graphUuid':snapshot.identity.graph_uuid,'sourceUuid':uuid} for uuid in snapshot.sources})
    return PublicationStructure(publication,normalized.diagnostics,tuple(placement))
