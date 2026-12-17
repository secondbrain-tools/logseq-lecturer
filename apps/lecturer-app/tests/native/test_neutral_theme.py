"""Neutral template: real catalog/capture/render interfaces, without graph writes."""
from pathlib import Path
import pytest
from html_fixture import node, plan
from app.authoring.styling import theme_values
from app.template_architecture import TemplateCatalog, TemplateCompositionResolver, PageHeaderSelection
from app.template_architecture.materializer import TemplateMaterializer
from app.renderer.resource_bundle import snapshot_bundle
from app.renderer.presentation import PresentationRenderer
from app.template_architecture.models import TemplateDefaults, ArtifactManifest, ArtifactType
from app.template_architecture.resolver import TemplateValidationError,UnknownArtifactError
from test_performance import native_case
from catalog_roots import FIXTURE_CATALOG, PUBLIC_CATALOG

ROOT = Path(__file__).parents[2]


def capture(tmp_path, root=None, selection=None):
    catalog = TemplateCatalog.discover_native(root or PUBLIC_CATALOG)
    c = TemplateCompositionResolver(catalog).resolve(selection or PageHeaderSelection(template='suite-default'), requested_output='presentation')
    bundle = snapshot_bundle(TemplateMaterializer(cache_dir=tmp_path/'cache').capture(c))
    return c, bundle


def test_direct_neutral_template_captures_only_its_declared_design(tmp_path):
    c, bundle = capture(tmp_path)
    assert c.template.id == 'suite-default'
    assert set(c.template.outputs) == {'presentation', 'document'}
    for path in ['presentation.html', 'presentation.typ', 'template/theme.css', 'theme.typ', 'template/layout.js']:
        assert path in bundle
    assert not any('hs-esslingen' in path for path in bundle)
    p = plan([node('title', 'slide', 'NEUTRAL TITLE', {'slide_type':'title'}, [node('intro', text='INTRO')]),
              node('body-slide', 'slide', 'BODY', children=[node('body', text='BODY CONTENT')])], template_defaults=c.authoring_defaults)
    theme = theme_values({'theme.accent':'#245b78', 'theme.text':'#20252b', 'theme.background':'#fafafa'})
    result = PresentationRenderer(resource_bundle=bundle).render(p, template_source=bundle['presentation.html'],
        template_name='presentation.html', template_id=c.template.id, interactive=True, theme=theme)
    assert 'suite-default' in result.html and 'brand-chrome' not in result.html
    for text in ['NEUTRAL TITLE', 'BODY CONTENT', 'INTRO']:
        assert result.html.count(text) == 1
    assert '--pub-accent:#245b78' in result.html


def test_banner_title_default_works_without_native_title_style_field(tmp_path, monkeypatch):
    from app.contracts import load_contracts
    from app.template_architecture import resolver as composition_resolver

    contract = load_contracts()['authoring-contract.json']
    fields = tuple(field for field in contract['fields'] if field['key'] != 'title_slide_style')
    monkeypatch.setattr(
        composition_resolver, 'load_contracts',
        lambda: {'authoring-contract.json': {**contract, 'fields': fields}},
    )
    selection = PageHeaderSelection(theme='fixture-banner')
    composition, bundle = capture(tmp_path, [PUBLIC_CATALOG, FIXTURE_CATALOG], selection=selection)
    obj = plan([node('title', 'slide', 'BANNER TITLE', {'slide_type': 'title'})],
               template_defaults=composition.authoring_defaults)
    result = PresentationRenderer(resource_bundle=bundle).render(
        obj, template_source=bundle['presentation.html'], template_name='presentation.html',
        template_id=composition.template.id, title_slide_styles=composition.template.title_slide_styles,
        title_slide_style_fallback=composition.title_slide_style_fallback,
    )
    assert 'data-title-style="banner"' in result.html
    assert result.html.count('BANNER TITLE') == 1

    resolver = TemplateCompositionResolver(TemplateCatalog.discover_native([PUBLIC_CATALOG, FIXTURE_CATALOG]))
    document = resolver.resolve(PageHeaderSelection(theme='fixture-document'), requested_output='document')
    assert document.title_slide_style_fallback is None
    assert 'title_slide_style' not in document.authoring_defaults


def test_captured_theme_does_not_follow_source_mutation(tmp_path):
    import shutil
    source=tmp_path/'catalog'
    shutil.copytree(PUBLIC_CATALOG, source)
    _, bundle=capture(tmp_path,source)
    before=bundle['template/theme.css']
    (source/'templates/suite-default/template/theme.css').write_text('body { color: red; }')
    assert bundle['template/theme.css']==before


@pytest.mark.parametrize('root', [PUBLIC_CATALOG, ROOT/'app/builtin_artifacts'])
def test_fresh_fallback_and_explicit_choices(root):
    resolver=TemplateCompositionResolver(TemplateCatalog.discover_native(root))
    assert resolver.resolve(requested_output='presentation').template.id=='suite-default'
    assert resolver.resolve(requested_output='document').template.id=='suite-default'
    with pytest.raises(UnknownArtifactError, match='standard-vscode'):
        resolver.resolve(PageHeaderSelection(template='standard-vscode'))


def test_neutral_default_does_not_change_selection_precedence_or_missing_catalog_errors(tmp_path):
    checkout=TemplateCatalog.discover_native([PUBLIC_CATALOG, FIXTURE_CATALOG])
    catalog=TemplateCatalog.from_manifests(
        [*checkout.manifests.values(), ArtifactManifest('custom',ArtifactType.TEMPLATE)],root=tmp_path,
    )
    resolver=TemplateCompositionResolver(catalog)
    assert resolver.resolve(profile=PageHeaderSelection(template='custom')).template.id=='custom'
    assert resolver.resolve(PageHeaderSelection(template='missing-local'), profile=PageHeaderSelection(template='custom'), request=PageHeaderSelection(template='suite-default')).template.id=='suite-default'
    assert resolver.resolve(PageHeaderSelection(preset='fixture-explainer-preset')).template.id=='suite-default'
    preset = PageHeaderSelection(preset='fixture-explainer-preset')
    bundle = resolver.resolve(profile=PageHeaderSelection(template='custom'), request=preset)
    assert bundle.template.id == 'custom'
    assert [app.id for app in bundle.apps] == ['fixture-explainer']
    saved=TemplateCompositionResolver(catalog,TemplateDefaults(template='custom'))
    assert saved.resolve(requested_output='presentation').template.id=='custom'
    with pytest.raises(UnknownArtifactError,match='missing-theme'):
        resolver.resolve(PageHeaderSelection(template='missing-theme'))
    custom=TemplateCatalog.from_manifests([ArtifactManifest('custom',ArtifactType.TEMPLATE)],root=tmp_path)
    with pytest.raises(UnknownArtifactError,match='suite-default'):
        TemplateCompositionResolver(custom).resolve()


def test_saved_explicit_default_is_not_rewritten(tmp_path):
    from app.config import YamlConfig, default_config
    path=tmp_path/'publisher.yaml'
    original='templates:\n  default-template: standard-vscode\n'
    path.write_text(original)
    config=YamlConfig(path)
    assert config.config['templates']['default-template']=='standard-vscode'
    assert path.read_text()==original
    assert default_config['templates']['default-template']=='suite-default'


def test_suite_default_renders_the_proof_fixture(tmp_path):
    import json
    import subprocess
    import sys
    subprocess.run([sys.executable, 'scripts/verification/proof_templates.py', '--template', 'suite-default', '--output', str(tmp_path/'output'),
                    '--evidence-dir', str(tmp_path/'evidence')], cwd=ROOT, check=True, capture_output=True)
    report = json.loads((tmp_path/'evidence/templates.json').read_text())
    assert {name: record['status'] for name, record in report['templates'].items()} == {
        'suite-default:document': 'passed', 'suite-default:presentation': 'passed'}


def test_inherited_theme_reaches_both_renderers_and_keeps_captured_assets(tmp_path):
    from types import SimpleNamespace
    from app.compiler_process import compile_bounded
    from app.native_processor import NativeProcessor

    theme_dir = tmp_path / 'themes/campus'
    theme_dir.mkdir(parents=True)
    cover = theme_dir / 'cover.svg'
    cover.write_text('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="2"><rect width="10" height="2" fill="red"/></svg>')
    (theme_dir / 'manifest.yaml').write_text("""id: campus
type: theme
extends: default
appearance-interface: suite-appearance-v1
authoring-defaults:
  theme_accent: '#963333'
  theme_font: DejaVu Sans Mono
include-paths: [cover.svg]
resources:
  document-cover: cover.svg
  presentation-cover: cover.svg
""")
    catalog = TemplateCatalog.discover_native([ROOT/'app/builtin_artifacts', tmp_path])
    resolver = TemplateCompositionResolver(catalog)
    materializer = TemplateMaterializer(cache_dir=tmp_path/'cache')
    for target in ('presentation', 'document'):
        composition = resolver.resolve(PageHeaderSelection(theme='campus'), requested_output=target)
        assert [theme.id for theme in composition.themes] == ['default', 'campus']
        assert composition.authoring_defaults['theme_text'] == '#20252b'
        captured = materializer.capture(composition)
        original = cover.read_bytes()
        cover.write_bytes(b'changed after capture')
        assert snapshot_bundle(captured)['themes/campus/cover.svg'] == original
        cover.write_bytes(original)
        target_plan = plan([node('title', 'slide', 'CAMPUS COVER', {'slide_type':'title'})],
                           target=target, template_defaults=composition.authoring_defaults)
        prepared = SimpleNamespace(plan=target_plan, logos=(), resolver=SimpleNamespace(theme=lambda families=None: theme_values({
            'theme.accent': composition.authoring_defaults['theme_accent'],
            'theme.font': composition.authoring_defaults['theme_font'],
        }, (), families)))
        from datetime import datetime, timezone
        from app.authoring.styling import ExportClock
        clock = ExportClock.start()
        metadata = clock.metadata(target_plan.publication.root, {})
        generated, entry, _ = NativeProcessor._payload(
            None, prepared, composition, captured, None, {}, clock, metadata,
            '17c07884-b8f3-4e9a-9792-c9609353b280',
        )
        if target == 'presentation':
            assert b'themes/campus/cover.svg' in generated[entry]
            assert b'#963333' in generated[entry]
        else:
            assert b'themes/campus/cover.svg' in generated['main.typ']
            directory = tmp_path/'document'
            directory.mkdir()
            for name, data in {**snapshot_bundle(captured), **generated}.items():
                path = directory / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            pdf = compile_bounded(directory/'main.typ', root=directory, timestamp=datetime.now(timezone.utc))
            assert pdf.startswith(b'%PDF-')


def test_theme_selection_priority_and_invalid_inheritance(tmp_path):
    from app.template_architecture.resolver import TemplateValidationError

    def theme(identifier, parent=None):
        source = tmp_path/'themes'/identifier
        source.mkdir(parents=True, exist_ok=True)
        text = f'id: {identifier}\ntype: theme\nappearance-interface: suite-appearance-v1\n'
        if parent is not None:
            text += f'extends: {parent}\n'
        (source/'manifest.yaml').write_text(text)

    theme('second-base')
    theme('child', 'second-base')
    theme('orphan', 'missing-parent')
    theme('cycle-one', 'cycle-two')
    theme('cycle-two', 'cycle-one')
    catalog = TemplateCatalog.discover_native([ROOT/'app/builtin_artifacts', tmp_path])
    resolver = TemplateCompositionResolver(catalog)
    selected = resolver.resolve(profile=PageHeaderSelection(theme='child'))
    assert [artifact.id for artifact in selected.themes] == ['second-base', 'child']
    selected = resolver.resolve(
        PageHeaderSelection(theme='child'), profile=PageHeaderSelection(theme='default'),
        request=PageHeaderSelection(theme='second-base'),
    )
    assert [artifact.id for artifact in selected.themes] == ['second-base']
    with pytest.raises(UnknownArtifactError, match='missing-parent'):
        resolver.resolve(PageHeaderSelection(theme='orphan'))
    with pytest.raises(TemplateValidationError, match='cycle-one -> cycle-two -> cycle-one'):
        resolver.resolve(PageHeaderSelection(theme='cycle-one'))


def test_builtin_template_copy_is_discoverable_without_modifying_settings(tmp_path):
    from concurrent.futures import ThreadPoolExecutor
    from app.config import YamlConfig, resolve_template_roots
    from app.template_architecture.copy_template import copy_template
    from app.template_architecture.template_copy_filesystem import publish_template, read_builtin_template

    settings_path = tmp_path/'config.yaml'
    settings_path.write_text('templates: {}\n')
    config = YamlConfig(settings_path)
    root = tmp_path/'catalog'

    def attempt():
        try:
            return copy_template('suite-default', 'my-template', root, occupied_ids=(),
                                 read_template=read_builtin_template, publish_template=publish_template)
        except (ValueError, FileExistsError):
            return None

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = [result for result in executor.map(lambda _: attempt(), range(2)) if result]
    assert len(results) == 1
    assert (results[0]/'presentation.html').is_file()
    assert (results[0]/'presentation.typ').is_file()
    assert config.config['templates']['root-directories'] == []
    assert settings_path.read_text() == 'templates: {}\n'

    mixed = resolve_template_roots({'templates': {'root-directories': [root]}})
    for target in ('presentation', 'document'):
        composition = TemplateCompositionResolver(TemplateCatalog.discover_native(mixed)).resolve(
            PageHeaderSelection(template='my-template'), requested_output=target,
        )
        assert composition.template.id == 'my-template'
        assert composition.themes[0].id == 'default'


def test_copy_failure_leaves_no_artifact_and_can_retry(tmp_path, monkeypatch):
    from app.template_architecture.template_copy_filesystem import publish_template, read_builtin_template

    manifest, files = read_builtin_template('suite-default')
    manifest['id'] = 'retry'
    original_rename = Path.rename

    def fail_manifest(path, target):
        if path.name == 'manifest.yaml' and Path(target).parent.name == 'retry':
            raise OSError('simulated failure before publication')
        return original_rename(path, target)

    with monkeypatch.context() as patch:
        patch.setattr(Path, 'rename', fail_manifest)
        with pytest.raises(OSError, match='simulated failure'):
            publish_template(tmp_path, 'retry', manifest, files)
    assert not (tmp_path/'templates/retry').exists()
    destination = publish_template(tmp_path, 'retry', manifest, files)
    assert (destination/'manifest.yaml').is_file()


def test_omitted_design_can_be_restored_from_a_local_mixed_catalog(tmp_path):
    from shutil import copytree
    from app.config import YamlConfig

    settings_path = tmp_path/'settings.yaml'
    settings = 'templates:\n  default-template: standard-vscode\n'
    settings_path.write_text(settings)
    config = YamlConfig(settings_path)
    fallback = TemplateDefaults(template=config.config['templates']['default-template'])
    packaged = TemplateCatalog.discover_native(config.get_template_root_directories())
    for target in ('presentation', 'document'):
        with pytest.raises(UnknownArtifactError, match='standard-vscode'):
            TemplateCompositionResolver(packaged, fallback).resolve(requested_output=target)

    local = tmp_path/'local'
    copied = local/'templates/standard-vscode'
    copytree(ROOT.parent.parent/'template-modules/templates/suite-default', copied)
    manifest = copied/'manifest.yaml'
    manifest.write_text(manifest.read_text().replace('id: suite-default', 'id: standard-vscode', 1))
    config.config['templates'].update({'root-directories': [str(local)]})
    catalog = TemplateCatalog.discover_native(config.get_template_root_directories())
    for target in ('presentation', 'document'):
        composition = TemplateCompositionResolver(catalog, fallback).resolve(requested_output=target)
        captured = TemplateMaterializer(cache_dir=tmp_path/'cache').capture(composition)
        assert composition.template.id == 'standard-vscode'
        assert composition.template.entrypoints[target] in snapshot_bundle(captured)
    assert settings_path.read_text() == settings


def test_public_checkout_root_resolves_without_local_artifacts(monkeypatch):
    from app.config import resolve_template_roots

    suite = ROOT.parent.parent.resolve()
    monkeypatch.chdir(suite)
    config = {'templates': {'root-directories': ['template-modules'], 'only-custom-directories': True}}
    roots = resolve_template_roots(config, absolute=True)
    assert roots == [suite/'template-modules']
    public = TemplateCatalog.discover_native(roots)
    installed = TemplateCatalog.discover_native(ROOT/'app/builtin_artifacts')
    assert set(public.manifests) == set(installed.manifests)
    resolver = TemplateCompositionResolver(public)
    for target in ('presentation', 'document'):
        composition = resolver.resolve(requested_output=target)
        assert composition.template.id == 'suite-default'
        assert composition.themes[-1].id == 'default'

    for shared_root in (suite/'template-modules', ROOT/'app/builtin_artifacts'):
        combined = TemplateCatalog.discover_native([FIXTURE_CATALOG, shared_root])
        assert combined.require_exact('fixture-banner', ArtifactType.THEME)
        assert combined.require_exact('suite-default', ArtifactType.TEMPLATE)


def test_a_missing_template_is_named_instead_of_an_internal_problem(native_case, tmp_path):
    """A custom folder without templates and without the built-in catalog, as in the reported case."""
    from app.authoring.diagnostic_text import describe
    from app.authoring.diagnostics import PreflightError
    from app.native_processor import NativeProcessor
    theme = tmp_path / 'custom' / 'themes' / 'campus'
    theme.mkdir(parents=True)
    (theme / 'manifest.yaml').write_text(
        'id: campus\ntype: theme\nname: Campus\nextends: default\n'
        'appearance-interface: suite-appearance-v1\noutputs: [presentation]\n')
    processor = NativeProcessor(native_case.repo, tmp_path / 'artifacts', template_roots=[tmp_path / 'custom'])
    for run in (processor.plan, processor.export):
        with pytest.raises(PreflightError) as caught:
            run(native_case.identity)
        errors = caught.value.report.errors
        assert {(e.code, e.target) for e in errors} == {('ARTIFACT_UNKNOWN', 'presentation'), ('ARTIFACT_UNKNOWN', 'document')}
        view = describe(errors[0])
        assert view.summary == 'The template "suite-default" was not found.'
        assert 'Settings › Templates' in view.action and 'turn off "Use only custom directories"' in view.action


@pytest.mark.parametrize(('error', 'code'), [
    (TemplateValidationError('THEME_INCOMPATIBLE: campus / suite-default'), 'THEME_INCOMPATIBLE'),
    (TemplateValidationError('COMPOSITION_DEPENDENCY_MISSING: a -> b'), 'COMPOSITION_DEPENDENCY_MISSING'),
    (TemplateValidationError('A manifest is broken'), 'TARGET_INPUT_INVALID'),
    (OSError('THEME_INCOMPATIBLE: not a composition error'), 'TARGET_INPUT_INVALID'),
])
def test_a_composition_error_keeps_its_code(error, code):
    from app.native_processor import _error_code
    assert _error_code(error) == code
