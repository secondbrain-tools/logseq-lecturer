"""Content-addressed native dependency polling, including same-address assets."""
from app.application.settings import watcher_ms
from threading import Condition, Event, Thread, RLock
from time import monotonic
from app.logseq.selection import NativeSelection
from app.logseq.native import AutoUpdate, ConfirmedEdit, entity_id, fingerprint, native_uuid, stable
from app.logseq.native_identity import is_property_ident
from collections.abc import Mapping
from dataclasses import dataclass, field, replace

@dataclass(frozen=True)
class DependencyState:
    """One Lecture's dependency digest, with one hash per row to count what changed."""
    digest:str
    rows:dict
    assets:dict
    blocks:dict = field(default_factory=dict)
    remainder:str = ''
    candidate: ConfirmedEdit | None = field(default=None, compare=False, repr=False)
    scan_reason: str = field(default='', compare=False, repr=False)

    outline: dict = field(default_factory=dict, compare=False, repr=False)
    session: object = field(default=None, compare=False, repr=False)
    schema_ids: frozenset = field(default_factory=frozenset, compare=False, repr=False)

    def with_rows(self, rows):
        return replace(self, rows=rows, digest=fingerprint([self.remainder, rows]), candidate=None, scan_reason='')

    def _can_reparent(self, old, row, parent):
        # A scoped lookup can prove a move between known parents, but cannot
        # establish membership for an unseen destination or a new subtree.
        if entity_id(old.get('parent')) not in self.outline:
            return False
        def content(node):
            return stable({k:v for k,v in node.items() if k not in ('parent', 'order')})
        if content(old) != content(row):
            return False
        if any(entity_id(r.get('parent')) == parent and r.get('order') == row['order']
               for r in self.outline.values()):
            return False
        seen = {old['id']}
        while parent in self.outline:
            if parent in seen:
                return False
            seen.add(parent)
            parent = entity_id(self.outline[parent].get('parent'))
        return True

    def event_row(self, value):
        text = value.get('text')
        event = text if text is not None else value.get('row')
        if not isinstance(event, Mapping):
            return None
        block, uuid = event['id'], event['uuid']
        parent, page = entity_id(event.get('parent')), entity_id(event.get('page'))
        if (type(block) is not int or block <= 0 or not isinstance(uuid, str) or native_uuid(uuid) != uuid
                or type(parent) is not int or parent not in self.outline or type(page) is not int
                or not isinstance(event.get('order'), str) or not isinstance(event.get('title'), str)):
            return None
        owner = self.outline[parent]
        if page != (parent if 'name' in owner else entity_id(owner.get('page'))):
            return None
        old = self.outline.get(block)
        if old is None:
            if (text is not None or block in self.blocks or uuid in self.rows or len(self.rows) >= 10000
                    or any(entity_id(r.get('parent')) == parent and r.get('order') == event['order']
                           for r in self.outline.values())):
                return None
        elif old['uuid'] != uuid or entity_id(old.get('page')) != page:
            return None
        elif entity_id(old.get('parent')) != parent:
            if text is not None or not self._can_reparent(old, event, parent):
                return None
        elif old.get('order') != event['order']:
            return None
        if text is None:
            if old and event.get('updated-at', 0) < old.get('updated-at', 0):
                return None
            if any(k in event for k in ('link','name','closed-value-property',
                                        ':logseq.property/created-from-property', ':logseq.property.asset/type')):
                return None
            return event
        if ('row' in value or type(text['updated']) is not int or text['updated'] < old.get('updated-at', 0)
                or set(old) - {'id','uuid','title','content','full-title','created-at','updated-at','page','order','parent'}
                or any(old.get(k) != old['title'] for k in ('content','full-title'))
                or any(mark in text['title'] for mark in ('[', '#', '@', '((', '{{', 'logseq://'))):
            return None
        return {**old, 'title': text['title'], 'content': text['title'],
                'full-title': text['title'], 'updated-at': text['updated']}

    def outline_batch(self, previous, identity):
        """Prove a bounded insertion or reordering against a complete scan."""
        if (previous.session != self.session or previous.remainder != self.remainder
                or not previous.blocks.items() <= self.blocks.items()
                or not previous.rows.keys() <= self.rows.keys()):
            return None
        changed = {uuid for uuid,digest in self.rows.items() if previous.rows.get(uuid) != digest}
        if not 2 <= len(changed) <= 16 or identity.publication_uuid in changed:
            return None
        ids = {row.get('uuid'): key for key,row in self.outline.items() if row.get('uuid') in changed}
        if ids.keys() != changed:
            return None
        # The complete scan establishes membership, including the new parent
        # and siblings of a moved block. Never infer these from grouped hints.
        revisions = []
        for uuid, key in ids.items():
            row, old = self.outline[key], previous.outline.get(key)
            if ((old is None) != (uuid not in previous.rows)
                    or (old and old.get('uuid') != uuid)
                    or self.event_row({'row': row}) is None
                    or (old and any(k in old for k in ('link','name',':logseq.property.asset/type')))):
                return None
            revisions.append((key, previous.rows.get(uuid)))
        (first, digest), *others = revisions
        return ConfirmedEdit(identity.key, self.session, digest, self.outline[first],
                             self.outline, tuple(others))


class DependencyProbe:
    """Conservative raw dependency digest. Never plan, compile or render a target."""
    def __init__(self,processor):self.processor=processor
    def capture(self,identity,*,cancel=None):
        return self.capture_rows(identity,cancel=cancel).digest
    def capture_rows(self,identity,*,cancel=None,previous=None):
        repo=self.processor.repository
        session = repo.gateway.session
        if identity.graph_uuid != session.graph_uuid:
            from app.logseq.native import NativeDataError
            raise NativeDataError('SNAPSHOT_GRAPH_MISMATCH')
        with repo.dependency_pass(identity, session, cancel=cancel) as prefetched:
            return self._capture(identity, session, prefetched, cancel=cancel, previous=previous)
    def _capture(self,identity,session,prefetched,*,cancel=None,previous=None):
        from app.logseq.native import entity_id,NativeDataError
        from app.logseq.assets import NativeAssetReader
        from collections.abc import Mapping
        repo=self.processor.repository;deadline=monotonic()+90
        def budget():
            if monotonic()>deadline:raise NativeDataError('SNAPSHOT_TIMEOUT')
            repo.gateway.assert_current(session,cancel=cancel,validate_host=False)
        schema=repo.schema(session=session,cancel=cancel);budget()
        roots=repo.pull_uuids([identity.publication_uuid],session=session,cancel=cancel)
        root=roots.get(identity.publication_uuid)
        if root is None:
            repo.gateway.assert_current(session,cancel=cancel)
            return DependencyState(fingerprint({'schema':stable(schema.entities),'missing':identity.key}),{},{})
        rows={root['id']:root};owned={root['id']};pending=[root['id']];queried=set();source_parents=set();missing=set()
        def children(parents):
            found = [row for parent in parents for row in prefetched.get(parent, ())]
            parents = [parent for parent in parents if parent not in prefetched]
            for start in range(0,len(parents),100):
                budget();values=' '.join(map(str,parents[start:start+100]))
                found.extend(repo._rows('[:find (pull ?e [*]) :where [?e :block/parent ?parent] [(contains? #{'+values+'} ?parent)]]',session,cancel))
            return found
        # Raw descendants include invalid/hidden nodes, so fixing them is visible.
        while pending:
            budget();parents=[v for v in pending if v not in queried];queried.update(parents)
            found=children(parents);pending=[]
            for row in found:
                if row['id'] not in rows:pending.append(row['id'])
                rows[row['id']]=row;owned.add(row['id'])
            if len(rows)>10000:raise NativeDataError('SNAPSHOT_NODE_LIMIT')
        outline = {k:r for k,r in rows.items() if repo.is_outline_node(r)}
        support={**schema.entities,**rows};expanded=set();rich=set(owned)
        for _ in range(128):
            budget();wanted=set()
            for key,row in tuple(support.items()):
                state=(key,key in rich)
                if key in schema.entities or state in expanded:continue
                expanded.add(state)
                parent=entity_id(row.get('parent'))
                if type(parent) is int:wanted.add(parent)
                if key in rich:
                    wanted.update(entity_id(v) for v in row.get('refs',()) if type(entity_id(v)) is int)
                for field,value in row.items():
                    if not is_property_ident(field):continue
                    for ref in value if isinstance(value,(tuple,list)) else (value,):
                        if isinstance(ref,Mapping) and type(ref.get('id')) is int:
                            wanted.add(ref['id']);rich.add(ref['id'])
                if 'source' in repo.kinds(row,schema) and key not in source_parents:source_parents.add(key)
            parents=sorted(source_parents-queried);queried.update(parents)
            for row in children(parents):
                support[row['id']]=row;rich.add(row['id']);owned.add(row['id'])
            wanted-=set(support)|missing
            found=repo.pull_ids(sorted(wanted),session=session,cancel=cancel);missing.update(wanted-set(found));support.update(found)
            if len(support)>10000:raise NativeDataError('SNAPSHOT_NODE_LIMIT')
            if not found and not parents and all((key,key in rich) in expanded for key in support if key not in schema.entities):break
        else:raise NativeDataError('REFERENCE_ANCESTRY_DEPTH')
        reader=NativeAssetReader();assets={};errors={}
        for key in sorted(owned):
            budget();row=support[key]
            try:
                for asset in reader(session,support,{row['uuid']:()}):assets[asset.identity]=asset.sha256
            except NativeDataError as error:errors[row['uuid']]=error.code
        budget()
        entities=stable(support)
        rows={str(row.get('uuid',key)) if isinstance(row,Mapping) else str(key):fingerprint(row) for key,row in entities.items()}
        # Row hashes already include outline membership. Keep the remaining
        # evidence independent so that a single insertion can be reconciled.
        blocks = {key: support[key]['uuid'] for key in owned if support[key].get('uuid')}
        remainder = fingerprint([identity.key, assets, errors, sorted(missing), sorted(set(support) - outline.keys())])
        repo.remember_lookup(identity, 'parent', queried, support, schema, session=session)
        state = DependencyState('', {}, assets, blocks, remainder, outline=outline, session=session,
                                schema_ids=frozenset(schema.entities)).with_rows(rows)
        # Reuse the native row already read inside the fenced pass. Only the
        # snapshot layer can decide whether its content is a plain text edit.
        if previous is None or previous.digest == state.digest:
            return state
        if previous.assets != assets:
            return replace(state, scan_reason='asset bytes or membership changed')
        if len(rows) != len(support):
            return replace(state, scan_reason='ambiguous row identities')
        batch = state.outline_batch(previous, identity)
        if batch:
            return replace(state, candidate=batch)
        if previous.blocks != blocks:
            # A periodic scan can finish during the plugin's insertion query.
            # Accept only one new child with every previous dependency intact.
            added = blocks.keys() - previous.blocks.keys()
            if (previous.session == session and len(added) == 1 and len(rows) == len(support)
                    and previous.remainder == remainder and previous.blocks.items() <= blocks.items()
                    and len(rows) == len(previous.rows) + 1 and previous.rows.items() <= rows.items()):
                block = next(iter(added))
                row = outline.get(block)
                if row and previous.event_row({'row': row}) is not None:
                    edit = ConfirmedEdit(identity.key, session, None, row, outline)
                    return replace(state, candidate=edit)
            return replace(state, scan_reason='outline membership changed')
        if previous.rows.keys() != rows.keys() or previous.remainder != remainder:
            return replace(state, scan_reason='dependency set or asset errors changed')
        changed = [uuid for uuid, digest in rows.items() if previous.rows[uuid] != digest]
        if len(changed) != 1:
            return replace(state, scan_reason=f'{len(changed)} changed rows')
        uuid = changed[0]
        if uuid == identity.publication_uuid:
            return replace(state, scan_reason='publication root changed')
        for block, owned_uuid in blocks.items():
            if owned_uuid == uuid:
                row = support[block]
                structural = (block in outline and previous.session == session
                              and previous.outline.get(block, {}).get('title') == row.get('title')
                              and previous.event_row({'row': row}) is not None)
                edit = ConfirmedEdit(identity.key, session, previous.rows[uuid], row,
                                     outline if structural else None)
                return replace(state, candidate=edit)
        return replace(state, scan_reason='changed row outside the outline')


@dataclass(frozen=True)
class _InterruptedObservation:
    token: object
    reason: str
    verified: bool = False


class PageMonitor:
    def __init__(self, ui_calls, config=None, *, change_feed=None):
        self.ui_calls = ui_calls
        self.config = config or {}
        self.change_feed = change_feed
        self.notice_issue = None
        self.notice_status_callback = None
        self.stable_callback = None
        self.unchanged_callback = None
        self._reported_save = None
        self.change_callback = self.error_callback = None
        self.monitor_thread = self.notice_thread = None
        self.stop = Event()
        self.rescan = Event()
        self.is_running = False
        self.lock = RLock()
        self._poll = Condition(self.lock)
        self._active_poll = None
        self._notice_read = None
        self._priority_token = None
        self.keys = []
        self.tracked_pages = {}
        self.notice_batches = 0
        self._outline_check_started = None
        self.changes = {}
        self.check_timing = None
        self.update = AutoUpdate()
        self._interruption = None

    def start_monitoring(self, keys):
        self.stop_monitoring()
        self.keys = list(keys)
        self._reported_save = None
        self.tracked_pages = {}
        self.notice_batches = 0
        self._outline_check_started = None
        self.update = AutoUpdate()
        self._interruption = None
        self.notice_issue = None
        self.stop = stop = Event()
        self.rescan = Event()
        self.is_running = True
        self.monitor_thread = Thread(target=self._run, args=(stop, self.rescan), daemon=True)
        self.monitor_thread.start()
        if self.change_feed:
            def status(issue):
                with self.lock:
                    if stop.is_set():
                        return
                    self.notice_issue = issue
                    if self.notice_status_callback:
                        self.notice_status_callback()

            self.notice_thread = Thread(target=self.change_feed,
                                        args=(stop, lambda **options: self._notice(stop, **options)),
                                        kwargs={'status': status, 'scope': lambda: self._scope(stop)}, daemon=True)
            self.notice_thread.start()

    def stop_monitoring(self):
        self.stop.set()
        self.rescan.set()
        with self._poll:
            if self._active_poll is not None:
                self._active_poll.set()
                self._active_poll = None
            self._notice_read = None
            self._priority_token = None
            self._poll.notify_all()
        self.is_running = False
        for thread in (self.monitor_thread, self.notice_thread):
            if thread:
                thread.join(timeout=2)

    def update_monitored_pages(self, keys):
        self.start_monitoring(keys)

    def _break_continuity(self, stop, reason='watcher interrupted'):
        with self.lock:
            if not stop.is_set():
                self.resume_polling(self.update)
                if len(self.keys) == 1 and self.keys[0] in self.tracked_pages:
                    # Keep only the token, never the old edit. Another interruption
                    # invalidates any evidence collected before it.
                    token = self._interruption.token if self._interruption else self.update.token
                    self._interruption = _InterruptedObservation(token, reason)
                self.update = AutoUpdate()

    def _scope(self, stop):
        with self.lock:
            if stop.is_set() or len(self.keys) != 1:
                return None
            state = self.tracked_pages.get(self.keys[0])
            if state and state.outline and state.session is not None:
                return state.session, state
        return None

    def _paired(self, before, stop, session, delivery, matches, started, initial):
        observed, state, value, elapsed = delivery
        if observed != session or len(before) != 1:
            return False
        key, old = next(iter(before.items()))
        if old is not state or not matches:
            return False
        try:
            row = old.event_row(value)
            if row is None or not matches(row['id']):
                return False
            block, uuid = row['id'], row['uuid']
            previous = old.rows.get(uuid)
            digest = fingerprint(stable(row))
        except (ValueError, KeyError, TypeError, RecursionError):
            return False
        if previous == digest:
            return True
        outline = {**old.outline, block: row}
        updated = replace(old.with_rows({**old.rows, uuid: digest}),
                          outline=outline, blocks={**old.blocks, block: uuid})
        structural = 'row' in value
        edit = ConfirmedEdit(key, session, previous, row, outline if structural else None)
        source = 'plugin row' if structural else 'plugin text'
        self._accept(before, {key: updated}, stop, started=started-elapsed, checked=1, initial=initial,
                     edit=edit, source=f'{source}, delivery {elapsed:.2f} s')
        return True

    def _notice(self, stop, *, reconcile=False, matches=None, initial=False, delivery=None, schema_changed=False):
        started = monotonic()
        # Legacy hints can only select UUIDs from our last full scan.
        with self.lock:
            if stop.is_set():
                return
            self.notice_batches += 1
            rescan = self.rescan
            if self._outline_check_started is not None and not reconcile:
                # A following single row cannot complete the pending batch.
                # Schedule another pass if the first one is already reading.
                rescan.set()
                return
            before = self.tracked_pages.copy()
        candidates = {uuid: block for state in before.values() for block, uuid in state.blocks.items()
                      if matches is None or matches(block)}
        if stop.is_set():
            return
        if not candidates and not reconcile and not delivery:
            if initial:
                rescan.set()
            else:
                self._break_continuity(stop, 'no matching tracked block')
            return
        probe = None
        interrupted = False
        try:
            if reconcile:
                self._break_continuity(stop, 'schema change' if schema_changed else 'notice stream discontinuity')
                if schema_changed:
                    self.ui_calls.repository.reload_schema(cancel=stop)
                # A gap can hide new blocks or moves outside the known IDs.
                self.check_for_changes(stop, reconcile=True)
                return
            repo = self.ui_calls.repository
            session = repo.gateway.session
            if any(NativeSelection.identity(key).graph_uuid != session.graph_uuid for key in before):
                return
            if delivery:
                if self._paired(before, stop, session, delivery, matches, started, initial):
                    return
                if not candidates or 'row' in delivery[2]:
                    rescan.set()
                    return
            if matches is not None and len(candidates) <= 100:
                # Yield before dispatch. Waiting for confirmation first allows
                # a full scan to keep queuing Logseq reads ahead of the edit.
                with self._poll:
                    if stop.is_set():
                        return
                    probe = self._notice_read = object()
                    self._notice_deadline = monotonic() + 2.0
                    if self._active_poll is not None and not self._active_poll.is_set():
                        self._active_poll.set()
                        interrupted = True
            read_started = monotonic()
            with repo.gateway.measure_identity() as timing:
                if len(candidates) <= 100:
                    found = repo.gateway.confirm_blocks(candidates, session=session, cancel=stop)
                else:
                    with repo.read_pass(session, cancel=stop):
                        found = repo.pull_uuids(sorted(candidates), session=session, cancel=stop)
            read_time = monotonic() - read_started
            observed = {row['id']: (uuid, fingerprint(stable(row))) for uuid, row in found.items()}
            updates = {}
            for key, old in before.items():
                rows = old.rows.copy()
                for block, uuid in old.blocks.items():
                    if block in observed and observed[block][0] == uuid:
                        rows[uuid] = observed[block][1]
                if rows != old.rows:
                    outline = {k: found.get(r['uuid'], r) for k,r in old.outline.items()}
                    updates[key] = replace(old.with_rows(rows), outline=outline)
            edit = None
            if (matches is None or len(found) != len(candidates)
                    or any(row['id'] != candidates[uuid] for uuid, row in found.items())):
                self._break_continuity(stop, 'notice without hints' if matches is None else 'incomplete block lookup')
            elif len(updates) == 1:
                key, state = next(iter(updates.items()))
                old = before[key]
                changed = [uuid for uuid in state.rows if state.rows[uuid] != old.rows.get(uuid)]
                if len(changed) > 1 and len(before) == 1:
                    # A hint only looks up previously known UUIDs. Issuing a
                    # partial change now can publish the same Slide twice when
                    # the membership scan subsequently discovers its new row.
                    with self.lock:
                        if not stop.is_set() and self.tracked_pages.get(key) is old:
                            self._outline_check_started = started
                            self.resume_polling(self.update)
                            rescan.set()
                    return
                if len(changed) == 1:
                    uuid = changed[0]
                    row = found[uuid]
                    prior = old.outline.get(row['id'])
                    moved = (prior is not None and old.session == session
                             and entity_id(prior.get('parent')) != entity_id(row.get('parent'))
                             and old.event_row({'row': row}) is not None)
                    edit = ConfirmedEdit(key, session, old.rows[uuid], row, state.outline if moved else None)
            self._accept(before, updates, stop, started=started, checked=len(candidates),
                         read_time=read_time, edit=edit, initial=initial,
                         other_requests=timing['other'], interrupted=interrupted)
        except Exception as error:
            self._break_continuity(stop, 'notice check failed')
            if not stop.is_set() and self.error_callback:
                self.error_callback(error)
        finally:
            if probe is not None:
                with self._poll:
                    if self._notice_read is probe:
                        self._notice_read = None
                        self._poll.notify_all()
            # Reconcile membership on the polling worker even if the hint
            # already confirmed the edit. The same row cannot schedule twice.
            if initial and not stop.is_set():
                rescan.set()

    def check_for_changes(self, stop=None, *, reconcile=False):
        started = monotonic()
        stop = stop or self.stop
        if stop.is_set():
            return []
        keys = list(self.ui_calls.selected_keys())
        with self.lock:
            before = self.tracked_pages.copy()
            single = not reconcile and len(keys) == 1 and keys == self.keys
            token = self.update.token
            batches_before = self.notice_batches
        processor = self.ui_calls.processor()
        probe = DependencyProbe(processor)
        updates = {}
        for key in keys:
            if stop.is_set():
                return []
            updates[key] = probe.capture_rows(NativeSelection.identity(key), cancel=stop,
                                              previous=before.get(key) if single else None)
        changed = self._accept(before, updates, stop, keys, started=started, scan_token=token,
                               reconcile=reconcile, batches_before=batches_before)
        # Reconnect work belongs to an idle poll, never to the notice thread.
        refresh = getattr(processor, 'refresh_after_reconnect', None)
        if single and not changed and (refresh or self.stable_callback) and not stop.is_set():
            key = keys[0]
            with self.lock:
                unchanged = (self.update.token is token and before.get(key) is self.tracked_pages.get(key)
                             and key in before and before[key].digest == updates[key].digest)
            if unchanged:
                retry_pending = self.stable_callback and self.stable_callback()
                if refresh and not retry_pending:
                    refresh(NativeSelection.identity(key), token, cancel=stop)
        return changed

    def _report_unchanged_save(self, key, old, state):
        # Timestamps are diagnostic only. Keep the observation and its token
        # intact so an overlapping notice can still confirm a real edit.
        if self.unchanged_callback is None:
            return
        publication = key.rsplit('/', 1)[-1]
        latest = 0
        for block, row in state.outline.items():
            previous = old.outline.get(block)
            if previous is None or row.get('uuid') == publication:
                continue
            saved, prior = row.get('updated-at'), previous.get('updated-at')
            if type(saved) is int and type(prior) is int and saved > prior:
                latest = max(latest, saved)
        if latest and self._reported_save != (key, latest):
            self._reported_save = (key, latest)
            self.unchanged_callback(key)

    def _accept(self, before, updates, stop, keys=None, *, started, checked=None, read_time=None,
                edit=None, scan_token=None, reconcile=False, initial=False, batches_before=0,
                other_requests=None, interrupted=False, source=None):
        # Read concurrently, but serialize comparisons and their reason callbacks.
        # A scan already in flight must never undo a newer observation.
        with self.lock:
            if stop.is_set():
                return []
            if keys is not None and self._outline_check_started is not None:
                if not reconcile and started < self._outline_check_started:
                    return []
                started = self._outline_check_started
                self._outline_check_started = None
                source = 'multi-block notice'
            changed = []
            if keys is not None and not reconcile:
                if keys != self.keys:
                    reason = 'selection changed'
                elif len(keys) != 1:
                    reason = f'{len(keys)} publications selected'
                elif self.update.token is not scan_token:
                    reason = 'watcher revision changed during scan'
                else:
                    state = updates[keys[0]]
                    edit = state.candidate
                    reason = state.scan_reason or 'no eligible row'
            if keys is not None and keys != self.keys:
                changed = list(dict.fromkeys([*self.keys, *keys]))
                self.keys = keys
                self.tracked_pages = {k:v for k,v in self.tracked_pages.items() if k in keys}
            changes = {}
            for key, state in updates.items():
                old = self.tracked_pages.get(key)
                if old is not before.get(key):
                    continue
                if old and old.digest == state.digest:
                    if keys is not None and old.session != state.session:
                        self.tracked_pages[key] = state
                    elif keys is not None and len(keys) == 1 and not changed and scan_token is self.update.token:
                        self._report_unchanged_save(key, old, state)
                    continue
                self.tracked_pages[key] = replace(state, candidate=None) if state.candidate else state
                if old is None:
                    continue
                count = sum(old.rows.get(k) != state.rows.get(k) for k in old.rows.keys() | state.rows.keys())
                changes[key] = (count, old.assets != state.assets)
                if key not in changed:
                    changed.append(key)
            gap = self._interruption
            if (gap and not changed and keys is not None and len(keys) == 1
                    and self.update.token is scan_token):
                # Only a full pass begun after the interruption proves that
                # membership, rows, assets and missing references still agree.
                key = keys[0]
                old = before.get(key)
                if old is not None and old is self.tracked_pages.get(key) and updates[key] == old:
                    self._interruption = replace(gap, verified=True)
            if changed:
                self._interruption = None
                # An accepted change always ends recovery, even if its export
                # is skipped. Never bridge two edits with the same token.
                reconciled = gap.token if gap and gap.verified and edit is not None else None
                self.update = AutoUpdate(previous=self.update.token, edit=edit,
                                         reconciled_previous=reconciled)
                if keys is None and edit is not None:
                    if self._priority_token is None:
                        self._poll_deadline = monotonic() + 2.0
                    self._priority_token = self.update.token
                    # Its old observation cannot be accepted for this edit.
                    # Stop issuing reads at the next cancellation checkpoint.
                    if self._active_poll is not None:
                        self._active_poll.set()
                else:
                    self._priority_token = None
                    self._poll.notify_all()
                self.changes = changes
                label = 'full scan' if keys is not None else f'notice, {checked} block' + ('' if checked == 1 else 's')
                if reconcile:
                    label += ', notice reconciliation'
                elif keys is not None and edit is not None:
                    count = len(edit.additional) + 1
                    unit = 'block' if count == 1 else 'blocks'
                    label += (f', {count} confirmed {unit}, notice batches during scan {self.notice_batches - batches_before}'
                              f', since start {self.notice_batches}')
                elif keys is not None:
                    label += f', {reason}, notice batches since start {self.notice_batches}'
                if initial:
                    label += ', initial stream'
                if source:
                    label += ', ' + source
                if read_time is not None:
                    label += f', Logseq read {read_time:.2f} s'
                if other_requests is not None:
                    label += f', other requests {other_requests}'
                if interrupted:
                    label += ', paused full scan'
                if gap and edit is not None:
                    proof = 'unchanged scan' if gap.verified else 'no unchanged scan'
                    label += f', after {gap.reason} ({proof})'
                self.check_timing = (label, started, monotonic())
                if self.change_callback:
                    self.change_callback(changed)
            return changed

    def resume_polling(self, update):
        with self._poll:
            if self._priority_token is update.token:
                self._priority_token = None
                self._poll.notify_all()

    def _wait_for_poll(self, stop, rescan, *, retry=False):
        # Only the background worker yields. A sequence gap still reconciles
        # directly on the notice thread. Repeated edits share one deadline.
        with self._poll:
            # Wait for this read only. A timeout protects the next scan even
            # when the host is slow or more notices arrive back to back.
            probe = self._notice_read
            if probe is not None:
                finished = self._poll.wait_for(
                    lambda: stop.is_set() or self._notice_read is not probe,
                    timeout=max(0, self._notice_deadline - monotonic()),
                )
                if not finished:
                    retry = True
            if self._priority_token is not None:
                self._poll.wait_for(
                    lambda: stop.is_set() or self._priority_token is None,
                    timeout=max(0, self._poll_deadline - monotonic()),
                )
                if stop.is_set():
                    return
                self._priority_token = None
            if stop.is_set():
                return
            rescan.clear()
            # Always allow the replacement scan to finish, even under
            # continuous typing. Explicit reconciliation uses neither event.
            if retry:
                return stop
            self._active_poll = Event()
            return self._active_poll

    def _run(self, stop, rescan):
        interval = max(.1, watcher_ms(self.config, 'poll-interval-ms') / 1000)
        retry = False
        try:
            while not stop.is_set():
                poll = self._wait_for_poll(stop, rescan, retry=retry)
                if poll is None:
                    return
                try:
                    self.check_for_changes(poll)
                except Exception as error:
                    interrupted = poll.is_set() and getattr(error, 'code', None) == 'NATIVE_CANCELLED'
                    if not interrupted:
                        code = getattr(error, 'code', '')
                        reason = 'full scan failed'
                        if code in ('NATIVE_TIMEOUT', 'NATIVE_DISCONNECTED', 'NATIVE_NOT_CONNECTED', 'NATIVE_SESSION_STALE'):
                            reason += f', {code}'
                        self._break_continuity(stop, reason)
                        if not stop.is_set() and self.error_callback:
                            self.error_callback(error)
                finally:
                    with self.lock:
                        if self._active_poll is poll:
                            self._active_poll = None
                retry = poll.is_set() and not stop.is_set()
                if retry:
                    continue
                rescan.wait(interval)
        finally:
            if self.stop is stop:
                self.is_running = False
