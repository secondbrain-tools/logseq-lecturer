from dataclasses import replace
import hashlib
import os
from pathlib import Path
from urllib.request import Request, urlopen

import pytest

from app.authoring.diagnostics import PreflightError
from app.logseq.native import NativeDataError
from app.presentation.native_preview import NativePreviewService
from app.renderer.composition_static import staged_composition
from app.template_architecture import ArtifactType, AssetMode, PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer, file_digest
from catalog_roots import FIXTURE_CATALOG, PUBLIC_CATALOG
from app_component_fixture import app_component_fixture, fixture_identity
from html_fixture import node, plan


def _capture_calls(monkeypatch):
    """Count streamed captures of large files (each call reads and hashes the source)."""
    from app.template_architecture.materializer import ImmutableResourceCache
    calls = []
    original = ImmutableResourceCache.capture_file
    def counting(self, path):
        calls.append(path)
        return original(self, path)
    monkeypatch.setattr(ImmutableResourceCache, 'capture_file', counting)
    return calls


def test_verified_source_version_reuse_and_conservative_fallback(tmp_path, monkeypatch):
    app_id = 'fixture-explainer'
    with app_component_fixture(tmp_path, app_id, ('step-architecture',)) as (processor, identity):
        catalog = processor.catalog
        app = catalog.require_exact(app_id, ArtifactType.APP)
        selected = tuple(path.relative_to(app.source).as_posix() for path in app.source.rglob('*') if path.is_file())
        model = app.source / 'models/fixture.onnx'
        model.parent.mkdir(exist_ok=True)
        payload = bytes(range(256)) * (17 * 1024 * 1024 // 256)
        model.write_bytes(payload)
        app = replace(app, include_paths=(*selected, 'models/fixture.onnx'))
        processor._catalog = TemplateCatalog.from_manifests([
            app if manifest.id == app_id else manifest
            for manifest in catalog.manifests.values()
        ], root=catalog.root)
        request = {'presentation': PageHeaderSelection(preset='fixture-explainer-preset')}
        # Exercise the stable source fast path after the write margin.
        from app.template_architecture import materializer
        started = materializer.time_ns() + 3_000_000_000
        monkeypatch.setattr(materializer, 'time_ns', lambda: started)
        calls = _capture_calls(monkeypatch)
        processor.export(identity, requested=('presentation',), requests=request)
        priming = len(calls)
        assert priming >= 1  # priming capture streams the large file
        result = processor.export(identity, requested=('presentation',), requests=request, changed_only=True)
        assert len(calls) == priming  # qualified no-op reuses the verified version: zero re-reads
        dependency = next(d for d in result.generation.manifest['targets']['presentation']['dependencies']
                          if d['path'].endswith('models/fixture.onnx'))
        assert dependency['sha256'] == hashlib.sha256(payload).hexdigest()

        # Bytes change with restored size and modification time: exact-byte recapture.
        before = model.stat()
        payload_new = bytes((b + 1) % 256 for b in payload)
        model.write_bytes(payload_new)
        os.utime(model, ns=(before.st_atime_ns, before.st_mtime_ns))
        changed = processor.export(identity, requested=('presentation',), requests=request, changed_only=True).generation
        assert len(calls) == priming + 1  # only the changed file is re-read; unchanged large files reuse
        dependency = next(d for d in changed.manifest['targets']['presentation']['dependencies']
                          if d['path'].endswith('models/fixture.onnx'))
        assert dependency['sha256'] == hashlib.sha256(payload_new).hexdigest()

        # The prior generation keeps its own immutable object bytes.
        old_dependency = next(d for d in result.generation.manifest['targets']['presentation']['dependencies']
                              if d['path'].endswith('models/fixture.onnx'))
        assert old_dependency['sha256'] == hashlib.sha256(payload).hexdigest()

        # A stale association never bypasses source validation: a swapped-in
        # symlink source is rejected through the existing boundary instead of
        # reusing the captured object.
        model.unlink()
        link = model.with_suffix('.link')
        link.write_bytes(payload_new)
        model.symlink_to(link)
        with pytest.raises((NativeDataError, PreflightError)):
            processor.export(identity, requested=('presentation',), requests=request, changed_only=True)
        model.unlink()
        model.write_bytes(payload_new)
        repaired = processor.export(identity, requested=('presentation',), requests=request, changed_only=True)
        assert next(d for d in repaired.generation.manifest['targets']['presentation']['dependencies']
                    if d['path'].endswith('models/fixture.onnx'))['sha256'] == dependency['sha256']

        # Explicit strict verification never reuses the association.
        processor.materializer.verify_hashes = True
        processor.export(identity, requested=('presentation',), requests=request, changed_only=True)
        assert len(calls) >= priming + 2  # strict verification re-reads the changed file again


@pytest.mark.parametrize('mode', (AssetMode.COPY, AssetMode.SYMLINK))
def test_large_selected_app_resource_is_published_and_changed_only_compares_bytes(tmp_path, monkeypatch, mode):
    app_id = 'fixture-explainer'
    with app_component_fixture(tmp_path, app_id, ('step-architecture',)) as (processor, identity):
        catalog = processor.catalog
        app = catalog.require_exact(app_id, ArtifactType.APP)
        selected = tuple(path.relative_to(app.source).as_posix() for path in app.source.rglob('*') if path.is_file())
        model = app.source / 'models/fixture.onnx'
        model.parent.mkdir(exist_ok=True)
        with model.open('wb') as stream:
            stream.write(b'old model')
            stream.truncate(17 * 1024 * 1024)
        excluded = model.with_name('development.onnx')
        excluded.write_bytes(b'excluded')
        app = replace(app, include_paths=(*selected, 'models/fixture.onnx'))
        processor._catalog = TemplateCatalog.from_manifests([
            app if manifest.id == app_id else manifest
            for manifest in catalog.manifests.values()
        ], root=catalog.root)
        original_read = Path.read_bytes

        def reject_full_read(path):
            assert path.stat().st_size != model.stat().st_size, f'Unbounded model read: {path}'
            return original_read(path)

        monkeypatch.setattr(Path, 'read_bytes', reject_full_read)
        request = {'presentation': PageHeaderSelection(preset='fixture-explainer-preset', asset_mode=mode)}
        result = processor.export(identity, requested=('presentation',), requests=request)
        name = 'presentation/apps/fixture-explainer/models/fixture.onnx'
        old = result.generation
        old_digest, size = file_digest(model)
        target = old.manifest['targets']['presentation']
        dependency = next(dependency for dependency in target['dependencies'] if dependency['path'] == name)
        assert (dependency['sha256'], dependency['bytes']) == (old_digest, size)
        assert not (old.directory / name).with_name(excluded.name).exists()
        assert (old.directory / name).is_symlink() == (mode == AssetMode.SYMLINK)

        before = model.stat()
        replacement = model.with_suffix('.new')
        with replacement.open('wb') as stream:
            stream.write(b'new model')
            stream.truncate(size)
        os.utime(replacement, ns=(before.st_atime_ns, before.st_mtime_ns))
        replacement.replace(model)
        assert model.stat().st_mtime_ns == before.st_mtime_ns
        generation = processor.export(identity, requested=('presentation',), requests=request,
                                      changed_only=True).generation
        assert generation.directory != old.directory
        assert generation.manifest['targets']['presentation']['inputFingerprint'] != target['inputFingerprint']
        assert file_digest(old.directory / name) == (old_digest, size)
        assert file_digest(generation.directory / name) == file_digest(model)

        if mode == AssetMode.COPY:
            processor.export(identity, requested=('document',), requests=request)
            retained = processor.publisher.current(identity)
            assert retained.manifest['targets']['presentation']['provenance'] == 'carried-forward'
            assert file_digest(retained.directory / name) == file_digest(model)

        service = NativePreviewService(processor.publisher, state_root=tmp_path / 'preview').start()
        try:
            url = (f'{service.url}/g/{generation.manifest["graphKey"]}/'
                   f'{identity.publication_uuid}/{generation.manifest["generationId"]}/{name}')
            with urlopen(Request(url, headers={'Range': 'bytes=0-8'}), timeout=10) as response:
                assert response.status == 206
                assert response.headers['Content-Range'] == f'bytes 0-8/{size}'
                assert response.read() == b'new model'
        finally:
            service.close()


def test_missing_selected_app_preserves_committed_generation(tmp_path):
    components = ('step-architecture', 'step-tokens', 'step-logits')
    with app_component_fixture(tmp_path, 'fixture-explainer', components) as (processor, identity):
        result = processor.export(identity, requested=('presentation',), requests={
            'presentation': PageHeaderSelection(preset='fixture-explainer-preset')})
        committed = result.generation.directory
        with pytest.raises(PreflightError) as failure:
            processor.export(identity, requested=('presentation',), requests={
                'presentation': PageHeaderSelection(preset='fixture-simulator-preset')})
        diagnostic = failure.value.report.errors[0]
        assert diagnostic.code == 'APP_COMPONENT_APP_NOT_SELECTED'
        assert diagnostic.node_uuid == fixture_identity('slide1')
        assert diagnostic.field == 'app_component_app_id' and 'fixture-explainer' in diagnostic.message
        assert processor.publisher.current(identity).directory == committed


def test_missing_app_entry_fails_real_export_at_placement(tmp_path):
    components = ('step-architecture', 'step-tokens', 'step-logits')
    with app_component_fixture(tmp_path, 'fixture-explainer', components) as (processor, identity):
        app_id = 'fixture-explainer'
        catalog = processor.catalog
        processor._catalog = TemplateCatalog.from_manifests([
            replace(manifest, component_entry='app/nonexistent.mjs')
            if manifest.id == app_id else manifest
            for manifest in catalog.manifests.values()
        ], root=processor.template_roots[0])
        with pytest.raises(PreflightError) as failure:
            processor.export(identity, requested=('presentation',), requests={
                'presentation': PageHeaderSelection(preset='fixture-explainer-preset')})
        diagnostic = failure.value.report.errors[0]
        assert diagnostic.code == 'COMPOSITION_CLIENT_RESOURCE_MISSING'
        assert diagnostic.node_uuid == fixture_identity('slide1')


def test_document_uses_static_content_without_an_app(tmp_path):
    components = ('step-architecture', 'step-tokens', 'step-logits')
    with app_component_fixture(tmp_path, 'fixture-explainer', components) as (processor, identity):
        result = processor.export(identity, requested=('document',))
    document = result.generation.directory / 'document'
    assert (document / 'main.pdf').read_bytes().startswith(b'%PDF-')
    source = (document / 'main.typ').read_text()
    assert 'Static explanation for step-architecture' in source
    assert 'Static explanation for step-tokens' in source
    assert fixture_identity('slide3') not in source
    assert not (document / 'apps/fixture-explainer').exists()


def test_document_only_child_stays_in_pdf_and_always_child_can_fall_back_in_reveal(tmp_path):
    components = ('step-architecture', 'step-tokens', 'step-logits')
    with app_component_fixture(tmp_path, 'fixture-explainer', components,
                               document_only=('step-architecture',)) as (processor, identity):
        result = processor.export(identity, requested=('presentation','document'), requests={
            'presentation': PageHeaderSelection(preset='fixture-explainer-preset')})
    generation = result.generation.directory
    presentation = (generation / 'presentation/index.html').read_text()
    assert 'data-component-id="step-architecture"' in presentation
    assert 'Static explanation for step-architecture' not in presentation
    assert 'Static explanation for step-tokens' in presentation
    document = (generation / 'document/main.typ').read_text()
    assert 'Static explanation for step-architecture' in document
    assert 'Static explanation for step-tokens' in document
    assert (generation / 'document/main.pdf').read_bytes().startswith(b'%PDF-')


@pytest.mark.parametrize('keyboard', ['null', '[Phase]', '{phase: true}', '{Phase: 1}', '{Phase: "false"}'])
def test_invalid_component_keyboard_declaration(tmp_path, keyboard):
    manifest = tmp_path / 'manifest.yaml'
    manifest.write_text('id: simulator\ntype: app\ncomponents:\n  version: 1\n'
                        '  entry: app/include.js\n  ids: [Phase]\n  keyboard: ' + keyboard + '\n')
    with pytest.raises(ValueError, match='keyboard.*manifest.yaml'):
        TemplateCatalog._load_manifest(manifest)


def test_component_keyboard_selection_only_exports_placed_opt_ins():
    catalog = TemplateCatalog.discover_native((PUBLIC_CATALOG, FIXTURE_CATALOG))
    composition = TemplateCompositionResolver(catalog).resolve(
        PageHeaderSelection(preset='fixture-simulator-preset'), requested_output='presentation')
    captured = TemplateMaterializer().capture(composition)

    def render(*ids):
        placements = [node(f'placement-{i}', 'app-component', fields={
            'app_component_app_id': 'fixture-simulator', 'app_component_id': key})
            for i, key in enumerate(ids)]
        output = plan([node('slide', 'slide', children=placements)])
        return ''.join(staged_composition(composition, captured, output).head)

    assert 'lecturer-component-keyboard' not in render('Sweep')
    assert 'id="lecturer-component-keyboard">{"fixture-simulator": ["Phase"]}</script>' in render(
        'Sweep', 'Phase', 'Phase')


def test_component_entry_checks_capture_owner_and_reports_placement():
    catalog = TemplateCatalog.discover_native((PUBLIC_CATALOG, FIXTURE_CATALOG))
    composition = TemplateCompositionResolver(catalog).resolve(
        PageHeaderSelection(preset='fixture-simulator-preset'), requested_output='presentation')
    captured = TemplateMaterializer().capture(composition)
    placement = node('simulator', 'app-component', fields={
        'app_component_app_id': 'fixture-simulator', 'app_component_id': 'Phase'})
    output = plan([node('slide', 'slide', children=[placement])])
    entry = 'apps/fixture-simulator/app/include.js'
    assert any(entry in html for html in staged_composition(composition, captured, output).head)
    wrong_owner = replace(captured, resources=tuple(
        replace(resource, artifact_id='other-app') if resource.relative_path.as_posix() == entry else resource
        for resource in captured.resources))
    with pytest.raises(NativeDataError, match='COMPOSITION_CLIENT_RESOURCE_OWNER_MISMATCH') as failure:
        staged_composition(composition, wrong_owner, output)
    assert failure.value.source_uuid == placement.source_uuid


# The built-in demonstration App (interactive-app-components, "Supply the built-in demonstration App").
def test_user_guide_app_mount_entry_is_bundled_only_for_the_presentation(tmp_path):
    page = (PUBLIC_CATALOG.parent / 'user-doc/app-components.md').read_text()
    example = page.split('## Build your own App', 1)[1]
    catalog = tmp_path / 'catalog'
    app = catalog / 'apps/quick-check'
    app.mkdir(parents=True)
    for language, filename in [('yaml', 'manifest.yaml'), ('js', 'include.js')]:
        code = example.split(f'```{language}\n', 1)[1].split('```', 1)[0]
        (app / filename).write_text(code)

    with app_component_fixture(tmp_path / 'out', 'quick-check', ('answer',) * 3, roots=(catalog,)) as (processor, identity):
        result = processor.export(identity, requested=('presentation', 'document'), requests={
            'presentation': PageHeaderSelection(apps=('quick-check',))})
    output = result.generation.directory
    slides = output / 'presentation'
    assert 'data-app-id="quick-check" data-component-id="answer"' in (slides / 'index.html').read_text()
    assert (slides / 'apps/quick-check/include.js').read_bytes() == (app / 'include.js').read_bytes()
    assert 'Static explanation for answer' in (output / 'document/main.typ').read_text()
    assert not (output / 'document/apps').exists()


DEMO_APP = 'lecturer-demo'
DEMO_COMPONENTS = ('experiment-controls', 'experiment-histogram', 'experiment-summary')


def test_builtin_demonstration_app_declares_its_components_and_captures_every_file():
    app = TemplateCatalog.discover_native(PUBLIC_CATALOG).require_exact(DEMO_APP, ArtifactType.APP)
    assert app.component_ids == DEMO_COMPONENTS
    assert app.component_entry == 'app/include.js'
    assert app.outputs == ('presentation',)
    files = sorted(path.relative_to(app.source).as_posix() for path in app.source.rglob('*') if path.is_file())
    # A file that is not captured would be missing from every generated Presentation.
    assert files == sorted([*app.include_paths, 'manifest.yaml'])


def test_builtin_demonstration_app_exports_from_the_public_catalog(tmp_path):
    with app_component_fixture(tmp_path, DEMO_APP, DEMO_COMPONENTS) as (processor, identity):
        result = processor.export(identity, requested=('presentation', 'document'), requests={
            'presentation': PageHeaderSelection(apps=(DEMO_APP,))})
    generation = result.generation.directory
    presentation = generation / 'presentation'
    html = (presentation / 'index.html').read_text()
    for component in DEMO_COMPONENTS:
        assert f'data-app-id="{DEMO_APP}" data-component-id="{component}"' in html
    assert f'"{DEMO_APP}": "./apps/{DEMO_APP}/app/include.js"' in html
    assert f'apps/{DEMO_APP}/app/demo.css' in html
    for name in ('include.js', 'experiment.js', 'views.js', 'stacks.js', 'demo.css',
                 'tray.js', 'three.js', 'three-license.txt', 'controls.js', 'comparison.js', 'distribution.js'):
        assert (presentation / 'apps' / DEMO_APP / 'app' / name).is_file()
    document = generation / 'document'
    source = (document / 'main.typ').read_text()
    assert 'Static explanation for experiment-controls' in source
    assert 'Static explanation for experiment-histogram' in source
    assert not (document / 'apps').exists()
    assert DEMO_APP not in source


def test_demonstration_app_is_selected_by_no_default_and_no_preset(tmp_path):
    catalog = TemplateCatalog.discover_native(PUBLIC_CATALOG)
    for target in ('presentation', 'document'):
        composition = TemplateCompositionResolver(catalog).resolve(requested_output=target)
        assert DEMO_APP not in [app.id for app in composition.apps]
    for manifest in catalog.manifests.values():
        selected = (*manifest.defaults.apps, *(manifest.preset.apps if manifest.preset else ()), *manifest.dependencies)
        assert DEMO_APP not in selected, manifest.id
    components = ('step-architecture', 'step-tokens', 'step-logits')
    with app_component_fixture(tmp_path, 'fixture-explainer', components) as (processor, identity):
        result = processor.export(identity, requested=('presentation',), requests={
            'presentation': PageHeaderSelection(preset='fixture-explainer-preset')})
    assert not (result.generation.directory / 'presentation/apps' / DEMO_APP).exists()
