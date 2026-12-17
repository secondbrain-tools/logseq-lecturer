"""Text columns of the PDF around an element that runs across them.

Behavior: openspec document-text-columns (change span-columns-in-place).
Every test renders a target plan with the real document renderer, compiles it
with the real Typst compiler and reads word positions from the PDF.
"""
from datetime import datetime, timezone
from pathlib import Path
from xml.etree import ElementTree
import re
import subprocess

import pytest
from html_fixture import node, plan
from app.authoring.models import ContentPart
from app.authoring.styling import ExportClock
from app.compiler import compile_document
from app.renderer.typst_renderer import DocumentRenderer

CLOCK = ExportClock(datetime(2026, 11, 5, tzinfo=timezone.utc), 'UTC')
# A4 with the margin of 18 mm that the renderer sets, in points.
PAGE_HEIGHT, MARGIN = 841.89, 51.02
BODY_HEIGHT = PAGE_HEIGHT - 2 * MARGIN
MIDDLE = 595.28 / 2
LINE = 14.0
FIXTURES = Path(__file__).parents[1] / 'fixtures' / 'document_columns'


def numbered(prefix, count):
    """`count` different words, so that each can be found again in the PDF."""
    return ' '.join(f'{prefix}{index:03d}' for index in range(count))


def compile_plan(p, directory, **kwargs):
    result = DocumentRenderer(**kwargs).render(p, clock=CLOCK)
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    (directory / 'main.typ').write_text(result.source)
    for path, data in result.resources.items():
        (directory / path).parent.mkdir(parents=True, exist_ok=True)
        (directory / path).write_bytes(data)
    (directory / 'main.pdf').write_bytes(compile_document(directory / 'main.typ', font_paths=[directory / 'resources/fonts']))
    return result, Words(directory / 'main.pdf')


class Words:
    """The words of a PDF with their page and their box."""

    def __init__(self, pdf):
        xml = subprocess.check_output(['pdftotext', '-bbox', str(pdf), '-'], text=True)
        pages = ElementTree.fromstring(xml).findall('.//{*}page')
        self.pages = len(pages)
        self.all = [{'page': index, 'text': word.text, **{key: float(word.attrib[key]) for key in ('xMin', 'xMax', 'yMin', 'yMax')}}
                    for index, page in enumerate(pages) for word in page.findall('.//{*}word')]

    def one(self, text):
        found = [word for word in self.all if word['text'] == text]
        assert len(found) == 1, f'{text}: {len(found)} occurrences'
        return found[0]

    def starting(self, prefix):
        found = [word for word in self.all if word['text'].startswith(prefix)]
        assert found, prefix
        return found


def after(lower, upper):
    """`lower` stands on the same page below `upper`, or on a later page."""
    return (lower['page'], lower['yMin']) >= (upper['page'], upper['yMax'] - 1)


def two_columns(*children, **root_fields):
    return plan(list(children), root_fields={'document_columns': 2, **root_fields}, target='document')


def test_a_wide_element_stands_between_two_texts_on_one_page(tmp_path):
    p = two_columns(node('above', text='ABOVE ' + numbered('a', 30)),
                    node('wide', text='WIDE ' + numbered('w', 60), fields={'all_columns': True}),
                    node('below', text='BELOW ' + numbered('b', 30)))
    result, words = compile_plan(p, tmp_path)
    assert words.pages == 1
    above, wide, below = words.one('ABOVE'), words.one('WIDE'), words.one('BELOW')
    assert after(wide, max(words.starting('a0'), key=lambda word: word['yMax']))
    assert after(below, max(words.starting('w0'), key=lambda word: word['yMax']))
    assert above['yMin'] < wide['yMin'] < below['yMin']
    # The wide text uses the whole body: its first line runs past the middle of the page.
    first_line = [word for word in words.starting('w0') if abs(word['yMin'] - wide['yMin']) < 2]
    assert max(word['xMax'] for word in first_line) > MIDDLE + 150
    assert below['xMin'] < MARGIN + 5
    assert result.diagnostics == ()
    assert words.one('Native')['yMin'] < above['yMin']


def test_a_slide_with_children_in_tracks_spans_the_columns_on_the_same_page(tmp_path):
    first = node('first', 'slide', 'Opening', children=[node('text', text='FIRSTSLIDE ' + numbered('f', 40))])
    wide = node('second', 'slide', 'Tracks', {'all_columns': True, 'document_layout': 'columns'},
                [node('one', text='TRACKA'), node('two', text='TRACKB'), node('three', text='TRACKC')])
    result, words = compile_plan(two_columns(first, wide, node('last', 'slide', 'Closing', children=[node('end', text='CLOSING')])), tmp_path)
    assert words.pages == 1
    a, b, c = (words.one(text) for text in ('TRACKA', 'TRACKB', 'TRACKC'))
    assert after(a, max(words.starting('f0'), key=lambda word: word['yMax']))
    assert abs(a['yMin'] - b['yMin']) < 2 and abs(b['yMin'] - c['yMin']) < 2
    assert a['xMin'] < b['xMin'] < c['xMin'] and c['xMin'] > MIDDLE + 50
    assert after(words.one('CLOSING'), c)
    assert not [d for d in result.diagnostics if d['code'] in ('DOCUMENT_SPAN_PAGE_REGION', 'DOCUMENT_LAYOUT_LINEARIZED')]


def test_an_element_with_one_column_runs_across_a_two_column_pdf(tmp_path):
    group = node('group', 'group', 'GROUPTITLE', {'document_columns': 1}, [node('inside', text='INSIDE ' + numbered('g', 60))])
    result, words = compile_plan(two_columns(node('before', text='BEFORE ' + numbered('p', 30)), group, node('later', text='LATER')), tmp_path)
    assert words.pages == 1
    inside = words.one('INSIDE')
    assert after(inside, max(words.starting('p0'), key=lambda word: word['yMax']))
    assert max(word['xMax'] for word in words.starting('g0') if abs(word['yMin'] - inside['yMin']) < 2) > MIDDLE + 150
    assert after(words.one('LATER'), max(words.starting('g0'), key=lambda word: word['yMax']))
    assert not [d for d in result.diagnostics if d['code'] == 'DOCUMENT_REGION_PAGE_BOUNDARY']


def test_an_element_with_two_columns_stands_in_place_in_a_one_column_pdf(tmp_path):
    group = node('group', 'group', 'GROUPTITLE', {'document_columns': 2}, [node('inside', text=numbered('g', 300))])
    p = plan([node('first', text='FIRST ' + numbered('p', 20)), group, node('last', text='LAST ' + numbered('q', 40))], target='document')
    result, words = compile_plan(p, tmp_path)
    assert words.pages == 1
    inside = words.starting('g')
    left = [word for word in inside if word['xMax'] < MIDDLE]
    right = [word for word in inside if word['xMin'] > MIDDLE]
    assert left and right and len(left) + len(right) == 300
    assert all(after(word, words.one('FIRST')) for word in inside)
    # Full-width text follows, so the two columns are divided.
    assert abs(max(word['yMax'] for word in left) - max(word['yMax'] for word in right)) <= 3 * LINE
    last = words.one('LAST')
    assert all(after(last, word) for word in inside) and last['xMin'] < MARGIN + 5
    assert max(word['xMax'] for word in words.starting('q0') if abs(word['yMin'] - last['yMin']) < 2) > MIDDLE + 150
    assert not [d for d in result.diagnostics if d['code'] == 'DOCUMENT_REGION_PAGE_BOUNDARY']


def test_page_and_column_breaks_work_beside_a_wide_element(tmp_path):
    p = two_columns(node('a', text='COLA ' + numbered('a', 20)),
                    node('b', text='COLB ' + numbered('b', 20), fields={'column_break': True}),
                    node('wide', text='WIDE ' + numbered('w', 40), fields={'all_columns': True}),
                    node('next', text='NEXT ' + numbered('n', 20), fields={'page_break': True}))
    result, words = compile_plan(p, tmp_path)
    assert words.pages == 2
    cola, colb, wide, following = (words.one(text) for text in ('COLA', 'COLB', 'WIDE', 'NEXT'))
    assert colb['page'] == cola['page'] == 0 and colb['xMin'] > MIDDLE and abs(colb['yMin'] - cola['yMin']) < 2
    assert wide['page'] == 0 and after(wide, max(words.starting('b0'), key=lambda word: word['yMax']))
    assert following['page'] == 1 and following['xMin'] < MARGIN + 5 and following['yMin'] < MARGIN + 3 * LINE


def test_a_pdf_without_a_wide_element_keeps_its_source(tmp_path):
    p = two_columns(node('a', text='COL-A First document column.'),
                    node('b', text='COL-B Second document column.', fields={'column_break': True}),
                    node('card', 'group', 'Card', {'document_view': 'card'}, [node('inside', text='INSIDE')]),
                    node('c', text='PAGE-C New page content.', fields={'page_break': True}))
    result = DocumentRenderer().render(p, clock=CLOCK)
    # The expected text was emitted by the renderer of revision f261977, before this change; change
    # typeset-content-with-the-text added only the sticky block around the Card title.
    assert result.source == (FIXTURES / 'two-columns-without-span.typ').read_text()
    assert '#set page(columns:2)' in result.source and 'pub-columns' not in result.source and '\x00' not in result.source


def test_a_short_text_above_a_wide_element_is_divided_between_the_columns(tmp_path):
    p = two_columns(node('text', text=numbered('x', 240)), node('wide', text='WIDE ' + numbered('w', 40), fields={'all_columns': True}))
    result, words = compile_plan(p, tmp_path)
    assert words.pages == 1
    text = words.starting('x')
    left = [word for word in text if word['xMax'] < MIDDLE]
    right = [word for word in text if word['xMin'] > MIDDLE]
    assert len(left) + len(right) == 240 and len(right) > 80
    assert abs(max(word['yMax'] for word in left) - max(word['yMax'] for word in right)) <= 3 * LINE
    wide = words.one('WIDE')
    assert all(word['yMax'] <= wide['yMin'] + 1 for word in text)
    assert wide['yMin'] - max(word['yMax'] for word in text) < 4 * LINE


def test_a_long_text_above_a_wide_element_fills_the_columns_in_order(tmp_path):
    p = two_columns(node('text', text=numbered('x', 1000)), node('wide', text='WIDE ' + numbered('w', 40), fields={'all_columns': True}),
                    node('end', text='END'))
    result, words = compile_plan(p, tmp_path)
    text = words.starting('x')
    assert len(text) == 1000 and words.pages == 2
    assert words.one('x000')['page'] == 0 and any(word['page'] == 0 and word['xMin'] > MIDDLE for word in text)
    # The first page is full: its last line stands near the foot of the body in both columns.
    for side in (lambda word: word['xMax'] < MIDDLE, lambda word: word['xMin'] > MIDDLE):
        assert max(word['yMax'] for word in text if word['page'] == 0 and side(word)) > PAGE_HEIGHT - MARGIN - 3 * LINE
    wide = words.one('WIDE')
    assert wide['page'] == 1 and all(word['yMax'] <= wide['yMin'] + 1 for word in text if word['page'] == 1)
    assert after(words.one('END'), wide)


def test_a_picture_in_the_text_above_a_wide_element_does_not_disturb_the_division(tmp_path):
    from PIL import Image
    Image.new('RGB', (200, 1600), (10, 108, 116)).save(tmp_path / 'tall.png')
    picture = node('picture', parts=[ContentPart('image', 'A tall picture', asset_identity='tall')],
                   fields={'document_media_max_height': '20%'})
    p = two_columns(picture, node('text', text=numbered('x', 200)), node('wide', text='WIDE ' + numbered('w', 40), fields={'all_columns': True}))
    result, words = compile_plan(p, tmp_path, media={'tall': {'url': 'tall.png', 'path': 'tall.png'}})
    assert picture_height(tmp_path) == pytest.approx(BODY_HEIGHT * 0.2, abs=1)
    text = words.starting('x')
    left = [word for word in text if word['xMax'] < MIDDLE]
    right = [word for word in text if word['xMin'] > MIDDLE]
    # The left column holds the picture and some text, the right column the rest of the text.
    assert left and right and abs(max(word['yMax'] for word in left) - max(word['yMax'] for word in right)) <= 2 * LINE
    assert words.one('WIDE')['yMin'] - max(word['yMax'] for word in text) < 4 * LINE


def picture_height(directory):
    """Printed height in points of the only picture of the PDF."""
    lines = subprocess.check_output(['pdfimages', '-list', str(Path(directory) / 'main.pdf')], text=True).splitlines()[2:]
    assert len(lines) == 1, lines
    columns = lines[0].split()
    return int(columns[4]) / float(columns[13]) * 72


def test_a_picture_keeps_its_share_of_the_page_height_above_a_wide_element(tmp_path):
    from PIL import Image
    media = {'tall': {'url': 'tall.png', 'path': 'tall.png'}}
    def picture():
        return node('picture', parts=[ContentPart('image', 'A tall picture', asset_identity='tall')])

    heights = {}
    for name, children in (('plain', [picture()]),
                           ('span', [picture(), node('wide', text='WIDE ' + numbered('w', 40), fields={'all_columns': True})])):
        directory = tmp_path / name
        directory.mkdir()
        Image.new('RGB', (200, 1600), (10, 108, 116)).save(directory / 'tall.png')
        compile_plan(two_columns(*children), directory, media=media)
        heights[name] = picture_height(directory)
    assert heights['plain'] == pytest.approx(BODY_HEIGHT / 2, abs=1)
    assert heights['span'] == pytest.approx(heights['plain'], abs=1)


@pytest.mark.parametrize('columns', [1, 2])
def test_a_bulleted_list_with_a_page_setting_inside_is_printed_as_plain_flow(tmp_path, columns):
    slide = node('slide', 'slide', 'Bulleted', {'document_bullets': True},
                 [node('one', text='ONE'), node('wide', text='WIDE ' + numbered('w', 40), fields={'all_columns': True}),
                  node('two', text='TWO', fields={'page_break': True})])
    result, words = compile_plan(plan([slide], root_fields={'document_columns': columns}, target='document'), tmp_path)
    assert after(words.one('WIDE'), words.one('ONE')) and words.one('TWO')['page'] == 1 and words.pages == 2
    assert [d['code'] for d in result.diagnostics] == ['DOCUMENT_LAYOUT_LINEARIZED']
    assert 'bullets:true' not in result.source and '\x00' not in result.source


def test_figures_take_part_in_the_text_columns(tmp_path):
    from app.authoring.figures import register_figures
    holder = node('figure', 'slide', 'Framed', {'figure_caption': 'CAPTIONONE'},
                  [node('wide', text='WIDE ' + numbered('w', 40), fields={'all_columns': True, 'page_break': True})])
    across = node('across', text='ACROSS ' + numbered('a', 60), fields={'figure_caption': 'CAPTIONTWO', 'figure_all_columns': True})
    p = register_figures(two_columns(node('first', text='FIRST ' + numbered('f', 40)), holder, across, node('end', text='END')))
    result, words = compile_plan(p, tmp_path)
    assert words.pages == 2 and result.diagnostics == ()
    # A wide element with a page break inside a figure: it starts the page and uses the body;
    # the figure keeps its caption below it.
    wide = words.one('WIDE')
    assert wide['page'] == 1 and wide['yMin'] < MARGIN + 3 * LINE
    assert max(word['xMax'] for word in words.starting('w0') if abs(word['yMin'] - wide['yMin']) < 2) > MIDDLE + 150
    assert after(words.one('CAPTIONONE'), max(words.starting('w0'), key=lambda word: word['yMax']))
    # A figure across the document columns uses the body, with its caption below it.
    across_word = words.one('ACROSS')
    assert after(across_word, words.one('CAPTIONONE'))
    assert max(word['xMax'] for word in words.starting('a0') if abs(word['yMin'] - across_word['yMin']) < 2) > MIDDLE + 150
    assert after(words.one('CAPTIONTWO'), max(words.starting('a0'), key=lambda word: word['yMax']))
    assert after(words.one('END'), words.one('CAPTIONTWO')) and words.one('END')['page'] == 1


def test_a_page_break_inside_a_figure_compiles_without_text_columns(tmp_path):
    from app.authoring.figures import register_figures
    holder = node('figure', 'slide', 'Framed', {'figure_caption': 'CAPTION'},
                  [node('one', text='ONE'), node('two', text='TWO', fields={'page_break': True})])
    result, words = compile_plan(register_figures(plan([holder], target='document')), tmp_path)
    assert words.pages == 2 and words.one('ONE')['page'] == 0 and words.one('TWO')['page'] == 1 and words.one('CAPTION')['page'] == 1


def test_an_unresolved_boundary_is_an_internal_error_instead_of_a_broken_source():
    from app.logseq.native import NativeDataError
    renderer = DocumentRenderer()
    resolve = renderer.columns_region
    # A defect that leaves a boundary behind must not reach the Typst compiler.
    renderer.columns_region = lambda content, **options: resolve(content, **options) + renderer.PAGE_BREAK
    with pytest.raises(NativeDataError, match='RENDERER_DOCUMENT_REGION_UNRESOLVED'):
        renderer.render(two_columns(node('wide', text='WIDE', fields={'all_columns': True})), clock=CLOCK)


@pytest.mark.parametrize(('seed', 'sizes', 'count'), [(1, (620, 700, 780, 860), 16), (4, (40, 90, 150, 220, 300), 30), (7, (250, 260, 270), 40)])
def test_many_wide_elements_keep_order_and_typst_settles(tmp_path, seed, sizes, count):
    """Whether a part is divided depends on where it starts, which Typst knows only from
    its previous layout pass. The decision is corrected twice at most, so that the layout
    settles: no warning, every text above its wide element, no overlap."""
    import random
    import typst
    random.seed(seed)
    children = []
    for index in range(count):
        children.append(node(f'part{index}', text=' '.join(f'p{index:02d}x{word:04d}' for word in range(random.choice(sizes)))))
        children.append(node(f'wide{index}', text=f'WIDE{index:02d} ' + numbered('w', 30), fields={'all_columns': True}))
    result, words = compile_plan(two_columns(*children), tmp_path)
    _, warnings = typst.compile_with_warnings(str(tmp_path / 'main.typ'), font_paths=[str(tmp_path / 'resources/fonts')])
    assert [warning.message for warning in warnings] == []
    for index in range(count):
        part, wide = words.starting(f'p{index:02d}x'), words.one(f'WIDE{index:02d}')
        assert all(after(wide, word) for word in part)
        # No line starts below the body: a part never runs over the foot of its page.
        assert all(word['yMin'] < PAGE_HEIGHT - MARGIN - 5 for word in part)
        if index:
            assert all(after(word, words.one(f'WIDE{index - 1:02d}')) for word in part)


NATIVE = Path(__file__).parents[2] / 'app/renderer/resources/native.typ'


def compile_typst(directory, source):
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    (directory / 'native.typ').write_bytes(NATIVE.read_bytes())
    (directory / 'main.typ').write_text('#import "native.typ": pub-columns, pub-body-height\n#set text(size:10pt)\n' + source)
    (directory / 'main.pdf').write_bytes(compile_document(directory / 'main.typ'))
    return Words(directory / 'main.pdf')


@pytest.mark.parametrize(('margin', 'expected'), [
    ('margin:18mm', PAGE_HEIGHT - 2 * MARGIN),
    ('margin:(top:30mm,bottom:20mm,x:15mm)', PAGE_HEIGHT - 50 / 25.4 * 72),
    ('margin:(y:10mm,rest:20mm)', PAGE_HEIGHT - 20 / 25.4 * 72),
    ('margin:(rest:25mm)', PAGE_HEIGHT - 50 / 25.4 * 72),
    ('', PAGE_HEIGHT - 2 * 2.5 / 21 * 595.28),
])
def test_the_body_height_follows_every_form_of_page_margin(tmp_path, margin, expected):
    words = compile_typst(tmp_path, f'#set page(paper:"a4"{"," + margin if margin else ""})\n#context [BODY#calc.round(pub-body-height().pt())END]\n')
    value = int(re.fullmatch(r'BODY(\d+)END', words.starting('BODY')[0]['text']).group(1))
    assert value == pytest.approx(expected, abs=1)


def test_a_part_near_the_foot_of_the_page_is_not_printed_over_what_follows(tmp_path):
    # The text above leaves a few lines on the first page; the divided part does not fit there.
    source = ('#set page(paper:"a4",margin:18mm)\n#v(' + str(BODY_HEIGHT - 5 * LINE) + 'pt)\nTOP\n\n'
              '#pub-columns(balance:true,id:1)[' + numbered('t', 240) + ']\n#block(width:100%)[WIDE]\n')
    words = compile_typst(tmp_path, source)
    text, wide = words.starting('t'), words.one('WIDE')
    assert len(text) == 240 and all(after(wide, word) for word in text)
    # The part starts on the first page instead of leaving its rest empty.
    assert words.one('t000')['page'] == 0 and wide['page'] == 1
