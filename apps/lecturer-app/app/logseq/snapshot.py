"""Native publication data with optional bounded repeat-read consistency checks."""
from __future__ import annotations
from collections.abc import Mapping
import re
from dataclasses import dataclass,field,replace
from threading import Event
from time import monotonic
from uuid import uuid4
from app.contracts import immutable
from .gateway import HostSession,NativeGateway
from .repository import NativeRepository,SchemaBindings
from .native import PublicationIdentity,NativeDataError,entity_id,fingerprint,native_display_type,stable
from .decoding import NativeDecoder
from app.authoring.slide_reference import publication_references
from types import SimpleNamespace
from app.logseq.native_identity import field_ident,is_property_ident

REFERENCE_FIELDS = {
    'publication': ('outputs', 'chapter_start_mode'),
    'chapter': ('chapter_start_mode',),
    'slide': ('slide_type', 'include_in_toc'),
    'contents': ('contents_outputs', 'presentation_contents_mode', 'contents_scope', 'presentation_contents_depth'),
    'design-profile': ('chapter_start_mode',),
}
REFERENCE_KINDS = ('publication', 'slide', 'chapter', 'contents', 'design-profile',
                   'output-note', 'slide-background', 'block-background', 'logo')
PROFILE_FIELD = field_ident('design_profile')


@dataclass(frozen=True)
class Dependency:
    kind:str
    identity:str
    sha256:str

@dataclass(frozen=True)
class SourceRecordInput:
    uuid:str
    raw:Mapping
    contributors:tuple[Mapping,...]

@dataclass(frozen=True)
class NativeSnapshot:
    snapshot_id:str
    identity:PublicationIdentity
    session:HostSession
    root_uuid:str
    entities:Mapping
    children:Mapping
    schema:SchemaBindings
    references:Mapping
    sources:Mapping
    profile:Mapping|None
    dependencies:tuple[Dependency,...]
    fingerprint:str
    attempts:int
    assets:tuple=()
    slide_references:Mapping=field(default_factory=dict)
    slide_reference_fingerprint:str|None=None
    logos:tuple=()
    replanned:bool=field(default=False, compare=False)

def _metadata_digest(identity, dependencies, children, reference_digest, logos):
    return fingerprint({
        'graph': identity.graph_uuid, 'publication': identity.publication_uuid,
        'dependencies': [vars(value) for value in dependencies],
        'children': children, 'slideReferences': reference_digest,
        **({'logos': [row['uuid'] for row in logos]} if logos else {}),
    })


_REFERENCE = re.compile(r'\[\[[^\[\]]*\]\]|\(\([^()]*\)\)|\{\{[^{}]*\}\}|\]\([^()]*\)|logseq://\S+')


def _same_reference_text(before, after):
    # Edits around an existing link are common. Unbalanced or nested markup
    # falls back to native capture even if Logseq's refs have not caught up.
    if _REFERENCE.findall(before) != _REFERENCE.findall(after):
        return False
    for title in (before, after):
        remaining = _REFERENCE.sub('', title)
        if any(mark in remaining for mark in ('[[', '((', '{{', '](')):
            return False
    return True


def apply_text_edit(snapshots, edit, identity, session, schema, *, on_fallback=None):
    """Update all enabled projections together or request a normal acquisition."""
    def decline(reason):
        if on_fallback is not None:
            on_fallback(reason)
        return None

    if edit.key != identity.key or edit.session != session:
        return decline('publication or graph session changed')
    row = edit.row
    key, uuid = row['id'], row['uuid']
    if (uuid == identity.publication_uuid or key in schema.entities or ':logseq.property.asset/type' in row
            or not any(uuid in snapshot.children for snapshot in snapshots.values())):
        return decline('block is not ordinary outline text')
    result = {}
    for target, snapshot in snapshots.items():
        if (snapshot.session != session or snapshot.identity != identity or snapshot.schema is not schema
                or key in snapshot.references or uuid in snapshot.sources
                or any(c['id'] == key for source in snapshot.sources.values() for c in source.contributors)
                or snapshot.assets or any(logo['id'] == key for logo in snapshot.logos)
                or (snapshot.profile is not None and snapshot.profile['id'] == key)):
            return decline('target session, schema or dependency role changed')
        old = snapshot.entities.get(key)
        if old is None:
            # Excluded by target visibility and not even a metadata dependency.
            result[target] = replace(snapshot, snapshot_id=str(uuid4()))
            continue
        if uuid not in snapshot.children or old['uuid'] != uuid:
            return decline('block identity or placement changed')
        before, after = stable(old), stable(row)
        if fingerprint(before) != edit.previous_hash:
            return decline('previous block differs from the saved snapshot')
        titles = before.pop('title', None), after.pop('title', None)
        if titles[0] == titles[1] or not all(isinstance(t, str) for t in titles):
            return decline('no plain text change')
        # Logseq DB can return three copies of the same text. Only remove
        # exact mirrors from this comparison, never from the stored native row.
        for alias in ('content', 'full-title'):
            if alias in before or alias in after:
                if (before.pop(alias, None), after.pop(alias, None)) != titles:
                    return decline(f'{alias} differs from title')
        if before != after:
            return decline('structure, properties or references changed')
        if not _same_reference_text(*titles):
            return decline('inline references changed or are ambiguous')
        dependencies = tuple(replace(dep, sha256=fingerprint(row))
                             if dep.kind == 'node' and dep.identity == uuid else dep
                             for dep in snapshot.dependencies)
        digest = _metadata_digest(identity, dependencies, snapshot.children,
                                  snapshot.slide_reference_fingerprint, snapshot.logos)
        result[target] = replace(snapshot, snapshot_id=str(uuid4()), attempts=1,
                                 entities=immutable({**snapshot.entities, key: row}), replanned=False,
                                 dependencies=dependencies, fingerprint=digest)
    return result


def apply_outline_edit(repository, snapshots, edit, identity, session, schema, *, cancel, on_fallback):
    """Reproject the complete observed outline, including previously hidden branches."""
    def decline(reason):
        on_fallback(reason)
        return None

    block = edit.row['id']
    revisions = {block: edit.previous_hash, **dict(edit.additional)}
    if (edit.key != identity.key or edit.session != session or edit.outline.get(block) != edit.row
            or len(revisions) != 1 + len(edit.additional) or not revisions.keys() <= edit.outline.keys()
            or revisions.keys() & schema.entities.keys()):
        return decline('outline edit identity changed')
    uuids = {edit.outline[key]['uuid'] for key in revisions}
    if identity.publication_uuid in uuids or len(uuids) != len(revisions):
        return decline('outline edit identity changed')
    for snapshot in snapshots.values():
        if (snapshot.session != session or snapshot.identity != identity or snapshot.schema is not schema
                or snapshot.assets or revisions.keys() & snapshot.references.keys() or uuids & snapshot.sources.keys()):
            return decline('outline snapshot context changed')
        for key, old in snapshot.entities.items():
            if old.get('uuid') not in snapshot.children:
                continue
            if key in revisions:
                if old['uuid'] != edit.outline[key]['uuid'] or fingerprint(stable(old)) != revisions[key]:
                    return decline('previous block differs from the saved snapshot')
            elif key not in edit.outline or stable(old) != stable(edit.outline[key]):
                return decline('outline differs from the saved snapshot')
    # Only the current observation supplies outline rows. A read pass can
    # resolve new property values, source children and external dependencies.
    result = {}
    try:
        with repository.read_pass(session, cancel=cancel):
            for snapshot in snapshots.values():
                repository.seed_metadata(snapshot, session)
            for target in snapshots:
                acquirer = SnapshotAcquirer(repository, target=target)
                data = acquirer._capture_data(identity, session, cancel, monotonic()+acquirer.timeout,
                                              schema=schema, observed=edit.outline)
                result[target] = replace(data, snapshot_id=str(uuid4()), attempts=1, replanned=True)
    except NativeDataError as error:
        if cancel.is_set():
            raise
        return decline('outline requires full acquisition (' + error.code + ')')
    return result


class SnapshotAcquirer:
    def __init__(self,repository:NativeRepository,*,max_attempts=3,max_nodes=10000,timeout=90,asset_reader=None,target=None,verify_consistency=False):
        if not 1<=max_attempts<=5 or not 0<timeout<=300 or not 1<=max_nodes<=100000:raise ValueError('SNAPSHOT_BOUNDS_INVALID')
        self.repository=repository;self.gateway=repository.gateway;self.max_attempts=max_attempts;self.max_nodes=max_nodes;self.timeout=timeout;self.asset_reader=asset_reader
        if target not in (None,'presentation','document'):raise ValueError('SNAPSHOT_TARGET_INVALID')
        self.target=target;self.verify_consistency=verify_consistency
    @staticmethod
    def header_from_row(identity, session, schema, row):
        """Project the settings header from a validated Publication in a native pass."""
        entities=immutable({**schema.entities,row['id']:row});decoder=NativeDecoder(SimpleNamespace(entities=entities,schema=schema));decoder.field(row,'outputs')
        dependencies=tuple(Dependency('schema' if k in schema.entities else 'node',r['uuid'],fingerprint(r)) for k,r in sorted(entities.items()))
        digest=fingerprint({'graph':identity.graph_uuid,'publication':identity.publication_uuid,'dependencies':[vars(v) for v in dependencies]})
        return NativeSnapshot('',identity,session,row['uuid'],entities,immutable({row['uuid']:()}),schema,immutable({}),immutable({}),None,dependencies,digest,0,())

    def acquire_header(self,identity,*,cancel=None,timings=None):
        """Withdrawal validates graph, publication tag and outputs, without body/profile IO."""
        session=self.gateway.session
        if identity.graph_uuid!=session.graph_uuid:raise NativeDataError('SNAPSHOT_GRAPH_MISMATCH',identity.publication_uuid)
        deadline=monotonic()+self.timeout
        def record(label, start):
            now = monotonic()
            if timings is not None:
                timings[label] = timings.get(label, 0) + now - start
            return now
        def capture():
            start = monotonic()
            with self.repository.read_pass(session, cancel=cancel):
                start = record('graph checks', start)
                self._budget(session, cancel, deadline)
                schema = self.repository.schema(session=session, cancel=cancel)
                start = record('schema', start)
                row = self.repository.publication_root(identity, schema, session=session, cancel=cancel)
                start = record('publication and parents', start)
                result = self.header_from_row(identity, session, schema, row)
                start = record('decode and fingerprint', start)
            record('graph checks', start)
            return result
        for attempt in range(1,self.max_attempts+1):
            first=capture()
            if not self.verify_consistency:
                return replace(first,snapshot_id=str(uuid4()),attempts=attempt)
            second=capture()
            if first.fingerprint==second.fingerprint:
                self.gateway.assert_current(session,cancel=cancel);return replace(second,snapshot_id=str(uuid4()),attempts=attempt)
        raise NativeDataError('SNAPSHOT_UNSTABLE',identity.publication_uuid)
    def _included(self,row,schema):
        if self.target is None:return True
        decoder=NativeDecoder(SimpleNamespace(entities={**schema.entities,row['id']:row},schema=schema))
        value=decoder.field(row,'visibility');visibility=value['value'] if value['state']=='value' else 'show'
        if visibility not in ('show',self.target):return False
        if 'output-note' in decoder.kinds(row):
            value=decoder.field(row,'note_outputs');outputs=value['value'] if value['state']=='value' else ('presentation',)
            if self.target not in outputs:return False
        return True
    def _slide_references(self, root, outline, schema, profile, *, session, cancel, deadline):
        """Project numbering facts without adding hidden nodes to resource discovery."""
        repo = self.repository
        def kind(row):
            kinds = repo.kinds(row, schema)
            return next((key for key in REFERENCE_KINDS if key in kinds), 'block')

        # Retain only structural candidates and the ancestors needed to order
        # and evaluate them. A nested Lecture has a separate sequence.
        nodes = {}
        relevant = set()
        visited = {root['id']}
        stack = [(root, ())]
        while stack:
            parent, path = stack.pop()
            for row in outline.get(parent['id'], ()):
                key = row['id']
                if key in visited:
                    return {}, fingerprint('invalid outline')
                row_kind = kind(row)
                if row_kind == 'publication':
                    continue
                visited.add(key)
                if len(visited) > self.max_nodes or len(path) >= 127:
                    return {}, fingerprint('outline exceeds reference bounds')
                row_path = (*path, row.get('order'))
                nodes[key] = (row, row_kind, row_path, parent['id'])
                stack.append((row, row_path))
                if row_kind in ('chapter', 'slide', 'contents'):
                    relevant.add(key)
        for key in tuple(relevant):
            parent = nodes[key][3]
            while parent != root['id'] and parent not in relevant:
                relevant.add(parent)
                parent = nodes[parent][3]
        rows = [(root, 'publication'), *((nodes[key][0], nodes[key][1]) for key in sorted(relevant))]
        if profile is not None:
            rows.append((profile, 'design-profile'))
        inputs = {}
        for row, row_kind in rows:
            keys = ('visibility', *REFERENCE_FIELDS.get(row_kind, ()))
            inputs[row['id']] = {
                key: row[ident] for key in keys
                if (ident := field_ident(key)) in row
            }
        value_ids = {
            entity_id(ref) for values in inputs.values() for raw in values.values()
            for ref in (raw if isinstance(raw, (tuple, list)) else (raw,))
            if isinstance(ref, Mapping) and type(entity_id(ref)) is int and entity_id(ref) > 0
        } - schema.entities.keys()
        self._budget(session, cancel, deadline)
        values = repo.pull_ids(sorted(value_ids), session=session, cancel=cancel) if value_ids else {}
        decoder = NativeDecoder(SimpleNamespace(entities={**schema.entities, **values}, schema=schema))
        def fields(row):
            decoded = {}
            for key, raw in inputs[row['id']].items():
                refs = raw if isinstance(raw, (tuple, list)) else (raw,)
                if refs and all(isinstance(ref, Mapping) and
                                decoder.snapshot.entities.get(entity_id(ref), {}).get('ident')
                                == ':logseq.property/empty-placeholder' for ref in refs):
                    continue
                try:
                    value = decoder.field(row, key)
                except (NativeDataError, KeyError):
                    decoded[key] = 'unknown'
                    continue
                if value['state'] == 'value':
                    decoded[key] = value['value']
            if 'visibility' not in decoded and decoded.get('slide_type') == 'title':
                decoded['visibility'] = 'presentation'
            depth = decoded.get('presentation_contents_depth', 1)
            if depth != 'unknown' and not 1 <= depth <= 6:
                decoded['presentation_contents_depth'] = 'unknown'
            return decoded

        root_facts = {'uuid': root['uuid'], 'fields': fields(root)}
        profile_facts = fields(profile) if profile is not None else (
            {'chapter_start_mode': 'unknown'} if PROFILE_FIELD in root else {}
        )
        facts = []
        for key in sorted(relevant):
            row, row_kind, path, parent = nodes[key]
            parent_uuid = root['uuid'] if parent == root['id'] else nodes[parent][0]['uuid']
            facts.append({'uuid': row['uuid'], 'path': path, 'parent': parent_uuid,
                          'kind': row_kind, 'tagged': bool(row.get('tags')), 'fields': fields(row)})
        result = publication_references(root_facts, facts, profile_facts)
        return (result['slides'] if result else {}), fingerprint([root_facts, facts, profile_facts])

    def acquire(self,identity:PublicationIdentity,*,cancel:Event|None=None):
        session=self.gateway.session
        if identity.graph_uuid!=session.graph_uuid:raise NativeDataError('SNAPSHOT_GRAPH_MISMATCH',identity.publication_uuid)
        deadline=monotonic()+self.timeout
        for attempt in range(1,self.max_attempts+1):
            try:
                first=self._capture(identity,session,cancel,deadline)
                if not self.verify_consistency:
                    return replace(first,snapshot_id=str(uuid4()),attempts=attempt)
                second=self._capture(identity,session,cancel,deadline)
            except NativeDataError as error:
                if error.code=='ASSET_ACQUISITION_CHANGED':continue
                raise
            if first.fingerprint==second.fingerprint:
                self.gateway.assert_current(session,cancel=cancel)
                return replace(second,snapshot_id=str(uuid4()),attempts=attempt)
        raise NativeDataError('SNAPSHOT_UNSTABLE',identity.publication_uuid)
    def capture_once(self,identity,*,session=None,cancel=None,schema=None):
        """One fresh pass; callers own the surrounding repeat-read protocol."""
        session=session or self.gateway.session
        if identity.graph_uuid!=session.graph_uuid:raise NativeDataError('SNAPSHOT_GRAPH_MISMATCH',identity.publication_uuid)
        snapshot=self._capture(identity,session,cancel,monotonic()+self.timeout,schema=schema)
        return replace(snapshot,snapshot_id=str(uuid4()),attempts=1)
    def _budget(self,session,cancel,deadline):
        if monotonic()>deadline:raise NativeDataError('SNAPSHOT_TIMEOUT')
        self.gateway.assert_current(session,cancel=cancel,validate_host=False)
    def _logos(self,profile,schema,*,session,cancel):
        """The Logo blocks directly under the Design profile, in outline order.

        The other children are ignored. An empty line below a Logo block is no content.
        """
        repo=self.repository
        if profile is None or 'logo' not in schema.types:return ()
        logos=[row for row in repo.children_for([profile],session=session,cancel=cancel)[profile['uuid']] if 'logo' in repo.kinds(row,schema)]
        if logos:
            for uuid,rows in repo.children_for(logos,session=session,cancel=cancel).items():
                if any(str(row.get('title') or '').strip() or ':logseq.property.asset/type' in row for row in rows):raise NativeDataError('LOGO_SINGLE_IMAGE_REQUIRED',uuid)
        return tuple(logos)
    def _capture(self,identity,session,cancel,deadline,*,schema=None):
        with self.repository.read_pass(session,cancel=cancel):
            return self._capture_data(identity,session,cancel,deadline,schema=schema)
    def _capture_data(self,identity,session,cancel,deadline,*,schema=None,observed=None):
        repo=self.repository;self._budget(session,cancel,deadline)
        schema=schema or repo.schema(session=session,cancel=cancel)
        pages = repo.prefetch_lookup(identity, 'page', session=session, cancel=cancel) if observed is None else None
        root=repo.publication_root(identity,schema,session=session,cancel=cancel)
        rows={root['id']:root};children={root['uuid']:[]};pending=[root['id']] if self._included(root,schema) else [];seen=set()
        if observed is not None:
            page = root['id'] if 'name' in root else entity_id(root.get('page'))
            pages = {page: observed.values()}
        outline=repo.page_outline(root,session=session,cancel=cancel,prefetched=pages)
        profile_id=entity_id(root.get(PROFILE_FIELD))
        profile=None
        if type(profile_id) is int and profile_id>0:
            row=repo.pull_ids([profile_id],session=session,cancel=cancel).get(profile_id)
            if row is not None and 'design-profile' in repo.kinds(row,schema) and not repo.recycled(row,session=session,cancel=cancel):
                profile=row
        logos=self._logos(profile,schema,session=session,cancel=cancel)
        slide_references, reference_digest=self._slide_references(
            root,outline,schema,profile,session=session,cancel=cancel,deadline=deadline)
        if profile_id is not None and profile is None:
            raise NativeDataError('DESIGN_PROFILE_INVALID',root['uuid'])
        for depth in range(128):
            if not pending:break
            next_pending=[]
            for start in range(0,len(pending),100):
                self._budget(session,cancel,deadline);parents=pending[start:start+100]
                for parent in parents:
                    if parent in seen:raise NativeDataError('NATIVE_PARENT_CYCLE')
                    seen.add(parent)
                    if self.target is None and 'link' in rows[parent]:raise NativeDataError('NATIVE_EMBED_UNSUPPORTED',rows[parent]['uuid'])
                    children[rows[parent]['uuid']]=[]
                for row in (row for parent in parents for row in outline.get(parent,())):
                    if not repo.is_outline_node(row):continue
                    if not self._included(row,schema):continue
                    if row['id'] in rows:raise NativeDataError('NATIVE_PARENT_CYCLE',row['uuid'])
                    if self.target is None and 'link' in row:raise NativeDataError('NATIVE_EMBED_UNSUPPORTED',row['uuid'])
                    rows[row['id']]=row;next_pending.append(row['id']);children[rows[entity_id(row['parent'])]['uuid']].append(row['uuid'])
                    if len(rows)>self.max_nodes:raise NativeDataError('SNAPSHOT_NODE_LIMIT')
            pending=next_pending
        else:raise NativeDataError('NATIVE_PARENT_DEPTH')
        by_uuid={r['uuid']:r for r in rows.values()}
        for parent,uuids in children.items():
            orders=[by_uuid[v].get('order') for v in uuids]
            if any(not isinstance(v,str) for v in orders) or len(set(orders))!=len(orders):raise NativeDataError('NATIVE_ORDER_INVALID',parent)
            uuids.sort(key=lambda v:by_uuid[v]['order'])
        # Ordinary targets are metadata dependencies. Their bodies/children are
        # never added to publication children or recursive citation discovery.
        refs={entity_id(v) for row in (*rows.values(),*logos) if native_display_type(row) not in ('code','math') for v in row.get('refs',())};refs.difference_update(rows);refs.difference_update(schema.entities)
        external=dict(repo.pull_ids(sorted(refs),session=session,cancel=cancel))
        if set(external)!=refs:raise NativeDataError('REFERENCE_MISSING')
        sources={};support={**schema.entities,**external,**rows}
        if profile is not None:
            support[profile['id']]=profile
        support.update({row['id']:row for row in logos})
        # Load value nodes, source contributors, and visibility ancestry. No
        # recursive traversal of ordinary-reference targets is performed.
        # The recycle check reads ancestors into its own cache, never into the snapshot's rows.
        recycle_cache=dict(external)
        source_rows=[value for value in external.values() if 'source' in repo.kinds(value,schema) and not repo.recycled(value,session=session,cancel=cancel,ancestors=recycle_cache)]
        source_children=repo.children_for(source_rows,session=session,cancel=cancel)
        for value in source_rows:
            self._budget(session,cancel,deadline)
            contributors=tuple(v for v in source_children[value['uuid']] if 'source-contributor' in repo.kinds(v,schema))
            sources[value['uuid']]=SourceRecordInput(value['uuid'],value,contributors)
            support.update({v['id']:v for v in contributors})
        ancestry=[entity_id(v.get('parent')) for v in [*external.values(),root] if entity_id(v.get('parent')) is not None];ancestor_seen=set()
        for _ in range(128):
            if not ancestry:break
            self._budget(session,cancel,deadline);wanted=[v for v in ancestry if v not in support and v not in ancestor_seen];ancestor_seen.update(ancestry)
            found=repo.pull_ids(wanted,session=session,cancel=cancel);support.update(found)
            ancestry=[entity_id(v.get('parent')) for v in found.values() if entity_id(v.get('parent')) is not None]
        else:raise NativeDataError('REFERENCE_ANCESTRY_DEPTH')
        for target in [*external.values(),root]:
            seen_ancestors=set();node=target
            for _ in range(128):
                parent_id=entity_id(node.get('parent'))
                if parent_id is None:break
                if parent_id in seen_ancestors:raise NativeDataError('REFERENCE_ANCESTRY_CYCLE',target['uuid'])
                seen_ancestors.add(parent_id);node=support.get(parent_id)
                if node is None:raise NativeDataError('REFERENCE_ANCESTRY_MISSING',target['uuid'])
            else:raise NativeDataError('REFERENCE_ANCESTRY_DEPTH',target['uuid'])
        value_nodes=set()
        for _ in range(8):
            wanted=set()
            for row in support.values():
                for key,value in row.items():
                    if is_property_ident(key):
                        for ref in value if isinstance(value,(list,tuple)) else [value]:
                            if isinstance(ref,Mapping) and type(ref.get('id')) is int:
                                value_nodes.add(ref['id'])
                                if ref['id'] not in support:wanted.add(ref['id'])
            self._budget(session,cancel,deadline)
            if wanted:
                found=repo.pull_ids(sorted(wanted),session=session,cancel=cancel)
                if set(found)!=wanted:raise NativeDataError('NATIVE_PROPERTY_VALUE_MISSING')
                support.update(found)
            # Rich native property values (notably captions) own their refs on
            # the value node. Follow metadata references, never ordinary bodies.
            more={entity_id(ref) for key in value_nodes if key in support for ref in support[key].get('refs',())}-set(support)
            found=repo.pull_ids(sorted(more),session=session,cancel=cancel)
            if set(found)!=more:raise NativeDataError('REFERENCE_MISSING')
            support.update(found);external.update(found)
            for row in found.values():
                self._budget(session,cancel,deadline)
                if 'source' in repo.kinds(row,schema) and not repo.recycled(row,session=session,cancel=cancel,ancestors=recycle_cache):
                    contributors=tuple(v for v in repo.children(row['uuid'],session=session,cancel=cancel) if 'source-contributor' in repo.kinds(v,schema))
                    sources[row['uuid']]=SourceRecordInput(row['uuid'],row,contributors);support.update({v['id']:v for v in contributors})
                parent=entity_id(row.get('parent'));seen_parents=set()
                for _depth in range(128):
                    if parent is None:break
                    if parent in seen_parents:raise NativeDataError('REFERENCE_ANCESTRY_CYCLE',row['uuid'])
                    seen_parents.add(parent);self._budget(session,cancel,deadline)
                    if parent not in support:
                        ancestor=repo.pull_ids([parent],session=session,cancel=cancel).get(parent)
                        if ancestor is None:raise NativeDataError('REFERENCE_ANCESTRY_MISSING',row['uuid'])
                        support[parent]=ancestor
                    parent=entity_id(support[parent].get('parent'))
                else:raise NativeDataError('REFERENCE_ANCESTRY_DEPTH',row['uuid'])
            if not wanted and not more:break
        else:raise NativeDataError('NATIVE_VALUE_REFERENCE_DEPTH')
        self._budget(session,cancel,deadline)
        assets=tuple(self.asset_reader(session,immutable(support),immutable(children)) if self.asset_reader else ())
        dependencies=tuple(Dependency('schema' if key in schema.entities else 'node',r['uuid'],fingerprint(r)) for key,r in sorted(support.items()))
        dependencies+=tuple(Dependency('asset',a.identity,a.sha256) for a in assets)
        digest = _metadata_digest(identity, dependencies, children, reference_digest, logos)
        self.gateway.assert_current(session,cancel=cancel)
        page = root['id'] if 'name' in root else entity_id(root.get('page'))
        repo.remember_lookup(identity, 'page', {page}, support, schema, session=session)
        return NativeSnapshot('',identity,session,root['uuid'],immutable(support),immutable(children),schema,immutable(external),immutable(sources),profile,dependencies,digest,0,assets,slide_references=immutable(slide_references),slide_reference_fingerprint=reference_digest,logos=tuple(logos))
