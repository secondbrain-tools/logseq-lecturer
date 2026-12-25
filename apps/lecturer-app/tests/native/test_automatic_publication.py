"""Desktop Auto Generate uses real publication jobs and stable output files."""
from pathlib import Path
from threading import Event
from unittest.mock import patch

import pytest

from app.logseq.native import NativeDataError
from app.native_processor import NativeProcessor
from catalog_roots import PUBLIC_CATALOG
import test_target_snapshot as fixtures


@pytest.fixture
def lecture():
    case = fixtures.TargetSnapshotTests()
    case.setUp()
    processor = NativeProcessor(case.repo, case.directory / 'artifacts',
                                template_roots=[PUBLIC_CATALOG], output_directory=case.directory / 'out')
    try:
        yield case, processor
    finally:
        case.doCleanups()


def test_pdf_failure_keeps_slides_and_retry_uses_the_no_op_job(lecture):
    case, processor = lecture
    first = processor.export(case.identity)
    pdf = Path(first.build.entrypoints['document'])
    before = pdf.read_bytes()
    case.host.by_uuid[case.roles['text']]['title'] += ' New slides.'
    phases, log = [], []
    with patch('app.native_processor.compile_bounded', side_effect=RuntimeError('compiler stopped')):
        with pytest.raises(RuntimeError, match='compiler stopped'):
            processor.export(case.identity, changed_only=True, on_presentation=phases.append, progress=log.append)
    assert any('Document update failed' in line for line in log)
    assert 'New slides.' in Path(phases[0].build.entrypoints['presentation']).read_text()
    assert pdf.read_bytes() == before
    current = processor.publisher.published(case.identity)
    assert current.manifest['targets']['document']['status'] == 'stale'
    assert current.manifest['targets']['presentation']['status'] == 'fresh'
    retry = processor.export(case.identity, changed_only=True, on_presentation=phases.append)
    assert phases[1].job.id != current.manifest['jobId']
    assert phases[1].generation.pointer == current.pointer
    assert retry.generation.manifest['targets']['document']['status'] == 'fresh'
    assert pdf.read_bytes() != before
    assert retry.job.data['publicationSequence'] == phases[1].job.data['publicationSequence'] + 1
    assert retry.job.data['snapshotId'] == phases[1].job.data['snapshotId']
    with patch('app.native_processor.compile_bounded', side_effect=AssertionError('unexpected PDF rebuild')):
        unchanged = processor.export(case.identity, changed_only=True, on_presentation=phases.append)
    assert unchanged.generation.pointer == retry.generation.pointer
    assert len(phases) == 2


def test_new_manual_reservation_prevents_automatic_continuation(lecture):
    case, processor = lecture
    manual = []
    def intervene(slides):
        result = processor.export(case.identity, requested=('presentation',), changed_only=True)
        assert result.generation.pointer == slides.generation.pointer
        manual.append(result)

    with pytest.raises(NativeDataError, match='GENERATION_SUPERSEDED'):
        processor.export(case.identity, changed_only=True, on_presentation=intervene)
    with processor.publisher.lock(case.identity) as root:
        processor.publisher.check_job(manual[0].job, root)


def test_cancelled_compilation_cannot_replace_the_pdf(lecture):
    case, processor = lecture
    initial = processor.export(case.identity)
    pdf = Path(initial.build.entrypoints['document'])
    before = pdf.read_bytes()
    case.host.by_uuid[case.roles['text']]['title'] += ' Obsolete.'
    cancel = Event()
    def supersede(*args, **kwargs):
        case.host.by_uuid[case.roles['text']]['title'] += ' Current.'
        cancel.set()
        return b'%PDF-1.7\nObsolete\n%%EOF'
    phases = []
    with patch('app.native_processor.compile_bounded', supersede):
        with pytest.raises(NativeDataError, match='GENERATION_CANCELLED'):
            processor.export(case.identity, changed_only=True, cancel=cancel, on_presentation=phases.append)
    assert processor.publisher.published(case.identity).pointer == phases[0].generation.pointer
    assert pdf.read_bytes() == before
    final = processor.export(case.identity, changed_only=True, on_presentation=phases.append)
    assert 'Current.' in Path(final.build.entrypoints['presentation']).read_text()
    assert pdf.read_bytes() != before and b'Obsolete' not in pdf.read_bytes()


def test_missing_retained_document_uses_combined_repair(lecture):
    case, processor = lecture
    initial = processor.export(case.identity)
    pdf = Path(initial.build.entrypoints['document'])
    pdf.unlink()
    case.host.by_uuid[case.roles['text']]['title'] += ' Repair.'
    phases = []
    repaired = processor.export(case.identity, changed_only=True, on_presentation=phases.append)
    assert phases == []
    assert pdf.read_bytes().startswith(b'%PDF-')
    assert all(record['status'] == 'fresh' for record in repaired.generation.manifest['targets'].values())


@pytest.mark.parametrize('only', ['presentation', 'document'])
def test_only_enabled_target_uses_one_job(lecture, only):
    case, processor = lecture
    case.add_choice_field('outputs')
    case.host.responses['logseq.Editor.getAllProperties'][-1]['cardinality'] = ':db.cardinality/many'
    case.choice(case.host.by_uuid[case.roles['publication']], 'outputs', only)
    phases = []
    result = processor.export(case.identity, changed_only=True, on_presentation=phases.append)
    assert not phases and result.job.data['publicationSequence'] == 1
    targets = result.generation.manifest['targets']
    assert targets[only]['status'] == 'fresh'
    assert {record['status'] for record in targets.values()} == {'fresh', 'disabled'}


def test_pdf_update_preserves_installed_resource_versions_and_handles_cache_loss(lecture):
    case, processor = lecture
    first = processor.export(case.identity)
    slides = first.generation.manifest['targets']['presentation']
    resources = sorted(slides['dependencies'], key=lambda dep: dep['bytes'], reverse=True)
    asset = first.build.directory / resources[0]['path']
    version = asset.stat()
    missing = next(dep for dep in resources if dep['sha256'] != resources[0]['sha256'])
    (processor.cache_root / 'objects/sha256' / missing['sha256']).unlink()
    case.host.by_uuid[case.roles['text']]['title'] += ' Update PDF only.'
    result = processor.export(case.identity, requested=('document',))
    assert result.generation.manifest['targets']['presentation']['status'] == 'stale'
    assert asset.stat().st_ctime_ns == version.st_ctime_ns
    assert asset.stat().st_ino == version.st_ino
    assert not asset.is_symlink()
    assert not (first.build.directory / missing['path']).is_symlink()
    assert processor.publisher.published(case.identity).pointer == result.generation.pointer


@pytest.mark.parametrize('boundary', ['lifecycle', 'install'])
def test_graph_change_blocks_manual_publication(lecture, boundary):
    from app.logseq.gateway import GatewayError

    case, processor = lecture
    initial = processor.export(case.identity)
    case.host.by_uuid[case.roles['text']]['title'] += ' Switched.'
    commits = []
    processor.publisher.on_commit = commits.append

    def switch_graph():
        case.host.graph = '10000000-7994-40a3-92c4-5429f1103a6a'

    def progress(message):
        if boundary == 'lifecycle' and message == 'Publish direct output — started':
            switch_graph()

    if boundary == 'install':
        processor.publisher.fault_hook = lambda stage: switch_graph() if stage == 'before-pointer' else None

    with pytest.raises(GatewayError, match='NATIVE_GRAPH_CHANGED'):
        processor.export(case.identity, changed_only=True, progress=progress)
    assert not commits
    assert processor.publisher.published(case.identity).pointer == initial.generation.pointer


@pytest.mark.parametrize('target', ['presentation', 'document'])
def test_graph_switch_during_private_work_blocks_installation(lecture, target):
    from app.logseq.gateway import GatewayError

    case, processor = lecture
    initial = processor.export(case.identity)
    original = Path(initial.build.entrypoints[target]).read_bytes()
    case.host.by_uuid[case.roles['text']]['title'] += ' New.'
    def switch(message):
        boundary = ('Materialize output files' if target == 'presentation' else 'Compile PDF')
        if message == boundary + ' — started':
            case.host.graph = '10000000-7994-40a3-92c4-5429f1103a6a'

    with pytest.raises(GatewayError, match='NATIVE_GRAPH_CHANGED'):
        processor.export(case.identity, changed_only=True, progress=switch)
    current = processor.publisher.published(case.identity)
    assert current.pointer == initial.generation.pointer
    assert Path(current.build.entrypoints[target]).read_bytes() == original


@pytest.mark.parametrize('interruption', ['cancel', 'graph'])
def test_interrupted_delivery_binding_stops_before_commit(lecture, interruption):
    from app.logseq.gateway import GatewayError
    from app.native_processor import bind_delivery

    case, processor = lecture
    cancel = Event()
    initial = processor.export(case.identity, requested=('presentation',))
    case.host.by_uuid[case.roles['text']]['title'] += ' Interrupted.'

    def interrupt(*args):
        html = bind_delivery(*args)
        if interruption == 'cancel':
            cancel.set()
        else:
            case.host.graph = '10000000-7994-40a3-92c4-5429f1103a6a'
        return html

    error, code = ((NativeDataError, 'GENERATION_CANCELLED') if interruption == 'cancel'
                   else (GatewayError, 'NATIVE_GRAPH_CHANGED'))
    with patch('app.native_processor.bind_delivery', side_effect=interrupt) as binding, \
            patch.object(processor.materializer, 'materialize', wraps=processor.materializer.materialize) as materialize:
        with pytest.raises(error, match=code):
            processor.export(case.identity, requested=('presentation',), cancel=cancel)
    binding.assert_called_once()
    assert materialize.call_count == (0 if interruption == 'cancel' else 1)
    assert processor.publisher.published(case.identity).pointer == initial.generation.pointer


def test_warm_updates_reuse_only_an_empty_replacement_directory(lecture, monkeypatch):
    from app.artifacts.current_build import _PreparedBuild
    case, processor = lecture
    install = _PreparedBuild.install
    directories = []

    def record(update, **kwargs):
        directories.append(update.staging)
        return install(update, **kwargs)

    monkeypatch.setattr(_PreparedBuild, 'install', record)
    processor.export(case.identity, changed_only=True, on_presentation=lambda _: None)
    assert all(not path.exists() for path in directories)
    directories.clear()
    for _ in range(2):
        case.host.by_uuid[case.roles['text']]['title'] += '!'
        processor.export(case.identity, changed_only=True, on_presentation=lambda _: None)
    assert len(directories) == 4 and len(set(directories)) == 1
    workspace = directories[0]
    assert list(workspace.iterdir()) == [workspace / '.owner']
    (workspace / '0').write_bytes(b'abandoned')
    case.host.by_uuid[case.roles['text']]['title'] += '?'
    result = processor.export(case.identity, changed_only=True, on_presentation=lambda _: None)
    assert directories[-2] != workspace
    assert b'abandoned' not in Path(result.build.entrypoints['presentation']).read_bytes()
    assert processor.publisher.published(case.identity).pointer == result.generation.pointer


def test_warm_retention_checks_versions_and_repairs_same_size_damage(lecture):
    import os
    case, processor = lecture
    processor.export(case.identity)
    publisher = processor.publisher
    current = publisher.published(case.identity)
    with patch.object(publisher.verified_files, 'matches', side_effect=AssertionError('reopened stable file')):
        publisher.retained_source(case.identity, current, 'document', warm=True)
    pdf = Path(current.build.entrypoints['document'])
    info = pdf.stat()
    original = pdf.read_bytes()
    pdf.write_bytes(original[:10] + bytes([original[10] ^ 1]) + original[11:])
    os.utime(pdf, ns=(info.st_atime_ns, info.st_mtime_ns))
    with pytest.raises(NativeDataError, match='RETAINED_TARGET_UNAVAILABLE'):
        publisher.retained_source(case.identity, current, 'document', warm=True)
    case.host.by_uuid[case.roles['text']]['title'] += ' Restore.'
    phases = []
    processor.export(case.identity, changed_only=True, on_presentation=phases.append)
    assert not phases and pdf.read_bytes().startswith(b'%PDF')
    publisher.published(case.identity)


def test_switched_graph_explains_missing_lecture_during_manual_capture(lecture):
    from app.logseq.gateway import GatewayError
    from app.logseq.snapshot import SnapshotAcquirer
    from app.ui.failure_text import describe

    case, processor = lecture
    case.host.graph = '10000000-7994-40a3-92c4-5429f1103a6a'
    with patch.object(SnapshotAcquirer, 'acquire_header', side_effect=NativeDataError('NATIVE_PARENT_MISSING')), \
            patch.object(case.gateway, '_identity', wraps=case.gateway._identity) as check:
        with pytest.raises(GatewayError, match='NATIVE_GRAPH_CHANGED') as failure:
            processor.export(case.identity)
        check.assert_called_once()
    assert 'Logseq graph changed' in describe(failure.value)
    assert not case.gateway.in_export


def test_history_checks_graph_once_before_pointer(lecture):
    from app.logseq.gateway import GatewayError

    case, _ = lecture
    processor = NativeProcessor(case.repo, case.directory/'history', template_roots=[PUBLIC_CATALOG],
                                config={'export': {'keep-generations': True}})
    def switch(stage):
        if stage == 'before-pointer':
            case.host.graph = '10000000-7994-40a3-92c4-5429f1103a6a'

    processor.publisher.fault_hook = switch
    with patch.object(case.gateway, '_identity', wraps=case.gateway._identity) as check:
        with pytest.raises(GatewayError, match='NATIVE_GRAPH_CHANGED'):
            processor.export(case.identity, requested=('presentation',))
        check.assert_called_once()
    assert processor.publisher.current(case.identity) is None


def test_manual_checks_once_even_for_unchanged_output(lecture):
    from app.logseq.gateway import GatewayError
    case, processor = lecture
    with patch.object(case.gateway, '_identity', wraps=case.gateway._identity) as check:
        initial = processor.export(case.identity, changed_only=True)
        check.assert_called_once()
        check.reset_mock()
        def switch(line):
            if line == 'Check Logseq graph before commit — started':
                case.host.graph = '10000000-7994-40a3-92c4-5429f1103a6a'
        with pytest.raises(GatewayError, match='NATIVE_GRAPH_CHANGED'):
            processor.export(case.identity, changed_only=True, progress=switch)
        check.assert_called_once()
    assert processor.publisher.published(case.identity).pointer == initial.generation.pointer


def test_repeated_manifest_validation_rejects_changed_records(lecture):
    from app.artifacts import published
    from app.logseq.native import plain
    case, processor = lecture
    processor.export(case.identity)
    writer = processor.publisher.build_writer
    published._cached_manifest.cache_clear()
    with patch.object(published, 'validate_contract', wraps=published.validate_contract) as validate:
        first = published.read_direct(writer, case.identity)
        again = published.read_direct(writer, case.identity)
        assert first.manifest is again.manifest and validate.call_count == 1
        directory, state = writer.publication_state(case.identity)
        damaged = plain(state)
        records = damaged['direct']['targets']['presentation']['dependencies']
        assert len(records) > 8
        records[0]['bytes'] = True
        with patch.object(writer, 'publication_state', return_value=(directory, damaged)):
            with pytest.raises(NativeDataError, match='ARTIFACT_SCHEMA_INVALID'):
                published.read_direct(writer, case.identity)
        assert validate.call_count == 2


def test_warm_retention_rechecks_parent_identity_after_batch(lecture, monkeypatch):
    case, processor = lecture
    processor.export(case.identity)
    publisher = processor.publisher
    current = publisher.published(case.identity)
    directory = current.directory / 'document'
    moved = directory.with_name('before')
    unchanged = publisher.verified_files.unchanged

    def swap(path, record, **kwargs):
        result = unchanged(path, record, **kwargs)
        if not moved.exists():
            directory.rename(moved)
            directory.symlink_to(moved, target_is_directory=True)
        return result

    monkeypatch.setattr(publisher.verified_files, 'unchanged', swap)
    try:
        with pytest.raises(NativeDataError, match='RETAINED_TARGET_UNAVAILABLE'):
            publisher.retained_source(case.identity, current, 'document', warm=True)
    finally:
        if directory.is_symlink():
            directory.unlink()
            moved.rename(directory)
    assert publisher.published(case.identity).pointer == current.pointer


def test_automatic_settings_reuse_and_missed_output_change(lecture):
    case, processor = lecture
    case.add_choice_field('outputs')
    case.host.responses['logseq.Editor.getAllProperties'][-1]['cardinality'] = ':db.cardinality/many'
    processor.export(case.identity)
    case.host.by_uuid[case.roles['text']]['title'] += ' Edit.'
    case.host.by_uuid[case.roles['publication']]['updated-at'] = 1893456000000
    phases, log = [], []
    with patch('app.native_processor.SnapshotAcquirer.acquire_header', side_effect=AssertionError('extra read')):
        processor.export(case.identity, changed_only=True, on_presentation=phases.append, progress=log.append)
    assert any('Reusing publication settings' in line for line in log)
    for target in ('presentation', 'document'):
        assert log.count(f'Prepare {target} — started') == 1
    cached = processor.build_cache.get(('publication-settings', processor.gateway.session.epoch, case.identity.key))
    assert any(row.get('updated-at') == 1893456000000 for row in cached.entities.values())
    case.choice(case.host.by_uuid[case.roles['publication']], 'outputs', 'document')
    phases.clear()
    result = processor.export(case.identity, changed_only=True, on_presentation=phases.append, progress=log.append)
    assert not phases
    assert log.count('Read publication settings — started') == 1
    assert result.generation.manifest['targets']['presentation']['status'] == 'disabled'
    assert result.generation.manifest['targets']['document']['status'] == 'fresh'


def test_idle_poll_reacquires_snapshots_after_each_reconnect(lecture):
    from types import SimpleNamespace
    from app.logseq.snapshot import SnapshotAcquirer
    from app.watcher.page_monitor import PageMonitor

    case, processor = lecture
    key = case.identity.key
    ui = SimpleNamespace(selected_keys=lambda: [key], processor=lambda: processor, repository=case.repo)
    monitor = PageMonitor(ui)
    monitor.keys = [key]
    assert monitor.check_for_changes() == []
    log = []

    def export():
        processor.auto_update = monitor.update
        return processor.export(case.identity, changed_only=True, on_presentation=lambda _: None, progress=log.append)

    export()
    row = case.host.by_uuid[case.roles['text']]
    for suffix in (' First.', ' Second.'):
        previous = processor.build_cache.get('auto-metadata')
        monitor._break_continuity(monitor.stop)
        session = case.gateway.connect()
        with patch.object(SnapshotAcquirer, 'capture_once', autospec=True,
                          side_effect=SnapshotAcquirer.capture_once) as read:
            assert monitor.check_for_changes() == []
            assert monitor.check_for_changes() == []
            assert read.call_count == 2
        token, pair = processor.build_cache.get('auto-metadata')
        assert token is monitor.update.token
        for target, fresh in pair.items():
            assert fresh.session == session and fresh is not previous[1][target]
            assert fresh.schema is case.repo.schema()
        for field in ('title', 'content', 'full-title'):
            row[field] += suffix
        monitor._notice(monitor.stop, matches=lambda block: block == row['id'])
        log.clear()
        with patch.object(SnapshotAcquirer, 'acquire_header', side_effect=AssertionError('header reread')), \
             patch.object(SnapshotAcquirer, 'capture_once', side_effect=AssertionError('snapshot reread')):
            result = export()
        assert any('refreshed snapshots in background' in line for line in log)
        assert sum('reused snapshot with confirmed text edit' in line for line in log) == 2
        assert suffix.strip() in Path(result.build.entrypoints['presentation']).read_text()
        assert result.generation.manifest['targets']['document']['status'] == 'fresh'


    # When a notice wins the race, only normal acquisition may supply the data.
    case.gateway.connect()
    for field in ('title', 'content', 'full-title'):
        row[field] += ' Immediate.'
    monitor._notice(monitor.stop, matches=lambda block: block == row['id'])
    log.clear()
    result = export()
    assert 'Logseq connection changed (reconnect requested) — reading fresh publication data' in log
    assert log.count('Read publication settings — started') == 1
    assert not any('reused snapshot' in line for line in log)
    assert 'Immediate.' in Path(result.build.entrypoints['presentation']).read_text()


def test_reconnect_never_restores_changed_or_superseded_metadata(lecture):
    from app.logseq.snapshot import SnapshotAcquirer

    case, processor = lecture
    cache = processor.build_cache
    prior = (object(), {target: SnapshotAcquirer(case.repo, target=target).capture_once(case.identity)
                        for target in ('presentation', 'document')})
    cache.put('auto-metadata', prior)
    row = case.host.by_uuid[case.roles['text']]
    title = row['title']
    row['title'] += ' Changed offline.'
    session = case.gateway.connect()
    processor.refresh_after_reconnect(case.identity, object(), cancel=Event())
    assert cache.get('auto-metadata') is prior
    assert cache.get(('publication-settings', session.epoch, case.identity.key)) is None
    with patch.object(SnapshotAcquirer, 'capture_once', side_effect=AssertionError('repeated recovery')):
        processor.refresh_after_reconnect(case.identity, object(), cancel=Event())

    row['title'] = title
    session = case.gateway.connect()
    capture = SnapshotAcquirer.capture_once
    def clear_cache(acquirer, *args, **kwargs):
        cache.clear()
        return capture(acquirer, *args, **kwargs)
    with patch.object(SnapshotAcquirer, 'capture_once', clear_cache):
        processor.refresh_after_reconnect(case.identity, object(), cancel=Event())
    assert cache.get('auto-metadata') is None
    assert cache.get(('publication-settings', session.epoch, case.identity.key)) is None


def test_confirmed_text_edit_reuses_both_committed_snapshots(lecture):
    from app.config import YamlConfig
    from app.logseq.snapshot import SnapshotAcquirer
    from app.state import AppState
    from app.ui.ui_calls import UiCalls
    from app.watcher.page_monitor import PageMonitor
    case, _ = lecture
    key = case.identity.key
    config = YamlConfig(case.directory / 'config.yaml')
    config.config['templates'].update({'root-directories': [str(PUBLIC_CATALOG)], 'only-custom-directories': True})
    state = AppState(selected_presentations=[key], export_directory=str(case.directory / 'output'))
    ui = UiCalls(config, state)
    ui.gateway, ui.repository = case.gateway, case.repo
    monitor = PageMonitor(ui)
    monitor.keys = [key]
    assert monitor.check_for_changes() == []
    phases, log = [], []
    def run():
        return ui.generate_automatic(lambda _, message: log.append(message), state, cancel=Event(),
                                     completed=phases.append, update=monitor.update)[0]
    initial = run()
    # First Preview after Auto Generate finished runs a separate slide export.
    saved = ui.build_cache.get('auto-metadata')
    assert saved is not None
    ui.generate_for_preview(key, lambda *_: None, state)
    assert ui.build_cache.get('auto-metadata') is saved
    pdf = Path(initial.build.entrypoints['document'])
    previous_pdf = pdf.read_bytes()
    row = case.host.by_uuid[case.roles['text']]
    for suffix in (' Accelerated.', ' Polled.', ' Again.'):
        if suffix == ' Again.':
            # An unrelated notice suspends the saved observation. A subsequent
            # complete pass confirms all dependencies without another export.
            previous = monitor.update.token
            monitor._notice(monitor.stop, matches=lambda _: False)
            assert monitor.update.token is not previous
            assert monitor.check_for_changes() == []
        for field in ('title', 'content', 'full-title'):
            row[field] += suffix
        if suffix == ' Polled.':
            assert monitor.check_for_changes() == [key]
            assert monitor.check_timing[0] == 'full scan, 1 confirmed block, notice batches during scan 0, since start 1'
            assert monitor.tracked_pages[key].candidate is None
        else:
            monitor._notice(monitor.stop, matches=lambda block: block == row['id'])
        assert monitor.update.edit is not None
        log.clear()
        identify = case.gateway._identity
        def observe_host_check():
            log.append('live host check')
            return identify()
        with patch.object(SnapshotAcquirer, 'capture_once', side_effect=AssertionError('unexpected full capture')), \
             patch.object(case.gateway, '_identity', side_effect=observe_host_check):
            result = run()
        if suffix == ' Again.':
            assert monitor.update.reconciled_previous is previous
            assert 'after no matching tracked block (unchanged scan)' in monitor.check_timing[0]
            assert 'Reusing the saved snapshot after an unchanged dependency scan' in log
        first_publish = log.index('Publish direct output — started')
        before_publish = log[log.index('Export — started'):first_publish]
        assert 'live host check' not in before_publish
        assert log.index('Presentation available. Updating the Document.') < log.index('Build document — started')
        assert phases[-1].generation.manifest['targets']['document']['status'] == 'stale'
        assert phases[-1].job.data['snapshotFingerprint'] != result.job.data['snapshotFingerprint']
        assert result.generation.manifest['targets']['document']['status'] == 'fresh'
        assert result.desired_fingerprints == result.generation.manifest['desiredTargetFingerprints']
        assert any(d.target == 'document' and d.code == 'TEMPLATE_SELECTED' for d in result.report.diagnostics)
        setup = next(line for line in before_publish if line.startswith('Export setup including snapshot update'))
        assert all(label in setup for label in ('settings and placement', 'reserve job', 'check job', 'snapshot '))
        assert any(line.startswith('Check outputs and bind snapshot') for line in before_publish)
        publications = [line for line in log if line.startswith('Direct publication (')]
        assert len(publications) == 2
        assert publications[0].startswith('Direct publication (1 file written)')
        for line in publications:
            assert all(label in line for label in ('current output and retained files',
                        'stage outputs', 'open stage', 'generated files', 'retained files and manifest',
                        'validate candidate', 'prepare replacements', 'copy, sync and verify',
                        'install', 'finish and clean up'))
        assert any(line.startswith('Presentation ready ') for line in log)
        assert any(line.startswith('Reserve Document update') for line in log)
        assert sum('reused snapshot' in line for line in log) == 2
        assert sum('settings results' in line for line in log) == 2
        assert sum('reused converted media' in line for line in log) == 2
        assert log.index('Presentation available. Updating the Document.') < log.index('Prepare document — started')
        assert not any(line.startswith('document:') for line in before_publish)
        assert not any('check Logseq graph' in line for line in before_publish)
        assert 'live host check' not in log
        assert suffix.strip() in Path(result.build.entrypoints['presentation']).read_text()
        assert previous_pdf != pdf.read_bytes()
        previous_pdf = pdf.read_bytes()
        _, snapshots = ui.build_cache.get('auto-metadata')
        for target in ('presentation', 'document'):
            fresh = SnapshotAcquirer(case.repo, target=target).capture_once(case.identity)
            assert snapshots[target].fingerprint == fresh.fingerprint
            assert snapshots[target].entities == fresh.entities
        assert monitor.check_for_changes() == []
    # The first edit never completed. The next one must not patch a stale base.
    for suffix in (' Skipped.', ' Latest.'):
        if suffix == ' Latest.':
            skipped = monitor.update.token
            monitor._notice(monitor.stop, reconcile=True)
        for field in ('title', 'content', 'full-title'):
            row[field] += suffix
        monitor._notice(monitor.stop, matches=lambda block: block == row['id'])
    log.clear()
    assert monitor.update.reconciled_previous is skipped
    result = run()
    assert not any('reused snapshot' in line for line in log)
    assert 'Full snapshot read — watcher revision no longer matches the saved snapshot' in log
    assert 'Skipped. Latest.' in Path(result.build.entrypoints['presentation']).read_text()
    # Preview must discard the observation if its own capture sees new content.
    assert ui.build_cache.get('auto-metadata') is not None
    for field in ('title', 'content', 'full-title'):
        row[field] += ' Unobserved.'
    ui.generate_for_preview(key, lambda *_: None, state)
    assert ui.build_cache.get('auto-metadata') is None


def test_edit_during_pdf_replays_only_confirmed_rows_from_last_commit(lecture):
    from app.config import YamlConfig
    from app.logseq.snapshot import SnapshotAcquirer
    from app.state import AppState
    from app.ui.ui_calls import UiCalls
    from app.watcher.auto_generator import AutoGenerator

    case, _ = lecture
    key = case.identity.key
    config = YamlConfig(case.directory / 'config.yaml')
    config.config['templates'].update({'root-directories': [str(PUBLIC_CATALOG)], 'only-custom-directories': True})
    state = AppState(selected_presentations=[key], export_directory=str(case.directory / 'output'))
    ui = UiCalls(config, state)
    ui.gateway, ui.repository = case.gateway, case.repo
    worker = AutoGenerator(ui, config)
    monitor = worker.page_monitor
    monitor.keys = [key]
    assert monitor.check_for_changes() == []
    # Drive real block checks explicitly at the PDF boundary.
    monitor.start_monitoring = lambda *_: None
    worker.template_monitor.start_monitoring = lambda *_: None
    finished = Event()
    log = []
    def report(event, payload):
        if event == 'progress':
            log.append(payload)
            if (' First.' in row['title'] and ' Second.' not in row['title']
                    and 'Compile PDF — started' in log and payload.startswith('Materialize output files — completed')):
                edit(' Second.')
            elif (' Second.' in row['title'] and ' Third.' not in row['title']
                  and payload == 'Prepare document — started'):
                edit(' Third.')
            elif payload == 'Replayed 3 confirmed text edits from the last saved snapshot':
                assert ui.build_cache.get('auto-metadata') is prior
                assert pdf.read_bytes() == initial_pdf
        if event in ('completed', 'failed'):
            finished.set()
    worker.run_callback = report
    row = case.host.by_uuid[case.roles['text']]
    def edit(suffix):
        for field in ('title', 'content', 'full-title'):
            row[field] += suffix
        monitor._notice(monitor.stop, matches=lambda block: block == row['id'])

    worker.enable()
    try:
        assert finished.wait(60) and not worker.last_error, worker.last_error
        prior = ui.build_cache.get('auto-metadata')
        finished.clear()
        log.clear()
        pdf = Path(worker.results[-1].build.entrypoints['document'])
        initial_pdf = pdf.read_bytes()
        with patch.object(SnapshotAcquirer, 'capture_once', side_effect=AssertionError('unexpected capture')):
            edit(' First.')
            assert finished.wait(60) and not worker.last_error, worker.last_error
        assert 'Replayed 2 confirmed text edits from the last saved snapshot' in log
        assert 'Replayed 3 confirmed text edits from the last saved snapshot' in log
        assert sum('previous run active' in line for line in log) == 2
        result = worker.results[-1]
        assert 'First. Second. Third.' in Path(result.build.entrypoints['presentation']).read_text()
        assert pdf.read_bytes() != initial_pdf
        token, pair = ui.build_cache.get('auto-metadata')
        assert token is monitor.update.token
        for target in ('presentation', 'document'):
            fresh = SnapshotAcquirer(case.repo, target=target).capture_once(case.identity)
            assert result.generation.manifest['targets'][target]['status'] == 'fresh'
            assert pair[target].fingerprint == fresh.fingerprint
            assert pair[target].entities == fresh.entities
    finally:
        worker.disable()


def test_live_update_uses_local_checks_and_watcher_detects_switch(lecture):
    from app.logseq.gateway import GatewayError
    from app.logseq.native import AutoUpdate
    from concurrent.futures import ThreadPoolExecutor

    case, processor = lecture
    processor.auto_update = AutoUpdate()
    initial = processor.export(case.identity, on_presentation=lambda _: None)
    case.host.by_uuid[case.roles['text']]['title'] += ' Changed.'
    session = case.gateway.session

    def progress(line):
        if line == 'Publish direct output — started':
            case.host.graph = '10000000-7994-40a3-92c4-5429f1103a6a'
            with ThreadPoolExecutor(1) as pool:
                with pytest.raises(GatewayError, match='NATIVE_GRAPH_CHANGED'):
                    pool.submit(case.gateway.assert_current, session).result()

    with pytest.raises(GatewayError, match='NATIVE_NOT_CONNECTED|NATIVE_SESSION_STALE'):
        processor.export(case.identity, on_presentation=lambda _: pytest.fail('unexpected commit'),
                         progress=progress)
    assert processor.publisher.published(case.identity).pointer == initial.generation.pointer


def test_first_document_timeout_runs_once_after_presentation_and_retries_on_request(lecture):
    from app.logseq.native import AutoUpdate
    from app.authoring.diagnostics import PreflightError
    case, _ = lecture
    processor = NativeProcessor(case.repo, case.directory/'artifacts', template_roots=[PUBLIC_CATALOG],
                                output_directory=case.directory/'out', auto_update=AutoUpdate())
    phases, attempts = [], []
    build = processor._build
    def timeout(item, *args, **kwargs):
        if item.plan.target.value == 'document':
            attempts.append(item.snapshot.snapshot_id)
            assert len(phases) == len(attempts)
            assert Path(phases[-1].build.entrypoints['presentation']).is_file()
            raise NativeDataError('MEDIA_CONVERTER_TIMEOUT')
        return build(item, *args, **kwargs)

    def generate():
        return processor.export(case.identity, changed_only=True, on_presentation=phases.append)
    with patch.object(processor, '_build', side_effect=timeout):
        for count in (1, 2):
            with pytest.raises(PreflightError) as failed:
                generate()
            assert len(attempts) == count
            assert any(d.target == 'document' and d.code == 'MEDIA_CONVERTER_TIMEOUT'
                       for d in failed.value.report.errors)
            current = processor.publisher.published(case.identity)
            assert current.pointer == phases[-1].generation.pointer
            assert current.manifest['targets']['presentation']['status'] == 'fresh'
            assert current.manifest['targets']['document']['status'] == 'not-generated'

    recovered = generate()
    assert recovered.generation.manifest['targets']['document']['status'] == 'fresh'
    assert Path(recovered.build.entrypoints['document']).read_bytes().startswith(b'%PDF-')


def test_deferred_document_build_failure_keeps_new_slides_and_prior_pdf(lecture):
    from app.logseq.native import AutoUpdate
    from app.authoring.diagnostics import PreflightError
    case, _ = lecture
    processor = NativeProcessor(case.repo, case.directory/'artifacts', template_roots=[PUBLIC_CATALOG],
                                output_directory=case.directory/'out', auto_update=AutoUpdate())
    first = processor.export(case.identity, on_presentation=lambda _: None)
    pdf = Path(first.build.entrypoints['document'])
    original = pdf.read_bytes()
    phases = []
    case.host.by_uuid[case.roles['text']]['title'] += ' Slides before document.'
    build = processor._build
    def fail_document(item, *args, **kwargs):
        if item.plan.target.value == 'document':
            assert len(phases) == 1
            raise NativeDataError('MEDIA_TOOL_CHANGED')
        return build(item, *args, **kwargs)
    with patch.object(processor, '_build', side_effect=fail_document):
        with pytest.raises(PreflightError) as failed:
            processor.export(case.identity, on_presentation=phases.append)
    assert any(d.target == 'document' and d.code == 'MEDIA_TOOL_CHANGED' for d in failed.value.report.errors)
    current = processor.publisher.published(case.identity)
    assert current.pointer == phases[0].generation.pointer
    assert current.manifest['targets']['document']['status'] == 'stale'
    assert 'Slides before document.' in Path(current.build.entrypoints['presentation']).read_text()
    assert pdf.read_bytes() == original
    retry = processor.export(case.identity, on_presentation=phases.append)
    assert retry.generation.manifest['targets']['document']['status'] == 'fresh'
    assert pdf.read_bytes() != original


def test_deferred_unchanged_document_restores_freshness_without_compiling(lecture):
    from app.logseq.native import AutoUpdate
    case, _ = lecture
    processor = NativeProcessor(case.repo, case.directory/'artifacts', template_roots=[PUBLIC_CATALOG],
                                output_directory=case.directory/'out', auto_update=AutoUpdate())
    first = processor.export(case.identity, on_presentation=lambda _: None)
    pdf = Path(first.build.entrypoints['document'])
    version = pdf.stat()
    phases = []
    processor.build_cache.clear()
    payload = processor._payload
    def change_slides_only(item, *args):
        files, entry, diagnostics = payload(item, *args)
        if item.plan.target.value == 'presentation':
            files['index.html'] += b'<!-- slides-only change -->'
        return files, entry, diagnostics
    with patch.object(processor, '_payload', side_effect=change_slides_only), \
         patch('app.native_processor.compile_bounded', side_effect=AssertionError('unexpected PDF rebuild')):
        result = processor.export(case.identity, on_presentation=phases.append)
    assert len(phases) == 1
    assert result.generation.manifest['targets']['document']['status'] == 'fresh'
    assert result.desired_fingerprints['document'] == first.desired_fingerprints['document']
    assert pdf.stat().st_ino == version.st_ino and pdf.stat().st_mtime_ns == version.st_mtime_ns


def test_document_preparation_failure_after_confirmed_edit_retains_pdf(lecture):
    from app.contracts import immutable
    from app.logseq.native import AutoUpdate, ConfirmedEdit, fingerprint, stable
    from app.logseq.target_snapshot import TargetSnapshotBuilder

    case, processor = lecture
    update = AutoUpdate()
    processor.auto_update = update
    first = processor.export(case.identity, on_presentation=lambda _: None)
    pdf = Path(first.build.entrypoints['document'])
    original = pdf.read_bytes()
    row = case.host.by_uuid[case.roles['text']]
    old = fingerprint(stable(row))
    for field in ('title', 'content', 'full-title'):
        row[field] += ' Prepared later.'
    edit = ConfirmedEdit(case.identity.key, case.gateway.session, old, immutable(row))
    processor.auto_update = AutoUpdate(previous=update.token, edit=edit)
    phases = []
    prepare = TargetSnapshotBuilder.prepare_confirmed

    def interrupt(builder, identity, snapshots, **kwargs):
        if 'document' in snapshots:
            assert len(phases) == 1
            raise NativeDataError('ASSET_ACQUISITION_CHANGED')
        return prepare(builder, identity, snapshots, **kwargs)

    with patch.object(TargetSnapshotBuilder, 'prepare_confirmed', interrupt):
        with pytest.raises(NativeDataError, match='ASSET_ACQUISITION_CHANGED'):
            processor.export(case.identity, on_presentation=phases.append)
    current = processor.publisher.published(case.identity)
    assert current.manifest['targets']['document']['status'] == 'stale'
    assert 'Prepared later.' in Path(current.build.entrypoints['presentation']).read_text()
    assert pdf.read_bytes() == original
    assert processor.build_cache.get('auto-metadata')[0] is update.token
    result = processor.export(case.identity, on_presentation=phases.append)
    assert result.generation.manifest['targets']['document']['status'] == 'fresh'
    assert pdf.read_bytes() != original


def test_warm_direct_output_skips_staging_tree_and_repairs_assets(lecture):
    from app.artifacts.direct import DirectStage

    case, processor = lecture
    def export():
        return processor.export(case.identity, changed_only=True, on_presentation=lambda _: None)

    initial = export()
    presentation = initial.generation.manifest['targets']['presentation']
    asset = next(dep for dep in presentation['dependencies'] if dep['path'] != presentation['entrypoint'])
    installed = initial.build.directory / asset['path']
    original = installed.read_bytes()
    obj = processor.cache_root / 'objects/sha256' / asset['sha256']
    obj.unlink()
    installed.write_bytes(b'broken')
    row = case.host.by_uuid[case.roles['text']]
    row['title'] += ' Warm edit.'
    observed = []
    commit = DirectStage.commit

    def inspect(stage, manifest, **kwargs):
        paths = {d['path'] for target in manifest['targets'].values() for d in target['dependencies']}
        assert set(stage.object_sources) == paths
        assert not list(stage.directory.iterdir())
        observed.append(stage.job.data['requestedTargets'])
        return commit(stage, manifest, **kwargs)

    with patch.object(DirectStage, 'commit', inspect):
        result = export()
    assert observed == [('presentation',), ('document',)]
    assert installed.read_bytes() == obj.read_bytes() == original
    assert installed.stat().st_ino != obj.stat().st_ino
    assert 'Warm edit.' in Path(result.build.entrypoints['presentation']).read_text()
    verified = processor.publisher.published(case.identity)
    assert all(dep['storage'] == 'copy' and not (verified.directory / dep['path']).is_symlink()
               for target in verified.manifest['targets'].values() for dep in target['dependencies'])
