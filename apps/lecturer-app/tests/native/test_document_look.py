"""The look of a PDF made with Suite Default (change improve-pdf-readability).

Behavior: openspec neutral-default-theme, "Set the Document of Suite Default for
reading". Every test runs the real Template resolution, font binding and
document renderer; positions and fonts are read from the PDF of the real compiler.
"""
import re
from types import SimpleNamespace

import pytest

from app.authoring.models import ContentPart
from app.authoring.styling import ExportClock, theme_values
from app.native_processor import NativeProcessor
from app.renderer.typst_renderer import DocumentRenderer
from app.template_architecture.materializer import TemplateMaterializer
from html_fixture import node, plan
from test_document_columns import Words
from test_theme_fonts import PUBLIC, compile_pdf, resolve

MM = 72 / 25.4
TOLERANCE = .5 * MM
PAGE_WIDTH = 595.28
LONG = ' '.join(f'w{index:03d}' for index in range(120))


def theme(tmp_path, body):
    folder = tmp_path / 'themes/house'
    folder.mkdir(parents=True)
    (folder / 'manifest.yaml').write_text(
        'id: house\ntype: theme\nextends: default\nappearance-interface: suite-appearance-v1\n' + body)
    return 'house'


def document(tmp_path, theme_id='default', settings=None, children=None, root_fields=None):
    """Payload and diagnostics of one Document, as Generate produces them."""
    composition = resolve(tmp_path, theme_id, 'document')
    captured = TemplateMaterializer(cache_dir=tmp_path / 'cache').capture(composition)
    target_plan = plan([node('s', 'slide', 'Heading', children=children or [
        node('p', text='FIRST ' + LONG), node('q', text='plain **BOLDWORD** end')])],
        target='document', root_fields={'table_of_contents': False, **(root_fields or {})})
    prepared = SimpleNamespace(plan=target_plan, logos=(), resolver=SimpleNamespace(
        theme=lambda families=None: theme_values(settings or {}, composition.theme_tokens, families)))
    clock = ExportClock.start()
    generated, _, diagnostics = NativeProcessor._payload(
        None, prepared, composition, captured, None, {}, clock,
        clock.metadata(target_plan.publication.root, {}), '17c07884-b8f3-4e9a-9792-c9609353b280')
    return captured, generated, diagnostics


def printed(tmp_path, *args, **kwargs):
    captured, generated, diagnostics = document(tmp_path, *args, **kwargs)
    fonts = compile_pdf(tmp_path, captured, generated)
    return Words(tmp_path / 'main.pdf'), fonts, generated, diagnostics


def effective(source, pattern):
    """The last value that a `set` rule gives before the content."""
    return re.findall(pattern, source.split('#block(width:100%,breakable:false)')[0])[-1]


def size_of(source):
    return effective(source, r'#set text\([^\n]*?size:([0-9.]+pt)')


def family_of(source):
    return effective(source, r'#set text\(font:\(?"([^"]+)"')


def test_print_an_existing_handout(tmp_path):
    words, fonts, generated, diagnostics = printed(tmp_path)
    source = generated['main.typ'].decode()
    assert (family_of(source), size_of(source)) == ('Source Sans 3', '11pt')
    assert 'SourceSans3-Regular' in fonts and 'SourceSans3-Bold' in fonts and 'DejaVu' not in fonts
    first = words.one('FIRST')
    assert first['xMin'] == pytest.approx(25 * MM, abs=TOLERANCE)
    # Justified text reaches the right margin with every full line.
    line = [w for w in words.starting('w') if abs(w['yMin'] - first['yMin']) < 2]
    assert max(w['xMax'] for w in line) == pytest.approx(PAGE_WIDTH - 25 * MM, abs=TOLERANCE)
    assert not [d for d in diagnostics if 'FONT' in d['code']]
    # The four declared faces are delivered; the fonts of the Slides are not.
    assert sorted(n.rsplit('/', 1)[1] for n in generated if n.startswith('resources/theme-fonts/')) == [
        'SourceSans3-Bold.ttf', 'SourceSans3-BoldIt.ttf', 'SourceSans3-It.ttf', 'SourceSans3-Regular.ttf']


def test_keep_a_themes_own_font(tmp_path):
    words, fonts, generated, _ = printed(tmp_path, settings={'theme.font': 'DejaVu Sans'})
    source = generated['main.typ'].decode()
    assert (family_of(source), size_of(source)) == ('DejaVu Sans', '11pt')
    assert 'DejaVuSans' in fonts and 'SourceSans3' not in fonts
    assert not any(name.startswith('resources/theme-fonts/') for name in generated)


def test_adjust_size_and_margin_in_a_theme(tmp_path):
    house = theme(tmp_path, 'tokens:\n  document-text-size: 10pt\n  document-page-margin: 20mm\n')
    words, _, generated, _ = printed(tmp_path, house)
    assert size_of(generated['main.typ'].decode()) == '10pt'
    assert words.one('FIRST')['xMin'] == pytest.approx(20 * MM, abs=TOLERANCE)


def test_print_in_two_columns(tmp_path):
    code = 'value = ' + ' + '.join(f'part{index:02d}' for index in range(14))
    words, fonts, generated, _ = printed(tmp_path, root_fields={'document_columns': 2}, children=[
        node('c', parts=[ContentPart('code', code, language='python', block=True)], text=code),
        node('p', text=' '.join(f'w{index:03d}' for index in range(700)))])
    source = generated['main.typ'].decode()
    assert (family_of(source), size_of(source)) == ('Source Sans 3', '11pt')
    middle = PAGE_WIDTH / 2
    text = words.starting('w')
    assert min(w['xMin'] for w in text) == pytest.approx(25 * MM, abs=TOLERANCE)
    assert max(w['xMax'] for w in text) == pytest.approx(PAGE_WIDTH - 25 * MM, abs=TOLERANCE)
    assert min(w['xMin'] for w in text if w['xMin'] > middle) == pytest.approx(middle + 4 * MM, abs=TOLERANCE)
    # The code wraps within the first column.
    parts = words.starting('part')
    assert len(parts) == 14 and max(w['xMax'] for w in parts) < middle and len({round(w['yMin']) for w in parts}) > 1


VARIED = ' '.join('abcdefghijklm'[:2 + index * 7 % 11] + f'{index:03d}' for index in range(36))


def line_ends(words, region):
    """Right edges of all lines but the last of the text between two marker words."""
    start, end = words.one(region + 'START'), words.one(region + 'END')
    inside = [w for w in words.all if w['page'] == start['page'] and start['yMin'] - 2 < w['yMin'] < end['yMin'] - 2]
    lines = {}
    for word in inside:
        lines.setdefault(round(word['yMin']), []).append(word['xMax'])
    assert len(lines) >= 3
    return [max(ends) for ends in lines.values()]


def test_justify_paragraphs_and_notes_but_not_lists_and_tables(tmp_path):
    def text(region):
        return f'{region}START {VARIED} {region}END'
    words, _, _, _ = printed(tmp_path, children=[
        node('p', text=text('PAR')),
        node('list', text='List:', fields={'document_bullets': True}, children=[node('i', text=text('ITEM'))]),
        node('m', text='- ' + text('MARK')),
        node('t', text='| Name | Text |\n| --- | --- |\n| x | ' + text('CELL') + ' |'),
        node('n', 'output-note', text=text('NOTE'), fields={'note_outputs': ('document',)})])
    for region in ('PAR', 'NOTE'):
        ends = line_ends(words, region)
        assert max(ends) - min(ends) < 1, region
    for region in ('ITEM', 'MARK', 'CELL'):
        ends = line_ends(words, region)
        assert max(ends) - min(ends) > 5, region


def test_show_code(tmp_path):
    _, fonts, _, _ = printed(tmp_path, children=[
        node('c', parts=[ContentPart('code', 'x = 1', language='python', block=True)], text='x = 1')])
    assert 'DejaVuSansMono' in fonts


def test_name_a_document_font_that_is_not_shipped(tmp_path):
    house = theme(tmp_path, 'tokens:\n  document-font: Georgia\n')
    _, generated, diagnostics = document(tmp_path, house)
    assert family_of(generated['main.typ'].decode()) == 'DejaVu Sans'
    [notice] = [d for d in diagnostics if d['code'] == 'DOCUMENT_THEME_FONT_FALLBACK']
    assert notice['field'] == 'token.document-font' and notice['params']['family'] == 'Georgia'


def test_the_spacing_follows_the_text_size(tmp_path):
    """The line distance of a Theme with 22 pt text is twice that of the default."""
    distances = []
    for name, size in (('a', '11pt'), ('b', '22pt')):
        root = tmp_path / name
        root.mkdir()
        words, _, _, _ = printed(root, theme(root, f'tokens:\n  document-text-size: {size}\n'))
        tops = sorted({round(w['yMin'], 1) for w in words.starting('w') if w['page'] == 0})
        distances.append(tops[1] - tops[0])
    assert distances[1] == pytest.approx(2 * distances[0], rel=.03)


def test_a_document_without_declarations_keeps_its_look():
    source = DocumentRenderer().render(plan([node('p', text='plain')], target='document'), theme=theme_values({})).source
    assert '#set page(paper:"a4",margin:18mm,numbering:"1")\n#set text(font:"DejaVu Sans",size:10pt,lang:"en")\n' in source
    assert len(re.findall(r'#set text\(', source)) == 1 and source.count('margin:') == 1


def test_the_licence_lies_beside_the_fonts():
    folder = PUBLIC / 'templates/suite-default/template/fonts/source-sans-3'
    assert 'SIL OPEN FONT LICENSE Version 1.1' in (folder / 'OFL.txt').read_text()
