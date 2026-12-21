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
def test_graph_change_blocks_automatic_publication(lecture, boundary):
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
        processor.export(case.identity, changed_only=True, on_presentation=commits.append, progress=progress)
    assert not commits
    assert processor.publisher.published(case.identity).pointer == initial.generation.pointer


@pytest.mark.parametrize('interruption', ['cancel', 'graph'])
def test_interrupted_delivery_binding_stops_before_materialization(lecture, interruption):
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
            patch.object(processor.materializer, 'materialize') as materialize:
        with pytest.raises(error, match=code):
            processor.export(case.identity, requested=('presentation',), cancel=cancel)
    binding.assert_called_once()
    materialize.assert_not_called()
    assert processor.publisher.published(case.identity).pointer == initial.generation.pointer
