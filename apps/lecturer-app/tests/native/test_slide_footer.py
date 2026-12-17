"""The footer texts of a Slide (change fill-slide-footer-from-publication)."""
from app.authoring.footer import PLACEHOLDERS, footer_text

VALUES = {'title': 'Signals and Systems', 'subtitle': 'Winter term', 'author': 'Dr. Ada Brandt', 'date': '14.12.2026',
          'chapter': '2 Fourier series', 'slide': '3', 'slides': '24'}


# --- The placeholder rule -----------------------------------------------------------------------

def test_the_seven_placeholders():
    assert PLACEHOLDERS == ('title', 'subtitle', 'author', 'date', 'chapter', 'slide', 'slides')


def test_replace_every_placeholder():
    assert footer_text('{slide} / {slides}', VALUES) == ('3 / 24', ())
    assert footer_text('{author}, {chapter}', VALUES) == ('Dr. Ada Brandt, 2 Fourier series', ())
    assert footer_text('{title} ({subtitle}), {date}', VALUES) == ('Signals and Systems (Winter term), 14.12.2026', ())


def test_keep_plain_text():
    assert footer_text('Institute of Signal Processing', VALUES) == ('Institute of Signal Processing', ())


def test_none_leaves_the_place_empty():
    assert footer_text('{none}', VALUES) == ('', ())
    # {none} counts only as the whole text.
    assert footer_text('Page {none}', VALUES) == ('Page {none}', ('none',))


def test_an_unknown_name_stays_as_typed():
    assert footer_text('{autor} and {autor}, {slide}', VALUES) == ('{autor} and {autor}, 3', ('autor',))


def test_other_braces_stay_as_typed_without_a_notice():
    assert footer_text('{Author} {} {{slide}} {chapter 2} {x1}', VALUES) == ('{Author} {} {{slide}} {chapter 2} {x1}', ())


def test_an_empty_value_leaves_its_place_empty():
    assert footer_text('{chapter}', {**VALUES, 'chapter': ''}) == ('', ())


# --- The footer of a Slide, rendered (requirement "Fill the footer of a Slide from the Publication") --

import re
from datetime import datetime, timezone

from html_fixture import node, plan
from app.authoring.models import ContentNode, FieldValue
from app.authoring.styling import ExportClock
from app.renderer.presentation import PresentationRenderer

CLOCK = ExportClock(datetime(2026, 12, 14, 9, tzinfo=timezone.utc), 'UTC')
AUTHOR = {'author': 'Dr. Ada Brandt', 'date_mode': 'fixed', 'publication_date': '2026-12-14', 'numbering': 'decimal'}
TEMPLATE = {'footer_right': '{slide} / {slides}'}
FOOTER = re.compile(r'<footer class="pub-slide-footer"><span class="pub-footer-left">(.*?)</span>'
                    r'<span class="pub-footer-center">(.*?)</span><span class="pub-footer-right">(.*?)</span></footer>')


def render(deck, root=None, *, template=None, profile=None, source=None):
    """Render with a Template that draws no footer of its own: the app's footer shows the texts."""
    planned = plan(deck, root_fields={**AUTHOR, **(root or {})}, template_defaults=template,
                   title='Signals and Systems', profile=profile)
    from app.authoring.figures import register_figures
    from app.authoring.generated import prepare_generated
    return PresentationRenderer().render(prepare_generated(register_figures(planned)), clock=CLOCK, template_source=source)


def footers(result):
    """The app footer of every Slide in order; None for a Slide without one."""
    sections = re.findall(r'<section .*?</section>', result.html, flags=re.S)
    return [(lambda m: m.groups() if m else None)(FOOTER.search(section)) for section in sections]


def chapters_deck():
    return [node('opening', 'slide', 'Opening'),
            node('signals', 'chapter', 'Signals', children=[node('s1', 'slide', 'Sampling')]),
            node('fourier', 'chapter', 'Fourier series', children=[node('f1', 'slide', 'Coefficients')])]


def test_show_the_author_and_the_chapter():
    result = render(chapters_deck(), {'footer_left': '{author}', 'footer_center': '{chapter}'}, template=TEMPLATE)
    assert footers(result)[2] == ('Dr. Ada Brandt', '2 Fourier series', '3 / 3')
    assert result.diagnostics == ()


def test_set_one_footer_for_all_lectures():
    profile = ContentNode('00000000-0000-0000-0000-00000000000d', 'design-profile', 'Institute',
                          fields={'footer_left': FieldValue('value', 'Institute of Signal Processing')})
    defaults = {'footer_center': '{title}', **TEMPLATE}
    first = render(chapters_deck(), template=defaults, profile=profile)
    second = render(chapters_deck(), {'footer_left': '{author}'}, template=defaults, profile=profile)
    assert footers(first)[0] == ('Institute of Signal Processing', 'Signals and Systems', '1 / 3')
    assert footers(second)[0] == ('Dr. Ada Brandt', 'Signals and Systems', '1 / 3')


def test_leave_out_one_text():
    result = render(chapters_deck(), {'footer_center': '{none}'}, template=TEMPLATE)
    assert footers(result)[1] == ('Dr. Ada Brandt', '', '2 / 3')


def test_misspell_a_placeholder():
    result = render(chapters_deck(), {'footer_left': '{autor}'})
    assert [f[0] for f in footers(result)] == ['{autor}'] * 3
    [notice] = result.diagnostics
    assert notice['code'] == 'FOOTER_PLACEHOLDER_UNKNOWN' and notice['field'] == 'footer_left'
    assert notice['params']['name'] == '{autor}'
    from app.authoring.diagnostic_text import describe
    from app.authoring.diagnostics import Diagnostic
    view = describe(Diagnostic(notice['code'], 'g', 'p', None, notice['field'], 'presentation', 'warning', params=notice['params']))
    assert 'left footer text' in view.summary and '{autor}' in view.summary
    assert all('{' + name + '}' in view.explanation for name in PLACEHOLDERS)


def test_a_slide_before_the_first_chapter():
    result = render(chapters_deck(), {'footer_center': '{chapter}'}, template=TEMPLATE)
    assert footers(result)[0][1] == ''


def test_count_generated_slides():
    deck = [node('title', 'slide', 'Signals and Systems', {'slide_type': 'title'}), node('toc', 'contents', 'Contents'),
            node('part', 'chapter', 'Signals', children=[node(f's{i}', 'slide', f'Slide {i}') for i in range(22)])]
    result = render(deck, template=TEMPLATE)
    sections = re.findall(r'<section [^>]*>', result.html)
    assert len(sections) == 24 and 'pub-generated-slide' in sections[1]
    assert footers(result)[2][2] == '3 / 24'
    assert 'data-footer-right="3 / 24"' in sections[2]


def test_keep_the_footer_of_a_template_without_defaults():
    # Also a snapshot whose schema lacks the three fields: the Lecturer defaults apply.
    deck = [node(f's{i}', 'slide', f'Slide {i}') for i in range(1, 7)]
    result = render(deck)
    assert footers(result)[4] == ('Dr. Ada Brandt', '2026-12-14', '5')


def test_hide_the_footer_of_one_slide():
    deck = [node('a', 'slide', 'A', {'hide_footer': True}), node('b', 'slide', 'B')]
    result = render(deck, {'footer_left': 'L', 'footer_center': 'C', 'footer_right': 'R'})
    assert footers(result) == [None, ('L', 'C', 'R')]
    sections = re.findall(r'<section [^>]*>', result.html)
    assert 'data-hide-footer="true"' in sections[0] and 'data-footer-left="L"' in sections[1]


def test_an_empty_footer_is_hidden():
    deck = [node('a', 'slide', 'A')]
    result = render(deck, {'footer_left': '{none}', 'footer_center': '{none}', 'footer_right': '{none}'})
    assert footers(result) == [None]
    assert 'data-hide-footer="true"' in re.findall(r'<section [^>]*>', result.html)[0]


def test_the_values_reach_a_template():
    # A Template that builds its own footer from slide.footer_texts.
    source = (b'{% extends "lecturer/base.html" %}{% block footer %}<p class="own">{{ slide.footer_texts.left }}|'
              b'{{ slide.footer_texts.center }}|{{ slide.footer_texts.right }}</p>{% endblock %}')
    result = render(chapters_deck(), {'footer_center': '{chapter}'}, template=TEMPLATE, source=source)
    assert re.findall(r'<p class="own">(.*?)</p>', result.html) == [
        'Dr. Ada Brandt||1 / 3', 'Dr. Ada Brandt|1 Signals|2 / 3', 'Dr. Ada Brandt|2 Fourier series|3 / 3']
    assert '<footer class="pub-slide-footer">' not in result.html


def test_count_the_steps_of_a_sequence_only_where_the_runtime_shows_them():
    import json
    from html import unescape
    deck = [node('steps', 'slide', 'Steps', children=[
                node('group', 'group', fields={'sequence_mode': 'slides'}, children=[node('a'), node('b'), node('c')])]),
            node('after', 'slide', 'After')]
    planned = plan(deck, root_fields=AUTHOR, template_defaults=TEMPLATE)
    static = PresentationRenderer().render(planned, clock=CLOCK)
    assert [f[2] for f in footers(static)] == ['1 / 2', '2 / 2'] and 'data-footer-steps' not in static.html
    running = PresentationRenderer().render(planned, clock=CLOCK, interactive=True)
    assert [f[2] for f in footers(running)] == ['1 / 4', '4 / 4']
    steps = json.loads(unescape(re.search(r'data-footer-steps="(.*?)"', running.html).group(1)))
    assert [texts[2] for texts in steps] == ['2 / 4', '3 / 4']
