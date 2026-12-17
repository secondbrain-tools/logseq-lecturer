"""V5: Check publication reports problems and writes nothing."""
import hashlib

from app.authoring.diagnostics import Diagnostic, DiagnosticReport, PreflightError, SourceLocation
from cli_fixture import connected, identity, run, run_json, selection, write_settings

NODE = '00000000-0000-0000-0000-000000000042'


class Planner:
    def __init__(self, severity):
        self.severity = severity
        self.calls = []
        self.publisher = type('P', (), {'build_writer': None})()

    def plan(self, ident, **kw):
        self.calls.append((ident, kw))
        location = SourceLocation(NODE, 'Intro', (2, 'Architecture'), (6, 'Components'), 'after', 'Loose paragraph')
        report = DiagnosticReport((Diagnostic('PRESENTATION_SLIDE_REQUIRED', ident.graph_uuid, ident.publication_uuid,
                                              NODE, None, 'presentation', severity=self.severity, location=location),))
        report.raise_if_errors()
        return report

    def export(self, *args, **kw):
        raise AssertionError('check must not export')


def tree(path):
    return {p.relative_to(path).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(path.rglob('*')) if p.is_file()}


def test_error_exits_1_with_the_readable_problem_and_unchanged_output(tmp_path):
    graph = selection([('Intro', ('presentation',), ('Courses',))])
    (tmp_path / 'out/builds/course').mkdir(parents=True)
    (tmp_path / 'out/builds/course/index.html').write_text('previous')
    before = tree(tmp_path / 'out')
    planner = Planner('error')
    with connected(graph, planner), __import__('unittest.mock').mock.patch(
            'app.cli.commands.generate.processor', return_value=planner):
        code, data, _ = run_json('check', 'Intro', config=write_settings(tmp_path))
        text_code, text, _ = run('check', 'Intro', config=write_settings(tmp_path))
    assert code == 1 and text_code == 1 and data['status'] == 'problems'
    [problem] = data['problems']
    assert problem['summary'] == 'Content is outside a slide.'
    assert problem['location'].startswith('Lecture "Intro" › Chapter 2 "Architecture" › after Slide S6')
    assert 'Content is outside a slide.' in text
    assert tree(tmp_path / 'out') == before
    assert planner.calls[0][0] == identity('Intro')


def test_warnings_pass_unless_strict(tmp_path):
    graph = selection([('Intro', ('presentation',), ('Courses',))])
    planner = Planner('warning')
    with connected(graph, planner), __import__('unittest.mock').mock.patch(
            'app.cli.commands.generate.processor', return_value=planner):
        assert run_json('check', 'Intro', config=write_settings(tmp_path))[0] == 0
        assert run_json('check', 'Intro', '--strict', config=write_settings(tmp_path))[0] == 1
