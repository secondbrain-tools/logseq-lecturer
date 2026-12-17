"""V1: Publication references resolve exactly, never by prefix or similarity."""
import pytest

from app.application.selection import ReferenceNotResolved, keys_for_parent, resolve_reference
from cli_fixture import GRAPH, identity, selection


@pytest.fixture
def graph():
    return selection([
        ('Intro to Graphs', ('presentation', 'document'), ('Courses', 'Software Design')),
        ('Quiz', ('presentation',), ('Courses', 'Software Design')),
        ('Welcome', ('presentation',), ()),
        ('Lab', ('presentation',), ('Physics',), 'physics'),
        ('Lab', ('presentation',), ('Chemistry',), 'chemistry'),
        ('Notes', ('document',), ('Courses',)),
        ('Orphan', ('presentation',), None),
    ])


def test_key_uuid_and_normalized_title_resolve_to_one_key(graph):
    key = identity('Intro to Graphs').key
    assert resolve_reference(graph, key) == key
    assert resolve_reference(graph, identity('Intro to Graphs').publication_uuid) == key
    assert resolve_reference(graph, 'intro  to   GRAPHS ') == key
    assert resolve_reference(graph, 'Courses/Software Design/Intro to Graphs') == key
    assert resolve_reference(graph, 'Software Design/Intro to Graphs') == key


def test_ambiguous_title_lists_every_candidate_and_a_parent_path_chooses(graph):
    with pytest.raises(ReferenceNotResolved) as error:
        resolve_reference(graph, 'Lab')
    assert error.value.code == 'PUBLICATION_AMBIGUOUS'
    assert sorted(row.parent_path for row in error.value.candidates) == [('Chemistry',), ('Physics',)]
    assert resolve_reference(graph, 'Chemistry/Lab') == identity('Lab', 'chemistry').key


@pytest.mark.parametrize('reference', ['Intro', 'Intro to', 'graphs', 'Biology/Lab'])
def test_prefixes_and_unknown_paths_are_not_found(graph, reference):
    with pytest.raises(ReferenceNotResolved) as error:
        resolve_reference(graph, reference)
    assert error.value.code == 'PUBLICATION_NOT_FOUND'


def test_type_filter_and_foreign_graph(graph):
    with pytest.raises(ReferenceNotResolved) as error:
        resolve_reference(graph, 'Notes', 'presentation')
    assert error.value.code == 'PUBLICATION_NOT_FOUND'
    assert resolve_reference(graph, 'Notes', 'document') == identity('Notes').key
    foreign = '00000000-0000-4000-8000-000000000001/' + identity('Notes').publication_uuid
    with pytest.raises(ReferenceNotResolved) as error:
        resolve_reference(graph, foreign)
    assert error.value.code == 'SELECTION_GRAPH_MISMATCH'


def test_parent_path_selects_the_branch_like_the_grouped_view(graph):
    keys = keys_for_parent(graph, 'Courses/Software Design')
    assert sorted(keys) == sorted([identity('Intro to Graphs').key, identity('Quiz').key])
    assert keys_for_parent(graph, 'Ungrouped') == [identity('Welcome').key]
    assert keys_for_parent(graph, 'Unresolved hierarchy') == [identity('Orphan').key]
    with pytest.raises(ReferenceNotResolved) as error:
        keys_for_parent(graph, 'Courses/Architecture')
    assert error.value.code == 'PARENT_NOT_FOUND'
    assert GRAPH in keys[0]
