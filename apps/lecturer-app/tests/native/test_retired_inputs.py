"""Retired presentation compatibility and chapter overview inputs (refine-content-ribbons).

The cases run the real native adapter, settings resolution, planning and
renderers on the exact native fixture rows. Stored values stay in the graph,
are reported once at their element and never change the output."""
import copy
import unittest

from app.logseq.target_snapshot import TargetSnapshotBuilder
from app.renderer.block_renderer import BlockRenderer
from app.renderer.typst_renderer import DocumentRenderer
import test_target_snapshot as fixture
from html_fixture import uuid

PREFIX = ':plugin.property.logseq-lecturer/'
OVERVIEW = ('chapter_contents', 'chapter_contents_outputs', 'chapter_contents_image',
            'chapter_contents_image_position')


def find(nodes, uuid):
    for node in nodes:
        if node.source.source_uuid == uuid:
            return node
        found = find((*node.children, *node.notes), uuid)
        if found is not None:
            return found
    return None


def markers(node):
    """Fixed citation markers, so a single element renders without a formatted registry."""
    result = {part.target_uuid: '[c]' for part in node.source.parts
              if getattr(part.kind, 'value', part.kind) == 'citation'}
    for child in (*node.children, *node.notes):
        result.update(markers(child))
    return result


def html(node):
    return BlockRenderer(citations=markers(node)).node(node)


def typst(node):
    return DocumentRenderer(citations=markers(node)).node(node)


class RetiredInputTests(unittest.TestCase):
    setUp = fixture.TargetSnapshotTests.setUp
    choice = fixture.TargetSnapshotTests.choice
    add_choice_field = fixture.TargetSnapshotTests.add_choice_field

    def prepare(self, target):
        return TargetSnapshotBuilder(self.repo, self.compositions).prepare(self.identity, target)

    def row(self, role):
        return self.host.by_uuid[self.roles[role]]

    def store(self, role, key, value):
        self.row(role)[PREFIX + self.fields[key]['apiKey']] = value

    def add_text_field(self, key):
        definition = {'id': max(self.host.rows) + 1, 'uuid': uuid(key), 'ident': PREFIX + self.fields[key]['apiKey'],
                      'title': self.fields[key]['apiKey'], ':logseq.property/type': 'default',
                      'cardinality': ':db.cardinality/one'}
        self.host.rows[definition['id']] = self.host.by_uuid[definition['uuid']] = definition
        self.host.responses['logseq.Editor.getAllProperties'].append(definition)

    def retired(self, prepared, role):
        return sorted(d.message for d in prepared.report.diagnostics
                      if d.code == 'RETIRED_INPUT' and d.node_uuid == self.roles[role])

    def node(self, prepared, role):
        return find(prepared.plan.roots, self.roles[role])

    def test_block_with_floating_and_custom_position_renders_at_its_ordinary_place(self):
        before = html(self.node(self.prepare('presentation'), 'text'))
        self.add_choice_field('float_position')
        self.choice(self.row('text'), 'float_position', 'top-right')
        self.store('text', 'position', 'left: 2em')
        stored = copy.deepcopy(self.row('text'))
        prepared = self.prepare('presentation')
        self.assertEqual(self.retired(prepared, 'text'), ['float_position', 'position'])
        self.assertTrue(all(d.severity == 'warning' for d in prepared.report.diagnostics if d.code == 'RETIRED_INPUT'))
        node = self.node(prepared, 'text')
        self.assertFalse({'position.css', 'position.float'} & set(node.settings))
        after = html(node)
        self.assertEqual(after, before)
        self.assertNotIn('position:absolute', after)
        self.assertNotIn('left:2em', after.replace(' ', ''))
        # The graph still stores both values.
        self.assertEqual(self.row('text'), stored)

    def test_table_with_additional_classes_carries_none_of_them_in_either_output(self):
        before = {target: self.node(self.prepare(target), 'table') for target in ('presentation', 'document')}
        self.store('table', 'table_custom_classes', 'striped compact')
        for target in ('presentation', 'document'):
            with self.subTest(target):
                prepared = self.prepare(target)
                self.assertEqual(self.retired(prepared, 'table'), ['table_custom_classes'])
                table = self.node(prepared, 'table')
                self.assertNotIn('table.classes', table.settings)
                self.assertEqual(table.settings, before[target].settings)
                if target == 'presentation':
                    output = html(table)
                    self.assertEqual(output, html(before[target]))
                    self.assertNotIn('striped', output)
                    self.assertNotIn(' compact', output)
                else:
                    output = typst(table)
                    self.assertEqual(output, typst(before[target]))
                    self.assertNotIn('striped', output)
                    self.assertNotIn('DOCUMENT_TABLE_CLASSES_IGNORED', [d.code for d in prepared.report.diagnostics])
        self.assertEqual(self.row('table')[PREFIX + self.fields['table_custom_classes']['apiKey']], 'striped compact')

    def test_publication_chapter_overview_produces_no_chapter_local_list_in_either_output(self):
        # The native fixture stores Show contents Yes with Outputs Both outputs, an
        # image and its position on the Publication, and Show contents No on
        # Chapter 2. No Chapter-start slide mode is stored.
        root = self.row('publication')
        stored = {key: copy.deepcopy(root[PREFIX + self.fields[key]['apiKey']]) for key in OVERVIEW}
        self.assertIs(stored['chapter_contents'], True)
        self.assertNotIn(PREFIX + self.fields['chapter_start_mode']['apiKey'], root)
        for target in ('presentation', 'document'):
            with self.subTest(target):
                prepared = self.prepare(target)
                automatic = prepared.plan.generated['automatic_contents']
                for role in ('chapter1', 'chapter2'):
                    self.assertNotIn(self.roles[role], automatic)
                self.assertFalse(any(record.get('scope') == 'chapter' for record in automatic.values()))
                self.assertEqual(self.retired(prepared, 'publication'), sorted(OVERVIEW))
                self.assertEqual(self.retired(prepared, 'chapter2'), ['chapter_contents'])
        self.assertEqual({key: root[PREFIX + self.fields[key]['apiKey']] for key in OVERVIEW}, stored)

    def test_placed_chapter_contents_block_still_renders_without_a_warning(self):
        prepared = self.prepare('document')
        placed = prepared.plan.generated['contents'][self.roles['chapterContents']]
        self.assertEqual(placed['scope'], 'chapter')
        self.assertTrue(placed['entries'])
        self.assertEqual(self.retired(prepared, 'chapterContents'), [])

    # retire-image-text-fields: the image of a placed Contents block.
    def test_a_contents_image_is_ignored_reported_twice_and_never_read(self):
        before = {target: self.prepare(target) for target in ('presentation', 'document')}
        for address in ('../assets/deleted-map.png', 'https://example.org/map.png'):
            self.store('mainContents', 'contents_image', address)
            self.choice(self.row('mainContents'), 'contents_image_position', 'left')
            stored = copy.deepcopy(self.row('mainContents'))
            for target, reference in before.items():
                with self.subTest(target=target, address=address), no_network():
                    prepared = self.prepare(target)
                    self.assertEqual(prepared.plan.generated, reference.plan.generated)
                    self.assertEqual(prepared.aliases, reference.aliases)
                    if self.node(prepared, 'mainContents') is not None:
                        self.assertEqual(self.retired(prepared, 'mainContents'), ['contents_image', 'contents_image_position'])
            self.assertEqual(self.row('mainContents'), stored)

    def test_the_whole_snapshot_asks_for_no_file_named_by_a_retired_field(self):
        from app.logseq.assets import NativeAssetReader
        from app.logseq.snapshot import SnapshotAcquirer
        self.store('mainContents', 'contents_image', 'https://example.org/map.png')
        self.add_text_field('slide_background')
        self.store('slide1', 'slide_background', '../assets/deleted.png')
        with no_network():
            snapshot = SnapshotAcquirer(self.repo, asset_reader=NativeAssetReader()).acquire(self.identity)
        self.assertFalse([a for a in snapshot.assets if 'map.png' in a.logical_address or 'deleted' in a.logical_address])


def no_network():
    from unittest import mock
    from app.logseq.assets import NativeAssetReader
    return mock.patch.object(NativeAssetReader, '_remote', side_effect=AssertionError('no web address may be read'))


if __name__ == '__main__':
    unittest.main()
