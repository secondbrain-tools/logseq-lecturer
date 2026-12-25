from pathlib import Path
from threading import Event
from types import SimpleNamespace
from time import monotonic,sleep,time_ns
from app.watcher.auto_generator import AutoGenerator
from app.watcher.template_monitor import TemplateMonitor
from app.watcher.page_monitor import DependencyProbe
from app.native_processor import NativeProcessor
import test_target_snapshot as snapshot_fixture
from catalog_roots import PUBLIC_CATALOG


def wait_for(predicate,seconds=5):
    deadline=monotonic()+seconds
    while monotonic()<deadline:
        if predicate():return
        sleep(.01)
    assert predicate()

def test_debounce_coalesces_and_change_during_job_cancels_then_runs_latest(tmp_path):
    calls=[];started=Event();release=Event();state=SimpleNamespace(is_valid_for_generation=lambda:(True,''),selected_presentations=['identity'])
    def generate(*_,cancel,**kw):
        calls.append(cancel);started.set()
        if len(calls)==1:release.wait(2)
        if cancel.is_set():raise RuntimeError('cancelled')
        return ['committed']
    ui=SimpleNamespace(app_state=state,selected_keys=lambda:['identity'],generate_incremental=generate)
    config=SimpleNamespace(config={'watcher':{'debounce-delay-ms':30}},get_template_root_directories=lambda **_:[])
    worker=AutoGenerator(ui,config)
    # Exercise the worker without a live host; dependency capture is tested below.
    worker.page_monitor.start_monitoring=lambda *_:None
    worker.page_monitor.stop_monitoring=lambda:None
    worker.template_monitor.start_monitoring=lambda *_:None
    worker.template_monitor.stop_monitoring=lambda:None
    events = []
    worker.run_callback = lambda event, payload: events.append((event, payload))
    worker.enable()
    try:
        for _ in range(8):worker.invalidate()
        assert started.wait(2);assert len(calls)==1
        worker.page_monitor.check_timing = ('notice', monotonic(), monotonic())
        for _ in range(8):
            worker.on_pages_changed(['identity'])
        assert calls[0].is_set();release.set();wait_for(lambda:worker.results==['committed']);assert len(calls)==2
        assert any(event == 'progress' and 'previous run active' in text for event, text in events)
    finally:worker.disable()
    assert not worker.thread.is_alive()


def test_template_signature_detects_a_replacement_within_one_coarse_clock_tick(tmp_path, monkeypatch):
    # A coarse kernel clock gives a same-size rewrite in the same tick the same mtime and ctime.
    import os
    from app.watcher import template_monitor
    real = template_monitor._file_version
    monkeypatch.setattr(template_monitor, '_file_version', lambda path: real(path)[:4] + (0,))
    source = tmp_path/'templates'; source.mkdir(); path = source/'style.css'; path.write_bytes(b'aaa'); old = path.stat()
    monitor = TemplateMonitor(); monitor.roots = (source,); before = monitor.signature()
    path.write_bytes(b'bbb'); os.utime(path, ns=(old.st_atime_ns, old.st_mtime_ns))
    assert monitor.signature() != before


def test_template_signature_detects_same_mtime_replacement_without_artifact_mutation(tmp_path):
    import os
    source=tmp_path/'templates';source.mkdir();path=source/'style.css';path.write_bytes(b'aaa');old=path.stat();monitor=TemplateMonitor();monitor.roots=(source,);before=monitor.signature();path.write_bytes(b'bbb');os.utime(path,ns=(old.st_atime_ns,old.st_mtime_ns));assert monitor.signature()!=before
    (source/'.env').write_text('not a template');assert monitor.signature()==monitor.signature()


def test_template_signature_reuses_hash_only_while_file_version_matches(tmp_path, monkeypatch):
    from app.watcher import template_monitor

    model = tmp_path / 'model.onnx'
    model.write_bytes(b'original')
    monitor = TemplateMonitor()
    monitor.roots = (tmp_path,)
    original = template_monitor.file_digest
    reads = []

    def record_read(path):
        reads.append(path)
        return original(path)

    monkeypatch.setattr(template_monitor, 'file_digest', record_read)
    # Hash as if well after the write, so that the file counts as settled.
    monkeypatch.setattr(template_monitor, '_now', lambda: time_ns() + 10_000_000_000)
    first = monitor.signature()
    assert monitor.signature() == first
    assert reads == [model]
    replacement = tmp_path / 'replacement.onnx'
    replacement.write_bytes(b'replaced')
    replacement.replace(model)
    assert monitor.signature() != first
    assert reads == [model, model]


def test_native_probe_tracks_asset_bytes_sources_profiles_and_invalid_model_fixes(tmp_path):
    case=snapshot_fixture.TargetSnapshotTests('test_inactive_contents_image_never_requires_bytes');case.setUp()
    try:
        processor=NativeProcessor(case.repo,tmp_path/'artifacts',template_roots=[PUBLIC_CATALOG]);probe=DependencyProbe(processor)
        first=probe.capture(case.identity);assert probe.capture(case.identity)==first
        from PIL import Image
        Image.new('RGB',(4,4),'red').save(case.image_path,format='PNG');second=probe.capture(case.identity);assert second!=first
        case.host.by_uuid[case.roles['book']]['title']='Changed source title';third=probe.capture(case.identity);assert third!=second
        case.host.by_uuid[case.roles['figure']][':plugin.property.logseq-lecturer/logseq_lecturer_figure_label']='duplicate';fourth=probe.capture(case.identity);assert fourth!=third
    finally:case.doCleanups()

def test_group_membership_add_remove_reorders_tracked_native_identities(tmp_path):
    from unittest.mock import patch
    from app.watcher.page_monitor import PageMonitor
    from app.logseq.native import PublicationIdentity
    a=PublicationIdentity('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002').key
    b=PublicationIdentity('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003').key
    keys=[a];ui=SimpleNamespace(selected_keys=lambda:list(keys),processor=lambda:None);monitor=PageMonitor(ui)
    with patch('app.watcher.page_monitor.DependencyProbe') as factory:
        factory.return_value.capture_rows.side_effect=lambda identity,**_:_state(identity.key,{})
        assert monitor.check_for_changes()==[a]
        assert monitor.check_for_changes()==[]
        keys[:]=[b,a];assert set(monitor.check_for_changes())=={a,b};assert monitor.keys==[b,a]
        keys[:]=[b];assert a in monitor.check_for_changes() and a not in monitor.tracked_pages


def test_watcher_defaults_and_form_fallbacks_preserve_explicit_intervals():
    from app.application.settings import watcher_form_ms, watcher_ms

    for key, default, minimum in [('poll-interval-ms', 200, 100), ('debounce-delay-ms', 100, 50)]:
        assert watcher_ms({}, key) == watcher_ms({'watcher': {}}, key) == default
        assert watcher_ms({'watcher': {key: 750}}, key) == 750
        assert watcher_form_ms(key, 'invalid') == watcher_form_ms(key, '') == default
        assert watcher_form_ms(key, '750') == 750
        assert watcher_form_ms(key, '1') == minimum


def test_runs_report_progress_and_outcome_without_tk():
    """resolve-main-window-critique, task 3.3: each automatic run reports started, progress and its outcome."""
    events=[]
    outcomes=[['committed'],RuntimeError('typst exited with status 1')]
    state=SimpleNamespace(is_valid_for_generation=lambda:(True,''),selected_presentations=['identity'])
    def generate(progress_callback,*_,cancel,**kw):
        progress_callback(50,'Exporting Lecture 3')
        outcome=outcomes.pop(0)
        if isinstance(outcome,Exception):
            raise outcome
        return outcome
    ui=SimpleNamespace(app_state=state,selected_keys=lambda:['identity'],generate_incremental=generate)
    config=SimpleNamespace(config={'watcher':{'debounce-delay-ms':10}},get_template_root_directories=lambda **_:[])
    worker=AutoGenerator(ui,config)
    worker.page_monitor.start_monitoring=lambda *_:None;worker.page_monitor.stop_monitoring=lambda:None;worker.template_monitor.start_monitoring=lambda *_:None;worker.template_monitor.stop_monitoring=lambda:None
    worker.run_callback=lambda event,payload:events.append((event,payload if event!='failed' else str(payload)))
    worker.enable()
    try:
        wait_for(lambda:('completed',['committed']) in events)
        worker.invalidate()
        wait_for(lambda:any(event=='failed' for event,_ in events))
    finally:
        worker.disable()
    assert events==[('started','Auto-generate was turned on'),('progress','Exporting Lecture 3'),('completed',['committed']),
                    ('started',None),('progress','Exporting Lecture 3'),('failed','typst exited with status 1')]
    assert worker.last_error=='typst exited with status 1'


# ignore-irrelevant-watch-changes: suite-foundation, "Start automatic updates only for relevant changes".

def test_timestamps_alone_do_not_change_the_dependency_digest(tmp_path):
    """Scenario "Only a timestamp changes", on the native fixture graph."""
    case=snapshot_fixture.TargetSnapshotTests('test_inactive_contents_image_never_requires_bytes')
    case.setUp()
    try:
        processor=NativeProcessor(case.repo,tmp_path/'artifacts',template_roots=[PUBLIC_CATALOG])
        probe=DependencyProbe(processor)
        first=probe.capture_rows(case.identity)
        assert first.digest==probe.capture(case.identity)
        rows=list(case.host.by_uuid.values())
        for number,row in enumerate(rows):
            row['updated-at']=1893456000000+number
            row['created-at']=1893450000000+number
            row[':block/updated-at']=1893456000000+number
        second=probe.capture_rows(case.identity)
        assert second.digest==first.digest and second.rows==first.rows
        root=case.host.by_uuid[case.identity.publication_uuid]
        root['title']='Changed title'
        third=probe.capture_rows(case.identity)
        assert third.digest!=first.digest
        assert [uuid for uuid in third.rows if third.rows[uuid]!=first.rows.get(uuid)]==[case.identity.publication_uuid]
    finally:
        case.doCleanups()


def _state(digest,rows,assets=None):
    from app.watcher.page_monitor import DependencyState
    return DependencyState(digest,rows,assets or {})


def test_the_first_check_is_a_baseline_and_changes_are_counted():
    from unittest.mock import patch
    from app.watcher.page_monitor import PageMonitor
    from app.logseq.native import PublicationIdentity
    a=PublicationIdentity('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002').key
    b=PublicationIdentity('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003').key
    keys=[a]
    states={a:_state('1',{'r1':'x','r2':'y'}),b:_state('b',{})}
    ui=SimpleNamespace(selected_keys=lambda:list(keys),processor=lambda:None)
    monitor=PageMonitor(ui)
    monitor.keys=[a]  # as start_monitoring leaves it
    with patch('app.watcher.page_monitor.DependencyProbe') as factory:
        factory.return_value.capture_rows.side_effect=lambda identity,**_:states[identity.key]
        assert monitor.check_for_changes()==[]
        assert monitor.check_for_changes()==[]
        states[a]=_state('2',{'r1':'x','r2':'changed'})
        assert monitor.check_for_changes()==[a] and monitor.changes[a]==(1,False)
        states[a]=_state('3',{'r1':'x','r2':'changed','r3':'new'},{'image':'sha'})
        assert monitor.check_for_changes()==[a] and monitor.changes[a]==(1,True)
        keys[:]=[a,b]
        assert monitor.check_for_changes()==[a,b]


class _SteadyProbe:
    """Logseq without edits: the same state after a short read."""
    def __init__(self,_processor):
        pass
    def capture_rows(self,identity,cancel=None,previous=None):
        sleep(.3)
        return _state('same',{'row':'same'})


def test_turning_on_without_edits_runs_once():
    """Scenario "Turn on Auto Generate without edits" (the planning experiment as a test)."""
    from unittest.mock import patch
    runs=[]
    events=[]
    state=SimpleNamespace(is_valid_for_generation=lambda:(True,''))
    def generate(*_,cancel,**kw):
        runs.append('run')
        sleep(1.0)
        if cancel.is_set():
            runs.append('cancelled')
        return []
    ui=SimpleNamespace(app_state=state,selected_keys=lambda:['g/p'],generate_incremental=generate,processor=lambda:None)
    config=SimpleNamespace(config={'watcher':{'debounce-delay-ms':100,'poll-interval-ms':200}},get_template_root_directories=lambda **_:[])
    with patch('app.watcher.page_monitor.DependencyProbe',_SteadyProbe),patch('app.watcher.page_monitor.NativeSelection.identity',lambda key:SimpleNamespace(key=key)):
        worker=AutoGenerator(ui,config)
        worker.template_monitor.start_monitoring=lambda *_:None
        worker.template_monitor.stop_monitoring=lambda:None
        worker.run_callback=lambda event,payload:events.append((event,payload))
        worker.enable()
        try:
            sleep(5)
        finally:
            worker.disable()
    assert runs==['run']
    assert events[0]==('started','Auto-generate was turned on')


def _reason_worker(labels):
    events=[]
    state=SimpleNamespace(is_valid_for_generation=lambda:(True,''))
    ui=SimpleNamespace(app_state=state,selected_keys=lambda:list(labels),generate_incremental=lambda *_,**__:[],
                       selection_label=lambda key:labels[key])
    config=SimpleNamespace(config={'watcher':{'debounce-delay-ms':10}},get_template_root_directories=lambda **_:[])
    worker=AutoGenerator(ui,config)
    worker.page_monitor.start_monitoring=lambda *_:None
    worker.page_monitor.stop_monitoring=lambda:None
    worker.template_monitor.start_monitoring=lambda *_:None
    worker.template_monitor.stop_monitoring=lambda:None
    worker.run_callback=lambda event,payload:events.append((event,payload))
    return worker,events


def test_each_trigger_reports_its_reason():
    """Scenario "Edit one block": the run says why it started."""
    worker,events=_reason_worker({'g/intro':'Intro','g/quiz':'Quiz','g/lab':'Lab'})
    worker.enable()
    try:
        wait_for(lambda:('completed',[]) in events)
        def run_for(trigger):
            count=len([e for e in events if e[0]=='completed'])
            trigger()
            wait_for(lambda:len([e for e in events if e[0]=='completed'])>count)
            return [payload for event,payload in events if event=='started'][-1]
        from time import monotonic
        now = monotonic()
        worker.page_monitor.check_timing = ('notice', now - 0.25, now)
        worker.page_monitor.changes={'g/intro':(1,False)}
        assert run_for(lambda:worker.on_pages_changed(['g/intro']))=='1 block changed in “Intro”'
        assert any(event == 'progress' and text.startswith('Change check (notice) 0.25 s')
                   for event, text in events)
        worker.page_monitor.changes={'g/intro':(3,True),'g/quiz':(0,True)}
        assert run_for(lambda:worker.on_pages_changed(['g/intro','g/quiz']))== \
            '3 blocks changed in “Intro” and its files; Files changed in “Quiz”'
        worker.page_monitor.changes={}
        assert run_for(lambda:worker.on_pages_changed(['g/lab']))=='The selection changed'
        assert run_for(lambda:worker.on_templates_changed(['a.typ']))=='Templates changed'
        assert run_for(lambda:worker.update_monitored_presentations())=='The selection changed'
    finally:
        worker.disable()


def test_unchanged_block_save_logs_once_and_next_edit_still_triggers(tmp_path):
    from app.ui.auto_generate_ui import AutoGenerateUI
    case = snapshot_fixture.TargetSnapshotTests()
    case.setUp()
    try:
        key = case.identity.key
        processor = NativeProcessor(case.repo, tmp_path / 'artifacts', template_roots=[PUBLIC_CATALOG])
        ui = SimpleNamespace(selected_keys=lambda: [key], processor=lambda: processor,
                             cached_selection_label=lambda _: 'Intro')
        worker = AutoGenerator(ui, SimpleNamespace(config={}))
        worker.is_enabled = True
        events = []
        worker.run_callback = lambda *event: events.append(event)
        monitor = worker.page_monitor
        monitor.keys = [key]
        root = case.host.by_uuid[case.identity.publication_uuid]
        row = case.host.by_uuid[case.roles['text']]
        row['updated-at'] = root['updated-at'] = 100
        assert monitor.check_for_changes() == []
        initial = monitor.update
        root['updated-at'] = 101
        assert monitor.check_for_changes() == [] and not events
        row['updated-at'] = root['updated-at'] = 102
        for _ in range(3):
            assert monitor.check_for_changes() == []
        assert events == [('unchanged', 'Intro')]
        assert monitor.update is initial and not worker.wake.is_set()
        lines = []
        log = SimpleNamespace(insert=lambda _, line: lines.append(line))
        view = SimpleNamespace(app=SimpleNamespace(log_text=log))
        AutoGenerateUI._show_run_event(view, *events[0])
        assert '“Intro”' in lines[0] and 'No export started.' in lines[0]
        row['title'] += ' changed'
        assert monitor.check_for_changes() == [key]
        assert worker.wake.is_set() and worker.revision == 1
        assert monitor.update.edit.row['title'] == row['title']
        assert monitor.check_for_changes() == []
        assert events == [('unchanged', 'Intro')]
    finally:
        case.doCleanups()


def test_watcher_ignores_outside_edits_but_detects_moves_and_rejects_graph_switch(tmp_path):
    from uuid import uuid4
    import pytest
    from app.logseq.gateway import GatewayError
    from app.watcher.page_monitor import PageMonitor

    case = snapshot_fixture.TargetSnapshotTests()
    case.setUp()
    try:
        processor = NativeProcessor(case.repo, tmp_path / 'artifacts', template_roots=[PUBLIC_CATALOG])
        key = case.identity.key
        monitor = PageMonitor(SimpleNamespace(selected_keys=lambda: [key], processor=lambda: processor))
        monitor.keys = [key]
        row = {'id': max(case.host.rows) + 1, 'uuid': str(uuid4()), 'title': 'Outside'}
        case.host.rows[row['id']] = row
        case.host.by_uuid[row['uuid']] = row
        assert monitor.check_for_changes() == []
        row['title'] = 'Unrelated edit'
        assert monitor.check_for_changes() == []

        row['parent'] = case.host.by_uuid[case.roles['text']]['parent']
        assert monitor.check_for_changes() == [key]
        assert monitor.changes[key] == (1, False)
        assert monitor.update.edit is None
        del row['parent']
        assert monitor.check_for_changes() == [key]
        assert monitor.changes[key] == (1, False)
        assert monitor.update.edit is None

        case.host.graph = str(uuid4())
        with pytest.raises(GatewayError, match='NATIVE_GRAPH_CHANGED'):
            monitor.check_for_changes()
    finally:
        case.doCleanups()


def test_notice_confirms_text_during_a_slow_poll_and_ignores_stale_results(tmp_path, monkeypatch):
    from threading import Thread
    from app.watcher.page_monitor import PageMonitor

    case = snapshot_fixture.TargetSnapshotTests()
    case.setUp()
    release = Event()
    try:
        processor = NativeProcessor(case.repo, tmp_path / 'artifacts', template_roots=[PUBLIC_CATALOG])
        key = case.identity.key
        ui = SimpleNamespace(selected_keys=lambda: [key], processor=lambda: processor, repository=case.repo)
        monitor = PageMonitor(ui)
        monitor.keys = [key]
        assert monitor.check_for_changes() == []
        changes = []
        monitor.change_callback = lambda keys: changes.append((keys, monitor.changes[key]))
        row = case.host.by_uuid[case.identity.publication_uuid]
        row['updated-at'] = 1
        monitor._notice(monitor.stop)
        assert changes == []

        entered = Event()
        capture = DependencyProbe.capture_rows

        def slow_scan(*args, **kwargs):
            result = capture(*args, **kwargs)
            entered.set()
            assert release.wait(5)
            return result

        monkeypatch.setattr(DependencyProbe, 'capture_rows', slow_scan)
        poll = Thread(target=monitor.check_for_changes)
        poll.start()
        assert entered.wait(5)
        row['title'] += '!'
        calls = processor.gateway.request_count
        monitor._notice(monitor.stop, matches=lambda block: block == row['id'])
        assert processor.gateway.request_count == calls + 1
        assert changes == [([key], (1, False))]
        assert monitor.check_timing[0].startswith('notice, 1 block, Logseq read ')
        monitor._notice(monitor.stop)
        release.set()
        poll.join(5)
        assert not poll.is_alive()
        assert monitor.check_for_changes() == []
        assert changes == [([key], (1, False))]
        previous = monitor.update.token
        monitor._notice(monitor.stop, reconcile=True)
        assert monitor.update.token is not previous and monitor.update.edit is None
        row['title'] += '?'
        monitor._notice(monitor.stop, reconcile=True)
        assert monitor.check_timing[0] == "full scan, notice reconciliation"
        assert changes == [([key], (1, False)), ([key], (1, False))]
        assert monitor.check_for_changes() == []
        monitor.stop_monitoring()
        row['title'] += '.'
        monitor._notice(monitor.stop)
        assert len(changes) == 2
    finally:
        release.set()
        case.doCleanups()


def test_busy_notice_port_keeps_polling_and_recovers_without_an_export():
    from functools import partial
    from http.client import HTTPConnection
    from unittest.mock import Mock
    from app.logseq.change_notice import _Listener, _Notice, listen

    first = _Listener(('127.0.0.1', 0), _Notice)
    port = first.server_port
    fixture, events = _reason_worker({'g/p': 'Lecture'})
    worker = AutoGenerator(fixture.ui_calls, fixture.yaml_config, change_feed=partial(listen, port=port))
    worker.template_monitor = fixture.template_monitor
    worker.run_callback = fixture.run_callback
    monitor = worker.page_monitor
    monitor.config['watcher']['poll-interval-ms'] = 100
    monitor.check_for_changes = Mock(return_value=[])
    try:
        worker.enable()
        wait_for(lambda: ('completed', []) in events and worker.status == 'monitoring (polling only)')
        wait_for(lambda: monitor.check_for_changes.call_count >= 2)
        assert f'Port {port} is in use' in monitor.notice_issue
        worker.invalidate('Templates changed')
        wait_for(lambda: events.count(('completed', [])) == 2)
        assert ('progress', monitor.notice_issue) in events
        first.server_close()
        wait_for(lambda: monitor.notice_issue is None)
        assert worker.status == 'monitoring (native dependencies, templates)'
        client = HTTPConnection('127.0.0.1', port, timeout=2)
        try:
            client.request('POST', '/lecturer/v1/changed', headers={'Origin': 'lsp://logseq.com'})
            assert client.getresponse().status == 204
        finally:
            client.close()
        wait_for(lambda: monitor.notice_batches == 1)
        assert worker.revision == 2
    finally:
        worker.disable()
        first.server_close()
    assert not monitor.notice_thread.is_alive()


def test_loopback_notice_accepts_only_empty_wakeups_and_releases_port():
    from http.client import HTTPConnection
    from threading import Thread
    from app.logseq import change_notice
    from unittest.mock import patch

    ready, stop, received = Event(), Event(), Event()
    checks = []

    hints = []
    def check(reconcile=False, matches=None, initial=False):
        hints.append(matches)
        checks.append(reconcile)
        received.set()

    ports = []
    listener = change_notice._Listener

    def bind(*args):
        server = listener(*args)
        ports.append(server.server_port)
        ready.set()
        return server

    def post(path, body=None, origin='lsp://logseq.com'):
        client = HTTPConnection('127.0.0.1', ports[0], timeout=2)
        try:
            client.request('POST', path, body, {'Origin': origin})
            return client.getresponse().status
        finally:
            client.close()

    with patch.object(change_notice, '_Listener', bind):
        thread = Thread(target=change_notice.listen, args=(stop, check), kwargs={'port': 0})
        thread.start()
        try:
            assert ready.wait(2)
            path = '/lecturer/v1/changed'
            assert post('/other') == 400
            assert post(path, origin='https://example.org') == 400
            assert post(path, 'ignore') == 400
            assert not received.is_set()
            assert post(path) == 204 and received.wait(2)
            def notice(stream, first, last):
                return post(f'{path}?stream={stream * 24}&first={first}&last={last}')
            assert notice('a', 3, 1) == 400
            for stream, first, last, expected in (
                ('a', 1, 5, False), ('a', 6, 6, False), ('a', 8, 10, True),
                ('a', 11, 12, False), ('b', 1, 1, True), ('b', 1, 1, True)
            ):
                received.clear()
                assert notice(stream, first, last) == 204 and received.wait(2)
                assert checks[-1] is expected
            received.clear()
            url = f'{path}?stream={"b" * 24}&first=2&last=2&groups='
            assert post(url + 'abc') == 400
            assert post(url + '00' * 33) == 400
            assert post(url + '01ff') == 204 and received.wait(2)
            assert not checks[-1]
            assert {i for i in range(500) if hints[-1](i)} == {
                i for i in range(500) if ((i ^ 0xbbbbbbbb) * 0x9e3779b1 >> 24) & 255 in (1,255)}
            # Disabling the second watcher interrupts its retry wait.
            waiting = Event()
            blocked = Event()
            retry = Thread(target=change_notice.listen, args=(waiting, received.set),
                           kwargs={'port': ports[0], 'status': lambda _: blocked.set()})
            retry.start()
            try:
                assert blocked.wait(2)
            finally:
                waiting.set()
                retry.join(2)
            assert not retry.is_alive()
        finally:
            stop.set()
            thread.join(3)
    assert not thread.is_alive()
    with listener(('127.0.0.1', ports[0]), change_notice._Notice):
        pass


def test_superseded_replay_requires_adjacent_confirmed_revisions():
    from dataclasses import replace
    from app.logseq.native import AutoUpdate, ConfirmedEdit

    base = object()
    edit = ConfirmedEdit('lecture', object(), 'old', {})
    first = AutoUpdate(previous=base, edit=edit)
    second = AutoUpdate(previous=first.token, edit=replace(edit, previous_hash='middle'), superseded=(first,))
    assert second.edits_since(base) == (first.edit, second.edit)
    assert second.edits_since(first.token) == (second.edit,)
    assert second.edits_since(object()) == ()
    assert replace(second, previous=object()).edits_since(base) == ()
    assert replace(second, superseded=(replace(first, edit=None),)).edits_since(base) == ()
    assert replace(second, edit=None).edits_since(base) == ()
    third = AutoUpdate(previous=second.token, edit=edit, superseded=(first, replace(second, superseded=())))
    assert third.edits_since(base) == (first.edit, second.edit, third.edit)
    assert third.edits_since(first.token) == (second.edit, third.edit)
    assert replace(third, superseded=(second,)).edits_since(base) == ()
    assert replace(third, superseded=(first,)).edits_since(base) == ()


def test_notice_recovery_requires_a_new_complete_unchanged_scan(tmp_path, monkeypatch):
    from app.watcher.page_monitor import PageMonitor

    case = snapshot_fixture.TargetSnapshotTests()
    case.setUp()
    try:
        processor = NativeProcessor(case.repo, tmp_path / 'artifacts', template_roots=[PUBLIC_CATALOG])
        key = case.identity.key
        monitor = PageMonitor(SimpleNamespace(selected_keys=lambda: [key], processor=lambda: processor,
                                              repository=case.repo))
        monitor.keys = [key]
        assert monitor.check_for_changes() == []
        row = case.host.by_uuid[case.roles['text']]
        def edit():
            row['title'] += '!'
            monitor._notice(monitor.stop, matches=lambda block: block == row['id'])
            assert monitor.update.edit is not None

        # A scan already underway when a new gap opens is insufficient.
        capture = DependencyProbe.capture_rows
        def interrupted(*args, **kwargs):
            result = capture(*args, **kwargs)
            monitor._notice(monitor.stop, matches=lambda _: False)
            return result
        monitor._notice(monitor.stop, reconcile=True)
        with monkeypatch.context() as patch:
            patch.setattr(DependencyProbe, 'capture_rows', interrupted)
            assert monitor.check_for_changes() == []
        edit()
        assert monitor.update.reconciled_previous is None
        assert 'after no matching tracked block (no unchanged scan)' in monitor.check_timing[0]

        # A later edit cannot reuse the proof for an earlier edit.
        previous = monitor.update.token
        monitor._notice(monitor.stop, matches=lambda _: False)
        monitor._notice(monitor.stop, matches=lambda _: False)
        assert monitor.check_for_changes() == []
        edit()
        assert monitor.update.reconciled_previous is previous
        edit()
        assert monitor.update.reconciled_previous is None

        # Changes found by reconciliation still require a fresh capture.
        row['title'] += '?'
        monitor._notice(monitor.stop, reconcile=True)
        assert monitor.update.edit is None
        assert monitor.update.reconciled_previous is None
        assert monitor.check_for_changes() == []
        edit()
        assert monitor.update.reconciled_previous is None
    finally:
        case.doCleanups()


def test_scan_rejects_mixed_dependencies_and_broken_continuity(tmp_path, monkeypatch):
    from PIL import Image
    from app.watcher.page_monitor import PageMonitor

    case = snapshot_fixture.TargetSnapshotTests()
    case.setUp()
    try:
        processor = NativeProcessor(case.repo, tmp_path / 'artifacts', template_roots=[PUBLIC_CATALOG])
        key = case.identity.key
        monitor = PageMonitor(SimpleNamespace(selected_keys=lambda: [key], processor=lambda: processor))
        monitor.keys = [key]
        assert monitor.check_for_changes() == []
        row = case.host.by_uuid[case.roles['text']]
        row['title'] += ' Changed with asset'
        Image.new('RGB', (4, 4), 'red').save(case.image_path, format='PNG')
        assert monitor.check_for_changes() == [key]
        assert monitor.changes[key] == (1, True)
        assert monitor.update.edit is None

        assert monitor.check_timing[0] == 'full scan, asset bytes or membership changed, notice batches since start 0'
        row['title'] += ' Changed with source'
        case.host.by_uuid[case.roles['book']]['title'] += '!'
        assert monitor.check_for_changes() == [key]
        assert monitor.update.edit is None

        assert '2 changed rows' in monitor.check_timing[0]
        row['title'] += ' After gap'
        monitor._notice(monitor.stop, reconcile=True)
        assert monitor.update.edit is None
        assert monitor.check_timing[0] == 'full scan, notice reconciliation'

        capture = DependencyProbe.capture_rows
        def interrupted(*args, **kwargs):
            result = capture(*args, **kwargs)
            assert result.candidate is not None
            monitor._break_continuity(monitor.stop)
            return result
        monkeypatch.setattr(DependencyProbe, 'capture_rows', interrupted)
        row['title'] += ' Interrupted'
        assert monitor.check_for_changes() == [key]
        assert monitor.update.edit is None
        assert monitor.check_timing[0] == 'full scan, watcher revision changed during scan, notice batches since start 1'
    finally:
        case.doCleanups()


def test_preview_wait_tracks_replacement_and_rejects_different_output(tmp_path):
    from concurrent.futures import ThreadPoolExecutor
    from copy import deepcopy
    from app.state import AppState

    key = '00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002'
    state = AppState(selected_presentations=[key], export_directory=str(tmp_path))
    worker, events = _reason_worker({key: 'Intro'})
    worker.ui_calls.app_state = state
    started, waiting, release = Event(), Event(), Event()
    result = SimpleNamespace(job=SimpleNamespace(identity=SimpleNamespace(key=key)),
                             generation=SimpleNamespace(manifest={'targets': {'presentation': {'status': 'fresh'}}}))
    def generate(progress, current, *, cancel, completed, update):
        if not started.is_set():
            started.set()
            assert release.wait(5)
            assert cancel.is_set()
            completed(result)  # A late callback from the previous directory.
        return [result]
    worker.ui_calls.generate_automatic = generate
    with ThreadPoolExecutor(max_workers=1) as pool:
        try:
            worker.enable()
            assert started.wait(5)
            preview = pool.submit(worker.wait_for_presentation, deepcopy(state), waiting.set)
            assert waiting.wait(5)
            state.export_directory = str(tmp_path / 'changed')
            worker.update_monitored_presentations()
            release.set()
            assert preview.result(timeout=5) is False
            assert len([e for e in events if e[0] == 'started']) == 2
        finally:
            release.set()
            worker.disable()


def test_disabling_auto_generate_releases_preview_waiter():
    from concurrent.futures import ThreadPoolExecutor
    from app.state import AppState
    import pytest
    worker, _ = _reason_worker({'g/intro': 'Intro'})
    worker.yaml_config.config['watcher']['debounce-delay-ms'] = 1000
    waiting = Event()
    with ThreadPoolExecutor(max_workers=1) as pool:
        worker.enable()
        try:
            preview = pool.submit(worker.wait_for_presentation, AppState(), waiting.set)
            assert waiting.wait(5)
        finally:
            worker.disable()
        with pytest.raises(RuntimeError, match='GENERATION_CANCELLED'):
            preview.result(timeout=5)


def test_initial_numbered_hint_during_scan_keeps_one_confirmed_edit(tmp_path, monkeypatch):
    from threading import Thread
    from app.logseq.change_notice import _Listener, _Notice, _PATH
    from app.watcher.page_monitor import PageMonitor
    case = snapshot_fixture.TargetSnapshotTests()
    case.setUp()
    release = Event()
    try:
        processor = NativeProcessor(case.repo, tmp_path / 'artifacts', template_roots=[PUBLIC_CATALOG])
        key = case.identity.key
        ui = SimpleNamespace(selected_keys=lambda: [key], processor=lambda: processor, repository=case.repo)
        monitor = PageMonitor(ui)
        monitor.keys = [key]
        assert monitor.check_for_changes() == []
        previous = monitor.update.token
        changes = []
        monitor.change_callback = changes.append
        row = case.host.by_uuid[case.roles['text']]
        row['title'] += ' Edit'
        captured = Event()
        capture = DependencyProbe.capture_rows
        def delayed(*args, **kwargs):
            result = capture(*args, **kwargs)
            captured.set()
            assert release.wait(5)
            return result
        monkeypatch.setattr(DependencyProbe, 'capture_rows', delayed)
        scan = Thread(target=monitor.check_for_changes)
        scan.start()
        assert captured.wait(5)
        with _Listener(('127.0.0.1', 0), _Notice) as listener:
            group = (row['id'] * 0x9e3779b1 >> 24) & 255
            def notice(seq):
                listener.enqueue(_PATH.fullmatch(f'/lecturer/v1/changed?stream={"0"*24}&first={seq}&last={seq}&groups={group:02x}'))
                return listener.take()
            monitor._notice(monitor.stop, **notice(87))
            assert monitor.rescan.is_set()
            assert 'initial stream' in monitor.check_timing[0]
            assert notice(89) == {'reconcile': True}
        release.set()
        scan.join(5)
        assert not scan.is_alive()
        assert monitor.check_for_changes() == []
        assert changes == [[key]]
        assert monitor.update.previous is previous
        assert monitor.update.edit.row['id'] == row['id']
    finally:
        release.set()
        case.doCleanups()


def test_initial_scan_waits_for_slides_and_resumes_before_pdf(tmp_path, monkeypatch):
    from app.state import AppState
    from app.watcher.page_monitor import DependencyState, PageMonitor

    key = '00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002'
    worker, events = _reason_worker({key: 'Intro'})
    worker.ui_calls.app_state = AppState(selected_presentations=[key], export_directory=str(tmp_path))
    monitor = worker.page_monitor
    monitor.config = {'watcher': {'poll-interval-ms': 60000}}
    baseline, waiting, scanned, slides, pdf = (Event() for _ in range(5))
    result = SimpleNamespace(job=SimpleNamespace(identity=SimpleNamespace(key=key)),
                             generation=SimpleNamespace(manifest={'targets': {'presentation': {'status': 'fresh'}}}))

    def scan(stop):
        if baseline.is_set():
            scanned.set()
        baseline.set()

    def generate(progress, current, *, cancel, completed, update):
        if update.edit is not None:
            assert slides.wait(5)
            completed(result)
            assert pdf.wait(5)
        return [result]

    wait = monitor._poll.wait_for
    def observe(predicate, timeout):
        waiting.set()
        return wait(predicate, timeout)

    monkeypatch.setattr(monitor._poll, 'wait_for', observe)
    monkeypatch.setattr(monitor, 'check_for_changes', scan)
    worker.ui_calls.generate_automatic = generate
    try:
        worker.enable()
        wait_for(lambda: ('completed', [result]) in events)
        PageMonitor.start_monitoring(monitor, [key])
        assert baseline.wait(5)
        old = DependencyState('old', {'row': 'old'}, {})
        monitor.tracked_pages[key] = old
        previous = monitor.update
        monitor._accept({key: old}, {key: old.with_rows({'row': 'new'})}, monitor.stop,
                        started=monotonic(), checked=1, initial=True, edit=object())
        monitor.rescan.set()
        assert waiting.wait(5)
        monitor.resume_polling(previous)
        assert not scanned.is_set()
        slides.set()
        assert scanned.wait(1)
        assert worker.generation_in_progress
    finally:
        slides.set()
        pdf.set()
        worker.disable()
        PageMonitor.stop_monitoring(monitor)


def test_repeated_edits_cannot_starve_the_poll_worker(monkeypatch):
    from app.watcher.page_monitor import DependencyState, PageMonitor
    monitor = PageMonitor(None)
    now = [10.0]
    monkeypatch.setattr('app.watcher.page_monitor.monotonic', lambda: now[0])
    monitor.tracked_pages['key'] = DependencyState('old', {'row': 'old'}, {})
    for value in ('one', 'two'):
        before = monitor.tracked_pages.copy()
        monitor._accept(before, {'key': before['key'].with_rows({'row': value})},
                        monitor.stop, started=now[0], checked=1, edit=object())
        now[0] += 1
    waits = []

    def expired(predicate, timeout):
        waits.append((predicate(), timeout))
        return False

    monkeypatch.setattr(monitor._poll, 'wait_for', expired)
    monitor.rescan.set()
    monitor._wait_for_poll(monitor.stop, monitor.rescan)
    assert waits == [(False, 0)]
    assert not monitor.rescan.is_set()


def test_confirmed_notice_interrupts_active_poll_and_protects_retry(tmp_path, monkeypatch):
    from app.watcher.page_monitor import PageMonitor

    case = snapshot_fixture.TargetSnapshotTests()
    case.setUp()
    entered, release, waiting, retrying, finish, done = (Event() for _ in range(6))
    key = case.identity.key
    processor = NativeProcessor(case.repo, tmp_path / 'artifacts', template_roots=[PUBLIC_CATALOG])
    ui = SimpleNamespace(selected_keys=lambda: [key], processor=lambda: processor, repository=case.repo)
    monitor = PageMonitor(ui, {'watcher': {'poll-interval-ms': 60000}})
    errors, changes, scans = [], [], []
    monitor.error_callback = errors.append
    monitor.change_callback = changes.append
    capture = DependencyProbe.capture_rows
    wait = monitor._poll.wait_for

    def observe(predicate, timeout):
        waiting.set()
        return wait(predicate, timeout)

    def scan(probe, identity, *, cancel, previous):
        scans.append(cancel)
        if previous is not None:
            if len(scans) == 2:
                entered.set()
                assert release.wait(5)
            else:
                retrying.set()
                assert finish.wait(5)
        result = capture(probe, identity, cancel=cancel, previous=previous)
        if len(scans) == 3:
            done.set()
        return result

    monkeypatch.setattr(monitor._poll, 'wait_for', observe)
    monkeypatch.setattr(DependencyProbe, 'capture_rows', scan)
    try:
        monitor.start_monitoring([key])
        wait_for(lambda: key in monitor.tracked_pages)
        monitor.rescan.set()
        assert entered.wait(5)
        row = case.host.by_uuid[case.roles['text']]
        row['title'] += ' First'
        confirm = case.gateway.confirm_blocks

        def confirm_during_scan(*args, **kwargs):
            assert scans[1].is_set()  # Even before dispatching the notice read.
            release.set()
            assert waiting.wait(5)
            assert not retrying.is_set()
            return confirm(*args, **kwargs)

        with monkeypatch.context() as patch:
            patch.setattr(case.gateway, 'confirm_blocks', confirm_during_scan)
            monitor._notice(monitor.stop, matches=lambda block: block == row['id'])
        assert not errors
        assert 'other requests 0, paused full scan' in monitor.check_timing[0]
        update = monitor.update
        assert not retrying.is_set()
        assert monitor.update is update
        monitor.resume_polling(update)
        assert retrying.wait(5)
        row['title'] += ' Second'
        monitor._notice(monitor.stop, matches=lambda block: block == row['id'])
        assert not scans[2].is_set()
        assert monitor.update.previous is update.token
        finish.set()
        assert done.wait(5)
        assert changes == [[key], [key]]
        assert not errors
    finally:
        release.set()
        finish.set()
        monitor.stop_monitoring()
        case.doCleanups()


def test_unconfirmed_notice_releases_poll_and_limits_wait(tmp_path, monkeypatch):
    from app.watcher.page_monitor import PageMonitor
    from app.logseq.gateway import GatewayError

    case = snapshot_fixture.TargetSnapshotTests()
    case.setUp()
    try:
        key = case.identity.key
        processor = NativeProcessor(case.repo, tmp_path / 'artifacts', template_roots=[PUBLIC_CATALOG])
        ui = SimpleNamespace(selected_keys=lambda: [key], processor=lambda: processor, repository=case.repo)
        monitor = PageMonitor(ui)
        monitor.keys = [key]
        assert monitor.check_for_changes() == []
        row = case.host.by_uuid[case.roles['text']]
        changes, errors = [], []
        monitor.change_callback = changes.append
        monitor.error_callback = errors.append
        def hint():
            monitor._notice(monitor.stop, matches=lambda block: block == row['id'])

        # A group collision with unchanged content must release the poll.
        hint()
        assert monitor._notice_read is None and monitor._priority_token is None
        assert not changes and not errors

        def expire(predicate, timeout):
            assert not predicate() and 0 < timeout <= 2
            return False

        def slow_read(*args, **kwargs):
            # A stalled lookup cannot hold back membership checks indefinitely.
            poll = monitor._wait_for_poll(monitor.stop, monitor.rescan)
            assert poll is monitor.stop
            raise GatewayError('NATIVE_TIMEOUT')

        monkeypatch.setattr(monitor._poll, 'wait_for', expire)
        monkeypatch.setattr(case.gateway, 'confirm_blocks', slow_read)
        hint()
        assert monitor._notice_read is None and monitor._priority_token is None
        assert not changes and [err.code for err in errors] == ['NATIVE_TIMEOUT']
        assert monitor._wait_for_poll(monitor.stop, monitor.rescan) is not monitor.stop
    finally:
        case.doCleanups()


def test_detected_graph_switch_reports_a_visible_failure_and_cancels():
    from app.logseq.gateway import GatewayError
    from app.ui.failure_text import describe

    worker, events = _reason_worker({'g/intro': 'Intro'})
    error = GatewayError('NATIVE_GRAPH_CHANGED')
    worker._error(error)
    assert worker.cancel.is_set()
    assert events == [('failed', error)]
    assert 'Logseq graph changed' in describe(error)


def test_confirmed_notice_counts_read_time_toward_debounce(monkeypatch):
    worker, _ = _reason_worker({'key': 'Lecture'})
    worker.is_enabled = True
    worker.page_monitor.changes = {'key': (1, False)}
    worker.page_monitor.update = SimpleNamespace(edit=object())
    worker.page_monitor.check_timing = ('notice', 10.0, 10.42)
    monkeypatch.setattr('app.watcher.auto_generator.monotonic', lambda: 10.42)
    worker.on_pages_changed(['key'])
    assert worker.pending_at == 10.0
    worker.pending_at = 10.4
    worker.on_pages_changed(['key'])
    assert worker.pending_at == 10.4
    worker.page_monitor.update = SimpleNamespace(edit=None)
    worker.on_pages_changed(['key'])
    assert worker.pending_at == 10.42


def test_auto_ui_worker_queues_callbacks_without_waiting_for_tk():
    from app.ui.auto_generate_ui import AutoGenerateUI
    from threading import Thread

    scheduled, seen = [], []
    app = SimpleNamespace(after=lambda delay, action: scheduled.append(action), stop_thread=False)
    worker = SimpleNamespace()
    ui = AutoGenerateUI(app, worker, None, None, None, None, None)
    ui.update_auto_generate_button_state = lambda: seen.append('status')
    ui._show_run_event = lambda event, message: seen.append((event, message))

    def publish():
        worker.status_change_callback()
        worker.run_callback('started', 'Change')
        worker.run_callback('progress', 'Prepare')

    thread = Thread(target=publish)
    thread.start()
    thread.join(2)
    assert not thread.is_alive() and not seen and len(scheduled) == 1
    scheduled.pop()()
    assert seen == ['status', ('started', 'Change'), ('progress', 'Prepare')]
    app.stop_thread = True
    scheduled.pop()()
    assert not scheduled


def test_template_revision_changes_after_edit_error_and_recovery(tmp_path, monkeypatch):
    import pytest
    monitor = TemplateMonitor()
    monitor.roots = (tmp_path,)
    changed = []
    monitor.change_callback = changed.append
    path = tmp_path / 'style.css'
    path.write_text('first')
    monitor._observe(monitor.stop)
    initial = monitor.revision
    monitor._observe(monitor.stop)
    assert monitor.revision is initial and not changed
    path.write_text('second')
    monitor._observe(monitor.stop)
    second = monitor.revision
    assert second is not initial and len(changed) == 1
    with monkeypatch.context() as patch:
        def fail():
            raise OSError('incomplete scan')
        patch.setattr(monitor, 'signature', fail)
        with pytest.raises(OSError):
            monitor._observe(monitor.stop)
        assert monitor.revision is None
    monitor._observe(monitor.stop)
    assert monitor.revision is not second and len(changed) == 2
    (tmp_path / 'link').symlink_to(path)
    monitor._observe(monitor.stop)
    assert monitor.revision.roots == ()


def test_worker_keeps_template_revision_independent_of_page_changes(tmp_path):
    from app.logseq.native import AutoUpdate
    worker, _ = _reason_worker({'key': 'Lecture'})
    monitor = worker.template_monitor
    monitor.roots = (tmp_path,)
    monitor._observe(monitor.stop)
    observed = []

    def generate(progress, state, *, cancel, completed, update):
        observed.append(update)
        return []

    worker.ui_calls.generate_automatic = generate
    worker.enable()
    try:
        wait_for(lambda: len(observed) == 1)
        worker.page_monitor.update = AutoUpdate(previous=observed[0].token)
        worker.on_pages_changed(['key'])
        wait_for(lambda: len(observed) == 2)
        assert observed[1].template_revision is observed[0].template_revision is monitor.revision
        assert observed[1].token is worker.page_monitor.update.token
        assert observed[1].previous is observed[0].token
        (tmp_path/'style.css').write_text('new')
        monitor._observe(monitor.stop)
        wait_for(lambda: len(observed) == 3)
        assert observed[2].template_revision is not observed[1].template_revision
        assert observed[2].token is observed[1].token
    finally:
        worker.disable()


def test_worker_can_read_first_template_scan_only_within_its_session(tmp_path):
    from threading import Event
    worker, _ = _reason_worker({'key': 'Lecture'})
    monitor = worker.template_monitor
    monitor.roots = (tmp_path,)
    monitor.is_running = True
    observed = []

    def generate(progress, state, *, cancel, completed, update):
        observed.append(update)
        return []

    worker.ui_calls.generate_automatic = generate
    worker.enable()
    try:
        wait_for(lambda: len(observed) == 1)
        read = observed[0].pending_template_revision
        assert read() is None
        monitor._observe(monitor.stop)
        assert read() is monitor.revision is not None
        TemplateMonitor.stop_monitoring(monitor)
        monitor.stop = Event()
        monitor._observe(monitor.stop)
        assert monitor.revision is not None and read() is None
    finally:
        worker.disable()


def test_watcher_label_uses_cached_selection_or_last_outline_without_catalog_io():
    from app.ui.ui_calls import UiCalls

    worker, _ = _reason_worker({'g/pub': 'Lecture'})
    ui = UiCalls.__new__(UiCalls)
    worker.ui_calls = ui
    ui.selection = None
    worker.page_monitor.tracked_pages['g/pub'] = SimpleNamespace(
        outline={3: {'uuid': 'pub', 'title': 'Last observed title'}})
    assert worker._label('g/pub') == 'Last observed title'
    ui.selection = SimpleNamespace(options={'g/pub': SimpleNamespace(label='Current title')})
    assert worker._label('g/pub') == 'Current title'


def test_pending_disconnect_retries_once_after_recovery():
    from app.logseq.gateway import GatewayError

    worker, events = _reason_worker({'g/pub': 'Lecture'})
    worker.ui_calls.app_state.to_generation_params = lambda: {'selected_presentations': ['g/pub']}
    worker.ui_calls.gateway = SimpleNamespace(last_disconnect='NATIVE_TIMEOUT during logseq.DB.datascriptQuery')
    calls = []
    def fail(*args, **kwargs):
        calls.append(True)
        raise GatewayError('NATIVE_NOT_CONNECTED')

    worker.ui_calls.generate_incremental = fail
    worker.enable()
    try:
        wait_for(lambda: len(calls) == 1 and not worker.generation_in_progress)
        assert ('progress', 'Logseq connection lost — NATIVE_TIMEOUT during logseq.DB.datascriptQuery') in events
        assert worker.page_monitor.stable_callback()
        wait_for(lambda: len(calls) == 2 and not worker.generation_in_progress)
        assert not worker.page_monitor.stable_callback()
        assert ('started', 'Logseq reconnected. Retrying the pending update') in events
    finally:
        worker.disable()


def test_graph_change_and_explicit_invalidation_drop_pending_retry():
    from app.logseq.gateway import GatewayError

    worker, _ = _reason_worker({'g/pub': 'Lecture'})
    worker.is_enabled = True
    worker._selection = {'selected_presentations': ['g/pub']}
    worker.ui_calls.app_state.to_generation_params = lambda: worker._selection
    for invalidate in (lambda: worker._error(GatewayError('NATIVE_GRAPH_CHANGED')),
                       lambda: worker.invalidate('Newer edit')):
        worker._remember_disconnect(GatewayError('NATIVE_TIMEOUT'), worker.revision)
        invalidate()
        assert not worker.page_monitor.stable_callback()
    worker._remember_disconnect(GatewayError('NATIVE_TIMEOUT'), worker.revision)
    worker.ui_calls.app_state.to_generation_params = lambda: {'selected_presentations': ['g/other']}
    assert not worker.page_monitor.stable_callback()


def test_preview_after_timeout_joins_one_recovery_export(tmp_path):
    from concurrent.futures import ThreadPoolExecutor
    from copy import deepcopy
    from app.logseq.gateway import GatewayError
    from app.state import AppState
    from app.ui.failure_text import describe

    key = '00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002'
    state = AppState(selected_presentations=[key], export_directory=str(tmp_path))
    worker, events = _reason_worker({key: 'Intro'})
    worker.ui_calls.app_state = state
    calls, waiting = [], Event()
    def generate(progress, current, *, cancel, completed, update):
        calls.append(current)
        if len(calls) == 1:
            raise GatewayError('NATIVE_TIMEOUT', method='logseq.DB.datascriptQuery')
        return [SimpleNamespace(job=SimpleNamespace(identity=SimpleNamespace(key=key)),
                                generation=SimpleNamespace(manifest={'targets': {'presentation': {'status': 'fresh'}}}))]

    worker.ui_calls.generate_automatic = generate
    with ThreadPoolExecutor(max_workers=1) as pool:
        worker.enable()
        try:
            wait_for(lambda: len(calls) == 1 and not worker.generation_in_progress)
            failure = next(error for event, error in events if event == 'failed')
            assert 'did not respond in time' in describe(failure)
            other = deepcopy(state)
            other.export_directory = str(tmp_path / 'other')
            assert not worker.wait_for_presentation(other, waiting.set)
            assert not waiting.is_set()
            preview = pool.submit(worker.wait_for_presentation, deepcopy(state), waiting.set)
            assert waiting.wait(5)
            assert not preview.done()
            assert worker.page_monitor.stable_callback()
            assert preview.result(timeout=5) is True
            assert len(calls) == 2
        finally:
            worker.disable()


def test_preview_recovery_wait_is_bounded_and_leaves_retry_pending(monkeypatch):
    from app.state import AppState
    import pytest
    state = AppState()
    worker, _ = _reason_worker({'key': 'Lecture'})
    worker.is_enabled = True
    worker._retry_selection = state.to_generation_params()
    monkeypatch.setattr('app.watcher.auto_generator._PREVIEW_RECOVERY_SECONDS', 0)
    with pytest.raises(RuntimeError, match='did not reconnect in time'):
        worker.wait_for_presentation(state, lambda: None)
    assert worker._retry_selection == state.to_generation_params()
