"""Rebuildable artifact index. Committed UUID pointers are the only authority."""
from dataclasses import dataclass
from pathlib import Path
from typing import NamedTuple
import json
import re
from app.contracts import immutable
from app.logseq.native import PublicationIdentity,NativeDataError,plain
from .publisher import GenerationPublisher,CommittedGeneration,atomic_json


class OutputPaths(NamedTuple):
    html_path: str | None
    pdf_path: str | None
    output_dir: str


@dataclass(frozen=True)
class ArtifactEntry:
    identity: PublicationIdentity
    generation: CommittedGeneration
    @property
    def name(self):return self.generation.manifest['displayTitle']
    @property
    def graph_uuid(self):return self.identity.graph_uuid
    @property
    def generation_id(self):return self.generation.build.generation_id if self.generation.build is not None else self.generation.manifest['generationId']
    @property
    def output_dir(self):return str(self.generation.directory)
    @property
    def created_at(self):return self.generation.manifest['createdAt']
    @property
    def target_states(self):return self.generation.manifest['targets']
    @property
    def artifact_type(self):return 'presentation' if self.has_html() else 'document'
    def path(self,target):
        record=self.target_states[target]
        return str(self.generation.directory/record['entrypoint']) if record['status'] in ('fresh','stale') else None
    @property
    def html_path(self):return self.path('presentation')
    @property
    def pdf_path(self):return self.path('document')
    def has_html(self):return self.html_path is not None
    def has_pdf(self):return self.pdf_path is not None
    @property
    def status_label(self):
        labels = []
        for name, target in self.target_states.items():
            label = ('HTML' if name == 'presentation' else 'PDF') + ': ' + target['status']
            if target.get('provenance') == 'carried-forward':
                label += ' · retained'
                if self.generation_id is not None:
                    label += ' ' + target['builtGeneration'][:8]
            labels.append(label)
        return '; '.join(labels)



@dataclass(frozen=True)
class ArtifactAction:
    identity: PublicationIdentity
    target: str
    path: Path
    generation_id: str | None
    built_generation: str
    snapshot_id: str
    freshness: str
    provenance: str


class ArtifactStore:
    def __init__(self,root=None,*,publisher=None):
        if publisher is None:
            if root is None:
                from app.config import get_user_config_dir
                root=Path(get_user_config_dir())/'artifacts'
            publisher=GenerationPublisher(root,cache_roots=[Path(root)/'.resource-cache'])
        self.publisher=publisher;self._entries={};self.diagnostics=[]
        self._index=self.publisher.root/'index.json';self._hidden_file=self.publisher.root/'dismissed.json'
        self.load()

    def _hidden(self):
        try:
            value=json.loads(self._hidden_file.read_bytes())
            return set(value) if isinstance(value,list) and all(isinstance(v,str) for v in value) else set()
        except (FileNotFoundError,ValueError):return set()

    def hidden_keys(self):return set(self._hidden())

    def load(self,*,include_hidden=False):
        """Read the Current builds; ``include_hidden`` also returns entries removed from the list."""
        entries={};diagnostics=[];hidden=set() if include_hidden else self._hidden()
        roots = {}
        try:
            for key, record in self.publisher.locations.read().items():
                if record['active'] or self.publisher.build_writer is not None:
                    graph, uuid = key.split('/')
                    roots[(graph, uuid)] = self.publisher.root / record['path']
        except (OSError, ValueError) as error:
            self._entries = {}
            self.diagnostics = [{'code': getattr(error, 'code', 'ARTIFACT_LOCATION_INTEGRITY_ERROR')}]
            return []
        registered = set(roots.values())
        for pointer_path in sorted(self.publisher.root.glob('*/*/current.json')):
            publication = pointer_path.parent
            if publication not in registered and re.fullmatch('[a-f0-9]{64}', publication.parent.name):
                roots.setdefault((publication.parent.name, publication.name), publication)
        for (graph, uuid), publication in roots.items():
            try:
                identity = self.publisher.resolve_identity(graph, uuid)
                generation = self.publisher.published(identity)
                if generation is not None and identity.key not in hidden:
                    entries[identity.key] = ArtifactEntry(identity, generation)
            except (OSError, ValueError, KeyError, TypeError) as error:
                diagnostics.append({'code':getattr(error,'code','ARTIFACT_INDEX_RECONCILIATION_ERROR'),'publicationPath':str(publication)})
        if include_hidden:
            return list(entries.values())
        self._entries=entries;self.diagnostics=diagnostics
        # This index is only a cache. No paths or action flags are loaded from it.
        atomic_json(self._index,{'version':2,'entries':[{'identity':entry.identity.key,
            'generationId':entry.generation_id,'pointerRevision':entry.generation.pointer['revision'],
            'manifestSha256':entry.generation.pointer['manifestSha256'],'displayTitle':entry.name}
            for entry in entries.values()]})
        return list(entries.values())

    def refresh_entries(self,identities):
        """Validate only the affected publications after completion.

        Each entry is reloaded from its own committed pointer; other
        publications are untouched. Full index reconciliation stays on the
        artifact browser's normal recovery path (`load`).
        """
        hidden=self._hidden()
        diagnostics=[]
        for identity in identities:
            key=identity.key
            try:
                current=self.publisher.published(identity)
                if current is None or key in hidden:
                    self._entries.pop(key,None)
                else:
                    self._entries[key]=ArtifactEntry(identity,current)
            except (OSError,ValueError,KeyError,TypeError) as error:
                self._entries.pop(key,None)
                diagnostics.append({'code':getattr(error,'code','ARTIFACT_INDEX_RECONCILIATION_ERROR'),'publicationPath':key})
        atomic_json(self._index,{'version':2,'entries':[{'identity':entry.identity.key,
            'generationId':entry.generation_id,'pointerRevision':entry.generation.pointer['revision'],
            'manifestSha256':entry.generation.pointer['manifestSha256'],'displayTitle':entry.name}
            for entry in self._entries.values()]})
        return diagnostics

    def get_all(self):return list(self._entries.values())
    def get_graphs(self):return sorted({entry.graph_uuid for entry in self._entries.values()})
    def get_by_graph(self,graph_uuid):return [e for e in self._entries.values() if e.graph_uuid==graph_uuid]
    def get(self,identity):
        # Always reconcile the clicked identity; an old UI row cannot resurrect
        # an output withdrawn after the list was displayed.
        current=self.publisher.published(identity)
        return ArtifactEntry(identity,current) if current is not None else None
    def action(self,identity,target):
        if target not in ('presentation','document'):raise NativeDataError('ARTIFACT_TARGET_INVALID')
        entry=self.get(identity)
        if entry is None:return None
        record=entry.target_states[target]
        if record['status'] not in ('fresh','stale'):return None
        return ArtifactAction(identity,target,Path(entry.path(target)),entry.generation_id,
                              record['builtGeneration'],record['snapshotId'],record['status'],record['provenance'])
    def remove(self,entry):
        hidden=self._hidden();hidden.add(entry.identity.key);atomic_json(self._hidden_file,sorted(hidden));self.load()
    def clear(self):
        atomic_json(self._hidden_file,sorted(self._hidden()|set(self._entries)));self.load()
