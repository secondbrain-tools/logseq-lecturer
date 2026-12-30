"""Drive the real desktop watcher from a synthetic native graph for Chromium."""
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import sys
from threading import Event
from time import time
from unittest.mock import patch

root = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(root), str(root / 'tests/native')]
from test_target_snapshot import TargetSnapshotTests
from catalog_roots import PUBLIC_CATALOG
from app.config import YamlConfig
from app.state import AppState
from app.ui.ui_calls import UiCalls
from app.watcher.auto_generator import AutoGenerator
from app.presentation.native_preview import NativePreviewService
from app.native_processor import compile_bounded


def send(**data):
    print(json.dumps(data), flush=True)


@contextmanager
def measure_edit(ui, enabled):
    """Count bytes passed to file_digest and time both artifact refreshes."""
    if not enabled:
        yield
        return
    digest = hashlib.file_digest
    refresh = ui.artifact_store.refresh_entries
    hashed = 0
    refresh_ms = []

    def measure_digest(source, *args, **kwargs):
        nonlocal hashed
        hashed += os.fstat(source.fileno()).st_size
        return digest(source, *args, **kwargs)

    def measure_refresh(*args, **kwargs):
        start = time()
        result = refresh(*args, **kwargs)
        refresh_ms.append(round((time() - start) * 1000))
        return result

    with patch.object(hashlib, 'file_digest', measure_digest), patch.object(
            ui.artifact_store, 'refresh_entries', measure_refresh):
        yield
    print(f'hashed bytes {hashed}, refresh ms {refresh_ms}', file=sys.stderr, flush=True)


def main(mode):
    case = TargetSnapshotTests()
    case.setUp()
    row = case.host.by_uuid[case.roles['text']]
    case.add_choice_field('reveal_effect')
    case.choice(row, 'reveal_effect', 'fade-in')
    config = YamlConfig(case.directory / 'config.yaml')
    config.config['templates'].update({'root-directories': [str(PUBLIC_CATALOG)], 'only-custom-directories': True})
    config.config.setdefault('export', {})['keep-generations'] = mode == 'history'
    measure = os.getenv('LECTURER_MEASURE_AUTO_PREVIEW') == '1'
    if measure and os.getenv('LECTURER_TEST_WATCHER_500_250') == '1':
        config.config['watcher'].update({'poll-interval-ms': 500, 'debounce-delay-ms': 250})
    state = AppState(selected_presentations=[case.identity.key], export_directory=str(case.directory / 'output'))
    ui = UiCalls(config, state)
    ui.repository, ui.gateway = case.repo, case.gateway
    preview = NativePreviewService(ui.processor().publisher, state_root=case.directory / 'preview').start()
    ui.preview_wakeups.add(preview)
    worker = AutoGenerator(ui, config)
    done, compiling, release = Event(), Event(), Event()
    def report(event, payload):
        if event in ('completed', 'failed'):
            done.set()

    def wait():
        assert done.wait(90), 'No automatic completion'
        assert not worker.last_error, worker.last_error
        done.clear()
        return worker.results[-1]

    def pause(*args, **kwargs):
        compiling.set()
        assert release.wait(60)
        return compile_bounded(*args, **kwargs)

    worker.run_callback = report
    try:
        worker.enable()
        first = wait()
        pdf = Path(first.build.entrypoints['document'])
        send(url=preview.open_publication(case.identity))
        for command in sys.stdin:
            if command.strip() == 'stop':
                break
            before = pdf.read_bytes()
            hold = command.strip() == 'pause'
            release.clear()
            compiling.clear()
            with measure_edit(ui, measure and not hold), patch(
                    'app.native_processor.compile_bounded', pause if hold else compile_bounded):
                started = time()
                row['title'] += ' ' + command.strip()
                if hold:
                    assert compiling.wait(60), worker.last_error
                    assert pdf.read_bytes() == before
                    send(compiling=True)
                    assert sys.stdin.readline().strip() == 'release'
                    release.set()
                result = wait()
                finished = time()
            after = pdf.read_bytes()
            assert after.startswith(b'%PDF-') and after != before
            send(pdfMs=round((finished-started)*1000), startMs=round(started*1000),
                 revision=result.generation.pointer['revision'])
    finally:
        release.set()
        worker.disable()
        preview.close()
        case.doCleanups()


if __name__ == '__main__':
    main(sys.argv[1])
