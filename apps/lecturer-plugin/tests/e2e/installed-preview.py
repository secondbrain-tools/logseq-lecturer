"""Measure the installed desktop watcher. Only the isolated host supplies credentials."""
from contextlib import contextmanager
from importlib.metadata import version
import json
from pathlib import Path
import platform
import sys
from tempfile import TemporaryDirectory
from threading import current_thread, Event
from time import time_ns, perf_counter
from unittest.mock import patch

from app import native_processor
from app.artifacts.publisher import GenerationPublisher
from app.config import YamlConfig
from app.logseq.gateway import GRAPH_QUERY
from app.logseq.native import PublicationIdentity
from app.presentation.native_preview import NativePreviewService
from app.state import AppState
from app.ui.ui_calls import UiCalls
from app.watcher.auto_generator import AutoGenerator


def send(**fields):
    print(json.dumps(fields), flush=True)


def now():
    return time_ns() // 1_000_000


def measure(settings):
    with TemporaryDirectory(prefix='installed-preview-') as folder:
        config = YamlConfig(Path(folder) / 'config.yaml')
        config.config['logseq'].update(settings['api'])
        config.config['templates'].update({'root-directories': [settings['catalog']], 'only-custom-directories': True})
        config.config['watcher'].update({'poll-interval-ms': settings['watcher']['poll'],
                                         'debounce-delay-ms': settings['watcher']['debounce']})
        identity = PublicationIdentity(settings['graph'], settings['publication'])
        state = AppState(selected_presentations=[identity.key], export_directory=str(Path(folder)/'output'))
        ui = UiCalls(config, state)
        ui.gateway.connect(expected_graph_uuid=identity.graph_uuid)
        preview = NativePreviewService(ui.processor().publisher, state_root=Path(folder)/'preview').start()
        ui.preview_wakeups.add(preview)
        worker = AutoGenerator(ui, config)
        done = Event()
        stats = {}
        commits = []
        changed = worker.page_monitor.change_callback
        notify = GenerationPublisher.notify_commit
        step = native_processor.timed_step
        transport = ui.gateway._transport

        def detected(keys):
            stats['detected'] = now()
            changed(keys)

        def published(publisher, output):
            commits.append(now())
            return notify(publisher, output)

        def request(endpoint, method, args):
            start = perf_counter()
            result = transport(endpoint, method, args)
            if current_thread() is worker.thread:
                stats['requests'] = stats.get('requests', 0) + 1
                elapsed = round((perf_counter()-start)*1000, 3)
                stats['http'] = stats.get('http', 0) + elapsed
                if method == 'logseq.App.checkCurrentIsDbGraph' or (
                        method == 'logseq.DB.datascriptQuery' and args == [GRAPH_QUERY]):
                    stats['identityRequests'] = stats.get('identityRequests', 0) + 1
                    stats['identityMs'] = round(stats.get('identityMs', 0) + elapsed, 3)
            return result

        @contextmanager
        def timed(label):
            start = perf_counter()
            with step(label):
                yield
            if label in ('Read publication settings','Prepare presentation','Prepare document',
                         'Build presentation','Build document','Compile PDF','Materialize compiler inputs'):
                stats[label] = round((perf_counter()-start)*1000, 2)

        def report(event, payload):
            if event == 'started':
                stats['started'] = now()
            if event in ('completed', 'failed'):
                stats['finished'] = now()
                done.set()

        def wait():
            if not done.wait(120) or worker.last_error:
                raise RuntimeError(worker.last_error or 'Watcher timeout')
            done.clear()
            result = worker.results[-1]
            data = Path(result.build.entrypoints['document']).read_bytes()
            assert data.startswith(b'%PDF-') and result.generation.manifest['targets']['document']['status']=='fresh'
            return data

        worker.run_callback = report
        worker.page_monitor.change_callback = detected
        try:
            with patch.object(GenerationPublisher,'notify_commit',published), patch.object(
                    native_processor,'timed_step',timed), patch.object(ui.gateway,'_transport',request):
                worker.enable()
                previous = wait()
                send(url=preview.open_publication(identity), versions={'python':platform.python_version(),
                     'typst':version('typst'),'lecturer':version('logseq-lecturer')})
                for line in sys.stdin:
                    assert line.strip() == 'arm'
                    commits.clear()
                    stats.clear()
                    send(armed=True)
                    data = wait()
                    assert previous != data and len(commits)==2, commits
                    previous = data
                    stats['http'] = round(stats['http'], 2)
                    send(slides=commits[0], pdf=commits[1], **stats)
        finally:
            worker.disable()
            preview.close()
