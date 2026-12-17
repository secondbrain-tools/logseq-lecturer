"""V2: command-line listings equal what the desktop picker offers for the same graph."""
from unittest.mock import patch

import pytest

from app.config import YamlConfig
from app.state import AppState
from app.ui.ui_calls import UiCalls
from cli_fixture import connected, identity, run, run_json, selection, write_settings


@pytest.fixture
def graph():
    return selection([
        ('Intro', ('presentation', 'document'), ('Courses', 'Software Design')),
        ('Quiz', ('presentation',), ('Courses', 'Software Design')),
        ('Welcome', ('presentation',), ()),
        ('Notes', ('document',), ('Courses',)),
        ('Lab', ('presentation',), ('Physics',)),
    ], groups={'Week 1': ['Intro', 'Lab']})


def desktop(tmp_path, graph):
    calls = UiCalls(YamlConfig(str(tmp_path / 'desktop.yaml')), AppState(export_directory=str(tmp_path / 'out')))
    return calls, patch.object(calls, '_catalog', return_value=graph)


@pytest.mark.parametrize('kind', ['presentation', 'document'])
def test_publication_list_equals_the_desktop_picker(tmp_path, graph, kind):
    calls, catalog = desktop(tmp_path, graph)
    with catalog:
        expected = calls.get_publish_pages(kind)
    with connected(graph):
        code, data, _ = run_json('publications', 'list', '--type', kind, config=write_settings(tmp_path))
    assert code == 0 and data['schema'] == 'logseq-lecturer/cli-v1' and data['status'] == 'ok'
    assert [row['key'] for row in data['result']['publications']] == expected
    if kind == 'presentation':
        assert identity('Notes').key not in expected and identity('Intro').key in expected


def test_rows_carry_title_outputs_and_parent_path(tmp_path, graph):
    with connected(graph):
        code, data, _ = run_json('publications', 'list', '--search', 'intr', config=write_settings(tmp_path))
    [row] = data['result']['publications']
    assert row == {'key': identity('Intro').key, 'title': 'Intro', 'label': 'Intro',
                   'outputs': ['presentation', 'document'], 'parentPath': ['Courses', 'Software Design']}


def test_by_parent_lists_the_grouped_desktop_tree(tmp_path, graph):
    with connected(graph):
        code, data, _ = run_json('publications', 'list', '--by-parent', config=write_settings(tmp_path))
        _, text, _ = run('publications', 'list', '--by-parent', config=write_settings(tmp_path))
    tree = {node['title']: node for node in data['result']['groups']}
    assert set(tree) == {'Courses', 'Physics', 'Ungrouped'}
    design = tree['Courses']['groups'][0]
    assert design['title'] == 'Software Design'
    assert [row['title'] for row in design['publications']] == ['Intro', 'Quiz']
    assert [row['title'] for row in tree['Ungrouped']['publications']] == ['Welcome']
    assert 'Courses/\n  Software Design/\n    Intro' in text


def test_groups_list_keeps_native_member_order(tmp_path, graph):
    with connected(graph):
        code, data, _ = run_json('groups', 'list', config=write_settings(tmp_path))
    [group] = data['result']['groups']
    assert group['title'] == 'Week 1'
    assert [member['title'] for member in group['members']] == ['Intro', 'Lab']


def test_ambiguous_reference_exits_4_with_candidates(tmp_path):
    graph = selection([('Lab', ('presentation',), ('Physics',), 'p'), ('Lab', ('presentation',), ('Chemistry',), 'c')])
    with connected(graph):
        code, data, _ = run_json('publications', 'show', 'Lab', config=write_settings(tmp_path))
    assert code == 4 and data['status'] == 'failed' and data['error']['code'] == 'PUBLICATION_AMBIGUOUS'
    assert sorted(c['parentPath'][0] for c in data['result']['candidates']) == ['Chemistry', 'Physics']


def test_show_reports_groups_and_no_build(tmp_path, graph):
    with connected(graph):
        code, data, _ = run_json('publications', 'show', 'Intro', config=write_settings(tmp_path))
    assert code == 0
    assert data['result']['groups'] == ['Week 1'] and data['result']['currentBuild'] is None
