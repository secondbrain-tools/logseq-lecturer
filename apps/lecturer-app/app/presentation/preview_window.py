"""Control only the Chromium app page started by this desktop, over private pipes."""
import json
import os
import selectors
import subprocess
import tempfile
import time
from threading import Lock
from typing import NamedTuple
from urllib.parse import urlsplit

from app.application.desktop_slides import preview_action
from app.application.presentation_services import Opening
from .frontend_runtime import _resolve_chromium_executable


class WindowError(RuntimeError):
    def __init__(self):
        super().__init__("Preview window did not respond. Close it and retry, or choose Browser.")


class _Chromium:
    """One child and one app page. Only the serialized desktop worker sends commands."""

    def __init__(self, executable, start_url):
        self.profile = tempfile.TemporaryDirectory(prefix="lecturer-preview-", ignore_cleanup_errors=True)
        self.sequence = 0
        self.buffer = bytearray()
        # Chromium reads descriptor 3 and writes descriptor 4. Map them in the child
        # without preexec_fn in the threaded desktop. Arguments are passed verbatim.
        try:
            self.process = subprocess.Popen(
                ["/bin/sh", "-c", 'exec 3<&0 4>&1 </dev/null >/dev/null; exec "$@"',
                 "preview", executable, "--remote-debugging-pipe", "--no-first-run",
                 "--no-default-browser-check", "--disable-background-mode",
                 "--user-data-dir=" + self.profile.name, "--app=" + start_url],
                stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                start_new_session=True, bufsize=0)
        except OSError:
            self.profile.cleanup()
            raise
        try:
            os.set_blocking(self.process.stdin.fileno(), False)
            deadline = time.monotonic() + 10
            while True:
                pages = [t for t in self.targets() if t["type"] == "page" and t["url"] == start_url]
                if len(pages) == 1:
                    break
                if len(pages) > 1 or time.monotonic() >= deadline:
                    raise WindowError()
                time.sleep(.05)
            self.target = pages[0]["targetId"]
            self.session = self.call("Target.attachToTarget", targetId=self.target, flatten=True)["sessionId"]
        except Exception:
            self.close()
            raise

    def call(self, method, *, page=False, **params):
        self.sequence += 1
        request = dict(id=self.sequence, method=method, params=params)
        if page:
            request["sessionId"] = self.session
        payload = json.dumps(request).encode() + b"\0"
        deadline = time.monotonic() + 5
        try:
            with selectors.DefaultSelector() as selector:
                selector.register(self.process.stdout, selectors.EVENT_READ)
                if self.process.stdin.write(payload) != len(payload):
                    raise WindowError()
                while True:
                    while 0 not in self.buffer:
                        if not selector.select(max(0, deadline - time.monotonic())):
                            raise WindowError()
                        data = self.process.stdout.read(65536)
                        if not data or len(self.buffer) > 4_000_000:
                            raise WindowError()
                        self.buffer.extend(data)
                    line, _, self.buffer = self.buffer.partition(b"\0")
                    message = json.loads(line)
                    if message.get("id") == self.sequence:
                        if "result" not in message:
                            raise WindowError()
                        return message["result"]
                    if time.monotonic() >= deadline:
                        raise WindowError()
        except (OSError, ValueError):
            raise WindowError() from None

    def targets(self):
        return self.call("Target.getTargets")["targetInfos"]

    def current(self):
        return next((t for t in self.targets() if t["targetId"] == self.target), None)

    def frame(self):
        return self.call("Page.getFrameTree", page=True)["frameTree"]["frame"]

    def navigate(self, url):
        result = self.call("Page.navigate", page=True, url=url)
        if result.get("errorText") or result.get("isDownload") or not result.get("loaderId"):
            raise WindowError()
        # Page.navigate acknowledges the request before the new document commits.
        # A second opening of the same URL can still show the previous document.
        deadline = time.monotonic() + 5
        while self.frame()["loaderId"] != result["loaderId"]:
            if time.monotonic() >= deadline:
                raise WindowError()
            time.sleep(.025)

    def activate(self):
        info = self.call("Browser.getWindowForTarget", targetId=self.target)
        if info["bounds"]["windowState"] == "minimized":
            self.call("Browser.setWindowBounds", windowId=info["windowId"], bounds={"windowState": "normal"})
        self.call("Page.bringToFront", page=True)

    def close(self):
        process = self.process
        process.stdin.close()
        process.stdout.close()
        try:
            process.wait(timeout=1)
        except subprocess.TimeoutExpired:
            process.terminate()
            try:
                process.wait(timeout=1)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=1)
        self.profile.cleanup()


class _Binding(NamedTuple):
    server_id: str
    identity: str
    grant: Opening
    address: str


class PreviewWindow:
    def __init__(self):
        self.lock = Lock()
        self.browser = None
        self.binding = None
        self.closed = False

    def _discard(self):
        if self.browser:
            self.browser.close()
        self.browser = self.binding = None

    def _observe(self):
        if self.browser is None:
            return None
        if self.browser.process.poll() is None:
            try:
                target = self.browser.current()
                if target:
                    return target
            except WindowError:
                # The last window may have closed just as we inspected it.
                try:
                    self.browser.process.wait(timeout=.25)
                except subprocess.TimeoutExpired:
                    raise WindowError() from None
        self._discard()
        return None

    def show(self, server, identity, options, runtime):
        """Return False only when no suitable executable is available before launch."""
        with self.lock:
            if self.closed:
                raise WindowError()
            target = self._observe()
            executable = None
            if not target:
                configured = runtime.get("executable", "auto") if runtime.get("name", "chromium") == "chromium" else "auto"
                try:
                    executable = _resolve_chromium_executable(configured) if os.name == "posix" else None
                except RuntimeError:
                    executable = None
            grant, delivery = server.prepare_opening(identity, **options)
            bound = self.binding
            matching = (target and bound and bound.server_id == server.server_id
                        and bound.identity == identity.key and bound.grant == grant
                        and urlsplit(self.browser.frame()["url"])._replace(query="", fragment="").geturl() == bound.address
                        and server.opening_active(identity, bound.grant, delivery))
            action = preview_action("single-window", window="open" if target else "absent",
                                    matching=matching, available=bool(executable))
            if action == "fallback":
                return False
            if action == "create":
                self.browser = _Chromium(executable, server.url + "/preview-window")
            if action != "activate":
                url = server.issue_opening(identity, grant)
                self.binding = None
                self.browser.navigate(url)
                deadline = time.monotonic() + 5
                while not server.opening_received(identity, grant):
                    if time.monotonic() >= deadline:
                        raise WindowError()
                    time.sleep(.025)
                self.binding = _Binding(server.server_id, identity.key, grant, url.partition("?")[0])
            self.browser.activate()
            return True

    def close(self):
        with self.lock:
            self.closed = True
            self._discard()
