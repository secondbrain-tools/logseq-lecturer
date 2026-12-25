from concurrent.futures import ProcessPoolExecutor
import json
from pathlib import Path
from uuid import uuid4

import pytest

import app.artifacts.current_build as builds
from app.artifacts.current_build import BuildUpdateIncomplete, CurrentBuildWriter
from app.artifacts.lifecycle import OutputLifecycle
from app.artifacts.publisher import GenerationPublisher, graph_key, sha, writable_tree_remove
from app.logseq.native import NativeDataError, PublicationIdentity
from app.template_architecture.materializer import ImmutableResourceCache
from test_generation_publisher import EPOCH, FP, IDENTITY


@pytest.fixture
def output(tmp_path):
    store = tmp_path / 'store'
    events = []
    writer = CurrentBuildWriter(tmp_path / 'output', store, graph_label=lambda: 'Course Notes')
    cache = ImmutableResourceCache(store / '.resource-cache')
    publisher = GenerationPublisher(store, build_writer=writer, cache_roots=[cache.root],
                                    on_commit=events.append, session_validator=lambda *_: True)
    yield publisher, writer, cache, events
    writable_tree_remove(store)


def export(publisher, *, text=b'before', document=b'before', assets=None,
           enabled=('presentation', 'document'), requested=('presentation', 'document'), fail=False, cache=None,
           identity=IDENTITY, title='Intro to Graphs', placement=None):
    fingerprints = {'presentation': sha(text), 'document': sha(document)}
    files = {'presentation/index.html': b'<html>'+text+b'</html>',
             'document/main.pdf': b'%PDF-1.7\n'+document+b'\n%%EOF'}
    files.update(assets or {})

    def render(stage, target):
        if target == 'document' and fail:
            raise RuntimeError('Typst failed')
        deps = []
        for name, data in files.items():
            if name.startswith(target+'/'):
                if cache and name.endswith('.png'):
                    deps.append(stage.link(name, cache.put(data)))
                else:
                    deps.append(stage.write(name, data))
        entrypoint = 'presentation/index.html' if target == 'presentation' else 'document/main.pdf'
        return stage.built_target(target, entrypoint, deps, [
            {'kind': 'node', 'identity': identity.key, 'sha256': FP},
        ], fingerprints[target])

    return OutputLifecycle(publisher).publish(
        publisher.begin(identity, session_epoch=EPOCH, snapshot_id=str(uuid4()), snapshot_fingerprint=FP,
                        config_fingerprint=FP, enabled=enabled, requested=requested, placement=placement),
        desired_fingerprints=fingerprints, display_title=title,
        renderers={target: render for target in requested},
    )


def signature(path):
    status = path.stat()
    return status.st_ino, status.st_mtime_ns


def test_content_edit_leaves_matching_assets_in_place_and_withdraws_obsolete_outputs(output):
    publisher, _, cache, _ = output
    assets = {'presentation/image.png': b'a'*1024*1024, 'presentation/style.css': b'body {}',
              'presentation/obsolete.js': b'unused'}
    first = export(publisher, assets=assets, cache=cache)
    root = first.build.directory
    assert root.relative_to(root.parent.parent).as_posix() == 'course-notes/intro-to-graphs'
    assert not (root/'presentation/image.png').is_symlink()
    assert (first.directory/'presentation/image.png').is_symlink()
    assert (root/'presentation/image.png').stat().st_ino != (first.directory/'presentation/image.png').stat().st_ino
    pdf_path = 'document/Intro to Graphs.pdf'
    paths = ['presentation/image.png', 'presentation/style.css', pdf_path]
    signatures = {name: signature(root/name) for name in paths}
    (root/'presentation/notes.txt').write_text('unrelated')
    other = root.parent/str(PublicationIdentity(IDENTITY.graph_uuid, '028039df-764b-4996-8415-287780381a84').publication_uuid)
    other.mkdir()
    (other/'sentinel').write_text('another publication')
    del assets['presentation/obsolete.js']
    second = export(publisher, text=b'after', assets=assets, requested=('presentation',), cache=cache)
    assert second.build.directory == root
    assert second.build.files_written == 1
    assert second.build.bytes_written == len(b'<html>after</html>')
    assert (root/'presentation/index.html').read_bytes() == b'<html>after</html>'
    assert {name: signature(root/name) for name in paths} == signatures
    assert not (root/'presentation/obsolete.js').exists()
    assert (root/'presentation/notes.txt').read_text() == 'unrelated'
    assert (other/'sentinel').read_text() == 'another publication'
    result = export(publisher, text=b'after', enabled=('presentation',), requested=())
    assert set(result.build.entrypoints) == {'presentation'}
    assert not (root/pdf_path).exists()


def test_failed_render_preserves_files_and_pointer(output):
    publisher, _, _, events = output
    old = export(publisher, assets={'presentation/obsolete': b'preserve'})
    with pytest.raises(RuntimeError, match='Typst failed'):
        export(publisher, text=b'after', fail=True)
    assert publisher.current(IDENTITY).pointer == old.pointer
    assert (old.build.directory/'presentation/obsolete').exists()
    assert (old.build.directory/'presentation/index.html').read_bytes() == b'<html>before</html>'
    assert len(events) == 1


def test_unowned_leaf_and_symlink_are_rejected_before_commit(output, tmp_path):
    publisher, writer, _, _ = output
    def interrupt(point):
        if point == 'before-pointer':
            raise RuntimeError('interrupted after name reservation')
    publisher.fault_hook = interrupt
    with pytest.raises(RuntimeError, match='name reservation'):
        export(publisher)
    publisher.fault_hook = None
    destination = writer.root/'course-notes/intro-to-graphs'
    destination.mkdir(parents=True)
    (destination/'sentinel').write_text('unrelated')
    with pytest.raises(NativeDataError, match='BUILD_DESTINATION_CONFLICT'):
        export(publisher)
    assert publisher.current(IDENTITY) is None
    assert (destination/'sentinel').read_text() == 'unrelated'
    (destination/'sentinel').unlink()
    destination.rmdir()
    old = export(publisher)
    external = tmp_path/'external'
    external.mkdir()
    (external/'index.html').write_text('unrelated')
    saved = destination/'presentation-saved'
    (destination/'presentation').rename(saved)
    (destination/'presentation').symlink_to(external, target_is_directory=True)
    with pytest.raises(NativeDataError, match='BUILD_DESTINATION_CONFLICT'):
        export(publisher, enabled=('document',), requested=('document',))
    assert publisher.current(IDENTITY).pointer == old.pointer
    assert (external/'index.html').read_text() == 'unrelated'


def test_human_names_are_stable_and_collisions_receive_a_suffix(output):
    publisher, writer, _, _ = output
    first = export(publisher, title='Énergie / 2026?')
    assert first.build.directory == writer.root/'course-notes/énergie-2026'

    writer.graph_label = lambda: 'Renamed Graph'
    renamed = export(publisher, title='A new title')
    assert renamed.build.directory == first.build.directory

    same_title = PublicationIdentity(IDENTITY.graph_uuid, str(uuid4()))
    duplicate = export(publisher, identity=same_title, title='ÉNERGIE — 2026')
    assert duplicate.build.directory == first.build.directory.parent/f'énergie-2026--{same_title.publication_uuid[:8]}'

    other_graph = PublicationIdentity(str(uuid4()), IDENTITY.publication_uuid)
    writer.graph_label = lambda: 'Course Notes'
    other = export(publisher, identity=other_graph, title='Énergie / 2026?')
    assert other.build.directory == writer.root/f'course-notes--{graph_key(other_graph.graph_uuid)[:8]}/énergie-2026'


def test_pdf_uses_publication_title_and_renames_inside_existing_build(output):
    publisher, _, _, _ = output
    first = export(publisher)
    original = Path(first.build.entrypoints['document'])
    assert original == first.build.directory/'document/Intro to Graphs.pdf'
    assert (first.directory/'document/main.pdf').read_bytes() == original.read_bytes()
    assert first.manifest['targets']['document']['entrypoint'] == 'document/main.pdf'
    html = first.build.directory/'presentation/index.html'
    html_stat = signature(html)

    renamed = export(publisher, requested=(), title='A new title')
    updated = Path(renamed.build.entrypoints['document'])
    assert renamed.build.directory == first.build.directory
    assert updated == original.parent/'A new title.pdf'
    assert updated.read_bytes() == (first.directory/'document/main.pdf').read_bytes()
    assert not original.exists()
    assert renamed.build.files_written == 1
    assert signature(html) == html_stat


def test_pdf_title_is_safe_and_disambiguates_template_assets(output):
    publisher, writer, _, _ = output
    first = export(publisher, title='Énergie: A/B?.PDF', assets={'document/Énergie A B.pdf': b'attachment'})
    pdf = Path(first.build.entrypoints['document'])
    assert pdf.name == 'Énergie A B (2).pdf'
    assert pdf.read_bytes().startswith(b'%PDF-')
    assert (pdf.parent/'Énergie A B.pdf').read_bytes() == b'attachment'

    writer.max_pdf_title_length = 7
    shortened = export(publisher, title='Überblick über Graphen')
    assert Path(shortened.build.entrypoints['document']).name == 'Überbli.pdf'
    untitled = export(publisher, title='/..:?')
    assert Path(untitled.build.entrypoints['document']).name == 'Publica.pdf'


def test_pdf_filename_respects_byte_limit_for_multibyte_title(output):
    publisher, _, _, _ = output
    result = export(publisher, title='ä' * 300)
    pdf = Path(result.build.entrypoints['document'])
    assert 0 < len(pdf.stem) < 300
    assert len(pdf.name.encode()) <= 255
    assert pdf.read_bytes().startswith(b'%PDF-')


def id_based_build(writer, first):
    graph = graph_key(IDENTITY.graph_uuid)
    legacy = writer.root/graph/IDENTITY.publication_uuid
    legacy.parent.mkdir()
    first.build.directory.rename(legacy)
    first.build.directory.parent.rmdir()
    graph_state = writer.root/'.publisher'/graph
    state = graph_state/IDENTITY.publication_uuid
    (state/'publication-folder.json').unlink()
    (state/'named-state.json').rename(state/'state.json')
    (graph_state/'graph-folder.json').unlink()
    return legacy


def test_next_successful_generate_uses_readable_path_and_leaves_id_based_build(output):
    publisher, writer, _, _ = output
    first = export(publisher)
    legacy = id_based_build(writer, first)

    asset = legacy/'presentation/index.html'
    before = signature(asset)
    extra = legacy/'notes.txt'
    extra.write_text('keep this file')
    state_file = writer.root/'.publisher'/graph_key(IDENTITY.graph_uuid)/IDENTITY.publication_uuid/'state.json'
    old_state = state_file.read_bytes()
    rebuilt = export(publisher, requested=(), title='Intro to Graphs')
    assert rebuilt.pointer == first.pointer
    assert rebuilt.build.directory == first.build.directory
    assert (rebuilt.build.directory/'presentation/index.html').read_bytes() == asset.read_bytes()
    assert signature(asset) == before
    assert extra.read_text() == 'keep this file'
    assert state_file.read_bytes() == old_state
    assert export(publisher, title='After cutover', requested=()).build.directory == rebuilt.build.directory


def test_earlier_readable_allocation_keeps_its_path_and_state(output):
    publisher, writer, _, _ = output
    first = export(publisher)
    state = writer.root/'.publisher'/graph_key(IDENTITY.graph_uuid)/IDENTITY.publication_uuid
    (state/'publication-folder.json').write_text(json.dumps({'folder': first.build.directory.name}))
    old_pdf = first.build.directory/'document/main.pdf'
    new_pdf = Path(first.build.entrypoints['document'])
    new_pdf.rename(old_pdf)
    prior = json.loads((state/'named-state.json').read_bytes())
    prior['files'].remove(new_pdf.relative_to(first.build.directory).as_posix())
    prior['files'].append('document/main.pdf')
    (state/'state.json').write_text(json.dumps(prior))
    (state/'named-state.json').unlink()

    rebuilt = export(publisher, requested=())
    assert rebuilt.build.directory == first.build.directory
    assert rebuilt.pointer == first.pointer
    assert rebuilt.build.files_written == 1
    assert not old_pdf.exists()
    assert new_pdf.exists()


def test_unfinished_generation_keeps_id_based_build_at_original_path(output):
    publisher, writer, _, _ = output
    first = export(publisher)
    legacy = id_based_build(writer, first)

    def interrupt(point):
        if point == 'before-pointer':
            raise RuntimeError('interrupted before commit')

    with pytest.raises(RuntimeError, match='Typst failed'):
        export(publisher, text=b'next', fail=True)
    publisher.fault_hook = interrupt
    with pytest.raises(RuntimeError, match='interrupted before commit'):
        export(publisher, text=b'next')
    assert publisher.current(IDENTITY).pointer == first.pointer
    assert (legacy/'presentation/index.html').read_bytes() == b'<html>before</html>'
    assert not first.build.directory.exists()

    publisher.fault_hook = None
    result = export(publisher, text=b'next')
    assert (result.build.directory/'presentation/index.html').read_bytes() == b'<html>next</html>'
    assert (legacy/'presentation/index.html').read_bytes() == b'<html>before</html>'


def test_interrupted_cutover_retries_at_new_path_and_preserves_old_build(output, monkeypatch):
    publisher, writer, _, _ = output
    first = export(publisher, assets={'presentation/old-template.js': b'obsolete'})
    legacy = id_based_build(writer, first)
    obsolete = legacy/'presentation/old-template.js'
    extra = legacy/'presentation/my-notes.txt'
    extra.write_text('unrelated')
    html = first.build.directory/'presentation/index.html'
    original_replace = builds.os.replace

    def fail_during_install(source, destination):
        if destination == html:
            raise OSError('simulated install failure')
        return original_replace(source, destination)

    with monkeypatch.context() as patch:
        patch.setattr(builds.os, 'replace', fail_during_install)
        with pytest.raises(BuildUpdateIncomplete, match='Retry Generate'):
            export(publisher, text=b'next')

    pdf = Path(first.build.entrypoints['document'])
    installed = signature(pdf)
    assert not html.exists()
    result = export(publisher, text=b'next', requested=())
    assert result.build.files_written == 1
    assert signature(pdf) == installed
    assert html.read_bytes() == b'<html>next</html>'
    assert extra.read_text() == 'unrelated'
    assert obsolete.read_bytes() == b'obsolete'
    assert (legacy/'presentation/index.html').read_bytes() == b'<html>before</html>'


def test_existing_unowned_name_is_disambiguated(output):
    publisher, writer, _, _ = output
    foreign = writer.root/'course-notes'
    foreign.mkdir(parents=True)
    (foreign/'notes.txt').write_text('unrelated')
    result = export(publisher, title='...?')
    assert result.build.directory == writer.root/f'course-notes--{graph_key(IDENTITY.graph_uuid)[:8]}'/'publication'
    assert (foreign/'notes.txt').read_text() == 'unrelated'


def test_legacy_generation_and_same_size_modified_or_missing_files_reconcile_without_render(output):
    publisher, writer, _, _ = output
    publisher.build_writer = None
    legacy = export(publisher)
    publisher.build_writer = writer
    initial = export(publisher, requested=())
    root = initial.build.directory
    assert initial.pointer == legacy.pointer
    html = root/'presentation/index.html'
    pdf = Path(initial.build.entrypoints['document'])
    html.write_bytes(html.read_bytes().replace(b'before', b'edited'))
    pdf.unlink()
    repaired = export(publisher, requested=())
    assert repaired.pointer == legacy.pointer
    assert repaired.build.files_written == 2
    assert html.read_bytes() == b'<html>before</html>'
    assert pdf.exists()


@pytest.mark.parametrize('fail_at', ['second-install', 'cleanup'])
def test_interrupted_install_or_cleanup_reconciles_on_changed_only_retry(output, monkeypatch, fail_at):
    publisher, _, _, events = output
    old = export(publisher, assets={'presentation/obsolete': b'preserve until installed'})
    root = old.build.directory
    html = root/'presentation/index.html'
    obsolete = root/'presentation/obsolete'
    original_replace = builds.os.replace
    original_unlink = Path.unlink

    def fail_during_install(source, destination):
        if destination == html:
            raise OSError('simulated disk error')
        original_replace(source, destination)

    def fail_during_cleanup(path, *args, **kwargs):
        if path == obsolete:
            raise OSError('simulated disk error')
        return original_unlink(path, *args, **kwargs)

    with monkeypatch.context() as patch:
        if fail_at == 'second-install':
            patch.setattr(builds.os, 'replace', fail_during_install)
        else:
            patch.setattr(Path, 'unlink', fail_during_cleanup)
        with pytest.raises(BuildUpdateIncomplete, match='Retry Generate'):
            export(publisher, text=b'after', document=b'new pdf')
    latest = publisher.current(IDENTITY)
    assert latest.pointer['revision'] == old.pointer['revision']+1
    assert events[-1].pointer == latest.pointer
    pdf = Path(old.build.entrypoints['document'])
    assert b'new pdf' in pdf.read_bytes()
    assert obsolete.exists()
    unchanged_pdf = signature(pdf)
    result = export(publisher, text=b'after', document=b'new pdf', requested=())
    assert result.pointer == latest.pointer
    assert result.build.files_written == (1 if fail_at == 'second-install' else 0)
    assert signature(pdf) == unchanged_pdf
    assert html.read_bytes() == b'<html>after</html>'
    assert not obsolete.exists()


def test_owned_file_and_directory_can_replace_one_another(output):
    publisher, _, _, _ = output
    first = export(publisher, assets={'presentation/nested': b'file'})
    root = first.build.directory
    export(publisher, assets={'presentation/nested/asset': b'child'})
    assert (root/'presentation/nested/asset').read_bytes() == b'child'
    extra = root/'presentation/nested/unrelated'
    extra.write_bytes(b'user')
    with pytest.raises(NativeDataError, match='BUILD_DESTINATION_CONFLICT'):
        export(publisher, assets={'presentation/nested': b'file'})
    assert extra.read_bytes() == b'user'
    extra.unlink()
    export(publisher, assets={'presentation/nested': b'file'})
    assert (root/'presentation/nested').read_bytes() == b'file'


def _competing_export(store, destination, identity):
    writer = CurrentBuildWriter(destination, store)
    publisher = GenerationPublisher(store, build_writer=writer, session_validator=lambda *_: True)
    try:
        export(publisher, identity=identity)
    except NativeDataError as error:
        return error.code
    finally:
        writable_tree_remove(store)
    return 'committed'


def test_two_distinct_stores_cannot_publish_one_build(tmp_path):
    # Pass the identity explicitly: under the spawn and forkserver start methods
    # (the Linux default since Python 3.14) each worker re-imports the test
    # modules, so the module-level IDENTITY would differ between workers and the
    # two stores would publish two unrelated Publications without any conflict.
    identity = PublicationIdentity(str(uuid4()), str(uuid4()))
    with ProcessPoolExecutor(2) as workers:
        one = workers.submit(_competing_export, tmp_path/'one', tmp_path/'output', identity)
        two = workers.submit(_competing_export, tmp_path/'two', tmp_path/'output', identity)
        assert sorted([one.result(timeout=20), two.result(timeout=20)]) == ['BUILD_DESTINATION_CONFLICT', 'committed']


def test_readable_layout_checks_owners_and_keeps_paths(output):
    publisher, writer, _, _ = output
    parent_id, block_id = str(uuid4()), str(uuid4())
    placement = (None, ((parent_id, 'Engineering'), (block_id, 'Tools')), 'Intro to Graphs')
    first = export(publisher, placement=placement)
    expected = Path('engineering/tools/intro-to-graphs')
    assert first.directory.relative_to(publisher.root) == expected / 'generations/generation-1'
    assert first.build.directory.relative_to(writer.root) == expected
    for root in (publisher.root, writer.root):
        unowned = root / expected.with_name('intro-to-graphs_2')
        unowned.mkdir()
        (unowned / 'personal.txt').write_text('keep')
    other = PublicationIdentity(IDENTITY.graph_uuid, str(uuid4()))
    second = export(publisher, identity=other, placement=placement)
    assert second.directory.relative_to(publisher.root) == expected.with_name('intro-to-graphs_3') / 'generations/generation-1'
    assert second.build.directory.relative_to(writer.root) == expected.with_name('intro-to-graphs_3')
    moved = export(publisher, text=b'updated', placement=('New graph', (), 'Renamed'), title='Renamed')
    assert moved.directory.parent == first.directory.parent
    assert moved.directory.name == 'generation-2'
    assert moved.build.directory == first.build.directory
    assert (moved.build.directory/'document/Renamed.pdf').is_file()
    for root in (publisher.root, writer.root):
        assert (root / expected.with_name('intro-to-graphs_2') / 'personal.txt').read_text() == 'keep'

    import shutil
    shutil.rmtree(moved.build.directory)
    repaired = export(publisher, text=b'updated', requested=(), placement=placement, title='Renamed')
    assert repaired.directory == moved.directory
    assert Path(repaired.build.entrypoints['presentation']).read_bytes() == b'<html>updated</html>'


def test_readable_layout_activation_preserves_previous_generation(output):
    publisher, writer, cache, _ = output
    legacy = export(publisher, cache=cache)
    placement = (None, (), 'Intro to Graphs')
    old_id = legacy.manifest['generationId']
    no_op = export(publisher, requested=(), placement=placement)
    assert no_op.directory == legacy.directory
    assert no_op.build.directory == writer.root / 'intro-to-graphs'

    def fail(_identity):
        raise OSError('Interrupted activation')

    activate = publisher.locations.activate
    publisher.locations.activate = fail
    with pytest.raises(OSError, match='Interrupted activation'):
        export(publisher, text=b'failed', placement=placement)
    assert publisher.current(IDENTITY).directory == legacy.directory
    publisher.locations.activate = activate

    new = export(publisher, text=b'new', placement=placement)
    reader = GenerationPublisher(publisher.root, cache_roots=[cache.root])
    assert reader.current(IDENTITY).directory == new.directory
    assert new.directory.name == 'generation-2'
    assert reader.generation(IDENTITY, old_id).directory == legacy.directory
    assert (legacy.build.directory/'presentation/index.html').read_bytes() == b'<html>before</html>'


def _competing_readable_export(store, destination, identity):
    writer = CurrentBuildWriter(destination, store)
    publisher = GenerationPublisher(store, build_writer=writer, session_validator=lambda *_: True)
    result = export(publisher, identity=identity, placement=(None, (), 'Intro to Graphs'))
    return result.build.directory.name, result.directory.parent.parent.name


def test_independent_writers_allocate_distinct_readable_names(output, tmp_path):
    publisher, writer, _, _ = output
    other = PublicationIdentity(IDENTITY.graph_uuid, str(uuid4()))
    with ProcessPoolExecutor(max_workers=2) as pool:
        jobs = [pool.submit(_competing_readable_export, publisher.root, writer.root.parent, identity)
                for identity in (IDENTITY, other)]
        assignments = {job.result(timeout=20) for job in jobs}
    assert {build for build, _ in assignments} == {'intro-to-graphs', 'intro-to-graphs_2'}
    assert {artifact for _, artifact in assignments} == {'intro-to-graphs', 'intro-to-graphs_2'}


def test_pdf_title_reserves_only_children_of_its_output_directory(output):
    publisher, _, _, _ = output
    result = export(publisher, title='Intro', assets={
        'document/INTRO.pdf/subfolder/image.png': b'image',
        'presentation/Intro (2).pdf': b'other target',
        'document/attachments/Intro (2).pdf': b'nested file',
    })
    pdf = Path(result.build.entrypoints['document'])
    assert pdf.name == 'Intro (2).pdf'
    assert (pdf.parent / 'INTRO.pdf/subfolder/image.png').read_bytes() == b'image'


def test_rollback_includes_only_affected_files_and_displaced_descendants():
    previous = set(map(Path, ('deck/main', 'deck/images/a', 'deck/images/icons/b',
                              'deck/images-old/b', 'notes/deck/images/a', 'old.pdf')))
    touched = set(map(Path, ('deck/main', 'deck/images', 'old.pdf', 'new.pdf')))
    assert builds._rollback_files(previous, touched) == set(map(Path, (
        'deck/main', 'deck/images/a', 'deck/images/icons/b', 'old.pdf')))
    assert not builds._rollback_files(previous, set())
