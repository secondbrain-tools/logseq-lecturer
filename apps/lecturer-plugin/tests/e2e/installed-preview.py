"""Measure the installed desktop watcher. Only the isolated host supplies credentials."""
from contextlib import contextmanager, ExitStack
from http.client import HTTPConnection
from importlib.metadata import version
import json
from pathlib import Path
import platform
import sys
from tempfile import TemporaryDirectory
from threading import current_thread, Event, local
from time import time_ns, perf_counter
from unittest.mock import patch
from urllib.parse import urlsplit

from app import native_processor
from app.artifacts import published
from app.artifacts.current_build import _PreparedBuild
from app.artifacts.direct import DirectStage
from app.artifacts.publisher import GenerationPublisher
from app.config import YamlConfig
from app.logseq.gateway import GRAPH_QUERY
from app.logseq.native import PublicationIdentity, fingerprint
from app.presentation.native_preview import NativePreviewService
from app.state import AppState
from app.ui.ui_calls import UiCalls
from app.watcher.auto_generator import AutoGenerator


def send(**fields):
    print(json.dumps(fields), flush=True)


def now():
    return time_ns() // 1_000_000


class LoopbackProbe:
    """Compare fresh and persistent sockets for one isolated worker edit."""

    def __init__(self, endpoint, reuse):
        url = urlsplit(endpoint.url)
        if url.scheme != 'http' or url.hostname != '127.0.0.1' or url.path != '/api':
            raise ValueError('Only the isolated Logseq test server is supported')
        self.endpoint = endpoint
        self.connection = HTTPConnection(url.hostname, url.port, timeout=endpoint.timeout)
        self.reuse = reuse
        self.connections = 0

    def request(self, endpoint, method, args):
        if endpoint != self.endpoint:
            raise RuntimeError('Test endpoint changed')
        if self.connection.sock is None:
            self.connections += 1
        body = json.dumps({'method': method, 'args': args}, ensure_ascii=False).encode()
        headers = {'Authorization': 'Bearer ' + endpoint.token, 'Content-Type': 'application/json'}
        if not self.reuse:
            headers['Connection'] = 'close'
        self.connection.request('POST', '/api', body, headers)
        with self.connection.getresponse() as response:
            if response.status != 200:
                raise RuntimeError(f'Unexpected HTTP status {response.status}')
            data = response.read(64 * 1024 * 1024 + 1)
            if len(data) > 64 * 1024 * 1024:
                raise RuntimeError('Oversized test response')
        if not self.reuse:
            self.connection.close()
        return json.loads(data)


@contextmanager
def profile_render(worker, expected, stats):
    """Time full renders. Compare authored slide HTML only after rendering it."""
    renderer = native_processor.PresentationRenderer
    render = renderer.render
    slide = renderer.slide
    previous = {}
    current = {}

    def time_slide(instance, node):
        if current_thread() is not worker.thread:
            return slide(instance, node)
        start = perf_counter()
        html = slide(instance, node)
        elapsed = (perf_counter() - start) * 1000
        anchor = node.occurrence.anchor
        assert anchor not in current
        current[anchor] = (html, elapsed)
        return html

    def time_render(instance, *args, **kwargs):
        if current_thread() is not worker.thread:
            return render(instance, *args, **kwargs)
        current.clear()
        start = perf_counter()
        result = render(instance, *args, **kwargs)
        stats['renderMs'] = round((perf_counter() - start) * 1000, 3)
        assert len(current) == expected
        if previous:
            assert list(previous) == list(current)
            changed = [key for key, (html, _) in current.items() if html != previous[key]]
            assert changed == [next(iter(previous))]
            stats['changedSlideMs'] = round(current[changed[0]][1], 3)
            stats['unchangedSlideMs'] = round(sum(ms for key, (_, ms) in current.items() if key not in changed), 3)
            stats['renderedSlides'] = len(current)
        previous.update({key: html for key, (html, _) in current.items()})
        return result

    with patch.object(renderer, 'slide', time_slide), patch.object(renderer, 'render', time_render):
        yield


class ReadProfile:
    """Compare completed logical queries. Never supply a result to the exporter."""

    def __init__(self, gateway):
        self.query = gateway.query
        self.observe_rows = getattr(gateway, 'observe_rows', None)
        self.active = local()
        self.stages = {}

    @contextmanager
    def capture(self, stage):
        rows = []
        self.active.rows = rows
        try:
            yield rows
        finally:
            del self.active.rows
        if stage:
            self.stages[stage] = rows

    def observe(self, query, **kwargs):
        rows = getattr(self.active, 'rows', None)
        if rows is None:
            return self.query(query, **kwargs)
        start = perf_counter()
        result = self.query(query, **kwargs)
        elapsed = (perf_counter() - start) * 1000
        key = (result.session.epoch, result.session.graph_uuid, query)
        rows.append((key, fingerprint(result.value), elapsed))
        return result

    def observe_watcher(self, terms, *, session, **kwargs):
        rows = getattr(self.active, 'rows', None)
        start = perf_counter()
        result = self.observe_rows(terms, session=session, **kwargs)
        if rows is not None:
            elapsed = (perf_counter() - start) * 1000
            key = (session.epoch, session.graph_uuid, ('observation', terms))
            rows.append((key, fingerprint(result), elapsed))
        return result

    def summary(self):
        seen = {}
        summary = {}
        for stage in ('poll', 'header', 'presentation'):
            rows = self.stages.get(stage, ())
            if stage == 'poll':
                assert rows
            identical = [ms for key, digest, ms in rows if seen.get(key) == digest]
            summary[stage] = dict(count=len(rows), ms=round(sum(ms for _, _, ms in rows), 3),
                                  repeated=sum(key in seen for key, _, _ in rows),
                                  identical=len(identical), identicalMs=round(sum(identical), 3))
            seen.update((key, digest) for key, digest, _ in rows)
        for stage, name in (('poll', 'alsoInPoll'), ('header', 'alsoInHeader')):
            keys = {key for key, _, _ in self.stages.get(stage, ())}
            summary[name] = sum(key in keys for key, _, _ in self.stages.get('presentation', ()))
        self.stages.clear()
        return summary


def measure(settings):
    with TemporaryDirectory(prefix='installed-preview-') as folder:
        config = YamlConfig(Path(folder) / 'config.yaml')
        config.config['logseq'].update(settings['api'])
        config.config['templates'].update({'root-directories': [settings['catalog']], 'only-custom-directories': True})
        html_only = settings.get('htmlOnly', False)
        intervals = {'poll-interval-ms': settings['watcher']['poll'],
                     'debounce-delay-ms': settings['watcher']['debounce']}
        if html_only:
            assert all(config.config['watcher'][key] == value for key, value in intervals.items())
        else:
            config.config['watcher'].update(intervals)
        identity = PublicationIdentity(settings['graph'], settings['publication'])
        state = AppState(selected_presentations=[identity.key], export_directory=str(Path(folder)/'output'))
        ui = UiCalls(config, state)
        ui.gateway.connect(expected_graph_uuid=identity.graph_uuid)
        preview = NativePreviewService(ui.processor().publisher, state_root=Path(folder)/'preview').start()
        ui.preview_wakeups.add(preview)
        if settings.get('notices'):
            from app.logseq.change_notice import listen
            from functools import partial
            worker = AutoGenerator(ui, config, change_feed=partial(listen, port=settings['noticePort']))
        else:
            worker = AutoGenerator(ui, config)
        done = Event()
        stats = {}
        commits = []
        changed = worker.page_monitor.change_callback
        notify = GenerationPublisher.notify_commit
        step = native_processor.timed_step
        transport = ui.gateway._transport
        probe = None

        read_direct = published.read_direct
        validate = published.validate_contract

        def read_output(writer, identity):
            if current_thread() is not worker.thread:
                return read_direct(writer, identity)
            start = perf_counter()
            result = read_direct(writer, identity)
            stats['directReads'] = stats.get('directReads', 0) + 1
            stats['directMs'] = round(stats.get('directMs', 0) + (perf_counter()-start)*1000, 3)
            return result

        def validate_output(value, name):
            if current_thread() is worker.thread and name == 'artifact-manifest.schema.json':
                stats['directValidations'] = stats.get('directValidations', 0) + 1
            return validate(value, name)

        @contextmanager
        def slide_phases():
            """Instrument only the first direct publication of an export."""
            def instrument(owner, method, key):
                original = getattr(owner, method)

                def measured(*args, **kwargs):
                    # Retained target verification can overlap the host check.
                    if current_thread() is not worker.thread and key != 'retained':
                        return original(*args, **kwargs)
                    if key == 'checks':
                        phases['checkCount'] += 1
                    start = perf_counter()
                    result = original(*args, **kwargs)
                    phases[key] += (perf_counter() - start) * 1000
                    return result

                phases[key] = 0
                return patch.object(owner, method, measured)

            phases = {'checkCount': 0}
            with ExitStack() as stack:
                for owner, method, key in (
                    (GenerationPublisher, 'check_job', 'checks'),
                    (GenerationPublisher, 'retained_source', 'retained'),
                    (DirectStage, 'copy_retained', 'carry'),
                    (DirectStage, 'validate_candidate', 'validation'),
                    (_PreparedBuild, 'prepare', 'prepare'),
                    (_PreparedBuild, 'install', 'install'),
                    (_PreparedBuild, '_journal', 'journal'),
                    (_PreparedBuild, '_write_state', 'state'),
                ):
                    stack.enter_context(instrument(owner, method, key))
                before = {key: stats.get(key, 0) for key in ('http', 'requests', 'directMs')}
                yield
                phases.update({key: stats.get(key, 0) - value for key, value in before.items()})
                stats['slidePhases'] = {key: round(value, 3) for key, value in phases.items()}

        reads = ReadProfile(ui.gateway) if settings.get('profileReads') else None
        check_for_changes = worker.page_monitor.check_for_changes

        def timed_poll(*args, **kwargs):
            start = now()
            if reads:
                with reads.capture(None) as rows:
                    changes = check_for_changes(*args, **kwargs)
                if changes:
                    reads.stages['poll'] = rows
                return changes
            changes = check_for_changes(*args, **kwargs)
            if changes:
                stats['pollStart'] = start
            return changes

        def detected(keys):
            if settings.get('notices'):
                stats['viaNotice'] = current_thread() is worker.page_monitor.notice_thread
                stats['changePath'], started, finished = worker.page_monitor.check_timing
                stats['changeCheckMs'] = round((finished - started) * 1000, 3)
            stats['detected'] = now()
            changed(keys)

        install = _PreparedBuild.install

        def record_install(build, **kwargs):
            result = install(build, **kwargs)
            stats.setdefault('replaced', []).append(sorted(path.as_posix() for path in build.replacements))
            return result

        def on_commit(publisher, output):
            commits.append(now())
            return notify(publisher, output)

        def request(endpoint, method, args):
            start = perf_counter()
            if probe is not None and current_thread() is worker.thread:
                result = probe.request(endpoint, method, args)
            else:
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
            with step(label), ExitStack() as stack:
                if reads and current_thread() is worker.thread:
                    if label == 'Read publication settings':
                        stack.enter_context(reads.capture('header'))
                    elif label == 'Prepare presentation':
                        stack.enter_context(reads.capture('presentation'))
                if settings.get('profileSlides') and label == 'Publish direct output' and not commits:
                    stack.enter_context(slide_phases())
                yield
            if settings.get('profileSlides') and label == 'Materialize output files' and not commits:
                stats['materializeSlides'] = round((perf_counter() - start) * 1000, 3)
            if label == 'Publish direct output':
                stats['publishSlides' if len(commits) == 1 else 'publishPdf'] = round((perf_counter()-start)*1000, 2)
            if label in ('Read publication settings','Prepare presentation','Prepare document',
                         'Build presentation','Build document','Compile PDF','Materialize compiler inputs'):
                stats[label] = round((perf_counter()-start)*1000, 2)

        def report(event, payload):
            if event == 'progress' and 'replanned from observed outline' in str(payload):
                stats['replanned'] = stats.get('replanned', 0) + 1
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
            if html_only:
                targets = result.generation.manifest['targets']
                assert targets['presentation']['status'] == 'fresh'
                assert targets['document']['status'] == 'disabled'
                assert set(result.build.entrypoints) == {'presentation'}
                assert not {'Prepare document', 'Build document', 'Compile PDF', 'publishPdf'}.intersection(stats)
                return Path(result.build.entrypoints['presentation']).read_bytes()
            data = Path(result.build.entrypoints['document']).read_bytes()
            assert data.startswith(b'%PDF-') and result.generation.manifest['targets']['document']['status']=='fresh'
            return data

        worker.run_callback = report
        worker.page_monitor.change_callback = detected
        try:
            with ExitStack() as stack, patch.object(published, 'read_direct', read_output), patch.object(
                    published, 'validate_contract', validate_output), patch.object(
                    GenerationPublisher,'notify_commit',on_commit), patch.object(
                    native_processor,'timed_step',timed), patch.object(ui.gateway,'_transport',request):
                if settings.get('notices'):
                    stack.enter_context(patch.object(_PreparedBuild, 'install', record_install))
                if reads:
                    stack.enter_context(patch.object(ui.gateway, 'query', reads.observe))
                    if reads.observe_rows:
                        stack.enter_context(patch.object(ui.gateway, 'observe_rows', reads.observe_watcher))
                if reads or settings.get('profileEvents'):
                    stack.enter_context(patch.object(worker.page_monitor, 'check_for_changes', timed_poll))
                if settings.get('renderSlides'):
                    stack.enter_context(profile_render(worker, settings['renderSlides'], stats))
                worker.enable()
                previous = wait()
                send(url=preview.open_publication(identity), versions={'python':platform.python_version(),
                     'typst':version('typst'),'lecturer':version('logseq-lecturer')})
                for line in sys.stdin:
                    command = line.strip()
                    assert command in ('arm', 'arm fresh', 'arm reuse', 'arm layout')
                    if command in ('arm fresh', 'arm reuse'):
                        probe = LoopbackProbe(ui.gateway.endpoint, command == 'arm reuse')
                    commits.clear()
                    if reads:
                        reads.stages.clear()
                    stats.clear()
                    # Confirmed edits can complete without any export-worker HTTP.
                    stats.update(directValidations=0, requests=0, http=0.0)
                    send(armed=True)
                    data = wait()
                    assert len(commits) == (1 if html_only else 2), commits
                    if command == 'arm layout':
                        # A slide layout can leave the document byte-identical.
                        assert 'presentation/index.html' in stats['replaced'][0], stats
                    else:
                        assert previous != data
                    if probe is not None:
                        stats['connections'] = probe.connections
                        probe.connection.close()
                        probe = None
                    if settings.get('renderSlides'):
                        assert stats['renderedSlides'] == settings['renderSlides']
                    if reads:
                        stats['queries'] = reads.summary()
                    previous = data
                    stats['http'] = round(stats['http'], 2)
                    if not html_only:
                        stats['pdf'] = commits[1]
                    send(slides=commits[0], **stats)
        finally:
            worker.disable()
            if probe is not None:
                probe.connection.close()
            preview.close()
