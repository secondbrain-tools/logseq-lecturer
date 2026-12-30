"""Native identity discovery and ordered references; no labels as lookup keys."""
from __future__ import annotations
from collections.abc import Mapping
from dataclasses import dataclass, replace
from contextlib import contextmanager
from threading import local,RLock
from uuid import UUID
from app.contracts import load_contracts,immutable
from .gateway import NativeGateway,HostSession
from .native import PublicationIdentity,NativeDiagnostic,NativeDataError,entity_id,native_uuid,plain
from app.logseq.native_identity import property_ident

# Logseq 2.0.2 places top-level Library pages under this built-in node.
LIBRARY_ROOT_UUID = '00000004-1294-7765-6000-000000000000'
DELETED_AT=':logseq.property/deleted-at'

@dataclass(frozen=True)
class SchemaBindings:
    entities:Mapping
    types:Mapping
    properties:Mapping
    choices:Mapping

@dataclass(frozen=True)
class PublicationSummary:
    identity:PublicationIdentity
    title:str
    object_kind:str
    breadcrumb:tuple[str,...]
    raw:Mapping
    page_ancestry:tuple[tuple[str, str], ...]|None=None
    hierarchy_error:str|None=None

@dataclass(frozen=True)
class GroupMembers:
    identity:PublicationIdentity
    publications:tuple[PublicationSummary,...]
    diagnostics:tuple[NativeDiagnostic,...]

class NativeRepository:
    def __init__(self,gateway:NativeGateway):
        self.gateway=gateway;self.contract=load_contracts()['authoring-contract.json'];self.types={t['key']:t for t in self.contract['types']}
        self._publication_hints=local()
        self._passes=local();self._schema_lock=RLock();self._schema_cache=None
    @contextmanager
    def _row_cache(self, session):
        previous = getattr(self._passes, 'active', None)
        self._passes.active = (session, {})
        try:
            yield
        finally:
            self._passes.active = previous

    @contextmanager
    def read_pass(self, session, *, cancel=None):
        with self._row_cache(session), self.gateway.read_batch(session, cancel=cancel):
            yield

    @contextmanager
    def dependency_pass(self, identity, session, *, cancel=None):
        """Use one graph-scoped query when the watcher already knows its parents."""
        if (identity.publication_uuid, 'parent') not in self._hints(session).plans:
            with self.read_pass(session, cancel=cancel):
                yield {}
            return
        # The marker belongs to the same query as these rows. There is no
        # enclosing gateway batch, so any extra reads retain both host checks.
        with self._row_cache(session):
            yield self.prefetch_lookup(identity, 'parent', session=session, cancel=cancel)
            self.gateway.assert_current(session, cancel=cancel, validate_host=False)

    def _pass_rows(self,session):
        active=getattr(self._passes,'active',None)
        return active[1] if active is not None and active[0]==session else {}
    def seed_metadata(self, snapshot, session):
        """Reuse only support rows from the same automatic observation chain."""
        if snapshot.session != session:
            raise NativeDataError('SNAPSHOT_GRAPH_MISMATCH')
        self._pass_rows(session).update({key: row for key,row in snapshot.entities.items()
                                       if row['uuid'] not in snapshot.children or row['uuid'] == snapshot.root_uuid})

    def _rows(self, query, session, cancel=None, *, observe=False):
        if observe:
            rows = self.gateway.observe_rows(query, session=session, cancel=cancel)
            if any(type(row.get('id')) is not int for row in rows):
                raise NativeDataError('NATIVE_QUERY_SHAPE')
        else:
            value = self.gateway.query(query, session=session, cancel=cancel).value
            if not isinstance(value, tuple) or any(not isinstance(r, tuple) or len(r) != 1
                                                   or not isinstance(r[0], Mapping) for r in value):
                raise NativeDataError('NATIVE_QUERY_SHAPE')
            rows = tuple(r[0] for r in value)
        self._pass_rows(session).update({row['id']:row for row in rows})
        return rows
    def pull_uuids(self,uuids,*,session=None,cancel=None):
        session=session or self.gateway.session;keys=list(dict.fromkeys(native_uuid(v) for v in uuids))
        cached={r['uuid']:r for r in self._pass_rows(session).values() if r.get('uuid')};result={k:cached[k] for k in keys if k in cached};keys=[k for k in keys if k not in result]
        if result:self.gateway.assert_current(session,cancel=cancel,validate_host=False)
        for start in range(0,len(keys),100):
            terms=' '.join('[?e :block/uuid #uuid "'+v+'"]' for v in keys[start:start+100])
            for row in self._rows('[:find (pull ?e [*]) :where (or '+terms+')]',session,cancel):
                uuid=native_uuid(row['uuid'])
                if uuid in result:raise NativeDataError('NATIVE_UUID_AMBIGUOUS',uuid)
                result[uuid]=row
        return immutable(result)
    def pull_ids(self,ids,*,session=None,cancel=None):
        session=session or self.gateway.session;keys=list(dict.fromkeys(ids));result={}
        if any(type(v) is not int or v<=0 for v in keys):raise NativeDataError('NATIVE_ENTITY_ID_INVALID')
        cached=self._pass_rows(session);result={k:cached[k] for k in keys if k in cached};keys=[k for k in keys if k not in result]
        if result:self.gateway.assert_current(session,cancel=cancel,validate_host=False)
        for start in range(0,len(keys),100):
            values=' '.join(map(str,keys[start:start+100]))
            query='[:find (pull ?e [*]) :where [?e :block/uuid ?uuid] [(contains? #{'+values+'} ?e)]]'
            for row in self._rows(query,session,cancel):result[row['id']]=row
        return immutable(result)
    def reload_schema(self,*,session=None,cancel=None):
        return self.schema(session=session,cancel=cancel,refresh=True)

    def schema(self,*,session=None,cancel=None,refresh=False):
        session=session or self.gateway.session
        with self._schema_lock:
            self.gateway.assert_current(session,cancel=cancel,validate_host=False)
            if not refresh and self._schema_cache is not None and self._schema_cache[0]==session:
                return self._schema_cache[1]
            result=self._read_schema(session=session,cancel=cancel)
            self.gateway.assert_current(session,cancel=cancel,validate_host=False)
            self._schema_cache=(session,result)
            return result

    def _read_schema(self,*,session=None,cancel=None):
        session=session or self.gateway.session
        uuids=[t['uuid'] for t in self.types.values()]+[c['uuid'] for f in self.contract['fields'] for c in f.get('choices',())]
        entities={}
        idents=[property_ident(f['apiKey']) for f in self.contract['fields']]
        # Include custom subclasses, even when they have no Lecturer ident.
        terms=['[?e :logseq.property.class/extends _]']+['[?e :db/ident '+v+']' for v in idents]+['[?e :block/uuid #uuid "'+v+'"]' for v in uuids]
        for start in range(0,len(terms),100):
            for row in self._rows('[:find (pull ?e [*]) :where (or '+' '.join(terms[start:start+100])+')]',session,cancel):entities[row['id']]=row
        by_uuid={r['uuid']:r for r in entities.values()};by_ident={r['ident']:r for r in entities.values() if 'ident' in r}
        types={key:by_uuid[t['uuid']] for key,t in self.types.items() if t['uuid'] in by_uuid}
        properties={f['key']:by_ident[property_ident(f['apiKey'])] for f in self.contract['fields'] if property_ident(f['apiKey']) in by_ident}
        choices={c['uuid']:by_uuid[c['uuid']] for f in self.contract['fields'] for c in f.get('choices',()) if c['uuid'] in by_uuid}
        self.gateway.assert_current(session,cancel=cancel)
        return SchemaBindings(immutable(entities),immutable(types),immutable(properties),immutable(choices))
    def kinds(self,entity,bindings):
        found=set();pending=[entity_id(t) for t in entity.get('tags',())];seen=set();type_ids={r['id']:key for key,r in bindings.types.items()}
        while pending:
            value=pending.pop()
            if value in seen:continue
            seen.add(value)
            if value in type_ids:found.add(type_ids[value])
            raw=bindings.entities.get(value,{})
            pending.extend(entity_id(t) for t in raw.get(':logseq.property.class/extends',()))
        return frozenset(found)
    def _hints(self, session):
        hints = self._publication_hints
        if getattr(hints, 'session', None) != session:
            hints.session = session
            hints.paths = {}
            hints.plans = {}
        return hints

    def remember_lookup(self, identity, field, groups, support, schema, *, session):
        """Keep bounded query arguments only. Never reuse rows across passes."""
        plans = self._hints(session).plans
        key = (identity.publication_uuid, field)
        if key not in plans and len(plans) >= 128:
            plans.pop(next(iter(plans)))
        if not groups or len(groups) > 256 or any(type(n) is not int or n <= 0 for n in groups):
            plans.pop(key, None)
            return
        groups = frozenset(groups)
        extra = [identity.publication_uuid]
        for number, row in support.items():
            if number in schema.entities or entity_id(row.get(field)) in groups:
                continue
            if row.get('uuid') and row['uuid'] != identity.publication_uuid:
                extra.append(native_uuid(row['uuid']))
                if len(extra) == 100:
                    break
        plans[key] = (groups, tuple(extra))

    def prefetch_lookup(self, identity, field, *, session, cancel):
        """Fetch current group membership and likely references together.

        Only the requested groups are complete, including those now empty.
        Other references are available through the normal pass-local row cache.
        """
        plan = self._hints(session).plans.get((identity.publication_uuid, field))
        if not plan:
            return {}
        groups, extra = plan
        attr = {'parent': ':block/parent', 'page': ':block/page'}[field]
        terms = [f'[?e {attr} {number}]' for number in sorted(groups)]
        terms.extend(f'[?e :block/uuid #uuid "{uuid}"]' for uuid in extra)
        observe = field == 'parent'
        query = ' '.join(terms)
        if not observe:
            query = '[:find (pull ?e [*]) :where (or ' + query + ')]'
        result = {number: [] for number in groups}
        seen = set()
        for row in self._rows(query, session, cancel, observe=observe):
            uuid = row.get('uuid')
            if uuid in seen:
                raise NativeDataError('NATIVE_UUID_AMBIGUOUS', uuid)
            if uuid is not None:
                seen.add(uuid)
            number = entity_id(row.get(field))
            if number in result:
                result[number].append(row)
        return result

    def publication_root(self, identity, schema, *, session, cancel=None):
        """Read the root and likely ancestors together inside the current read pass."""
        uuid = identity.publication_uuid
        hints = self._hints(session)
        # Only UUIDs survive a pass. Follow today's parent IDs in recycled(),
        # which fetches any new links after a move or a missing hint.
        rows = self.pull_uuids([uuid, *hints.paths.get(uuid, ())], session=session, cancel=cancel)
        root = rows.get(uuid)
        if root is None:
            raise NativeDataError('PUBLICATION_MISSING', uuid)
        ancestors = {}
        if (not self.is_outline_node(root) or 'publication' not in self.kinds(root, schema)
                or self.recycled(root, session=session, cancel=cancel, ancestors=ancestors)):
            raise NativeDataError('PUBLICATION_TAG_REQUIRED', uuid)
        if len(hints.paths) >= 128 and uuid not in hints.paths:
            hints.paths.pop(next(iter(hints.paths)))
        hints.paths[uuid] = tuple(row['uuid'] for row in ancestors.values() if row)[:99]
        return root

    def recycled(self,row,*,session=None,cancel=None,ancestors=None):
        """Whether the row is in Logseq's recycle bin: it or a node of its parent chain carries
        `:logseq.property/deleted-at` (openspec recycled-pages). Links missing from `ancestors` are
        pulled; a chain that ends or breaks is not recycled."""
        ancestors={} if ancestors is None else ancestors;node=row;seen=set()
        for _ in range(128):
            if node is None:return False
            if node.get(DELETED_AT) is not None:return True
            parent=self._reference_id(node,'parent')
            if parent is None or parent in seen:return False
            seen.add(parent)
            if parent not in ancestors:
                ancestors[parent]=self.pull_ids([parent],session=session or self.gateway.session,cancel=cancel).get(parent)
            node=ancestors[parent]
        return False
    def discover(self,kind='publication',*,session=None,cancel=None,bindings=None,ancestors=None,include_page_ancestry=False):
        session=session or self.gateway.session
        if kind not in ('publication','publication-group'):raise NativeDataError('NATIVE_DISCOVERY_KIND')
        bindings=bindings or self.schema(session=session,cancel=cancel)
        eligible={r['id'] for r in bindings.entities.values() if kind in self.kinds({'tags':({'id':r['id']},)},bindings)}
        if not eligible:return ()
        terms=' '.join('[?e :block/tags '+str(v)+']' for v in sorted(eligible))
        rows=self._rows('[:find (pull ?e [*]) :where (or '+terms+')]',session,cancel)
        ancestors={} if ancestors is None else ancestors
        pending={self._reference_id(row, 'parent') for row in rows}
        if include_page_ancestry:
            pending.update(self._reference_id(row, 'page') for row in rows if 'name' not in row)
        visited=set()
        for _ in range(128):
            frontier=pending-visited-{None}
            if not frontier:break
            wanted=frontier-set(ancestors)
            if wanted:
                found=self.pull_ids(sorted(wanted),session=session,cancel=cancel)
                ancestors.update((key, found.get(key)) for key in wanted)
            visited.update(frontier)
            pending={self._reference_id(ancestors[key], 'parent') for key in frontier if ancestors[key] is not None}
        summaries=[]
        rows=[row for row in rows if not self.recycled(row,session=session,cancel=cancel,ancestors=ancestors)]
        for row in rows:
            if include_page_ancestry:
                summaries.append(self._selection_summary(row, session, ancestors))
            else:
                summaries.append(self.summary(row, session=session, cancel=cancel, ancestors=ancestors))
        return tuple(sorted(summaries,key=lambda p:(p.title.casefold(),p.identity.publication_uuid)))

    @staticmethod
    def _reference_id(row, field):
        value = entity_id(row.get(field))
        return value if type(value) is int and value > 0 else None

    def _selection_summary(self, row, session, ancestors):
        try:
            summary = self.summary(row, session=session, ancestors=ancestors)
        except NativeDataError:
            summary = self._publication_summary(row, session, ())
        try:
            ancestry = self._page_ancestry(row, ancestors)
        except NativeDataError as error:
            return replace(summary, hierarchy_error=error.code)
        return replace(summary, page_ancestry=ancestry)

    def _page_ancestry(self, row, ancestors):
        is_page = 'name' in row
        field = 'parent' if is_page else 'page'
        node = row
        seen = {row['id']}
        pages = []
        for _ in range(128):
            if node.get(field) is None and field == 'parent':
                return tuple(reversed(pages))
            reference = self._reference_id(node, field)
            if reference in seen:
                raise NativeDataError('NATIVE_PARENT_CYCLE', row['uuid'])
            seen.add(reference)
            node = ancestors.get(reference)
            if node is None or field == 'page' and 'name' not in node:
                raise NativeDataError('NATIVE_PARENT_MISSING', row['uuid'])
            if 'name' in node:
                uuid = native_uuid(node['uuid'])
                if uuid == LIBRARY_ROOT_UUID:
                    return tuple(reversed(pages))
                pages.append((uuid, node.get('title', '')))
            field = 'parent'
        raise NativeDataError('NATIVE_PARENT_DEPTH', row['uuid'])

    def summary(self,row,*,session=None,cancel=None,ancestors=None):
        session=session or self.gateway.session;breadcrumb=[];node=row;seen={row['id']}
        for _ in range(128):
            if node.get('parent') is None:break
            parent=self._reference_id(node,'parent')
            if parent is None:raise NativeDataError('NATIVE_PARENT_MISSING',row['uuid'])
            if parent in seen:raise NativeDataError('NATIVE_PARENT_CYCLE',row['uuid'])
            seen.add(parent);ancestor=(ancestors.get(parent) if ancestors is not None else self.pull_ids([parent],session=session,cancel=cancel).get(parent))
            if ancestor is None:raise NativeDataError('NATIVE_PARENT_MISSING',row['uuid'])
            breadcrumb.append(ancestor.get('title',''));node=ancestor
        else:raise NativeDataError('NATIVE_PARENT_DEPTH',row['uuid'])
        return self._publication_summary(row, session, tuple(reversed(breadcrumb)))

    @staticmethod
    def _publication_summary(row, session, breadcrumb):
        return PublicationSummary(PublicationIdentity(session.graph_uuid,row['uuid']),row.get('title',''), 'page' if 'name' in row else 'block',breadcrumb,row)

    def output_ancestry(self, row, depth, *, session, cancel=None):
        """Return the nearest titled native ancestors in outline order."""
        selected = []
        seen = {row['id']}
        carrier = self._reference_id(row, 'page') if 'name' not in row else None
        node = row
        for _ in range(128):
            if len(selected) == depth:
                break
            parent = self._reference_id(node, 'parent')
            if parent is None and (node.get('parent') is not None):
                raise NativeDataError('NATIVE_PARENT_MISSING', row['uuid'])
            if parent is None and carrier is not None and carrier not in seen:
                parent = carrier
            if parent is None:
                break
            if parent in seen:
                raise NativeDataError('NATIVE_PARENT_CYCLE', row['uuid'])
            seen.add(parent)
            node = self.pull_ids([parent], session=session, cancel=cancel).get(parent)
            if node is None:
                raise NativeDataError('NATIVE_PARENT_MISSING', row['uuid'])
            uuid = native_uuid(node['uuid'])
            if uuid == LIBRARY_ROOT_UUID:
                break
            title = node.get('title', '')
            if isinstance(title, str) and title.strip():
                selected.append((uuid, title))
        else:
            if len(selected) < depth:
                raise NativeDataError('NATIVE_PARENT_DEPTH', row['uuid'])
        return tuple(reversed(selected))
    @staticmethod
    def is_outline_node(row):
        # Native property value entities can share :block/parent and order
        # with authored children. The SDK outline omits these value nodes.
        return ':logseq.property/created-from-property' not in row and 'closed-value-property' not in row
    def children(self,uuid,*,session=None,cancel=None):
        session=session or self.gateway.session;uuid=native_uuid(uuid)
        rows=self._rows('[:find (pull ?e [*]) :where [?parent :block/uuid #uuid "'+uuid+'"] [?e :block/parent ?parent]]',session,cancel)
        rows=tuple(r for r in rows if self.is_outline_node(r))
        orders=[r.get('order') for r in rows]
        if any(not isinstance(v,str) for v in orders) or len(set(orders))!=len(orders):raise NativeDataError('NATIVE_ORDER_INVALID',uuid)
        return tuple(sorted(rows,key=lambda row:row['order']))
    def page_outline(self,root,*,session=None,cancel=None,prefetched=None):
        """Read flat native page rows including properties in one query.

        Block publications use their carrier page; the caller selects only the
        owned subtree before resolving dependencies or validating content.
        """
        session=session or self.gateway.session
        page=root['id'] if 'name' in root else entity_id(root.get('page'))
        if type(page) is not int or page<=0:raise NativeDataError('NATIVE_PAGE_MISSING',root['uuid'])
        query='[:find (pull ?e [*]) :where [?e :block/page '+str(page)+']]'
        children={}
        rows = (prefetched or {}).get(page)
        if rows is None:
            rows = self._rows(query, session, cancel)
        for row in rows:
            if self.is_outline_node(row):children.setdefault(entity_id(row.get('parent')),[]).append(row)
        return children
    def children_for(self,parents,*,session=None,cancel=None):
        """Batch source/contributor outlines, retaining per-parent order checks."""
        session=session or self.gateway.session;parents=tuple(parents)
        result={row['uuid']:[] for row in parents};by_id={row['id']:row['uuid'] for row in parents}
        ids=list(by_id)
        for start in range(0,len(ids),100):
            values=' '.join(map(str,ids[start:start+100]))
            query='[:find (pull ?e [*]) :where [?e :block/parent ?parent] [(contains? #{'+values+'} ?parent)]]'
            for row in self._rows(query,session,cancel):
                if self.is_outline_node(row):result[by_id[entity_id(row['parent'])]].append(row)
        for uuid,rows in result.items():
            orders=[r.get('order') for r in rows]
            if any(not isinstance(v,str) for v in orders) or len(set(orders))!=len(orders):raise NativeDataError('NATIVE_ORDER_INVALID',uuid)
            rows.sort(key=lambda row:row['order'])
        return immutable(result)
    def group_members(self,uuid,*,session=None,cancel=None,bindings=None):
        session=session or self.gateway.session;uuid=native_uuid(uuid);bindings=bindings or self.schema(session=session,cancel=cancel)
        group=self.pull_uuids([uuid],session=session,cancel=cancel).get(uuid)
        if group is None or 'publication-group' not in self.kinds(group,bindings):raise NativeDataError('NATIVE_GROUP_REQUIRED',uuid)
        members=[];diagnostics=[];seen=set()
        for child in self.children(uuid,session=session,cancel=cancel):
            if 'link' in child:raise NativeDataError('NATIVE_EMBED_UNSUPPORTED',child['uuid'])
            refs=self.pull_ids([entity_id(r) for r in child.get('refs',())],session=session,cancel=cancel)
            # Native refs include schema/property dependencies. Only actual
            # Lecture targets determine the group membership.
            candidates=[r for r in refs.values() if 'publication' in self.kinds(r,bindings)]
            if len(candidates)!=1:raise NativeDataError('NATIVE_GROUP_REFERENCE_MISSING' if not candidates else 'NATIVE_GROUP_REFERENCE_AMBIGUOUS',child['uuid'])
            target=candidates[0]
            if self.recycled(target,session=session,cancel=cancel):diagnostics.append(NativeDiagnostic('GROUP_MEMBER_RECYCLED',child['uuid'],'warning'));continue
            if target['uuid'] in seen:diagnostics.append(NativeDiagnostic('GROUP_DUPLICATE',child['uuid'],'warning'));continue
            seen.add(target['uuid']);members.append(self.summary(target,session=session,cancel=cancel))
        self.gateway.assert_current(session,cancel=cancel)
        return GroupMembers(PublicationIdentity(session.graph_uuid,uuid),tuple(members),tuple(diagnostics))
