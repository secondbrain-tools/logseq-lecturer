"""Desktop Preview, including headed Chromium when a test display is supplied."""
import os
from pathlib import Path
import time
from types import SimpleNamespace
from unittest.mock import Mock, patch
from uuid import uuid4

import pytest

from app.logseq.native import PublicationIdentity, NativeDataError
from app.presentation.native_preview import NativePreviewService
from app.presentation.preview_window import PreviewWindow, WindowError
from app.ui.live_server_ui import LiveServerUI
from test_generation_publisher import IDENTITY, EPOCH, FP, fill
from test_preview import preview as _preview_fixture

preview = _preview_fixture


def until(observe):
    end = time.monotonic() + 6
    while not observe():
        assert time.monotonic() < end
        time.sleep(.05)


def test_real_window_navigation_focus_close_and_isolation(preview):
    executable = os.getenv('LECTURER_TEST_CHROMIUM')
    if not executable or not os.getenv('DISPLAY'):
        pytest.skip("Requires headed LECTURER_TEST_CHROMIUM and a window manager")
    publisher, service, _ = preview
    other = PublicationIdentity(IDENTITY.graph_uuid, str(uuid4()))
    runtime = {'executable': executable}
    first, second = PreviewWindow(), PreviewWindow()

    def show(identity=IDENTITY, window=first, options=None):
        assert window.show(service, identity, options or {}, runtime)

    try:
        show()
        browser = first.browser
        profile = Path(browser.profile.name)
        target = browser.target
        grant = first.binding.grant

        def bounds():
            return browser.call('Browser.getWindowForTarget', targetId=target)

        def evaluate(expression):
            return browser.call('Runtime.evaluate', page=True, expression=expression)['result'].get('value')

        def content():
            return evaluate("document.querySelector('iframe')?.contentDocument?.body.innerText")

        until(lambda: content() == 'Complete HTML')
        window_id = bounds()['windowId']
        evaluate("location.hash = '#/7/2'")
        browser.call('Browser.setWindowBounds', windowId=window_id, bounds={'windowState': 'minimized'})
        until(lambda: bounds()['bounds']['windowState'] == 'minimized')
        show()
        until(lambda: bounds()['bounds']['windowState'] == 'normal')
        assert first.binding.grant is grant
        assert browser.current()['url'].endswith('#/7/2')
        assert not service.openings
        with pytest.raises(NativeDataError):
            show(other)
        assert content() == 'Complete HTML'
        show(window=second)
        assert second.browser.target != target
        job = publisher.begin(other, session_epoch=EPOCH, snapshot_id=str(uuid4()),
                              snapshot_fingerprint=FP, config_fingerprint=FP)
        with publisher.stage(job) as stage:
            stage.commit(fill(stage, html=b'<html>Second lecture</html>'))
        show(other)
        until(lambda: content() == 'Second lecture')
        assert first.browser.target == target and bounds()['windowId'] == window_id
        assert first.binding.grant is not grant
        previous = first.binding.grant
        show(other, options={'selection': ()})
        assert first.binding.grant is not previous
        confirmed = first.binding.grant
        show(other, options={'selection': ()})
        assert first.binding.grant is confirmed
        until(lambda: content() == 'Second lecture')
        replacement = NativePreviewService(publisher).start()
        try:
            assert first.show(replacement, other, {'selection': ()}, runtime)
            assert first.browser.target == target
            assert first.binding.grant is not confirmed
            assert replacement.opening_received(other, first.binding.grant)
            until(lambda: content() == 'Second lecture')
        finally:
            replacement.close()
        browser.call('Page.close', page=True)
        until(lambda: browser.process.poll() is not None)
        show()
        assert first.browser.target != target
        assert not profile.exists()
        first.close()
        assert second.browser.current()
    finally:
        first.close()
        second.close()


def test_browser_fallback_and_rejected_launch(preview):
    _, service, _ = preview
    app = SimpleNamespace(yaml_config=Mock(get_artifact_enabled_runtimes=lambda: ()))
    ui = LiveServerUI(app, None, None, None)
    ui.live_server = service
    with patch.object(ui, 'ensure_live_server_for_current_selection'), \
            patch('app.presentation.preview_window._resolve_chromium_executable', return_value=None), \
            patch('app.ui.live_server_ui.webbrowser.open', side_effect=[True, False]) as launch:
        assert 'Chromium unavailable' in ui.preview_presentation(IDENTITY, {}, 'single-window')
        assert launch.call_args.args[0].startswith(service.url + '/preview/')
        with pytest.raises(RuntimeError, match='default browser'):
            ui.preview_presentation(IDENTITY, {}, 'browser')


def test_uncertain_window_does_not_launch_a_duplicate(preview):
    import subprocess
    _, server, _ = preview
    window = PreviewWindow()
    window.browser = Mock()
    window.browser.process.poll.return_value = None
    window.browser.current.side_effect = WindowError()
    window.browser.process.wait.side_effect = subprocess.TimeoutExpired('chromium', .25)
    with patch('app.presentation.preview_window._Chromium') as launch, pytest.raises(WindowError):
        window.show(server, IDENTITY, {}, {})
    launch.assert_not_called()
    assert not server.openings
