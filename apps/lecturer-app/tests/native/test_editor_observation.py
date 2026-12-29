"""Capture snapshot during Edit lecture, with controlled ordering of native reads."""
from concurrent.futures import ThreadPoolExecutor
from threading import Event
from types import SimpleNamespace

import pytest

from app.native_processor import NativeProcessor
from app.watcher.page_monitor import DependencyProbe, PageMonitor
from catalog_roots import PUBLIC_CATALOG
import test_target_snapshot as snapshot_fixture


@pytest.mark.parametrize("initial", [False, True])
def test_unrelated_burst_during_capture_preserves_independent_observation(
    tmp_path, monkeypatch, initial
):
    case = snapshot_fixture.TargetSnapshotTests()
    case.setUp()
    key = case.identity.key
    processor = NativeProcessor(
        case.repo, tmp_path / "out", template_roots=[PUBLIC_CATALOG]
    )
    ui = SimpleNamespace(
        selected_keys=lambda: [key], processor=lambda: processor, repository=case.repo
    )
    monitor = PageMonitor(ui)
    monitor.keys = [key]
    changes, calls = [], []
    capture = DependencyProbe.capture_rows
    captured, release = Event(), Event()

    def delayed(*args, **kwargs):
        calls.append(1)
        result = capture(*args, **kwargs)
        if len(calls) == 1:
            captured.set()
            assert release.wait(5)
        return result

    try:
        assert monitor.check_for_changes() == []
        monitor.change_callback = changes.append
        monkeypatch.setattr(DependencyProbe, "capture_rows", delayed)
        with ThreadPoolExecutor(1) as pool:
            future = pool.submit(monitor.check_for_changes)
            try:
                assert captured.wait(5)
                for i in range(10):
                    monitor._notice(
                        monitor.stop,
                        matches=lambda _: False,
                        initial=initial and i == 0,
                    )
            finally:
                release.set()
            assert future.result(timeout=5) == []
        assert monitor.notice_batches == 10
        assert len(calls) == 1
        assert monitor.rescan.is_set() == initial
        if monitor.rescan.is_set():
            assert (
                monitor.check_for_changes(
                    monitor._wait_for_poll(monitor.stop, monitor.rescan)
                )
                == []
            )
        assert (
            not monitor.rescan.is_set()
            and not changes
            and len(calls) == (2 if initial else 1)
        )

        # No notice accompanies this edit. Polling still has to discover it.
        case.host.by_uuid[case.roles["text"]]["title"] += " Unannounced edit"
        assert monitor.check_for_changes() == [key]
        assert changes == [[key]]
    finally:
        release.set()
        case.doCleanups()


@pytest.mark.parametrize(
    "boundary, next_start, row",
    [
        ("same", 1.9, 4),
        ("session", 0.7, 3),
        ("selection", 0.7, 3),
        ("template", 0.7, 3),
        ("scan", 0.7, None),
        ("files", 0.7, 3),
        ("already-visible", 0.7, 3),
        ("long-debounce", 2.6, 3),
    ],
)
def test_repeated_supersession_paces_only_matching_unpublished_edits(
    monkeypatch, boundary, next_start, row
):
    """Run the actual worker loop with a deterministic clock and interrupted waits."""
    from app.logseq.native import AutoUpdate, ConfirmedEdit
    from app.watcher.auto_generator import AutoGenerator

    clock = [0.0]
    monkeypatch.setattr("app.watcher.auto_generator.monotonic", lambda: clock[0])
    state = SimpleNamespace(
        selected_presentations=["lecture"],
        document_only=False,
        to_generation_params=lambda: ("lecture",),
    )
    config = {"watcher": {"debounce-delay-ms": 100}}
    worker = AutoGenerator(
        SimpleNamespace(app_state=state), SimpleNamespace(config=config)
    )
    worker.is_enabled = True
    monitor = worker.page_monitor
    session = object()
    starts = []
    observed = []

    def edit(number, key="lecture", connection=session, *, files=False, scan=False):
        monitor.changes = {key: (1, files)}
        monitor.update = AutoUpdate(
            previous=monitor.update.token,
            edit=None if scan else ConfirmedEdit(key, connection, None, {"id": number}),
        )
        worker.on_pages_changed([key])

    # The wake event carries no content. Supply a newer observation during
    # the retry wait and ensure the deadline stays anchored to the last start.
    wake = worker.wake
    injected = []

    def wait(seconds):
        if wake.is_set():
            return True
        if clock[0] > 4:
            raise TimeoutError("worker did not finish")
        clock[0] += seconds
        if boundary == "same" and not injected and clock[0] >= 1.0:
            injected.append(clock[0])
            edit(4)
        return wake.is_set()

    monkeypatch.setattr(wake, "wait", wait)

    def generate(progress, current, *, cancel, completed, update):
        starts.append(clock[0])
        observed.append(update.edit.row["id"] if update.edit else None)
        if len(starts) == 3:
            worker.stop.set()
            return []
        clock[0] += 0.2
        if len(starts) == 1:
            edit(2)
        else:
            if boundary == "already-visible":
                completed(
                    SimpleNamespace(
                        job=SimpleNamespace(identity=SimpleNamespace(key="lecture")),
                        generation=SimpleNamespace(
                            manifest={"targets": {"presentation": {"status": "fresh"}}}
                        ),
                    )
                )
            if boundary == "long-debounce":
                config["watcher"]["debounce-delay-ms"] = 2000
            edit(
                3,
                "other" if boundary == "selection" else "lecture",
                object() if boundary == "session" else session,
                files=boundary == "files",
                scan=boundary == "scan",
            )
            if boundary == "template":
                worker.on_templates_changed([])
        return []

    edit(1)
    worker._work(worker.stop, generate)
    assert starts == pytest.approx([0.1, 0.4, next_start])
    assert observed == [1, 2, row]
    assert worker._burst is None
    assert worker.last_error is None
