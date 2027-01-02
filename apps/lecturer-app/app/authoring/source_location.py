"""Source locations: readable paths from a captured Snapshot to a Diagnostic's node.

Pure: callers inject how a node's canonical kind is determined, so this module
needs no decoder, contract loader or host access.
"""
import re
from collections.abc import Callable,Mapping
from dataclasses import replace
from .diagnostics import Diagnostic,SourceLocation

EXCERPT_LIMIT=60
_UNSAFE=re.compile('[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩]')


def excerpt(text,limit=EXCERPT_LIMIT):
    """Collapse whitespace, drop control/bidi-override characters, cut with an ellipsis."""
    value=' '.join(_UNSAFE.sub(' ',str(text or '')).split())
    return value if len(value)<=limit else value[:limit-1].rstrip()+'…'


class SourceLocator:
    def __init__(self,snapshot,kind_of:Callable[[dict],str|None]):
        self.snapshot=snapshot;self._kind_of=kind_of;self._kinds={}
        self.rows={row['uuid']:row for row in snapshot.entities.values() if isinstance(row,Mapping) and 'uuid' in row}
        self.parent={};self.order=[]
        pending=[snapshot.root_uuid];seen=set()
        while pending:  # depth-first, native order
            uuid=pending.pop()
            if uuid in seen:continue
            seen.add(uuid);self.order.append(uuid)
            children=tuple(snapshot.children.get(uuid,()))
            for child in children:self.parent.setdefault(child,uuid)
            pending.extend(reversed(children))
        self.position={uuid:i for i,uuid in enumerate(self.order)}
        self.references=dict(getattr(snapshot,'slide_references',None) or {})
        chapters=[u for u in self.order if self.kind(u)=='chapter']
        self.chapter_numbers={u:i+1 for i,u in enumerate(chapters)}

    def kind(self,uuid):
        if uuid not in self._kinds:
            row=self.rows.get(uuid)
            try:self._kinds[uuid]=self._kind_of(row) if row is not None else None
            except Exception:self._kinds[uuid]=None
        return self._kinds[uuid]

    def title(self,uuid):
        row=self.rows.get(uuid) or {}
        return excerpt(row.get('title') or row.get('name') or '')

    def _slide(self,uuid):
        return (self.references.get(uuid),self.title(uuid))

    def _pane_number(self,uuid):
        """Count panes in the author's Browser outline, including Groups and hidden tabs."""
        current=uuid
        while (parent:=self.parent.get(current)) in self.position and self.position[parent]<self.position[current]:
            if self.kind(parent)=='browser':
                entries=self.order[self.position[parent]+1:self.position[uuid]+1]
                return sum(self.kind(child)=='browser-pane' for child in entries)
            if self.kind(parent)!='group':break
            current=parent
        return None

    def locate(self,node_uuid,field_key=None):
        if not node_uuid:return None
        chain=[];current=node_uuid;guard=set()
        while current is not None and current not in guard:
            guard.add(current);chain.append(current);current=self.parent.get(current)
        known=node_uuid in self.position
        chapter=next((u for u in chain if self.kind(u)=='chapter'),None) if known else None
        slide=next((u for u in chain if self.kind(u)=='slide'),None) if known else None
        relation='inside'
        if known and slide is None and node_uuid!=self.snapshot.root_uuid and self.kind(node_uuid)!='chapter':
            before=self.order[:self.position[node_uuid]]
            slide=next((u for u in reversed(before) if self.kind(u)=='slide'),None)
            relation='after'
        structural=node_uuid in (slide if relation=='inside' else None,chapter,self.snapshot.root_uuid)
        field_title=None
        if field_key:
            prop=(getattr(getattr(self.snapshot,'schema',None),'properties',None) or {}).get(field_key)
            field_title=excerpt(prop.get('title') or prop.get('name') or '') if isinstance(prop,Mapping) else None
            field_title=field_title or None
        return SourceLocation(
            node_uuid=node_uuid,
            publication_title=self.title(self.snapshot.root_uuid),
            chapter=(self.chapter_numbers[chapter],self.title(chapter)) if chapter else None,
            slide=self._slide(slide) if slide else None,
            relation=relation,
            excerpt='' if structural or not known else self.title(node_uuid),
            field_key=field_key,field_title=field_title)

    def attach(self,diagnostic:Diagnostic)->Diagnostic:
        if diagnostic.location is not None or not diagnostic.node_uuid:return diagnostic
        try:location=self.locate(diagnostic.node_uuid,diagnostic.field)
        except Exception:return diagnostic  # reporting never fails because of a location
        if diagnostic.code=='BROWSER_DESTINATION_REQUIRED' and diagnostic.node_uuid in self.position:
            number=self._pane_number(diagnostic.node_uuid)
            if number:
                diagnostic=replace(diagnostic,params={**diagnostic.params,'pane_number':number})
        return replace(diagnostic,location=location)
