"""Logseq diagram source must reach both outputs once, not as a code listing."""
from io import BytesIO
import re
import shutil
import subprocess
from unittest.mock import patch
from xml.etree import ElementTree

import pytest
from PIL import Image

from app.authoring.diagnostics import PreflightError
from app.logseq.target_snapshot import TargetSnapshotBuilder
from app.media import converters
from app.native_processor import NativeProcessor
from catalog_roots import PUBLIC_CATALOG
from html_fixture import uuid
from test_document_columns import Words
import test_target_snapshot as target_fixture


BERMAID = '{{renderer :bermaid, 445}}'
SOURCE = 'graph LR\nStart --> Finish'
CODE = {':logseq.property.node/display-type': ':code', ':logseq.property.code/lang': 'mermaid'}
requires_qjs = pytest.mark.skipif(not shutil.which('qjs'), reason='requires QuickJS-NG on PATH')


@pytest.fixture
def native_case(monkeypatch):
    # Exercise wheel lookup independently of the development launcher's private tools.
    monkeypatch.delenv('LECTURER_DEV_CONVERTERS', raising=False)
    case = target_fixture.TargetSnapshotTests()
    case.setUp()
    try:
        yield case
    finally:
        case.doCleanups()


def set_text(row, text):
    row.update(title=text, content=text, refs=[], **{'full-title': text})


def diagram(case, title, *children):
    parent = case.host.by_uuid[case.roles['text']]
    set_text(parent, title)
    rows = []
    for i, line in enumerate(children):
        child = {'id': max(case.host.rows) + 1, 'uuid': uuid(f'mermaid-{i}'),
                 'parent': {'id': parent['id']}, 'page': parent['page'], 'order': f'a{i}'}
        set_text(child, line)
        case.host.rows[child['id']] = case.host.by_uuid[child['uuid']] = child
        rows.append(child)
    return parent, rows


def prepare(case):
    prepared = TargetSnapshotBuilder(case.repo, case.compositions).prepare(case.identity, 'presentation')
    from app.logseq.snapshot import NativeSnapshot
    from app.authoring.models import OutputPlan
    assert isinstance(prepared.snapshot, NativeSnapshot)
    assert isinstance(prepared.plan, OutputPlan)
    return prepared.snapshot, prepared.plan


@pytest.mark.parametrize('title,children', [
    (BERMAID, ['graph LR', 'Start --> Finish']),
    ('{{renderer :bermaid}}', [f'```mermaid\n{SOURCE}\n```']),
    ('{{renderer :mermaid, 3}}', [f'```\n{SOURCE}\n```']),
    ('{{renderer :mermaid_66b0fcff-ea9e-4909-9aab-554186001e73, 3}}', [SOURCE]),
    (f'```mermaid\n{SOURCE}\n```', []),
    (SOURCE, []),
])
def test_source_becomes_one_owned_diagram(native_case, title, children):
    parent, rows = diagram(native_case, title, *children)
    if title == SOURCE:
        parent.update(CODE)
    snapshot, plan = prepare(native_case)
    asset, = (a for a in snapshot.assets if a.kind == 'mermaid')
    assert asset.data == SOURCE.encode()
    assert asset.owner_uuids == (parent['uuid'],)
    assert not any(row['uuid'] in plan.canonical_occurrences for row in rows)


def test_examples_and_hidden_lines_are_not_source(native_case):
    parent, rows = diagram(native_case, BERMAID, SOURCE, 'Finish --> Private')
    native_case.choice(rows[1], 'visibility', 'document')
    snapshot, _ = prepare(native_case)
    asset, = (a for a in snapshot.assets if a.kind == 'mermaid')
    assert asset.data == SOURCE.encode()
    set_text(parent, f'```text\n{BERMAID}\n```')
    snapshot, plan = prepare(native_case)
    assert rows[0]['uuid'] in plan.canonical_occurrences
    assert not any(a.kind == 'mermaid' for a in snapshot.assets)


@pytest.mark.parametrize('children', [[], ['```mermaid\n\n```']])
def test_missing_source_points_at_renderer(native_case, children):
    parent, _ = diagram(native_case, BERMAID, *children)
    with pytest.raises(PreflightError, match='MERMAID_SOURCE_REQUIRED') as problem:
        prepare(native_case)
    assert problem.value.report.errors[0].node_uuid == parent['uuid']


def test_missing_converter_points_at_renderer(native_case, tmp_path, monkeypatch):
    parent, _ = diagram(native_case, BERMAID, SOURCE)
    processor = NativeProcessor(native_case.repo, tmp_path, template_roots=[PUBLIC_CATALOG])
    monkeypatch.setenv('PATH', '')
    with pytest.raises(PreflightError, match='MERMAID_TOOL_UNAVAILABLE') as problem:
        processor.export(native_case.identity, requested=('presentation',))
    assert problem.value.report.errors[0].node_uuid == parent['uuid']


def presentation_diagram(generation):
    directory = generation / 'presentation'
    html = (directory / 'index.html').read_text()
    assert ':bermaid' not in html and 'graph LR' not in html
    path, = re.findall(r'<img\b[^>]*\bsrc="(assets/[^"]+\.svg)"', html)
    data = (directory / path).read_text()
    assert 'var(' not in data and 'color-mix(' not in data
    return ElementTree.fromstring(data)


def assert_printed_arrow(pdf, words):
    # Sample the space between the two labels, not unrelated blue text on the page.
    start, finish = words.one('Start'), words.one('Finish')
    assert start['page'] == finish['page']
    scale = 4
    page = str(start['page'] + 1)
    pixels = subprocess.check_output([
        'pdftoppm', '-singlefile', '-f', page, '-l', page, '-r', str(72 * scale),
        '-x', str(int(scale * start['xMax'])), '-y', str(int(scale * start['yMin'])),
        '-W', str(int(scale * (finish['xMin'] - start['xMax']))),
        '-H', str(int(scale * (start['yMax'] - start['yMin']))), pdf,
    ])
    with Image.open(BytesIO(pixels)) as image:
        # Allow rounding and antialiasing of the #0969da arrowhead.
        assert any(r < 32 and 90 < g < 130 and 200 < b < 240 for r, g, b in image.getdata())


@requires_qjs
def test_bermaid_publication_and_source_edit(native_case, tmp_path):
    parent, rows = diagram(native_case, BERMAID, SOURCE)
    rows[0].update(CODE)
    processor = NativeProcessor(native_case.repo, tmp_path, template_roots=[PUBLIC_CATALOG])
    with patch.object(converters, 'run_converter', wraps=converters.run_converter) as run:
        generation = processor.export(native_case.identity, requested=('presentation', 'document')).generation.directory
        assert run.call_count == 1
    svg = presentation_diagram(generation)
    assert {'Start', 'Finish'} <= set(svg.itertext())
    edges, = svg.findall('.//*[@class="pele-edges"]')
    marker, = edges.findall('.//*[@class="pele-marker"]')
    assert marker.get('fill') == '#0969da'
    pdf = generation / 'document/main.pdf'
    words = Words(pdf)
    text = ' '.join(word['text'] for word in words.all)
    assert 'graph LR' not in text and ':bermaid' not in text
    assert_printed_arrow(pdf, words)
    set_text(rows[0], 'graph LR\nStart --> UpdatedDestination')
    updated = processor.export(native_case.identity, requested=('presentation',), changed_only=True).generation.directory
    path = updated / 'presentation/index.html'
    current = path.read_text()
    labels = set(presentation_diagram(updated).itertext())
    assert 'UpdatedDestination' in labels and 'Finish' not in labels
    set_text(rows[0], 'not a diagram')
    with pytest.raises(PreflightError, match='MERMAID_RENDER_FAILED') as problem:
        processor.export(native_case.identity, requested=('presentation',))
    assert problem.value.report.errors[0].node_uuid == parent['uuid']
    assert path.read_text() == current


@requires_qjs
def test_grouped_flowchart_keeps_forward_labels_and_separate_nodes(native_case, tmp_path):
    source = """flowchart TD
A[Provider A] --> M
B[Provider B] --> M
subgraph Container
    M[Service Full Name]
    M --> S[Job]
    S --> C[Status]
    M --> R[Endpoint]
    R --> C
end
M --> D[(Database)]
W[Client] --> R"""
    diagram(native_case, BERMAID, f'```mermaid\n{source}\n```')
    processor = NativeProcessor(native_case.repo, tmp_path, template_roots=[PUBLIC_CATALOG])
    generation = processor.export(native_case.identity, requested=('presentation', 'document')).generation.directory
    svg = presentation_diagram(generation)
    labels = {'Provider A', 'Provider B', 'Container', 'Service Full Name',
              'Job', 'Status', 'Endpoint', 'Database', 'Client'}
    assert set(svg.itertext()) == labels
    edges = svg.findall('.//*[@class="pele-edge"]')
    assert {edge.get('data-id') for edge in edges} == {
        'L_A_M_0', 'L_B_M_0', 'L_M_S_0', 'L_S_C_0',
        'L_M_R_0', 'L_R_C_0', 'L_M_D_0', 'L_W_R_0',
    }
    for edge in edges:
        marker, = edge.findall('./*[@class="pele-marker"]')
        assert marker.get('fill') == '#0969da' and marker.get('d')

    words = Words(generation / 'document/main.pdf')
    text = ' '.join(word['text'] for word in words.all)
    assert all(label in text for label in labels) and 'M' not in text.split()
    # Check rendered positions rather than comparing to one specific layout's coordinates.
    left, right = sorted(words.starting('Provider'), key=lambda w: w['xMin'])
    database = words.one('Database')
    assert left['page'] == right['page'] == database['page']
    assert left['xMax'] < right['xMin']
    assert max(left['yMax'], right['yMax']) < words.one('Container')['yMin']
    assert words.one('Status')['yMax'] < database['yMin']


@requires_qjs
@pytest.mark.parametrize('source,labels', [
    ('sequenceDiagram\nAlice->>Bob: Hello', {'Alice', 'Bob', 'Hello'}),
    ('classDiagram\nBook --> Author', {'Book', 'Author'}),
    ('pie\n"North" : 4\n"South" : 6', {'North', 'South', '40%', '60%'}),
    ('stateDiagram-v2\nIdle --> Busy', {'Idle', 'Busy'}),
])
def test_standalone_mermaid_diagrams_in_both_outputs(native_case, tmp_path, source, labels):
    diagram(native_case, f'```mermaid\n{source}\n```')
    processor = NativeProcessor(native_case.repo, tmp_path, template_roots=[PUBLIC_CATALOG])
    generation = processor.export(native_case.identity, requested=('presentation', 'document')).generation.directory
    assert labels <= set(presentation_diagram(generation).itertext())
    words = Words(generation / 'document/main.pdf')
    assert labels <= {word['text'] for word in words.all}
