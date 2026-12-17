import json
import pathlib
import unittest

from app.authoring.slide_reference import format_slide_reference, publication_references

VECTORS = pathlib.Path(__file__).resolve().parents[4] / 'contracts' / 'slide-reference-vectors.json'


def flatten(tree, path=()):
    for i, child in enumerate(tree.get('children', ())):
        if child['kind'] == 'publication':
            continue
        child_path = (*path, child.get('order', f'a{i:04}'))
        yield {**child, 'path': child_path, 'parent': tree['uuid'], 'fields': child.get('fields', {})}
        yield from flatten(child, child_path)


class SlideReferenceVectorTests(unittest.TestCase):
    def test_shared_vectors(self):
        cases = json.loads(VECTORS.read_text())['cases']
        self.assertGreaterEqual(len(cases), 5)
        for case in cases:
            with self.subTest(case['id']):
                tree = case['tree']
                result = publication_references({**tree, 'fields': tree.get('fields', {})},
                                                list(reversed(list(flatten(tree)))), case.get('profile'))
                expected = None if case.get('invalid') else {
                    'slides': case['expected'], 'chapters': case['chapters'], 'firstSlide': case['firstSlide']
                }
                self.assertEqual(result, expected)

    def test_duplicate_node_invalidates_the_publication(self):
        root = {'uuid': 'pub', 'fields': {}}
        slide = {'uuid': 'a', 'kind': 'slide', 'parent': 'pub', 'fields': {}}
        self.assertIsNone(publication_references(root, [{**slide, 'path': ['a']}, {**slide, 'path': ['b']}]))

    def test_format(self):
        self.assertEqual(format_slide_reference(7), 'S7')
