"""Content set relative to its text: formulas, numbered code, block text and generated lists.

Behavior: openspec content-typesetting (change typeset-content-with-the-text). The PDF tests
render a target plan with the real document renderer, compile it with the real Typst compiler
and measure the PDF; the browser scenarios are in tests/e2e/production-specs/typesetting.spec.mjs.
"""
import re
import subprocess

from PIL import Image

from app.authoring.generated import prepare_generated
from app.authoring.models import ContentPart
from app.media.math import math_identity, render_math
from app.renderer.presentation import PresentationRenderer
from html_fixture import node, plan
from test_document_columns import compile_plan

MU = r'\mu = 3.5\,n'
SUBSCRIPT = r'x_{i}^{2}'


def formula(tex, cache, block=False):
    result = render_math(tex, block=block, cache=cache)
    return result, result['data'].decode()


def test_a_formula_is_mathjax_svg_with_its_em_extent(tmp_path):
    result, svg = formula(MU, tmp_path)
    # MathJax's own picture: no Typst page around it, no background of its own.
    assert svg.startswith('<svg') and 'fill="#ffffff"' not in svg and '<image' not in svg
    x, y, width, height = map(float, re.search(r'viewBox="([^"]+)"', svg).group(1).split())
    assert result['em'] == {'width': round(width / 1000, 4), 'height': round(height / 1000, 4), 'depth': round((y + height) / 1000, 4)}
    assert 0.8 < result['em']['height'] < 1.0 and result['em']['depth'] > 0.15


def test_a_formula_with_a_descent_is_whole(tmp_path):
    result, svg = formula(SUBSCRIPT, tmp_path)
    x, y, width, height = map(float, re.search(r'viewBox="([^"]+)"', svg).group(1).split())
    # The picture reaches below the baseline (y = 0) by the depth of the subscript.
    assert y < 0 < y + height and result['em']['depth'] == round((y + height) / 1000, 4) > 0.25


def test_the_presentation_sizes_a_formula_in_em(tmp_path):
    result, _ = formula(MU, tmp_path)
    media = {math_identity(MU, False): {'url': 'math.svg', 'path': 'math.svg', 'em': result['em']}}
    deck = plan([node('slide', 'slide', 'Formulas', children=[
        node('line', text='Before', parts=[ContentPart('markdown', 'Before '), ContentPart('math', MU)])])])
    html = PresentationRenderer(media=media).render(deck, interactive=False).html
    image = re.search(r'<img class="pub-math"[^>]*>', html).group(0)
    em = result['em']
    assert f'height:{em["height"]:g}em' in image and f'vertical-align:-{em["depth"]:g}em' in image


def pixels_of(pdf, page, left, top, right, bottom, scale=4):
    """The box of the dark pixels inside a region of a page, in points."""
    stem = pdf.parent / f'page-{page}'
    subprocess.run(['pdftoppm', '-r', str(72 * scale), '-f', str(page + 1), '-l', str(page + 1), '-png', '-singlefile', str(pdf), str(stem)], check=True)
    picture = Image.open(f'{stem}.png').convert('L')
    region = picture.crop((int(left * scale), int(top * scale), int(right * scale), int(bottom * scale)))
    box = region.point(lambda v: 255 if v < 160 else 0).getbbox()
    assert box, 'nothing printed in the region'
    return {'top': top + box[1] / scale, 'bottom': top + box[3] / scale, 'height': (box[3] - box[1]) / scale}


def test_a_formula_in_the_pdf_has_the_size_of_its_text(tmp_path):
    result, svg = formula(MU, tmp_path / 'cache')
    (tmp_path / 'pdf').mkdir()
    (tmp_path / 'pdf/math.svg').write_text(svg)
    media = {math_identity(MU, False): {'url': 'math.svg', 'path': 'math.svg', 'em': result['em']}}
    document = plan([node('line', text='Before', parts=[ContentPart('markdown', 'Before '), ContentPart('math', MU), ContentPart('markdown', ' after')])], target='document')
    _, words = compile_plan(document, tmp_path / 'pdf', media=media)
    before, after = words.one('Before'), words.one('after')
    printed = pixels_of(tmp_path / 'pdf/main.pdf', before['page'], before['xMax'] + 1, before['yMin'] - 8, after['xMin'] - 1, before['yMax'] + 8)
    # The text is set at 10 pt; the formula keeps its descent below the baseline.
    assert 7 <= printed['height'] <= 11, printed
    assert before['yMin'] - 2 <= printed['top'] and printed['bottom'] <= before['yMax'] + 3, (printed, before)


def code_lines(words, prefix, count):
    return [words.one(f'{prefix}{index}') for index in range(1, count + 1)]


def test_numbered_code_keeps_the_line_distance_of_plain_code(tmp_path):
    def source(prefix):
        return '\n'.join(f'{prefix}{index} value' for index in range(1, 8))
    numbered = node('numbered', fields={'code_line_numbers': True, 'code_break_lines': '3|6'},
                    parts=[ContentPart('code', source('NUM'), language='yaml', block=True)])
    plain = node('plain', parts=[ContentPart('code', source('PLAIN'), language='yaml', block=True)])
    result, words = compile_plan(plan([numbered, plain], target='document'), tmp_path)
    assert 'boundaries:(3,6,)' in result.source and 'numbers:true' in result.source
    plain_lines = code_lines(words, 'PLAIN', 7)
    distance = plain_lines[1]['yMin'] - plain_lines[0]['yMin']
    lines = code_lines(words, 'NUM', 7)
    # Consecutive lines inside each group: 1-2, 2-3, 4-5, 5-6 and 7 alone.
    for a, b in ((0, 1), (1, 2), (3, 4), (4, 5)):
        assert abs((lines[b]['yMin'] - lines[a]['yMin']) - distance) < 0.5, (a, b, distance)


def test_the_text_of_a_block_stays_with_its_first_child(tmp_path):
    # Fillers of growing length put the titles at every position of a page; the first child
    # is code, which the PDF does not break, so a title at the foot of a page would stay alone.
    code = '\n'.join(f'line {index}' for index in range(8))
    children = []
    for index in range(30):
        children.append(node(f'filler-{index}', text=' '.join(f'fill{index}x{word}' for word in range(9 + index * 3))))
        children.append(node(f'group-{index}', 'group', f'TITLE{index}', children=[
            node(f'child-{index}', text=f'CHILD{index}', parts=[ContentPart('markdown', f'CHILD{index}'), ContentPart('code', code, block=True)])]))
    result, words = compile_plan(plan(children, target='document'), tmp_path)
    assert words.pages > 3
    for index in range(30):
        assert words.one(f'TITLE{index}')['page'] == words.one(f'CHILD{index}')['page'], index


def test_a_generated_list_takes_the_text_size_of_its_block():
    chapters = [node(f'chapter-{index}', 'chapter', f'Chapter {index}', children=[node(f'slide-{index}', 'slide', f'Slide {index}')]) for index in range(3)]
    chapters[0] = node('chapter-0', 'chapter', 'Chapter 0', children=[node('slide-0', 'slide', 'Slide 0', children=[
        node('placed', 'contents', fields={'presentation_contents_mode': 'roadmap', 'font_scale': 0.5}),
        node('plain', 'contents', fields={'presentation_contents_mode': 'roadmap'})])])
    deck = prepare_generated(plan(chapters, root_fields={'chapter_start_mode': 'off'}))
    html = PresentationRenderer().render(deck, interactive=False).html
    scaled = re.search(r'<div class="pub-node pub-generated-host" style="font-size:calc\(var\(--pub-base-font-size, 1rem\) \* 0.5\)">\s*<div id="[^"]+" class="pub-generated-contents', html)
    assert scaled, 'the placed list with Font scale 0.5 is wrapped in its text size'
    # A list without a value of its own has the resolved default, as every other block.
    assert html.count('pub-generated-host" style="font-size:calc(var(--pub-base-font-size, 1rem) * 1)"') == 1
