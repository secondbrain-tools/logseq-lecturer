"""Theme tokens: a Template declares them, a Theme sets them (change declare-theme-tokens)."""
import json
import re
from pathlib import Path

import pytest

from app.authoring.styling import theme_values
from app.logseq.native import NativeDataError
from app.template_architecture import PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.resolver import TemplateValidationError

ROOT = Path(__file__).parents[2]
SUITE = ROOT.parents[1] / 'template-modules/templates/suite-default'

TEMPLATE = """id: token-template
type: template
appearance-interface: token-appearance-v1
default-theme: token-base
outputs: [presentation, document]
entrypoints:
  presentation: presentation.html
  document: presentation.typ
include-paths: [presentation.html, presentation.typ]
theme-tokens:
{declarations}
"""

DECLARATIONS = """  slide-text-size:
    type: length
    outputs: [presentation]
    default: 36px
    description: Size of body text.
  accent-secondary:
    type: color
    outputs: [presentation]
  rule-colour:
    type: color
    outputs: [document]
"""


def write_template(root, declarations=DECLARATIONS):
    source = root / 'templates/token-template'
    source.mkdir(parents=True, exist_ok=True)
    (source / 'manifest.yaml').write_text(TEMPLATE.format(declarations=declarations))
    (source / 'presentation.html').write_text('<html></html>')
    (source / 'presentation.typ').write_text('//<<content_placeholder_start>>\n//<<content_placeholder_end>>\n')


def write_theme(root, identifier, *, extends=None, tokens=None, interface='token-appearance-v1', extra=''):
    source = root / 'themes' / identifier
    source.mkdir(parents=True, exist_ok=True)
    text = f'id: {identifier}\ntype: theme\nappearance-interface: {interface}\n'
    if extends:
        text += f'extends: {extends}\n'
    if tokens is not None:
        text += 'tokens:\n' + ''.join(f'  {name}: {json.dumps(value)}\n' for name, value in tokens.items())
    (source / 'manifest.yaml').write_text(text + extra)


def resolver(root):
    return TemplateCompositionResolver(TemplateCatalog.discover_native([ROOT / 'app/builtin_artifacts', root]))


def resolve(root, theme, output='presentation'):
    return resolver(root).resolve(PageHeaderSelection(template='token-template', theme=theme), requested_output=output)


def values(composition):
    return {token.name: token.value for token in composition.theme_tokens}


@pytest.fixture
def catalog(tmp_path):
    write_template(tmp_path)
    write_theme(tmp_path, 'token-base')
    write_theme(tmp_path, 'campus', tokens={'slide-text-size': '34px'})
    write_theme(tmp_path, 'campus-seminar', extends='campus')
    write_theme(tmp_path, 'campus-lecture-hall', extends='campus', tokens={'slide-text-size': '40px'})
    return tmp_path


def test_inherit_a_token_and_replace_it_in_a_derived_theme(catalog):
    assert values(resolve(catalog, 'campus-seminar'))['slide-text-size'] == '34px'
    assert values(resolve(catalog, 'campus-lecture-hall'))['slide-text-size'] == '40px'
    assert values(resolve(catalog, 'token-base'))['slide-text-size'] == '36px'
    # A token without a default and without a value stays unset.
    assert values(resolve(catalog, 'token-base'))['accent-secondary'] is None


def test_a_token_reaches_only_the_output_it_is_declared_for(catalog):
    assert set(values(resolve(catalog, 'campus'))) == {'slide-text-size', 'accent-secondary'}
    assert set(values(resolve(catalog, 'campus', 'document'))) == {'rule-colour'}


@pytest.mark.parametrize('output', ['presentation', 'document'])
def test_report_a_misspelled_token_and_ignore_it(catalog, output):
    write_theme(catalog, 'typo', tokens={'slide-text-sise': '34px', 'accent-secondary': '#c8102e'})
    composition = resolve(catalog, 'typo', output)
    assert composition.diagnostics == ('THEME_TOKEN_UNKNOWN: typo / slide-text-sise / token-template',)
    assert 'slide-text-sise' not in values(composition)
    if output == 'presentation':
        assert values(composition) == {'slide-text-size': '36px', 'accent-secondary': '#c8102e'}


def test_report_a_token_of_a_base_theme_under_the_base_theme(catalog):
    write_theme(catalog, 'typo', tokens={'slide-text-sise': '34px'})
    write_theme(catalog, 'typo-child', extends='typo', tokens={'slide-text-size': '40px'})
    composition = resolve(catalog, 'typo-child')
    assert composition.diagnostics == ('THEME_TOKEN_UNKNOWN: typo / slide-text-sise / token-template',)
    assert values(composition)['slide-text-size'] == '40px'


def test_reject_a_value_of_the_wrong_type(catalog):
    write_theme(catalog, 'wrong', tokens={'accent-secondary': '34px'})
    with pytest.raises(TemplateValidationError) as caught:
        resolve(catalog, 'wrong')
    assert caught.value.code == 'THEME_TOKEN_INVALID'
    assert str(caught.value) == 'THEME_TOKEN_INVALID: wrong / accent-secondary'
    write_theme(catalog, 'wrong-length', tokens={'slide-text-size': 'large'})
    with pytest.raises(TemplateValidationError, match='THEME_TOKEN_INVALID: wrong-length / slide-text-size'):
        resolve(catalog, 'wrong-length')


def test_export_the_other_output_of_a_shared_theme(catalog):
    write_theme(catalog, 'shared', tokens={'slide-text-size': '40px', 'rule-colour': '#c8102e'})
    assert values(resolve(catalog, 'shared', 'document')) == {'rule-colour': '#c8102e'}
    assert values(resolve(catalog, 'shared', 'presentation'))['slide-text-size'] == '40px'


@pytest.mark.parametrize('declaration', [
    '  Bad-Name:\n    type: color\n',
    '  font-size:\n    type: number\n',
    '  font-size:\n    type: length\n    outputs: [handout]\n',
    '  font-size:\n    type: length\n    default: large\n',
    '  font-size: 12px\n',
])
def test_reject_an_invalid_declaration(tmp_path, declaration):
    write_template(tmp_path, declaration)
    write_theme(tmp_path, 'token-base')
    with pytest.raises(TemplateValidationError) as caught:
        resolve(tmp_path, 'token-base')
    assert caught.value.code == 'TEMPLATE_TOKEN_DECLARATION_INVALID'
    assert str(caught.value).startswith('TEMPLATE_TOKEN_DECLARATION_INVALID: token-template / ')


def test_a_theme_without_tokens_and_a_template_without_declarations_resolve_as_before():
    composition = TemplateCompositionResolver(TemplateCatalog.discover_native([ROOT / 'app/builtin_artifacts'])).resolve(
        PageHeaderSelection(template='suite-default'), requested_output='presentation')
    assert isinstance(composition.theme_tokens, tuple)


# Design profile values and delivery


def test_replace_a_token_for_one_design_profile(catalog):
    tokens = resolve(catalog, 'campus').theme_tokens
    replaced = theme_values({'theme.extensions': {'slide-text-size': '30px'}}, tokens)
    assert replaced.tokens['slide-text-size'].css == '30px'
    assert replaced.tokens['slide-text-size'].typst == '22.5pt'
    unchanged = theme_values({}, tokens)
    assert unchanged.tokens['slide-text-size'].css == '34px'
    assert 'accent-secondary' not in unchanged.tokens


def test_a_wrong_value_in_theme_extensions_names_the_field_and_the_token(catalog):
    tokens = resolve(catalog, 'campus').theme_tokens
    with pytest.raises(NativeDataError) as caught:
        theme_values({'theme.extensions': {'accent-secondary': 12}}, tokens)
    assert caught.value.code == 'THEME_TOKEN_INVALID'
    assert caught.value.field == 'theme_extensions'
    assert caught.value.params == {'token': 'accent-secondary', 'field': 'Theme extensions',
                                   'source': 'the field "Theme extensions"'}


def test_keep_other_extension_data(catalog):
    tokens = resolve(catalog, 'campus').theme_tokens
    theme = theme_values({'theme.extensions': {'brand-code': 'HE'}}, tokens)
    assert theme.extensions['brand-code'] == 'HE'
    assert 'brand-code' not in theme.tokens


def test_the_presentation_receives_tokens_as_custom_properties_and_theme_data(catalog):
    from html_fixture import node, plan
    from app.renderer.presentation import PresentationRenderer

    tokens = resolve(catalog, 'campus-lecture-hall').theme_tokens
    theme = theme_values({'theme.accent': '#245b78', 'theme.extensions': {'brand-code': 'HE'}}, tokens)
    result = PresentationRenderer().render(plan([node('s', 'slide', 'S', children=[node('b', text='B')])]), theme=theme)
    assert '--pub-token-slide-text-size:40px' in result.html
    assert '--pub-token-accent-secondary' not in result.html
    data = json.loads(result.resources['resources/theme.json'])
    assert data['tokens'] == {'slide-text-size': '40px'}
    assert data['extensions'] == {'brand-code': 'HE'}


def test_use_a_token_in_a_document_theme_module(tmp_path):
    from datetime import datetime, timezone
    from types import SimpleNamespace
    from html_fixture import node, plan
    from app.authoring.styling import ExportClock
    from app.compiler_process import compile_bounded
    from app.native_processor import NativeProcessor
    from app.renderer.resource_bundle import snapshot_bundle
    from app.template_architecture.materializer import TemplateMaterializer

    write_template(tmp_path)
    write_theme(tmp_path, 'token-base')
    write_theme(tmp_path, 'ruled', tokens={'rule-colour': '#c8102e'}, extra=(
        'include-paths: [rule.typ]\nresources:\n  document-module: rule.typ\n'))
    (tmp_path / 'themes/ruled/rule.typ').write_text(
        '#let theme-decoration(theme) = line(length: 100%, stroke: 2pt + theme.tokens.at("rule-colour"))\n')
    composition = resolve(tmp_path, 'ruled', 'document')
    captured = TemplateMaterializer(cache_dir=tmp_path / 'cache').capture(composition)
    target_plan = plan([node('s', 'slide', 'RULED', children=[node('b', text='B')])], target='document')
    prepared = SimpleNamespace(plan=target_plan, logos=(), resolver=SimpleNamespace(
        theme=lambda families=None: theme_values({}, composition.theme_tokens, families)))
    clock = ExportClock.start()
    metadata = clock.metadata(target_plan.publication.root, {})
    generated, _, _ = NativeProcessor._payload(None, prepared, composition, captured, None, {}, clock, metadata,
                                               '17c07884-b8f3-4e9a-9792-c9609353b280')
    source = generated['main.typ'].decode()
    assert re.search(r'tokens:\("rule-colour":rgb\("#c8102e"\),?\)', source)
    directory = tmp_path / 'document'
    for name, data in {**snapshot_bundle(captured), **generated}.items():
        path = directory / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    pdf = compile_bounded(directory / 'main.typ', root=directory, timestamp=datetime.now(timezone.utc))
    assert pdf.startswith(b'%PDF-')
    assert json.loads(generated['resources/theme.json'])['tokens'] == {'rule-colour': '#c8102e'}


def test_suite_default_stylesheet_fallbacks_equal_the_declared_defaults():
    composition = TemplateCompositionResolver(TemplateCatalog.discover_native(ROOT.parents[1] / 'template-modules')).resolve(
        PageHeaderSelection(template='suite-default'), requested_output='presentation')
    declared = {token.name: token for token in composition.theme_tokens}
    theme_css = (SUITE / 'template/theme.css').read_text()
    layout_css = (SUITE / 'template/layout.css').read_text()
    assert f'var(--pub-token-slide-text-size, {declared["slide-text-size"].value})' in theme_css
    assert f'var(--pub-token-slide-inset, {declared["slide-inset"].value})' in layout_css
    # The bundled Theme sets the second accent; the others keep the Template default.
    assert declared['accent-secondary'].value == '#b5541c'
    assert (declared['slide-text-size'].value, declared['slide-inset'].value) == ('36px', '56px')


def test_the_manifest_example_of_the_user_guide_resolves(tmp_path):
    """user-doc/themes.md, "Select an independent theme": the example Theme works as printed."""
    page = (ROOT.parents[1] / 'user-doc/themes.md').read_text()
    example = page.split('save this as `themes/campus/manifest.yaml`', 1)[1].split('```yaml\n', 1)[1].split('```', 1)[0]
    source = tmp_path / 'themes/campus'
    source.mkdir(parents=True)
    (source / 'manifest.yaml').write_text(example)
    (source / 'cover.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>')
    catalog = TemplateCatalog.discover_native([ROOT.parents[1] / 'template-modules', tmp_path])
    composition = TemplateCompositionResolver(catalog).resolve(PageHeaderSelection(theme='campus'), requested_output='presentation')
    assert {name: value for name, value in values(composition).items() if value is not None} == {
        'slide-text-size': '34px', 'slide-inset': '56px', 'accent-secondary': '#c8102e', 'logo-corner-height': '40px'}
