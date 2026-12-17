"""The variant of a Slide (change add-inverse-slide-variant)."""
import re

import pytest

from html_fixture import node, plan
from app.authoring.diagnostic_text import describe
from app.authoring.diagnostics import Diagnostic
from app.authoring.generated import prepare_generated
from app.authoring.models import ContentNode, FieldValue
from app.authoring.styling import is_dark, theme_values, variant_colors
from app.renderer.typst_renderer import DocumentRenderer
from app.renderer.presentation import PresentationRenderer
from app.template_architecture import TemplateCatalog

BOTH = ('standard', 'inverse')


# --- The rules ------------------------------------------------------------------------------------

@pytest.mark.parametrize('background, text, dark', [
    ('#ffffff', '#20252b', False), ('#20252b', '#ffffff', True), ('#fff', '#000', False), ('navy', 'white', True),
    ('#777777', '#777777', False), ('#ffd200', '#00305e', False)])
def test_a_slide_is_dark_when_its_text_is_lighter(background, text, dark):
    assert is_dark(background, text) is dark


def theme(**values):
    return theme_values({'theme.' + key: value for key, value in values.items()})


def test_the_inverse_colours_are_the_standard_ones_the_other_way_round():
    colours = theme(background='#fdf6e3', text='#002b36')
    assert variant_colors(colours, 'standard') == ('#fdf6e3', '#002b36')
    assert variant_colors(colours, 'inverse') == ('#002b36', '#fdf6e3')


def test_a_token_replaces_one_inverse_colour():
    from app.authoring.styling import ResolvedToken
    token = ResolvedToken(name='inverse-background', type='color', value='#00305e')
    colours = theme_values({'theme.background': '#ffffff', 'theme.text': '#20252b'}, (token,))
    assert variant_colors(colours, 'inverse') == ('#00305e', '#ffffff')


def test_a_template_lists_its_variants(tmp_path):
    def discover(line):
        folder = tmp_path / str(len(list(tmp_path.iterdir()))) / 'templates/mine'
        folder.mkdir(parents=True)
        (folder / 'manifest.yaml').write_text(
            f'id: mine\ntype: template\noutputs: [presentation]\nentrypoints: {{presentation: p.html}}\n{line}')
        (folder / 'p.html').write_text('{{ body }}')
        return TemplateCatalog.discover_native([folder.parents[1]]).get('mine').slide_variants

    assert discover('slide-variants: [standard, inverse]\n') == BOTH
    assert discover('') == ('standard',)
    with pytest.raises(ValueError, match='TEMPLATE_SLIDE_VARIANT_INVALID: mine / invers'):
        discover('slide-variants: [standard, invers]\n')


# --- The Slides of a Presentation -------------------------------------------------------------------

def render(children, root=None, *, variants=BOTH, profile=None, defaults=None, colours=None):
    if profile is not None:
        profile = ContentNode(node('profile').source_uuid, 'design-profile', 'Lectures',
                              {key: FieldValue('value', value) for key, value in profile.items()})
    planned = prepare_generated(plan(children, root_fields=root, profile=profile, template_defaults=defaults))
    return PresentationRenderer().render(planned, slide_variants=variants, template_id='mine',
                                         theme=colours or theme(background='#ffffff', text='#20252b'))


def variants(result):
    return re.findall(r'<section [^>]*data-slide-variant="(\w+)" data-slide-scheme="(\w+)"', result.html)


def names(result):
    return [name for name, _scheme in variants(result)]


def notices(result):
    return [item for item in result.diagnostics if item['code'] == 'SLIDE_VARIANT_UNSUPPORTED']


def chapters(*fields):
    return [node(f'chapter-{i}', 'chapter', f'Part {i}', values, children=[node(f'slide-{i}', 'slide', f'Slide {i}')])
            for i, values in enumerate(fields)]


def test_a_graph_without_the_field_shows_standard_slides():
    assert variants(render([node('one', 'slide'), node('two', 'slide')])) == [('standard', 'light')] * 2


def test_one_slide_is_inverse_and_dark():
    result = render([node('one', 'slide'), node('why', 'slide', fields={'slide_variant': 'inverse'})])
    assert variants(result) == [('standard', 'light'), ('inverse', 'dark')]
    assert not notices(result)


def test_an_inverse_slide_of_a_dark_deck_is_light():
    result = render([node('one', 'slide'), node('why', 'slide', fields={'slide_variant': 'inverse'})],
                    colours=theme(background='#101418', text='#f2f4f6'))
    assert variants(result) == [('standard', 'dark'), ('inverse', 'light')]


def test_use_a_template_without_variants():
    result = render([node('one', 'slide'), node('why', 'slide', 'Why sampling matters', {'slide_variant': 'inverse'})],
                    variants=('standard',))
    assert variants(result) == [('standard', 'light')] * 2
    notice, = notices(result)
    assert notice['nodeUuid'] == node('why', 'slide').source_uuid
    assert notice['params'] == {'variant': 'inverse', 'template': 'mine'}
    text = describe(Diagnostic(notice['code'], 'graph', 'publication', target='presentation', params=notice['params']))
    assert 'inverse' in str(text) and 'mine' in str(text)


def test_an_unsupported_default_is_reported_once_for_the_publication():
    result = render([node('one', 'slide'), node('two', 'slide')], {'slide_variant': 'inverse'}, variants=('standard',))
    assert names(result) == ['standard'] * 2
    notice, = notices(result)
    assert notice['nodeUuid'] == node('publication').source_uuid


def test_make_a_whole_deck_inverse_with_one_light_slide():
    result = render([node('contents', 'contents', fields={'presentation_contents_mode': 'roadmap'}),
                     *chapters({}, {}), node('light', 'chapter', 'Light', children=[
                         node('plain', 'slide', fields={'slide_variant': 'standard'})])],
                    profile={'slide_variant': 'inverse'})
    assert names(result) == ['inverse', 'inverse', 'inverse', 'standard']


def test_the_publication_wins_over_its_design_profile_and_the_template_comes_last():
    slides = [node('one', 'slide')]
    assert names(render(slides, {'slide_variant': 'standard'}, profile={'slide_variant': 'inverse'})) == ['standard']
    assert names(render(slides, defaults={'slide_variant': 'inverse'})) == ['inverse']


START = {'chapter_start_mode': 'roadmap'}


def test_open_every_chapter_on_a_dark_slide():
    result = render(chapters({}, {}, {}), {**START, 'chapter_start_variant': 'inverse'})
    assert names(result) == ['inverse', 'standard'] * 3


def test_keep_one_chapter_opener_light():
    result = render(chapters({}, {'chapter_start_variant': 'standard'}, {}), {**START, 'chapter_start_variant': 'inverse'})
    assert names(result) == ['inverse', 'standard', 'standard', 'standard', 'inverse', 'standard']


def test_follow_the_default_of_the_deck_at_a_chapter_start():
    assert names(render(chapters({}, {}), {**START, 'slide_variant': 'inverse'})) == ['inverse'] * 4


def test_the_chapter_start_variant_can_come_from_the_design_profile():
    result = render(chapters({}), START, profile={'chapter_start_variant': 'inverse'})
    assert names(result) == ['inverse', 'standard']


def test_a_template_shell_receives_the_variant():
    source = (b'{% extends "lecturer/base.html" %}{% block decoration %}'
              b'<i>{{ slide.variant }}/{{ slide.scheme }}</i>{% endblock %}')
    planned = prepare_generated(plan([node('why', 'slide', fields={'slide_variant': 'inverse'})]))
    result = PresentationRenderer().render(planned, slide_variants=BOTH, template_source=source, template_id='mine',
                                           theme=theme(background='#ffffff', text='#20252b'))
    assert '<i>inverse/dark</i>' in result.html


def test_print_the_handout():
    def typst(fields):
        planned = prepare_generated(plan([node('why', 'slide', fields=fields, children=[node('text')])], target='document'))
        return DocumentRenderer().render(planned).source
    assert typst({'slide_variant': 'inverse'}) == typst({})


def test_the_colours_of_the_user_guide_are_those_of_the_browser_check():
    """user-doc/themes.md: the example of a Theme with its own inverse colours."""
    import sys
    from pathlib import Path
    import yaml
    app = Path(__file__).resolve().parents[2]
    sys.path.insert(0, str(app / 'scripts'))
    from slide_variant_fixture import THEMES
    page = (app.parents[1] / 'user-doc/themes.md').read_text()
    [example] = [block for block in re.findall(r'```yaml\n(.*?)```', page, flags=re.S) if 'inverse-background' in block]
    assert yaml.safe_load(example)['tokens'] == yaml.safe_load(THEMES['campus'])['tokens']
