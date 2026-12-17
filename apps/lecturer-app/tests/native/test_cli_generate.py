"""V4 and V10: generate uses the desktop Generate use case and reports the former export fields."""
import json
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import pytest

from app.authoring.diagnostics import Diagnostic, DiagnosticReport, PreflightError, SourceLocation
from app.config import YamlConfig
from app.state import AppState
from app.ui.ui_calls import UiCalls
from cli_fixture import connected, identity, run, run_json, selection, write_settings

NODE = '00000000-0000-0000-0000-000000000042'


class Recorder:
    """A processor double that records each export call and returns a direct output."""
    direct = True

    def __init__(self, failing=(), report=None):
        self.calls = []
        self.failing = failing
        self.report = report or DiagnosticReport(())

    def export(self, identity, **kw):
        self.calls.append((identity, kw))
        if identity.publication_uuid in self.failing:
            location = SourceLocation(NODE, 'Broken', (2, 'Architecture'), (6, 'Components'), 'after', 'Loose paragraph')
            raise PreflightError(DiagnosticReport((Diagnostic('PRESENTATION_SLIDE_REQUIRED', identity.graph_uuid,
                                                              identity.publication_uuid, NODE, None, 'presentation',
                                                              location=location),)))
        return direct_result(identity, self.report)


def direct_result(ident, report):
    from app.artifacts.current_build import CurrentBuild
    from app.artifacts.published import DirectOutput
    directory = Path('/srv/out/builds/course/intro')
    manifest = {'generationId': 'token', 'jobId': 'job-1', 'publicationUuid': ident.publication_uuid,
                'targets': {'presentation': {'status': 'fresh', 'entrypoint': 'index.html', 'builtGeneration': 'x',
                                             'inputs': [{'identity': 'direct-delivery:abc', 'kind': 'composition'},
                                                        {'identity': ident.key, 'kind': 'node'}]},
                            'document': {'status': 'disabled'}}}
    build = CurrentBuild(directory, None, {'presentation': str(directory / 'index.html')}, 1, 10)
    output = DirectOutput(directory, {'revision': 7, 'generationId': 'token'}, manifest, build)
    return SimpleNamespace(generation=output, build=build, report=report, job=SimpleNamespace(id='job-1'))


@pytest.fixture
def graph():
    return selection([('Intro', ('presentation', 'document'), ('Courses',)),
                      ('Broken', ('presentation',), ('Courses',)),
                      ('Lab', ('presentation',), ('Courses',))],
                     groups={'Week 1': ['Intro', 'Broken', 'Lab']})


def test_generate_sends_the_desktop_request_for_equal_choices(tmp_path, graph):
    config = YamlConfig(str(tmp_path / 'desktop.yaml'))
    state = AppState(selected_type='Presentation', selected_presentations=[identity('Intro').key],
                     export_directory=str(tmp_path / 'out'), presentation_only=True)
    state.update_selected_theme('presentation', 'default')
    desktop = Recorder()
    calls = UiCalls(config, state)
    with patch.object(calls, '_catalog', return_value=graph), patch.object(calls, 'processor', return_value=desktop), \
            patch.object(calls, 'refresh_selection', return_value=graph):
        calls.generate(lambda *_: None)
    command = Recorder()
    with connected(graph, command):
        code, data, _ = run_json('generate', 'Intro', '--presentation-theme', 'default', '--outputs', 'presentation',
                                 config=write_settings(tmp_path))
    assert code == 0
    def request(calls):
        return [(ident, {k: v for k, v in kw.items() if k != 'progress'}) for ident, kw in calls]
    assert request(command.calls) == request(desktop.calls)
    [(_, kw)] = command.calls
    assert kw['changed_only'] is True and kw['requested'] == ('presentation',)


def test_force_requests_a_full_run(tmp_path, graph):
    command = Recorder()
    with connected(graph, command):
        run_json('generate', 'Intro', '--force', config=write_settings(tmp_path))
    assert command.calls[0][1]['changed_only'] is False
    assert command.calls[0][1]['requested'] == ('presentation', 'document')


def test_direct_result_keeps_the_former_export_fields(tmp_path, graph):
    with connected(graph, Recorder()):
        code, data, _ = run_json('generate', identity('Intro').key, config=write_settings(tmp_path))
    [item] = data['result']['publications']
    assert item['status'] == 'committed' and item['identity'] == identity('Intro').key
    assert item['outputMode'] == 'direct' and item['generationId'] is None and item['revision'] == 7
    assert item['directory'] == '/srv/out/builds/course/intro'
    assert item['build'] == {'directory': '/srv/out/builds/course/intro', 'generationId': None,
                             'entrypoints': {'presentation': '/srv/out/builds/course/intro/index.html'}}
    target = item['targets']['presentation']
    assert 'builtGeneration' not in target
    assert [entry['identity'] for entry in target['inputs']] == [identity('Intro').key]
    assert item['build']['entrypoints']['presentation'].endswith('index.html')


def test_group_keep_going_commits_the_rest_and_reports_the_readable_problem(tmp_path, graph):
    command = Recorder(failing={identity('Broken').publication_uuid})
    with connected(graph, command):
        code, data, err = run_json('generate', '--group', 'Week 1', '--keep-going', config=write_settings(tmp_path))
    assert code == 1 and data['status'] == 'failed'
    assert [(i['title'], i['status']) for i in data['result']['publications']] == [
        ('Intro', 'committed'), ('Broken', 'failed'), ('Lab', 'committed')]
    [problem] = data['problems']
    assert problem['summary'] == 'Content is outside a slide.'
    assert problem['location'] == 'Lecture "Broken" › Chapter 2 "Architecture" › after Slide S6 "Components" › "Loose paragraph"'
    assert problem['technical']['code'] == 'PRESENTATION_SLIDE_REQUIRED'
    assert 'Problem: Content is outside a slide.' in err


def test_without_keep_going_the_first_failure_stops_the_run(tmp_path, graph):
    command = Recorder(failing={identity('Broken').publication_uuid})
    with connected(graph, command):
        code, data, _ = run_json('generate', '--group', 'Week 1', config=write_settings(tmp_path))
    assert code == 1
    assert [i['status'] for i in data['result']['publications']] == ['committed', 'failed']
    assert len(command.calls) == 2


def test_incomplete_installation_is_reported(tmp_path, graph):
    from app.artifacts.current_build import BuildUpdateIncomplete

    class Interrupted(Recorder):
        def export(self, identity, **kw):
            raise BuildUpdateIncomplete(Path('/srv/out/builds/x'), OSError('disk full'), direct=True)
    with connected(graph, Interrupted()):
        code, data, _ = run_json('generate', 'Intro', config=write_settings(tmp_path))
    assert code == 1 and data['status'] == 'incomplete'
    assert data['result']['publications'][0]['code'] == 'BUILD_UPDATE_INCOMPLETE'


@pytest.mark.parametrize('argv', [
    ['generate', 'Intro', '--theme', 'default', '--presentation-theme', 'default'],
    ['generate', 'Intro', 'Lab', '--into', 'site'],
    ['generate', '--all', '--into', 'site'],
    ['generate', 'Intro', '--preset', 'a', '--app-preset', 'b'],
    ['generate', 'Intro', '--group', 'Week 1'],
    ['generate', 'Intro', '--theme', 'no-such-theme'],
])
def test_rejected_option_combinations_are_usage_errors(tmp_path, graph, argv):
    command = Recorder()
    with connected(graph, command):
        code, data, _ = run_json(*argv, config=write_settings(tmp_path))
    assert code == 2 and data['status'] == 'failed' and not command.calls


def test_into_with_history_is_rejected_before_any_write(tmp_path, graph):
    settings = write_settings(tmp_path, 'export:\n  keep-generations: true\n')
    with connected(graph, Recorder()) as connect:
        code, data, _ = run_json('generate', 'Intro', '--into', str(tmp_path / 'site'), config=settings)
    assert code == 2 and data['error']['code'] == 'EXPLICIT_LOCATION_WITH_HISTORY'
    assert not (tmp_path / 'site').exists() and not connect.called


def test_report_file_holds_the_same_document(tmp_path, graph):
    report = tmp_path / 'report' / 'run.json'
    with connected(graph, Recorder()):
        code, data, _ = run_json('generate', 'Intro', '--report', str(report), config=write_settings(tmp_path))
    saved = json.loads(report.read_text())
    assert saved['schema'] == data['schema'] and saved['result'] == data['result']


def test_option_overrides_are_not_saved(tmp_path, graph):
    settings = write_settings(tmp_path)
    before = settings.read_bytes()
    with connected(graph, Recorder()):
        with patch('app.cli.commands.generate.processor', wraps=None) as composed:
            composed.return_value = Recorder()
            run_json('generate', 'Intro', '--output-dir', str(tmp_path / 'x'), config=settings)
        used = composed.call_args.args[0]
    assert used.output_directory == tmp_path / 'x'
    assert settings.read_bytes() == before
    code, data, _ = run_json('paths', config=settings)
    assert data['result']['outputDirectory'] == str(tmp_path / 'out')
