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
    worker.enable()
    try:
        for _ in range(8):worker.invalidate()
        assert started.wait(2);assert len(calls)==1
        for _ in range(8):worker.invalidate()
        assert calls[0].is_set();release.set();wait_for(lambda:worker.results==['committed']);assert len(calls)==2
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
    def capture_rows(self,identity,cancel=None):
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
        worker.page_monitor.changes={'g/intro':(1,False)}
        assert run_for(lambda:worker.on_pages_changed(['g/intro']))=='1 block changed in “Intro”'
        worker.page_monitor.changes={'g/intro':(3,True),'g/quiz':(0,True)}
        assert run_for(lambda:worker.on_pages_changed(['g/intro','g/quiz']))== \
            '3 blocks changed in “Intro” and its files; Files changed in “Quiz”'
        worker.page_monitor.changes={}
        assert run_for(lambda:worker.on_pages_changed(['g/lab']))=='The selection changed'
        assert run_for(lambda:worker.on_templates_changed(['a.typ']))=='Templates changed'
        assert run_for(lambda:worker.update_monitored_presentations())=='The selection changed'
    finally:
        worker.disable()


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
        del row['parent']
        assert monitor.check_for_changes() == [key]
        assert monitor.changes[key] == (1, False)

        case.host.graph = str(uuid4())
        with pytest.raises(GatewayError, match='NATIVE_GRAPH_CHANGED'):
            monitor.check_for_changes()
    finally:
        case.doCleanups()
