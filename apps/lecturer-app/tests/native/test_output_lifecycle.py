from dataclasses import replace
from uuid import uuid4
from pathlib import Path
import pytest
from app.artifacts.lifecycle import OutputLifecycle,target_fingerprint
from app.artifacts.publisher import GenerationPublisher,sha,writable_tree_remove
from app.logseq.native import NativeDataError
from test_generation_publisher import IDENTITY,EPOCH,FP,begin
from html_fixture import node,plan

@pytest.fixture
def setup(tmp_path):
    events=[];p=GenerationPublisher(tmp_path/'artifacts',session_validator=lambda *args:True,on_commit=events.append)
    yield p,OutputLifecycle(p),events
    writable_tree_remove(tmp_path/'artifacts')


def renderer(fp=FP,*,fail=False):
    def build(stage,target):
        dep=stage.write(target+'/index.'+('html' if target=='presentation' else 'pdf'),b'<html>HTML</html>' if target=='presentation' else b'%PDF-1.7\nComplete\n%%EOF')
        image=stage.write(target+'/assets/image.png',b'original image bytes')
        if fail:raise RuntimeError('compiler failed')
        return stage.built_target(target,dep['path'],[dep,image],[{'kind':'node','identity':IDENTITY.key,'sha256':fp}],fp)
    return build


def publish(p,l,*,enabled=('presentation','document'),requested=('presentation','document'),html_fp=FP,pdf_fp=FP,fail_pdf=False):
    job=begin(p,enabled=enabled,requested=requested)
    return l.publish(job,desired_fingerprints={'presentation':html_fp,'document':pdf_fp},display_title='Title',
        renderers={'presentation':renderer(html_fp),'document':renderer(pdf_fp,fail=fail_pdf)})


def test_partial_build_retains_original_pdf_provenance_and_full_asset_closure_then_withdraws(setup):
    p,l,events=setup;both=publish(p,l)
    old_pdf=both.manifest['targets']['document'];old_pdf_bytes=(both.directory/old_pdf['entrypoint']).read_bytes()
    changed=sha(b'changed PDF input')
    partial=publish(p,l,requested=('presentation',),pdf_fp=changed)
    carried=partial.manifest['targets']['document']
    assert carried['status']=='stale' and carried['provenance']=='carried-forward'
    assert carried['builtGeneration']==old_pdf['builtGeneration'] and carried['snapshotId']==old_pdf['snapshotId']
    assert carried['inputFingerprint']==FP and partial.manifest['desiredTargetFingerprints']['document']==changed
    assert (partial.directory/carried['entrypoint']).read_bytes()==old_pdf_bytes
    assert (partial.directory/'document/assets/image.png').read_bytes()==b'original image bytes'
    assert both.directory.exists() and partial.directory!=both.directory
    withdrawn=publish(p,l,enabled=(),requested=('presentation',))
    assert withdrawn.manifest['tombstone'] and all(v['status']=='disabled' for v in withdrawn.manifest['targets'].values())
    assert [f.name for f in withdrawn.directory.iterdir()]==['manifest.json']
    assert len(events)==3


def test_unchanged_unrequested_target_remains_fresh_without_becoming_a_new_build(setup):
    p,l,_=setup;both=publish(p,l);partial=publish(p,l,requested=('presentation',))
    target=partial.manifest['targets']['document']
    assert target['status']=='fresh' and target['provenance']=='carried-forward'
    assert target['builtGeneration']==both.manifest['targets']['document']['builtGeneration']


def test_requested_failure_commits_neither_new_outputs_nor_proposed_withdrawals(setup):
    p,l,events=setup;old=publish(p,l)
    with pytest.raises(RuntimeError):publish(p,l,enabled=('document',),requested=('document',),fail_pdf=True)
    assert p.current(IDENTITY).directory==old.directory and len(events)==1
    assert p.current(IDENTITY).manifest['targets']['presentation']['status']=='fresh'


def test_empty_request_is_distinct_from_disabled_policy_and_identical_metadata_is_no_op(setup):
    p,l,events=setup;both=publish(p,l)
    unchanged=publish(p,l,requested=())
    assert unchanged.directory==both.directory and len(events)==1
    metadata=publish(p,l,requested=(),pdf_fp=sha(b'updated PDF'))
    assert metadata.manifest['targets']['presentation']['status']=='fresh' and metadata.manifest['targets']['document']['status']=='stale'
    assert len(events)==2
    disabled=publish(p,l,enabled=(),requested=())
    assert disabled.manifest['tombstone'] and len(events)==3


def test_first_empty_request_has_enabled_but_not_generated_targets_and_no_renderer(setup):
    p,l,events=setup;result=publish(p,l,requested=())
    assert not result.manifest['tombstone'] and all(t['status']=='not-generated' for t in result.manifest['targets'].values())
    assert len(events)==1


def test_fingerprint_uses_effective_target_semantics_not_snapshot_or_inactive_raw_fields():
    a=plan([node('slide','slide',children=[node('body',fields={'document_view':'hero'})])])
    b=plan([node('slide','slide',children=[node('body',fields={'document_view':'card'})])])
    def fp(p,**kwargs):return target_fingerprint(p,composition_fingerprint=FP,resources={},renderer_sha256=FP,**kwargs)
    assert fp(a)==fp(b)
    later=replace(a,publication=replace(a.publication,snapshot_id=str(uuid4()),snapshot_fingerprint=sha(b'new raw input')))
    assert fp(a)==fp(later)
    changed=plan([node('slide','slide',children=[node('body',text='Actually changed text')])])
    assert fp(a)!=fp(changed)
    assert fp(a,metadata={'date':'2026-11-04','exportTimestamp':'one'})==fp(a,metadata={'date':'2026-11-04','exportTimestamp':'two'})
    assert fp(a,metadata={'date':'2026-11-04'})!=fp(a,metadata={'date':'2026-11-05'})


def test_all_frozen_transition_vectors_execute_through_real_generation_filesystem(tmp_path):
    from app.contracts import load_contracts
    cases={c['name']:c for c in load_contracts()['artifact-lifecycle-vectors.json']['cases']}
    for name,case in cases.items():
        p=GenerationPublisher(tmp_path/name,session_validator=lambda *args:True);l=OutputLifecycle(p)
        def run(vector):
            if vector['previous'] is not None:run(cases[vector['previous']])
            previous=p.current(IDENTITY)
            job=begin(p,enabled=vector['enabled'],requested=vector['requested'])
            fingerprints={k:sha(v.encode()) for k,v in vector['inputs'].items()}
            renderers={target:renderer(fingerprints[target],fail=vector['outcome']=='failed' or vector['outcome']=='document-failed' and target=='document') for target in ('presentation','document')}
            if vector['outcome']=='cancelled':p.cancel(job)
            if vector['outcome']=='superseded':begin(p)
            if vector['outcome'] in ('failed','document-failed','cancelled','superseded'):
                with pytest.raises((NativeDataError,RuntimeError)):
                    result=l.publish(job,desired_fingerprints=fingerprints,display_title='Title',renderers=renderers)
                result=p.current(IDENTITY)
            else:result=l.publish(job,desired_fingerprints=fingerprints,display_title='Title',renderers=renderers)
            expected=vector['expected']
            assert (previous is None or previous.pointer['generationId']!=result.pointer['generationId'])==expected['commit'],vector['name']
            assert result.manifest['tombstone']==expected['tombstone']
            for target in ('presentation','document'):
                actual=result.manifest['targets'][target]
                assert [actual['status'],actual['provenance']]==list(expected[target]),vector['name']
        try:run(case)
        finally:writable_tree_remove(p.root)


@pytest.fixture
def direct_setup(tmp_path):
    from app.artifacts.current_build import CurrentBuildWriter
    from app.artifacts.direct import DirectPublisher

    root = tmp_path / 'artifacts'
    p = GenerationPublisher(root, session_validator=lambda *_: True, build_writer=CurrentBuildWriter(tmp_path, root))
    try:
        yield p, OutputLifecycle(p, publication=DirectPublisher(p, lambda: None))
    finally:
        writable_tree_remove(root)


def test_direct_build_carries_verifies_and_switches_modes(direct_setup):
    p, lifecycle = direct_setup
    first = publish(p, lifecycle)
    pdf = Path(first.build.entrypoints['document'])
    assert pdf.name == 'Title.pdf'
    assert first.build.generation_id is None and p.current(IDENTITY) is None
    assert not list(p.root.rglob('generations'))
    old_stat = pdf.stat()
    partial = publish(p, lifecycle, requested=('presentation',), pdf_fp=sha(b'changed source'))
    assert partial.manifest['targets']['document']['status'] == 'stale'
    assert pdf.stat().st_ino == old_stat.st_ino
    assert pdf.stat().st_mtime_ns == old_stat.st_mtime_ns
    history = publish(p, OutputLifecycle(p), requested=('document',))
    assert p.published(IDENTITY).directory == history.directory
    assert history.manifest['targets']['presentation']['provenance'] == 'carried-forward'
    next_direct = publish(p, lifecycle, requested=('presentation',))
    assert next_direct.directory == first.directory
    assert p.generation(IDENTITY, history.manifest['generationId']).directory == history.directory
    assert len(list(history.directory.parent.iterdir())) == 1
    pdf.unlink()
    repaired = publish(p, lifecycle, requested=('presentation',))
    assert pdf.is_file()
    assert repaired.manifest['targets']['document']['provenance'] == 'carried-forward'
    latest = publish(p, lifecycle, requested=('document',))
    pdf.unlink()
    with pytest.raises(NativeDataError, match='RETAINED_TARGET_UNAVAILABLE.*document'):
        publish(p, lifecycle, requested=('presentation',))
    assert p.published(IDENTITY, verify_files=False).pointer == latest.pointer


def test_direct_build_recovers_after_interrupted_install(direct_setup, monkeypatch):
    from app.artifacts.published import reader
    import app.artifacts.current_build as builds

    p, lifecycle = direct_setup
    old = publish(p, lifecycle)
    original = builds.os.replace
    owned = old.directory / 'presentation/index.html'
    unowned = old.directory / 'notes.txt'
    unowned.write_text('keep this')
    original_bytes = owned.read_bytes()

    def changed(stage, target):
        dep = stage.write('presentation/index.html', b'<html>Changed</html>')
        return stage.built_target(target, dep['path'], [dep],
                                  [{'kind': 'node', 'identity': IDENTITY.key, 'sha256': FP}], FP)

    def interrupted(source, dest):
        original(source, dest)
        if dest == owned:
            raise SystemExit('process interrupted')

    with monkeypatch.context() as monkey:
        monkey.setattr(builds.os, 'replace', interrupted)
        with pytest.raises(SystemExit, match='process interrupted'):
            lifecycle.publish(begin(p, enabled=('presentation',), requested=('presentation',)),
                              desired_fingerprints={'presentation': FP, 'document': FP},
                              display_title='Title', renderers={'presentation': changed})
    assert owned.read_bytes() != original_bytes
    restarted = reader(p.root, p.build_writer.root.parent)
    recovered = restarted.published(IDENTITY)
    assert recovered.pointer == old.pointer
    assert owned.read_bytes() == original_bytes
    assert Path(old.build.entrypoints['document']).is_file()
    assert unowned.read_text() == 'keep this'
    assert not list((p.build_writer.root.parent / 'builds').rglob('*.rollback.json'))


def test_direct_and_history_share_the_publication_order(direct_setup):
    p, lifecycle = direct_setup
    previous = publish(p, lifecycle)
    older = begin(p)
    latest = publish(p, OutputLifecycle(p))
    with pytest.raises(NativeDataError, match='GENERATION_SUPERSEDED'):
        lifecycle.publish(older, desired_fingerprints={'presentation': FP, 'document': FP},
                          display_title='Title', renderers={t: renderer() for t in ('presentation', 'document')})
    assert p.published(IDENTITY).pointer == latest.pointer
    assert previous.directory == latest.build.directory


def test_direct_reads_reflect_state_changes_and_keep_entrypoints_local(direct_setup):
    import os

    publisher, lifecycle = direct_setup
    first = publish(publisher, lifecycle)
    original_path = first.build.entrypoints['presentation']
    current = publisher.direct_current(IDENTITY)
    current.build.entrypoints.clear()
    reread = publisher.direct_current(IDENTITY)
    assert reread.build.entrypoints['presentation'] == original_path

    # The same revision, file size and mtime can describe different bytes.
    _, state_dir, name = publisher.build_writer._existing(IDENTITY)
    path = state_dir / name
    raw = path.read_bytes()
    before = path.stat()
    changed = raw.replace(b'"displayTitle":"Title"', b'"displayTitle":"Other"')
    assert changed != raw
    path.write_bytes(changed)
    os.utime(path, ns=(before.st_atime_ns, before.st_mtime_ns))
    updated = publisher.direct_current(IDENTITY)
    assert updated.manifest['displayTitle'] == 'Other'
    assert updated.pointer['manifestSha256'] != first.pointer['manifestSha256']

    path.write_bytes(raw.replace(IDENTITY.graph_uuid.encode(), str(uuid4()).encode()))
    with pytest.raises(NativeDataError, match='ARTIFACT_CURRENT_INTEGRITY_ERROR'):
        publisher.direct_current(IDENTITY)


def test_direct_reads_enforce_store_and_resource_checks(direct_setup, tmp_path):
    from app.artifacts.published import reader

    publisher, lifecycle = direct_setup
    first = publish(publisher, lifecycle)
    assert publisher.published(IDENTITY).pointer == first.pointer
    foreign = reader(tmp_path / 'other-store', publisher.build_writer.root.parent)
    with pytest.raises(NativeDataError, match='BUILD_DESTINATION_CONFLICT'):
        foreign.direct_current(IDENTITY)
    asset = first.directory / 'presentation/assets/image.png'
    asset.write_bytes(b'altered image bytes!')
    with pytest.raises(NativeDataError, match='ARTIFACT_FILE_INTEGRITY_ERROR'):
        publisher.published(IDENTITY)


@pytest.mark.parametrize('fault,code', [
    ('corrupt', 'CACHE_INTEGRITY_ERROR'),
    ('outside', 'ARTIFACT_DEPENDENCY_ESCAPE'),
    ('redirected-directory', 'ARTIFACT_DEPENDENCY_ESCAPE'),
    ('shadow', 'ARTIFACT_UNDECLARED_FILES'),
    ('nested', 'ARTIFACT_PATH_COLLISION'),
    ('missing', 'CACHE_INTEGRITY_ERROR'),
])
def test_direct_object_validation_keeps_the_last_commit(tmp_path, fault, code):
    from app.artifacts.current_build import CurrentBuildWriter
    from app.artifacts.direct import DirectPublisher
    from app.template_architecture.materializer import ImmutableResourceCache

    root = tmp_path / 'artifacts'
    cache = ImmutableResourceCache(root / 'cache')
    p = GenerationPublisher(root, cache_roots=[cache.root], session_validator=lambda *_: True,
                            build_writer=CurrentBuildWriter(tmp_path, root))
    adapter = DirectPublisher(p, lambda: None, reuse_staging=True)
    lifecycle = OutputLifecycle(p, publication=adapter)
    first = publish(p, lifecycle)
    html = Path(first.build.entrypoints['presentation'])
    original = html.read_bytes()

    def render(stage, target):
        name = 'presentation/index.html'
        data = b'<html>edited</html>'
        obj = cache.put(data)
        if fault == 'outside':
            obj = tmp_path / obj.name
            obj.write_bytes(data)
            obj.chmod(0o444)
        dependencies = [stage.reference_object(name, obj, sha(data), len(data))]
        if fault == 'corrupt':
            obj.chmod(0o644)
            obj.write_bytes(b'X' * len(data))
            obj.chmod(0o444)
        elif fault == 'missing':
            obj.unlink()
        elif fault == 'redirected-directory':
            moved = tmp_path / 'moved-objects'
            cache.objects.rename(moved)
            cache.objects.symlink_to(moved, target_is_directory=True)
        elif fault == 'shadow':
            stage.write(name, data)
        elif fault == 'nested':
            dependencies.append(stage.reference_object(name + '/file', obj, sha(data), len(data)))
        return stage.built_target(target, name, dependencies,
                                  [{'kind': 'node', 'identity': IDENTITY.key, 'sha256': FP}], FP)

    with pytest.raises(NativeDataError, match=code):
        lifecycle.publish(begin(p, requested=('presentation',)),
                          desired_fingerprints={'presentation': FP, 'document': FP},
                          display_title='Title', renderers={'presentation': render})
    assert p.published(IDENTITY).pointer == first.pointer
    assert html.read_bytes() == original


@pytest.mark.parametrize('symlink', [True, False])
def test_warm_destination_directory_is_rechecked_before_install(direct_setup, symlink):
    from app.artifacts.direct import DirectPublisher

    p, lifecycle = direct_setup
    first = publish(p, lifecycle)
    directory = first.directory / 'presentation'
    moved = first.directory / 'moved'
    html = (directory / 'index.html').read_bytes()

    def swap(point):
        if point == 'before-pointer':
            directory.rename(moved)
            if symlink:
                directory.symlink_to(moved, target_is_directory=True)
            else:
                directory.mkdir()

    p.fault_hook = swap
    warm = OutputLifecycle(p, publication=DirectPublisher(p, lambda: None, reuse_staging=True))
    with pytest.raises(NativeDataError, match='BUILD_DESTINATION_CONFLICT'):
        publish(p, warm)
    assert (moved / 'index.html').read_bytes() == html
    assert not list(p.build_writer.root.rglob('*.rollback.json'))
    if symlink:
        directory.unlink()
    else:
        directory.rmdir()
    moved.rename(directory)
    assert p.published(IDENTITY).pointer == first.pointer
