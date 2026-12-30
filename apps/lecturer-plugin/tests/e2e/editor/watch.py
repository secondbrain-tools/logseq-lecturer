"""Use the branch AutoGenerator on the isolated DB. No desktop GUI or personal config."""
import sys, json, importlib, time, threading, functools, tempfile, subprocess
from pathlib import Path
from collections import Counter

cfg = json.loads(sys.stdin.readline())
site = Path("installed").resolve()
sys.meta_path[:] = [
    f
    for f in sys.meta_path
    if not getattr(f, "__module__", "").startswith("__editable__")
]
sys.path_hooks[:] = [
    f
    for f in sys.path_hooks
    if not getattr(f, "__module__", "").startswith("__editable__")
]
sys.path[:] = [p for p in sys.path if not str(p).startswith("__editable__")]
sys.path_importer_cache.clear()
importlib.invalidate_caches()
sys.path.insert(0, str(site))
import app

assert all(Path(p).resolve().is_relative_to(site) for p in app.__path__)
from app.config import YamlConfig
from app.logseq.native import PublicationIdentity
from app.state import AppState
from app.ui.ui_calls import UiCalls
from app.watcher.auto_generator import AutoGenerator
from app.logseq.change_notice import listen
from app.presentation.native_preview import NativePreviewService


def send(**fields):
    print(json.dumps(fields), flush=True)


now = lambda: int(time.time() * 1000)
with tempfile.TemporaryDirectory(prefix="auto-impact-") as folder:
    config = YamlConfig(Path(folder) / "config.yaml")
    config.config["logseq"].update(cfg["api"])
    config.config["templates"].update(
        {"root-directories": [cfg["catalog"]], "only-custom-directories": True}
    )
    assert (
        config.config["watcher"]["poll-interval-ms"] == 200
        and config.config["watcher"]["debounce-delay-ms"] == 100
    )
    identity = PublicationIdentity(cfg["graph"], cfg["publication"])
    ui = UiCalls(
        config,
        AppState(
            selected_presentations=[identity.key],
            export_directory=str(Path(folder) / "output"),
        ),
    )
    orig = ui.gateway._transport
    methods = Counter()
    failures = []

    def counted(endpoint, method, args):
        methods[method] += 1
        try:
            return orig(endpoint, method, args)
        except Exception as error:
            failures.append(
                [
                    now(),
                    method,
                    getattr(error, "code", type(error).__name__),
                    endpoint.timeout,
                ]
            )
            raise

    ui.gateway._transport = counted
    ui.gateway.connect(expected_graph_uuid=identity.graph_uuid)
    preview = NativePreviewService(
        ui.processor().publisher, state_root=Path(folder) / "preview"
    ).start()
    ui.preview_wakeups.add(preview)
    worker = AutoGenerator(
        ui, config, change_feed=functools.partial(listen, port=cfg["port"])
    )
    # Count actual scans separately from transport methods and notice batches.
    monitor = worker.page_monitor
    scans = Counter()
    check = monitor.check_for_changes

    def counted_check(*args, **kwargs):
        source = (
            "reconcile"
            if kwargs.get("reconcile")
            else (
                "notice"
                if threading.current_thread() is monitor.notice_thread
                else "background"
            )
        )
        scans[source] += 1
        return check(*args, **kwargs)

    monitor.check_for_changes = counted_check
    events = []
    ready = threading.Event()

    def report(event, payload):
        if event == "progress" and "Change check" in str(payload):
            events.append([now(), "check", str(payload)])
        if event in ("started", "completed", "failed"):
            events.append(
                [now(), event, str(payload)[:400] if event == "failed" else None]
            )
            if event != "started":
                ready.set()

    worker.run_callback = report
    pdfs = {}
    expected = (cfg.get("completeText") or "").encode()

    # Exercise the connection checks used by PresentationApp, including
    # actual session replacement. The worker deliberately cannot reconnect.
    connections = []
    stopping = threading.Event()

    def check_connection():
        previous = None
        while not stopping.wait(1):
            try:
                connected = ui.is_connected(observation_interval=1)
                current = ui.gateway.session.epoch if connected else None
            except Exception:
                current = None
            if current != previous:
                connections.append([now(), current is not None])
                previous = current

    connection = threading.Thread(target=check_connection, daemon=True)

    def status(*, opening=False):
        outputs = {}
        if worker.results:
            entries = worker.results[-1].build.entrypoints
            for key, filename in entries.items():
                data = Path(filename).read_bytes()
                if key == "document":
                    outputs["pdf"] = data.startswith(b"%PDF")
                    if outputs["pdf"] and not worker.generation_in_progress:
                        if data not in pdfs:
                            pdfs[data] = subprocess.check_output(
                                ["pdftotext", filename, "-"], timeout=15
                            )
                        text = b"".join(pdfs[data].split())
                        if expected:
                            outputs["pdf_complete"] = b"".join(expected.split()) in text
                        outputs["pdf_marker"] = b"finalmarker" in text
                        outputs["pdf_moved"] = text.count(b"unannouncedmove")
                if key == "presentation":
                    outputs["html"] = len(data)
                    if expected:
                        outputs["complete"] = expected in data
                    outputs["marker"] = b"finalmarker" in data
                    outputs["moved"] = data.count(b"unannouncedmove")
        send(
            opening=preview.open_publication(identity)
            if opening and outputs.get("html")
            else None,
            connections=connections,
            failures=failures,
            events=events,
            scans=dict(scans),
            notice_batches=worker.page_monitor.notice_batches,
            notice_issue=worker.page_monitor.notice_issue,
            methods=dict(methods),
            outputs=outputs,
            busy=worker.generation_in_progress,
            error=worker.last_error,
        )

    try:
        connection.start()
        worker.enable()
        if not ready.wait(120):
            raise RuntimeError("No initial result")
        status(opening=True)
        for line in sys.stdin:
            if line.strip() == "quit":
                break
            status()
    finally:
        stopping.set()
        worker.disable()
        connection.join(timeout=10)
        preview.close()
