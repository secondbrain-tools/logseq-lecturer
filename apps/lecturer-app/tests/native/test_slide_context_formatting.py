"""Synthetic Slide subtree variants of the captured native schema, not host writes."""
from dataclasses import replace
import re
import pytest
from app.contracts import immutable, load_contracts
from app.logseq.native import plain
from app.authoring.boundary import validate_model
from app.authoring.resolver import SettingsResolver
from app.renderer.presentation import PresentationRenderer
from test_boundary import BoundaryTests

@pytest.mark.parametrize('placement', ['direct', 'nested', 'outside'])
@pytest.mark.parametrize('numbers', [True, False])
@pytest.mark.parametrize('native_code', [True, False])
@pytest.mark.parametrize('highlights', ['2', '1|2'])
def test_untagged_slide_code_uses_native_fields_and_full_settings_resolution(placement, numbers, native_code, highlights):
    fixture = BoundaryTests()
    fixture.setUp()
    snapshot = fixture.snapshot()
    properties = plain(snapshot.schema.properties)
    contract = load_contracts()['authoring-contract.json']
    # The small captured schema omits these definitions. Declare contract-exact
    # synthetic definitions instead of pretending they were captured from Logseq.
    for index, key in enumerate(('code_line_numbers', 'code_highlights', 'figure_caption')):
        field = next(f for f in contract['fields'] if f['key'] == key)
        properties[key] = {'id': 99980 + index, ':logseq.property/type': field['type'],
                           'cardinality': ':db.cardinality/' + field['cardinality']}
    snapshot = replace(snapshot, schema=replace(snapshot.schema, properties=immutable(properties)))
    entities = plain(snapshot.entities)
    root, code = entities[fixture.root['id']], entities[fixture.child['id']]
    for key in list(code):
        if key.startswith(':plugin.property.logseq-lecturer/'):
            del code[key]
    code.update(tags=[], refs=[], title='```python\nCONTEXT_PROBE = 1\nprint(CONTEXT_PROBE)\n```')
    if native_code:
        code['title'] = 'CONTEXT_PROBE = 1\nprint(CONTEXT_PROBE)'
        code[':logseq.property.node/display-type'] = ':code'
        code[':logseq.property.code/lang'] = 'python'
    code.update({':plugin.property.logseq-lecturer/logseq_lecturer_code_line_numbers': numbers,
                 ':plugin.property.logseq-lecturer/logseq_lecturer_code_highlights': highlights,
                 ':plugin.property.logseq-lecturer/logseq_lecturer_figure_caption': 'Existing code caption'})
    slide = {'id': 99990, 'uuid': '00000000-0000-0000-0000-000000099990', 'title': 'Slide',
             'tags': [{'id': snapshot.schema.types['slide']['id']}],
             'parent': {'id': root['id']}, 'order': 'a0', 'refs': []}
    entities[slide['id']] = slide
    children = {root['uuid']: [slide['uuid']], slide['uuid']: [code['uuid']], code['uuid']: []}
    code['parent'] = {'id': slide['id']}
    if placement == 'nested':
        container = {'id': 99991, 'uuid': '00000000-0000-0000-0000-000000099991',
                     'title': 'Container', 'tags': [], 'refs': [], 'parent': {'id': slide['id']}, 'order': 'a0'}
        entities[container['id']] = container
        children[slide['uuid']] = [container['uuid']]
        children[container['uuid']] = [code['uuid']]
        code['parent'] = {'id': container['id']}
    elif placement == 'outside':
        children[root['uuid']].append(code['uuid'])
        children[slide['uuid']] = []
        code['parent'] = {'id': root['id']}
    snapshot = replace(snapshot, entities=immutable(entities),
                       children=immutable({key: tuple(value) for key, value in children.items()}))
    preliminary = validate_model(snapshot, ['presentation'])
    resolver = SettingsResolver(preliminary.publication, target='presentation',
                                lecturer_defaults={'code_line_numbers': True})
    result = validate_model(snapshot, ['presentation'], settings_for=resolver)
    from app.authoring.figures import register_figures
    plan = register_figures(result.plans['presentation'])
    html = PresentationRenderer().render(plan).html
    if placement == 'outside':
        assert code['uuid'] not in plan.canonical_occurrences
        assert 'CONTEXT_PROBE' not in html
    else:
        assert code['uuid'] in plan.canonical_occurrences
        rendered = re.search(r'<pre\b[\s\S]*?</pre>', html).group(0)
        assert 'CONTEXT_PROBE = 1' in rendered and 'print(CONTEXT_PROBE)' in rendered
        assert 'language-python' in rendered and f'data-line-numbers="{highlights}"' in rendered
        assert ('pub-code-no-numbers' in rendered) is not numbers
        assert html.count('Existing code caption') == 1
    assert code['tags'] == []


@pytest.mark.parametrize('representation', ['native', 'markdown'])
def test_existing_table_figure_caption_and_reference_render_in_html_and_pdf(tmp_path, representation):
    from html_fixture import node, plan, uuid
    from app.authoring.figures import register_figures
    from app.authoring.models import ContentPart
    from test_document_renderer import compile_plan
    from app.renderer.presentation import PresentationRenderer
    fields = {'figure_caption': 'Measured results', 'figure_label': 'results',
              'figure_reference': 'Result details'}
    if representation == 'native':
        table = node('caption-table', 'table', 'Measurements', fields, [
            node('column-label', text='Metric', children=[node('value-label', text='Throughput')]),
            node('column-value', text='Value', children=[node('value-number', text='42')])])
    else:
        table = node('caption-table', text='| Metric | Value |\n| --- | --- |\n| Throughput | 42 |', fields=fields)
    for target in ['presentation', 'document']:
        reference = node('table-reference', parts=[ContentPart('reference', target_uuid=table.source_uuid)])
        p = register_figures(plan([node('slide', 'slide', children=[table, reference])], target=target))
        if target == 'presentation':
            rendered = PresentationRenderer().render(p).html
            assert '<table' in rendered and rendered.count('Measured results') == 1
            assert 'Figure 1' in rendered and 'Throughput' in rendered and '42' in rendered
            assert 'Result details' in rendered
        else:
            result, visible = compile_plan(p, tmp_path / representation)
            assert visible.count('Measured results') == 1
            assert 'Figure 1' in visible and 'Throughput' in visible and '42' in visible
            assert 'pub-table-data' in result.source


def test_mixed_content_has_one_whole_node_caption():
    from html_fixture import node, plan
    from app.authoring.models import ContentPart
    from app.authoring.figures import register_figures
    source = node('mixed-caption', fields={'figure_caption': 'Shared caption', 'presentation_media_size': 'fixed', 'presentation_media_width': '70%'},
                  parts=[ContentPart('code', 'print(1)', language='python', block=True),
                         ContentPart('image', 'Image', asset_identity='owned-image')])
    p = register_figures(plan([node('slide', 'slide', children=[source])]))
    html = PresentationRenderer(media={'owned-image': {'url': 'image.svg'}}).render(p).html
    assert html.count('Shared caption') == 1
    assert html.count('pub-native-figure') == 1
    assert 'language-python' in html and 'src="image.svg"' in html and 'width:70%' in html


@pytest.mark.parametrize('representation', ['native', 'markdown'])
def test_output_captions_number_only_visible_figures(tmp_path, representation):
    from html_fixture import node, plan
    from app.authoring.figures import register_figures
    from app.authoring.models import ContentPart
    from test_document_renderer import compile_plan

    fields = {'document_figure_caption': 'Printed totals', 'figure_reference': 'See totals',
              'figure_label': 'totals'}
    if representation == 'native':
        table = node('totals', 'table', 'Measurements', fields, [
            node('metric', text='Metric', children=[node('throughput', text='Throughput')]),
            node('value', text='Value', children=[node('answer', text='42')])])
    else:
        table = node('totals', text='| Metric | Value |\n| --- | --- |\n| Throughput | 42 |', fields=fields)
    reference = node('ref', parts=[ContentPart('reference', target_uuid=table.source_uuid)])
    next_block = node('next', text='Summary', fields={'figure_caption': 'Shared result',
                                                     'presentation_figure_caption': 'Slide result'})
    slide = node('slide', 'slide', children=[table, reference, next_block])
    html = PresentationRenderer().render(register_figures(plan([slide]))).html
    assert 'Throughput' in html and 'Figure 1: Slide result' in html
    assert all(text not in html for text in ['Printed totals', 'See totals', 'Shared result', 'Figure 2:'])
    _, pdf = compile_plan(register_figures(plan([slide], target='document')), tmp_path)
    assert 'Figure 1: Printed totals' in pdf and 'Figure 2: Shared result' in pdf
    assert 'See totals' in pdf and 'Slide result' not in pdf


@pytest.mark.parametrize('kind', ['image', 'diagram'])
def test_one_picture_with_different_output_captions(kind, tmp_path):
    from PIL import Image
    from html_fixture import node, plan
    from app.authoring.figures import register_figures
    from app.authoring.models import ContentPart
    from test_document_renderer import compile_plan

    Image.new('RGB', (100, 50), '#174457').save(tmp_path / 'grid.png')
    media = {'grid': {'url': 'grid.png', 'path': 'grid.png'}}
    picture = node('grid', fields={'presentation_figure_caption': 'Pairs',
                                   'document_figure_caption': 'All possible pairs'},
                   parts=[ContentPart(kind, 'Dice grid', asset_identity='grid')])
    slide = node('slide', 'slide', children=[picture])
    html = PresentationRenderer(media=media).render(register_figures(plan([slide]))).html
    assert html.count('src="grid.png"') == 1
    assert 'Figure 1: Pairs' in html and 'All possible pairs' not in html
    _, pdf = compile_plan(register_figures(plan([slide], target='document')), tmp_path, media=media)
    assert pdf.count('Figure 1: All possible pairs') == 1 and 'Figure 1: Pairs' not in pdf
