from pathlib import Path
from dataclasses import replace
from unittest.mock import patch
import errno
import os
import hashlib
import pytest
from app.template_architecture.materializer import TemplateMaterializer, ImmutableResourceCache
from app.template_architecture.models import ArtifactManifest, ArtifactType, ResolvedComposition, AssetMode
from app.logseq.native import NativeDataError
from app.template_architecture import materializer as resource_storage


def composition(tmp_path):
    source = tmp_path/'checkout'
    source.mkdir()
    for name, data in {'presentation.typ': b'#text("Original")', 'theme.css': b'original css',
                       'font.ttf': b'original font', 'image.png': b'original image', 'script.js': b'original script'}.items():
        (source/name).write_bytes(data)
    manifest = source/'manifest.yaml'
    manifest.write_text('id: sample\ntype: template\n')
    sha = hashlib.sha256(manifest.read_bytes()).hexdigest()
    template = ArtifactManifest('sample', ArtifactType.TEMPLATE, source=source,
                                manifest_path=manifest, manifest_sha256=sha)
    return ResolvedComposition(template, (), (), (), None, AssetMode.AUTO)


@pytest.mark.parametrize('mode', list(AssetMode))
def test_every_strategy_freezes_checkout_and_records_complete_closure(tmp_path, mode):
    c = composition(tmp_path)
    materializer = TemplateMaterializer(cache_dir=tmp_path/'cache')
    snapshot = materializer.capture(c, generated={'presentation.typ': b'#text("Generated")'})
    result = materializer.materialize(c, tmp_path/'generation', mode=mode, snapshot=snapshot)
    before = {f.relative_path: f.target.read_bytes() for f in result.files}
    for path in c.template.source.iterdir():
        path.write_bytes(b'changed')
    assert before == {f.relative_path: f.target.read_bytes() for f in result.files}
    assert len(result.manifest_bytes) == 1
    assert result.requested_mode == mode
    for f in result.files:
        assert f.source.is_relative_to(tmp_path/'cache/objects/sha256')
        assert not f.source.stat().st_mode & 0o222
        assert f.sha256 == hashlib.sha256(f.target.read_bytes()).hexdigest()
        assert f.size == len(f.target.read_bytes())
        if f.strategy == 'symlink':
            assert f.target.is_symlink() and f.target.resolve() == f.source
    if mode in (AssetMode.HYBRID, AssetMode.AUTO):
        assert (tmp_path/'generation/font.ttf').is_symlink()
        assert not (tmp_path/'generation/presentation.typ').is_symlink()
    assert result.provenance()['resources']


def test_missing_link_support_errors_for_required_modes_and_records_auto_copy(tmp_path):
    c = composition(tmp_path)
    m = TemplateMaterializer(cache_dir=tmp_path/'cache')
    with patch('app.template_architecture.materializer.os.symlink', side_effect=OSError('disabled')):
        for mode in [AssetMode.SYMLINK, AssetMode.HYBRID]:
            with pytest.raises(NativeDataError, match='IMMUTABLE_LINK_UNAVAILABLE'):
                m.materialize(c, tmp_path/mode.value, mode=mode)
            assert not list((tmp_path/mode.value).rglob('*.typ'))  # Rollback partial workspace.
        result = m.materialize(c, tmp_path/'auto')
    assert result.effective_mode == AssetMode.COPY
    assert result.diagnostics == ('IMMUTABLE_LINK_COPY_FALLBACK',)
    assert all(not f.target.is_symlink() for f in result.files)


def test_cache_never_overwrites_or_silently_repairs_corruption(tmp_path):
    cache = ImmutableResourceCache(tmp_path/'cache')
    path = cache.put(b'original')
    inode = path.stat().st_ino
    assert cache.put(b'original').stat().st_ino == inode
    path.chmod(0o644)
    path.write_bytes(b'corrupt!')
    with pytest.raises(NativeDataError, match='CACHE_INTEGRITY_ERROR'):
        cache.put(b'original')
    assert path.read_bytes() == b'corrupt!'


def test_changed_streamed_app_input_does_not_publish_a_cache_object(tmp_path, monkeypatch):
    comp = composition(tmp_path)
    source = tmp_path / 'app'
    source.mkdir()
    model = source / 'model.onnx'
    model.write_bytes(b'original')
    app = ArtifactManifest('app', ArtifactType.APP, source=source)
    comp = replace(comp, apps=(app,))
    cache_dir = tmp_path / 'cache'
    materializer = TemplateMaterializer(cache_dir=cache_dir)
    monkeypatch.setattr(resource_storage, 'APP_DISK_THRESHOLD', 4)
    original = resource_storage.stream_digest

    def change_source(stream, destination=None):
        result = original(stream, destination)
        if destination is not None:
            before = model.stat()
            model.write_bytes(b'modified')
            # The source check compares size, mtime and ctime. A same-size rewrite
            # within one tick of a coarse kernel clock keeps all three, which the
            # check cannot see; a later modification time models a visible change.
            os.utime(model, ns=(before.st_atime_ns, before.st_mtime_ns + 1_000_000_000))
        return result

    monkeypatch.setattr(resource_storage, 'stream_digest', change_source)
    with pytest.raises(NativeDataError, match='COMPOSITION_RESOURCES_CHANGED'):
        materializer.capture(comp)
    assert list((cache_dir / 'objects/sha256').iterdir()) == []


def test_changed_manifest_and_escaping_sources_fail_before_materialization(tmp_path):
    c = composition(tmp_path)
    m = TemplateMaterializer(cache_dir=tmp_path/'cache',verify_hashes=True)
    c.template.manifest_path.write_text('changed')
    with pytest.raises(NativeDataError, match='COMPOSITION_MANIFEST_CHANGED'):
        m.capture(c)
    c = replace(c, template=replace(c.template, manifest_path=None))
    (c.template.source/'escape.png').symlink_to(tmp_path/'outside')
    with pytest.raises(NativeDataError, match='RESOURCE_SOURCE_SYMLINK'):
        m.capture(c)
    (c.template.source/'escape.png').unlink()
    c = replace(c, template=replace(c.template, output_root='../escape'))
    with pytest.raises(NativeDataError, match='RESOURCE_PATH_INVALID'):
        m.capture(c)


def test_two_pass_capture_detects_concurrent_edits_and_reusing_output_is_rejected(tmp_path):
    c = composition(tmp_path)
    m = TemplateMaterializer(cache_dir=tmp_path/'cache',verify_hashes=True)
    original = m._capture_once
    count = 0
    def changed(comp):
        nonlocal count
        count += 1
        if count == 2:
            (c.template.source/'image.png').write_bytes(b'new image')
        return original(comp)
    with patch.object(m, '_capture_once', changed):
        with pytest.raises(NativeDataError, match='COMPOSITION_RESOURCES_CHANGED'):
            m.capture(c)
    m.materialize(c, tmp_path/'generation', mode=AssetMode.COPY)
    with pytest.raises(NativeDataError, match='RESOURCE_OUTPUT_EXISTS'):
        m.materialize(c, tmp_path/'generation', mode=AssetMode.COPY)
    assert (tmp_path/'generation/image.png').read_bytes() == b'new image'


def test_generated_digest_follows_immutable_bytes_through_staging(tmp_path):
    captured = TemplateMaterializer(cache_dir=tmp_path/'cache').capture(composition(tmp_path))
    media = b'converted video'
    expected = captured.with_generated({'assets/clip.webm': media, 'index.html': b'bound html'})
    file = resource_storage.GeneratedFile(media)
    with patch.object(resource_storage, 'digest', wraps=resource_storage.digest) as digest:
        actual = captured.with_generated({'assets/clip.webm': file, 'index.html': b'bound html'})
    assert actual == expected
    assert all(call.args[0] is not media for call in digest.call_args_list)
    assert any(call.args[0] == b'bound html' for call in digest.call_args_list)
    with pytest.raises(NativeDataError, match='GENERATED_RESOURCE_BYTES_REQUIRED'):
        resource_storage.GeneratedFile(bytearray(media))


def test_generated_bytes_extend_accepted_snapshot_without_recapturing_mutable_sources(tmp_path):
    c=composition(tmp_path);m=TemplateMaterializer(cache_dir=tmp_path/'cache');snapshot=m.capture(c)
    (c.template.source/'image.png').write_bytes(b'changed after acceptance')
    extended=snapshot.with_generated({'main.typ':b'generated native source'})
    result=m.materialize(c,tmp_path/'generation',snapshot=extended,mode=AssetMode.COPY)
    assert (result.output_dir/'image.png').read_bytes()==b'original image'
    assert (result.output_dir/'main.typ').read_bytes()==b'generated native source'
    assert snapshot.fingerprint!=extended.fingerprint
    with pytest.raises(NativeDataError):snapshot.with_generated({'../escape':b'x'})


def test_private_compiler_inputs_compile_with_regular_links_or_copy_fallback(tmp_path):
    from datetime import datetime, timezone
    from app.compiler_process import compile_bounded

    selected = composition(tmp_path)
    materializer = TemplateMaterializer(cache_dir=tmp_path/'cache')
    snapshot = materializer.capture(selected, generated={
        'main.typ': b'#include "presentation.typ"\nRead-only compiler workspace.',
    })
    expected = None
    for mode in ('hardlink', 'copy'):
        workspace = tmp_path/mode
        if mode == 'copy':
            with patch.object(materializer, '_link_compile_input', return_value=False):
                result = materializer.materialize_compile_inputs(selected, workspace, snapshot=snapshot)
        else:
            result = materializer.materialize_compile_inputs(selected, workspace, snapshot=snapshot)
        assert all(item.strategy == mode and not item.target.is_symlink() for item in result.files)
        pdf = compile_bounded(workspace/'main.typ', root=workspace,
                              timestamp=datetime(2026, 1, 1, tzinfo=timezone.utc), fonts='packaged')
        if expected is None:
            expected = pdf
        assert pdf == expected and pdf.startswith(b'%PDF-')

    with patch('app.template_architecture.materializer.os.link', side_effect=OSError(errno.EXDEV, 'cross-device')):
        assert not materializer._link_compile_input(tmp_path/'source', tmp_path/'destination')


@pytest.mark.parametrize('mode', [AssetMode.AUTO, AssetMode.COPY])
def test_direct_stage_reuses_generated_resources_with_copy_fallback(tmp_path, mode):
    materializer = TemplateMaterializer(cache_dir=tmp_path / 'cache')
    selected = composition(tmp_path)
    snapshot = materializer.capture(selected, generated={'index.html': b'Hello', 'theme.css': b'new css'})
    for links in (True, False):
        output = tmp_path / str(links)
        with patch.object(materializer, '_links_available', return_value=links):
            materializer.materialize(selected, output, mode=mode, snapshot=snapshot, direct_stage=True)
        assert not (output / 'index.html').is_symlink()
        assert (output / 'theme.css').is_symlink() == links
        assert (output / 'theme.css').read_bytes() == b'new css'
    # Standalone output still follows the selected asset mode.
    materializer.materialize(selected, tmp_path / 'ordinary', mode=mode, snapshot=snapshot)
    assert not (tmp_path / 'ordinary/theme.css').is_symlink()


def test_auto_resources_reuse_regular_files_and_detect_replacements(tmp_path, monkeypatch):
    from app.performance import ContentCache
    cache = ContentCache()
    template = composition(tmp_path)
    # Start capture after the fixture's write margin without sleeping.
    started = resource_storage.time_ns() + 3_000_000_000
    monkeypatch.setattr(resource_storage, 'time_ns', lambda: started)
    initial = TemplateMaterializer(resource_cache=cache).capture(template)
    warm = TemplateMaterializer(resource_cache=cache)
    with patch.object(warm, '_read_regular', wraps=warm._read_regular) as read:
        assert warm.capture(template).fingerprint == initial.fingerprint
        assert read.call_count == 1  # The manifest is always read.
    css = tmp_path/'checkout'/'theme.css'
    before = css.stat()
    css.write_bytes(b'modified css')
    os.utime(css, ns=(before.st_atime_ns, before.st_mtime_ns))
    updated = warm.capture(template)
    assert updated.fingerprint != initial.fingerprint
    assert updated.fingerprint == TemplateMaterializer().capture(template).fingerprint

    with patch.object(warm, '_read_regular', wraps=warm._read_regular) as read:
        warm.verify_hashes = True
        warm.capture(template)
        assert any(call.args[0] == css for call in read.call_args_list)


@pytest.mark.parametrize('streamed', [False, True])
def test_auto_generate_captures_same_tick_edit_with_incomplete_monitor_coverage(tmp_path, monkeypatch, streamed):
    from app.performance import ContentCache
    from app.watcher import template_monitor

    template = composition(tmp_path)
    root = template.template.source
    (root / '.cache').mkdir()  # The monitor still observes the stylesheet but cannot cover this root.
    if streamed:
        source = root / 'app'
        source.mkdir()
        template = replace(template, apps=(ArtifactManifest('app', ArtifactType.APP, source=source),))
        monkeypatch.setattr(resource_storage, 'APP_DISK_THRESHOLD', 2)
    else:
        source = root
    css = source / 'color.css'
    css.write_bytes(b'red')
    monitor = template_monitor.TemplateMonitor()
    monitor.roots = (root,)

    # Model two writes to the same inode with identical coarse mtime and ctime.
    tick = css.stat().st_mtime_ns
    clock = tick
    identity = resource_storage._source_identity
    version = template_monitor._file_version
    monkeypatch.setattr(resource_storage, '_source_identity', lambda info: (*identity(info)[:-2], tick, tick))
    monkeypatch.setattr(template_monitor, '_file_version', lambda path: (*version(path)[:-2], tick, tick))
    monkeypatch.setattr(template_monitor, '_now', lambda: clock)
    monkeypatch.setattr(resource_storage, 'time_ns', lambda: clock)

    monitor._observe(monitor.stop)
    revision = monitor.revision
    assert not revision.roots
    materializer = TemplateMaterializer(cache_dir=tmp_path / 'cache', resource_cache=ContentCache(),
                                        monitored_roots=revision.roots)
    initial = materializer.capture(template)
    css.write_bytes(b'tan')
    clock += 3_000_000_000  # A delayed lookup cannot make the first capture trustworthy.
    monitor._observe(monitor.stop)
    assert monitor.revision is not revision
    changed = materializer.capture(template)
    captured = next(r for r in changed.resources if r.relative_path.name == css.name)
    assert captured.read_bytes() == b'tan'
    assert changed.fingerprint != initial.fingerprint
    assert changed.fingerprint == TemplateMaterializer().capture(template).fingerprint
