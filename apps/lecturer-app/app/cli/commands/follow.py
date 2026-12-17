"""watch and preview: Follow changes and Follow preview until SIGINT or SIGTERM."""
import signal
import threading
import time
from types import SimpleNamespace

from app.application import generation
from app.logseq.selection import NativeSelection

from ..composition import connect, processor
from ..output import FAILED, SIGINT, SIGTERM, USAGE, CliError, Reply
from .generate import request, selected_keys
from .publications import reference_error


class Stop:
    """Signal handling: SIGINT and SIGTERM end the loop after the current export reaches a safe point."""

    def __init__(self):
        self.event = threading.Event()
        self.code = None
        self.previous = {}

    def __enter__(self):
        for number, code in ((signal.SIGINT, SIGINT), (signal.SIGTERM, SIGTERM)):
            self.previous[number] = signal.signal(number, lambda *_args, code=code: self.set(code))
        return self

    def set(self, code):
        if self.code is None:
            self.code = code
        self.event.set()

    def __exit__(self, *_):
        for number, handler in self.previous.items():
            signal.signal(number, handler)


class _State:
    """The window-independent state ``AutoGenerator`` copies for each run."""

    def is_valid_for_generation(self):
        return True, ''


class Session:
    """The use cases ``AutoGenerator`` and ``PageMonitor`` call, for a fixed command-line selection."""

    def __init__(self, keys, plan, export, selection, console):
        self.keys = list(keys)
        self.plan = plan
        self.export = export
        self.selection = selection
        self.console = console
        self.app_state = _State()

    def selected_keys(self, state=None):
        return list(self.keys)

    def selection_label(self, key):
        return self.selection.option(key).label

    def processor(self, state=None):
        return self.export

    def generate_incremental(self, progress, app_state=None, *, cancel=None, steps=None):
        outcomes = generation.generate(self.plan, self.export, label=self.selection_label, progress=progress,
                                       cancel=cancel, require_option=lambda key: self.selection.option(key))
        return [outcome.result for outcome in outcomes]


def watch(args, settings, console):
    from app.watcher.auto_generator import AutoGenerator
    connection = connect(settings)
    keys = selected_keys(args, connection.selection)
    if not keys:
        raise CliError(FAILED, 'NO_PUBLICATIONS_SELECTED', 'No Lecture matches the selection.')
    plan = request(args, keys)
    export = processor(settings, connection)
    session = Session(keys, plan, export, connection.selection, console)
    config = SimpleNamespace(config=settings.effective,
                             get_template_root_directories=lambda absolute=False: settings.template_roots)
    generator = AutoGenerator(session, config)
    runs = {'count': 0, 'failed': 0}

    def report(event, payload):
        if event == 'started':
            console.event('started', {'reason': payload, 'text': 'Generating' + (f': {payload}' if payload else '')})
        elif event == 'progress':
            console.progress(payload)
        elif event == 'completed':
            runs['count'] += 1
            items = [{'key': r.generation.manifest['publicationUuid'], **generation.build_fields(r, direct=export.direct)} for r in payload]
            console.event('completed', {'publications': items, 'text': f'Completed at {time.strftime("%H:%M:%S")}'})
        elif event == 'failed':
            runs['count'] += 1
            runs['failed'] += 1
            console.event('failed', {'code': getattr(payload, 'code', 'EXPORT_FAILED'), 'message': str(payload)[:3000],
                                     'text': f'Failed at {time.strftime("%H:%M:%S")}: {payload}'})
    generator.run_callback = report
    with Stop() as stop:
        generator.enable()
        console.progress('Watching ' + ', '.join(session.selection_label(key) for key in keys)
                         + '. Press Ctrl+C to stop.')
        while not stop.event.wait(0.25):
            pass
        generator.disable()
    return Reply({'runs': runs['count'], 'failed': runs['failed']}, [f"Stopped after {runs['count']} runs."],
                 exit_code=stop.code or 0)


def preview(args, settings, console):
    from app.application import selection as select
    from app.presentation.native_preview import NativePreviewService
    connection = connect(settings)
    try:
        key = select.resolve_reference(connection.selection, args.reference, 'presentation')
    except select.ReferenceNotResolved as error:
        raise reference_error(error) from None
    identity = NativeSelection.identity(key)
    export = processor(settings, connection)
    server = settings.effective.get('presentation-frontend', {}).get('server', {})
    host = args.host or server.get('host') or '127.0.0.1'
    port = args.port if args.port is not None else server.get('port', 0)
    current = export.publisher.published(identity, verify_files=False)
    if current is None or current.manifest['targets']['presentation']['status'] not in ('fresh', 'stale'):
        console.progress('No completed build yet; generating ' + connection.selection.option(key).label)
        plan = generation.GenerationRequest((key,), ('presentation',))
        generation.generate(plan, export, label=lambda k: connection.selection.option(k).label,
                            progress=lambda _p, message: console.progress(message))
    try:
        service = NativePreviewService(export.publisher, sessions=export.sessions, host=host, port=port).start()
    except (OSError, ValueError) as error:
        raise CliError(USAGE, getattr(error, 'code', 'PREVIEW_START_FAILED'), f'Preview cannot start: {error}') from None
    try:
        url = service.open_publication(identity)
        console.event('serving', {'url': url, 'server': service.url, 'text': f'Preview: {url}'})
        if args.open:
            import webbrowser
            webbrowser.open(url)
        with Stop() as stop:
            while not stop.event.wait(0.25):
                pass
    finally:
        service.close()
    return Reply({'url': url, 'server': service.url}, ['Preview stopped.'], exit_code=stop.code or 0)
