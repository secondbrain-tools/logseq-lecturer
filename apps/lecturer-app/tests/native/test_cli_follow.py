"""V8: watch and preview run until SIGINT or SIGTERM and exit 130 or 143."""
import os
import signal
import threading
from types import SimpleNamespace
from unittest.mock import patch

from app.cli.commands.follow import Session
from cli_fixture import connected, identity, run, selection, write_settings
from test_cli_generate import Recorder


def later(number, delay=0.3):
    timer = threading.Timer(delay, os.kill, (os.getpid(), number))
    timer.start()
    return timer


class Generator:
    """AutoGenerator double: reports one completed and one failed run, then waits for disable."""
    instances = []

    def __init__(self, session, config):
        self.session, self.config, self.run_callback = session, config, None
        self.enabled = False
        Generator.instances.append(self)

    def enable(self):
        self.enabled = True
        results = self.session.generate_incremental(lambda *_: None)
        self.run_callback('started', '1 block changed in “Intro”')
        self.run_callback('completed', results)
        self.run_callback('failed', RuntimeError('Typst failed'))

    def disable(self):
        self.enabled = False


def test_watch_reports_each_run_keeps_going_and_stops_on_sigint(tmp_path):
    graph = selection([('Intro', ('presentation',), ('Courses',))])
    recorder = Recorder()
    with connected(graph, recorder), patch('app.watcher.auto_generator.AutoGenerator', Generator):
        later(signal.SIGINT)
        code, out, err = run('watch', 'Intro', '--format', 'json', config=write_settings(tmp_path))
    assert code == 130
    events = [__import__('json').loads(line) for line in out.splitlines()]
    assert [e.get('event') for e in events[:3]] == ['started', 'completed', 'failed']
    assert all(e['schema'] == 'logseq-lecturer/cli-v1-event' for e in events[:3])
    assert events[-1]['schema'] == 'logseq-lecturer/cli-v1' and events[-1]['result'] == {'runs': 2, 'failed': 1}
    assert not Generator.instances[-1].enabled
    assert recorder.calls[0][1]['changed_only'] is True


def test_session_offers_the_use_cases_of_the_auto_generator():
    graph = selection([('Intro', ('presentation',), ('Courses',))])
    recorder = Recorder()
    from app.application.generation import GenerationRequest
    session = Session([identity('Intro').key], GenerationRequest((identity('Intro').key,)), recorder, graph, None)
    assert session.selected_keys() == [identity('Intro').key] and session.processor() is recorder
    assert session.app_state.is_valid_for_generation() == (True, '')
    assert session.selection_label(identity('Intro').key) == 'Intro'


class Service:
    def __init__(self, publisher, *, sessions=None, host, port):
        self.host, self.port, self.closed = host, port, False
        self.url = f'http://{host}:{port or 8765}'
        Service.last = self

    def start(self):
        return self

    def open_publication(self, ident):
        return self.url + '/preview/x/?open=ticket'

    def close(self):
        self.closed = True


def test_preview_serves_until_sigterm(tmp_path):
    graph = selection([('Intro', ('presentation',), ('Courses',))])
    current = SimpleNamespace(manifest={'targets': {'presentation': {'status': 'fresh'}}})
    export = SimpleNamespace(publisher=SimpleNamespace(published=lambda *a, **k: current), sessions=None)
    with connected(graph, export), patch('app.presentation.native_preview.NativePreviewService', Service):
        later(signal.SIGTERM)
        code, out, err = run('preview', 'Intro', '--port', '8765', config=write_settings(tmp_path))
    assert code == 143
    assert 'Preview: http://127.0.0.1:8765/preview/x/?open=ticket' in out
    assert Service.last.closed and Service.last.port == 8765
