"""The Slide background field holds a colour only (retire-image-text-fields).

The cases run the real native adapter, the target builder and the Presentation renderer.
"""
import copy
import json
from pathlib import Path

import pytest

import test_retired_inputs as fixture
from app.authoring.diagnostic_text import describe
from app.contracts import load_contracts
from app.renderer.block_renderer import BlockRenderer
from app.renderer.generated import GeneratedContent
from html_fixture import uuid

EXAMPLES = json.loads((Path(__file__).parents[1] / 'fixtures/slide-background-colors.json').read_text())
PREFIX = ':plugin.property.logseq-lecturer/'


class Graph(fixture.RetiredInputTests):
    __test__ = False  # only its graph double and helpers are used here

    def runTest(self):
        pass

    def reported(self, prepared):
        return [(d.node_uuid, d.field, d.severity) for d in prepared.report.diagnostics if d.code == 'RETIRED_VALUE']

    def add_background(self, role, kind, file):
        """A child block that holds one image and has the type `kind`."""
        contract = load_contracts()['authoring-contract.json']
        types = {item['key']: item for item in contract['types']}
        block, owner = self.host.by_uuid[types['block']['uuid']], self.row(role)

        def insert(title, **row):
            key = max(self.host.rows) + 1
            row = {'id': key, 'uuid': row.pop('uuid', uuid(f'row-{key}')), 'title': title, **row}
            self.host.rows[key] = self.host.by_uuid[row['uuid']] = row
            return row

        tag = insert('ll.' + kind, uuid=types[kind]['uuid'], ident=':plugin.class.logseq-lecturer/' + kind,
                     **{':logseq.property.class/extends': [{'id': block['id']}]})
        self.host.responses['logseq.Editor.getAllTags'].append(tag)
        path = self.directory / 'assets' / file
        path.write_bytes(self.image_path.read_bytes())
        return insert(f'![Background](../assets/{file})', parent={'id': owner['id']}, page=owner['page'], order='a9',
                      refs=[], tags=[{'id': tag['id']}])


@pytest.fixture
def graph():
    case = Graph()
    case.setUp()
    case.add_text_field('slide_background')
    yield case
    case.doCleanups()


@pytest.mark.parametrize('value', EXAMPLES['colors'])
def test_a_colour_is_kept_without_a_warning(graph, value):
    graph.store('slide1', 'slide_background', value)
    prepared = graph.prepare('presentation')
    assert graph.node(prepared, 'slide1').settings['slide.background'] == value
    assert graph.reported(prepared) == []


@pytest.mark.parametrize('value', EXAMPLES['retired'])
def test_any_other_value_is_dropped_reported_once_and_kept_in_the_graph(graph, value):
    graph.store('slide1', 'slide_background', value)
    stored = copy.deepcopy(graph.row('slide1'))
    with fixture.no_network():
        prepared = graph.prepare('presentation')
    assert 'slide.background' not in graph.node(prepared, 'slide1').settings
    assert graph.reported(prepared) == [(graph.roles['slide1'], 'slide_background', 'warning')]
    assert graph.row('slide1') == stored


def test_the_warning_names_the_block_that_replaces_the_address(graph):
    graph.store('slide1', 'slide_background', '../assets/hall.jpg')
    [item] = [d for d in graph.prepare('presentation').report.diagnostics if d.code == 'RETIRED_VALUE']
    view = describe(item)
    assert 'colour' in view.summary + view.explanation
    assert 'Slide background' in view.action and 'block' in view.action


def test_a_background_block_is_shown_beside_a_stored_address(graph):
    graph.store('slide1', 'slide_background', '../assets/hall.jpg')
    block = graph.add_background('slide1', 'slide-background', 'hall-photo.png')
    prepared = graph.prepare('presentation')
    assert graph.node(prepared, 'slide1').settings['__background__']['sourceUuid'] == block['uuid']
    assert len(graph.reported(prepared)) == 1


def test_a_background_block_lies_behind_a_placed_contents_list(graph):
    block = graph.add_background('mainContents', 'block-background', 'paper.png')
    contents = graph.row('mainContents')
    contents.update(parent={'id': graph.row('slide1')['id']}, page=graph.row('slide1')['page'], order='a8')
    graph.choice(contents, 'contents_outputs', 'both')
    prepared = graph.prepare('presentation')
    node = graph.node(prepared, 'mainContents')
    assert node.settings['__background__']['sourceUuid'] == block['uuid']
    media = {node.settings['__background__']['assetIdentity']: {'url': 'assets/paper.png'}}
    html = BlockRenderer(media=media, generated_renderer=GeneratedContent(prepared.plan)).node(node)
    assert html.index('src="assets/paper.png"') < html.index('class="pub-toc')
    assert html.count('assets/paper.png') == 1


def test_every_affected_slide_is_reported_with_its_location(graph):
    """What `check` lists: one located warning for each of three Slides."""
    slides = ('slide1', 'slide2', 'slide3')
    for role in slides:
        graph.store(role, 'slide_background', '../assets/hall.jpg')
    items = [d for d in graph.prepare('presentation').report.diagnostics if d.code == 'RETIRED_VALUE']
    assert sorted(d.node_uuid for d in items) == sorted(graph.roles[role] for role in slides)
    assert all(d.location is not None and d.location.slide for d in items)
