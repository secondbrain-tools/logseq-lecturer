"""Authenticated plugin delivery and equality with a fresh Capture snapshot."""
from http.client import HTTPConnection
from pathlib import Path
import json
from threading import Event, Thread
from types import SimpleNamespace
from uuid import uuid4

import pytest

from app.contracts import immutable
from app.logseq import change_notice
from app.logseq.native import entity_id
from app.logseq.snapshot import SnapshotAcquirer, apply_outline_edit, apply_text_edit
from app.watcher.page_monitor import PageMonitor
import test_target_snapshot as fixtures


@pytest.fixture
def observed():
    case = fixtures.TargetSnapshotTests()
    case.setUp()
    key = case.identity.key
    monitor = PageMonitor(SimpleNamespace(repository=case.repo, selected_keys=lambda: [key],
                                         processor=lambda: SimpleNamespace(repository=case.repo)))
    monitor.keys = [key]
    assert monitor.check_for_changes() == []
    try:
        yield case, monitor
    finally:
        case.doCleanups()


def test_insert_text_tag_and_property_match_both_full_projections(observed, monkeypatch):
    case, monitor = observed
    key = case.identity.key
    def capture():
        return {target: SnapshotAcquirer(case.repo, target=target).capture_once(case.identity)
                for target in ('presentation', 'document')}

    def deliver(row, *, text=False):
        nonlocal snapshots
        session, state = monitor._scope(monitor.stop)
        packet = {'row': row}
        if text:
            packet = {'text': dict(id=row['id'], uuid=row['uuid'], title=row['title'],
                                   page=entity_id(row['page']), parent=entity_id(row['parent']),
                                   order=row['order'], updated=row['updated-at'])}
        count = case.gateway.request_count
        monitor._notice(monitor.stop, matches=lambda k: k == row['id'],
                        delivery=(session, state, immutable(packet), .03))
        assert case.gateway.request_count == count
        edit = monitor.update.edit
        assert edit and edit.row['uuid'] == row['uuid']
        if text:
            assert 'plugin text' in monitor.check_timing[0]
            updated = apply_text_edit(snapshots, edit, case.identity, session, case.repo.schema())
        else:
            assert 'plugin row' in monitor.check_timing[0]
            original = case.repo.page_outline
            def from_observation(*args, **kwargs):
                assert kwargs['prefetched']
                return original(*args, **kwargs)
            with monkeypatch.context() as patch:
                patch.setattr(case.repo, 'page_outline', from_observation)
                updated = apply_outline_edit(case.repo, snapshots, edit, case.identity, session,
                                             case.repo.schema(), cancel=Event(), on_fallback=pytest.fail)
        snapshots = capture()
        for target, fresh in snapshots.items():
            assert updated[target].fingerprint == fresh.fingerprint
            assert updated[target].children == fresh.children
            assert updated[target].slide_references == fresh.slide_references
        assert monitor.check_for_changes() == []

    snapshots = capture()
    slide = case.host.by_uuid[case.roles['slide2']]
    row = {**slide, 'id': max(case.host.rows)+1, 'uuid': str(uuid4()), 'order': 'a2V'}
    tags, refs = row.pop('tags'), row.pop('refs')
    row['title'] = row['content'] = row['full-title'] = 'Inserted'
    case.host.rows[row['id']] = case.host.by_uuid[row['uuid']] = row
    deliver(row)
    row['title'] = row['content'] = row['full-title'] = 'Edited'
    row['updated-at'] += 1
    deliver(row, text=True)
    row.update(tags=tags, refs=refs)
    deliver(row)
    case.choice(row, 'visibility', 'document')
    deliver(row)
    assert row['uuid'] not in snapshots['presentation'].children
    assert row['uuid'] in snapshots['document'].children


def test_reject_moves_identity_conflicts_and_incomplete_text(observed):
    case, monitor = observed
    _, state = monitor._scope(monitor.stop)
    slide = case.host.by_uuid[case.roles['slide2']]
    for changes in ({'order':'a1'}, {'parent':{'id':0}}, {'uuid':str(uuid4())},
                    {'page':{'id':0}}, {'id':99999}, {'link':{}}):
        assert state.event_row({'row':{**slide, **changes}}) is None
    assert state.event_row({'text':{**slide, 'updated':slide['updated-at']}}) is None


def test_pairing_binds_single_use_delivery_to_the_listener_and_graph(observed, tmp_path, monkeypatch):
    case, monitor = observed
    monkeypatch.setenv('HOME', str(tmp_path))
    (tmp_path/'.logseq').mkdir()
    with change_notice.pairing(True) as pair, change_notice._Listener(
            ('127.0.0.1', 0), change_notice._Notice) as server:
        if pair is None:
            pytest.skip('no private plugin storage')
        server.pair = pair
        server.scope = lambda: monitor._scope(monitor.stop)
        name, key = pair
        file = tmp_path/'.logseq'/'storages'/'logseq-lecturer'/name
        assert file.stat().st_mode & 0o777 == 0o600
        assert file.read_bytes() == key
        def request(path, body=None):
            thread = Thread(target=server.handle_request)
            thread.start()
            client = HTTPConnection('127.0.0.1', server.server_port, timeout=3)
            try:
                client.request('GET' if body is None else 'POST', '/lecturer/v2/'+path, body,
                               {'Origin':'lsp://logseq.com'})
                response = client.getresponse()
                return response.status, response.read()
            finally:
                client.close()
                thread.join(3)

        status, body = request('offer?nonce='+'a'*32)
        assert status == 200 and case.identity.graph_uuid.encode() not in body
        offer = json.loads(body)
        hint = '/lecturer/v1/changed?stream='+'1'*24+'&first=1&last=1&groups=ab'
        def signed(graph):
            payload = json.dumps(dict(ticket=offer['ticket'], graph=graph, hint=hint, text={}))
            return change_notice._sign(key,'edit:'+payload)+'\n'+payload
        valid = signed(case.identity.graph_uuid)
        assert request('edit', valid+' ')[0] == 400
        assert request('edit', signed(str(uuid4())))[0] == 400
        assert not server.pending.is_set()
        assert request('edit', valid)[0] == 204
        assert 'delivery' in server.take()
        assert request('edit', valid)[0] == 400
        assert not server.pending.is_set()
    assert not file.exists()


def test_schema_invalidation_refreshes_cached_bindings_and_requires_full_capture(observed):
    case, monitor = observed
    old = case.repo.schema()
    tag = old.types['slide']
    case.host.rows[tag['id']]['title'] += ' changed'
    monitor._notice(monitor.stop, reconcile=True, schema_changed=True)
    assert case.repo.schema().types['slide']['title'] != tag['title']
    assert monitor.update.edit is None
    assert monitor.changes[case.identity.key] == (1, False)


def test_periodic_scan_can_win_the_insertion_and_property_races(observed):
    case, monitor = observed
    slide = case.host.by_uuid[case.roles['slide2']]
    row = {**slide, 'id': max(case.host.rows)+1, 'uuid': str(uuid4()), 'order': 'a2V'}
    case.host.rows[row['id']] = case.host.by_uuid[row['uuid']] = row
    assert monitor.check_for_changes() == [case.identity.key]
    assert monitor.update.edit.previous_hash is None and monitor.update.edit.outline
    case.choice(row, 'visibility', 'document')
    assert monitor.check_for_changes() == [case.identity.key]
    assert monitor.update.edit.previous_hash and monitor.update.edit.outline
    row['order'] = 'a4'
    assert monitor.check_for_changes() == [case.identity.key]
    assert monitor.update.edit.outline is None


def test_gap_and_merged_hints_discard_paired_content(observed):
    case, monitor = observed
    session, state = monitor._scope(monitor.stop)
    with change_notice._Listener(('127.0.0.1', 0), change_notice._Notice) as server:
        def enqueue(sequence, payload):
            path = '/lecturer/v1/changed?stream=' + 'a'*24 + f'&first={sequence}&last={sequence}&groups=aa'
            server.enqueue(change_notice._PATH.fullmatch(path), (session, state, payload, .01))
        enqueue(1, {'row': {}})
        enqueue(2, {'row': {}})
        assert 'delivery' not in server.take()
        enqueue(4, {'row': {}})
        assert server.take() == {'reconcile': True}
        enqueue(5, {'schema': True})
        enqueue(6, {'row': {}})
        assert server.take() == {'reconcile': True, 'schema_changed': True}


def test_late_delivery_cannot_overwrite_a_newer_observation(observed):
    case, monitor = observed
    session, state = monitor._scope(monitor.stop)
    slide = case.host.by_uuid[case.roles['slide2']]
    old = immutable(slide)
    case.choice(slide, 'visibility', 'document')
    assert monitor.check_for_changes() == [case.identity.key]
    token = monitor.update.token
    monitor._notice(monitor.stop, matches=lambda k: k == slide['id'],
                    delivery=(session, state, {'row': old}, .05))
    assert monitor.update.token is token
    assert monitor.rescan.is_set()
    assert monitor.check_for_changes() == []


def test_multi_block_hint_waits_for_new_slide_and_projects_once(observed, monkeypatch):
    from dataclasses import replace
    from app.native_processor import NativeProcessor
    from catalog_roots import PUBLIC_CATALOG

    case, monitor = observed
    key = case.identity.key
    processor = NativeProcessor(case.repo, case.directory/'artifacts', template_roots=[PUBLIC_CATALOG],
                                output_directory=case.directory/'out')
    processor.auto_update = monitor.update
    processor.export(case.identity, changed_only=True, on_presentation=lambda _: None)
    saved_token, snapshots = processor.build_cache.get('auto-metadata')
    changes = []
    monitor.change_callback = changes.append
    slide = case.host.by_uuid[case.roles['slide2']]
    title = 'New slide in a multi-block operation'
    new = {**slide, 'id':max(case.host.rows)+1, 'uuid':str(uuid4()), 'order':'a2V',
           'title':title, 'content':title, 'full-title':title}
    case.host.rows[new['id']] = case.host.by_uuid[new['uuid']] = new
    moved = [case.host.by_uuid[case.roles[name]] for name in ('text','table','note','ordinaryRef')]
    for row in moved:
        row['parent'] = {'id':new['id']}
    monitor._notice(monitor.stop, matches=lambda key: key in {r['id'] for r in moved})
    assert monitor.rescan.is_set() and not changes
    # Another notice for one of the moved rows arrives before the poll.
    monitor.rescan.clear()
    monitor._notice(monitor.stop, matches=lambda key: key == moved[0]['id'])
    assert monitor.rescan.is_set() and not changes
    assert monitor.update.token is saved_token
    assert monitor.check_for_changes() == [key]
    assert monitor.changes == {key:(5,False)}
    assert '5 confirmed blocks' in monitor.check_timing[0]
    assert 'multi-block notice' in monitor.check_timing[0]
    assert monitor._outline_check_started is None
    assert monitor.check_for_changes() == []
    assert changes == [[key]]
    edit = monitor.update.edit
    assert edit and len(edit.additional) == 4
    # Corruption of a secondary predecessor must invalidate the entire batch.
    secondary = next(k for k,h in edit.additional if h is not None)
    invalid = replace(edit, additional=tuple((k, 'stale' if k == secondary else h) for k,h in edit.additional))
    reasons = []
    assert apply_outline_edit(case.repo, snapshots, invalid, case.identity, case.gateway.session,
                              case.repo.schema(), cancel=Event(), on_fallback=reasons.append) is None
    assert reasons == ['previous block differs from the saved snapshot']
    processor.auto_update = monitor.update
    log = []
    def fail(*args, **kwargs):
        pytest.fail('unexpected second acquisition')
    with monkeypatch.context() as patch:
        patch.setattr(SnapshotAcquirer, 'capture_once', fail)
        result = processor.export(case.identity, changed_only=True, on_presentation=lambda _: None, progress=log.append)
    assert sum('replanned from observed outline' in line for line in log) == 2
    assert title in Path(result.build.entrypoints['presentation']).read_text()
    assert result.generation.manifest['targets']['document']['status'] == 'fresh'
    _, updated = processor.build_cache.get('auto-metadata')
    for target, snapshot in updated.items():
        fresh = SnapshotAcquirer(case.repo, target=target).capture_once(case.identity)
        assert snapshot.fingerprint == fresh.fingerprint
        assert snapshot.children == fresh.children
        assert snapshot.slide_references == fresh.slide_references


def test_batch_with_root_or_removed_block_needs_full_capture(observed):
    case, monitor = observed
    root = case.host.by_uuid[case.identity.publication_uuid]
    root['title'] += ' changed'
    slide = case.host.by_uuid[case.roles['slide2']]
    slide['title'] += ' changed'
    assert monitor.check_for_changes() and monitor.update.edit is None
    slide['title'] += ' again'
    row = case.host.by_uuid.pop(case.roles['ordinaryRef'])
    del case.host.rows[row['id']]
    assert monitor.check_for_changes() and monitor.update.edit is None


def test_reconnect_requires_a_stable_scan_before_retry_and_skips_duplicate_refresh(observed):
    from app.logseq.gateway import GatewayError

    case, monitor = observed
    events = []
    monitor.stable_callback = lambda: events.append('retry') or True
    monitor.ui_calls.processor = lambda: SimpleNamespace(
        repository=case.repo, refresh_after_reconnect=lambda *args, **kwargs: events.append('refresh'))
    case.gateway.invalidate('NATIVE_TIMEOUT during logseq.DB.datascriptQuery')
    with pytest.raises(GatewayError, match='NATIVE_NOT_CONNECTED'):
        monitor.check_for_changes()
    case.gateway.connect()
    assert monitor.check_for_changes() == []
    assert events == []
    assert monitor.check_for_changes() == []
    assert events == ['retry']


@pytest.mark.parametrize('source', ['notice', 'paired', 'scan'])
def test_indent_into_known_slide_reprojects_once_without_page_reread(observed, monkeypatch, source):
    case, monitor = observed
    key = case.identity.key
    slide = case.host.by_uuid[case.roles['slide2']]
    # Start with a sibling immediately after the Slide. Indenting it changes
    # only its parent, order and native update time.
    row = {**case.host.by_uuid[case.roles['text']], 'id': max(case.host.rows)+1,
           'uuid': str(uuid4()), 'parent': slide['parent'], 'order': 'a3V'}
    case.host.rows[row['id']] = case.host.by_uuid[row['uuid']] = row
    assert monitor.check_for_changes() == [key]
    def capture(target):
        return SnapshotAcquirer(case.repo, target=target).capture_once(case.identity)
    snapshots = {target: capture(target) for target in ('presentation', 'document')}
    session, state = monitor._scope(monitor.stop)
    changes = []
    monitor.change_callback = changes.append
    row.update(parent={'id':slide['id']}, order='a5')
    row['updated-at'] += 1
    if source == 'scan':
        monitor.check_for_changes()
    else:
        packet = (session, state, immutable({'row':row}), .01) if source == 'paired' else None
        count = case.gateway.request_count
        monitor._notice(monitor.stop, matches=lambda k: k in (row['id'], slide['id']), delivery=packet)
        assert case.gateway.request_count - count == (1 if source == 'notice' else 0)
    edit = monitor.update.edit
    assert edit and edit.outline and edit.previous_hash == state.rows[row['uuid']]
    original = case.repo.page_outline
    def from_observation(*args, **kwargs):
        assert kwargs['prefetched']
        return original(*args, **kwargs)
    with monkeypatch.context() as patch:
        patch.setattr(case.repo, 'page_outline', from_observation)
        updated = apply_outline_edit(case.repo, snapshots, edit, case.identity, session,
                                     case.repo.schema(), cancel=Event(), on_fallback=pytest.fail)
    for target, snapshot in updated.items():
        fresh = capture(target)
        assert snapshot.children == fresh.children
        assert row['uuid'] in snapshot.children[slide['uuid']]
        assert snapshot.fingerprint == fresh.fingerprint
        assert snapshot.slide_references == fresh.slide_references
    assert monitor.check_for_changes() == []
    assert changes == [[key]]


def test_reparent_rejects_cycles_unseen_parents_collisions_and_mixed_edits(observed):
    case, monitor = observed
    _, state = monitor._scope(monitor.stop)
    slide = case.host.by_uuid[case.roles['slide1']]
    other = case.host.by_uuid[case.roles['slide3']]
    moved = {**slide, 'parent':{'id':other['id']}, 'order':'a8'}
    for changes in ({'parent':{'id':slide['id']}}, {'parent':{'id':999999}},
                    {'parent':{'id':case.host.by_uuid[case.roles['cell']]['id']}},
                    {'order':'a0'}, {'title':'changed'}, {'page':{'id':123}}):
        assert state.event_row({'row':{**moved, **changes}}) is None
    assert state.event_row({'text':{**moved, 'updated':slide['updated-at']}}) is None
