"""Local hints and optional paired delivery for a monitored publication."""
from app.contracts import immutable
from contextlib import contextmanager
import hmac
import json
import os
from pathlib import Path
import secrets
from time import monotonic
import errno
import re
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Event, Lock, Thread


_PATH = re.compile(r'/lecturer/v1/changed(?:\?stream=([0-9a-f]{24})&first=([1-9][0-9]{0,15})&last=([1-9][0-9]{0,15})(?:&groups=((?:[0-9a-f]{2}){1,32}))?)?')



_OFFER = re.compile(r'/lecturer/v2/offer\?nonce=([a-f0-9]{32})')
_LIMIT = 128 * 1024


@contextmanager
def pairing(enabled):
    # The plugin can read its own FileStorage. Never place secrets in SDK
    # settings, a URL, a log, or the graph. Unsupported profiles use v1.
    path = None
    key = secrets.token_hex(32)
    if enabled and os.name == 'posix':
        try:
            folder = Path.home() / '.logseq'
            for name in ('', 'storages', 'logseq-lecturer'):
                folder /= name
                if name:
                    folder.mkdir(mode=0o700, exist_ok=True)
                info = folder.lstat()
                if folder.is_symlink() or info.st_uid != os.getuid() or info.st_mode & 0o002:
                    raise OSError
            file = folder / ('preview-' + secrets.token_hex(16))
            with os.fdopen(os.open(file, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), 'w') as stream:
                stream.write(key)
            path = file
        except OSError:
            pass
    try:
        yield (path.name, key.encode()) if path else None
    finally:
        if path:
            try:
                path.unlink(missing_ok=True)
            except OSError:
                pass


def _sign(key, message):
    return hmac.digest(key, message.encode(), 'sha256').hex()


class _Notice(BaseHTTPRequestHandler):
    def _local(self):
        return (self.headers.get('Host') == f'127.0.0.1:{self.server.server_port}'
                and self.headers.get('Origin') == 'lsp://logseq.com'
                and 'Transfer-Encoding' not in self.headers)

    def _reply(self, body=b''):
        self.send_response(200 if body else 204)
        self.send_header('Access-Control-Allow-Origin', 'lsp://logseq.com')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if body:
            self.wfile.write(body)

    def do_GET(self):
        match = _OFFER.fullmatch(self.path)
        if not self._local() or not match:
            return self.send_error(400)
        server = self.server
        scope = server.scope() if server.pair else None
        if not scope:
            return self._reply()
        name, key = server.pair
        session, state = scope
        ticket = secrets.token_hex(16)
        # Bind the proof to both peers' nonces and the graph. No native
        # identity or text is exposed by this unauthenticated endpoint.
        prefix = f'{match[1]}:{ticket}:{session.graph_uuid}'
        ids = [_sign(key, f'block:{prefix}:{block}') for block in state.outline]
        ids.extend(_sign(key, f'schema:{prefix}:{block}') for block in state.schema_ids)
        proof = _sign(key, 'offer:' + prefix + ':' + ','.join(ids))
        server.offer = (ticket, monotonic(), session, state)
        self._reply(json.dumps(dict(name=name, ticket=ticket, ids=ids, proof=proof)).encode())

    def _receive(self):
        server = self.server
        length = int(self.headers.get('Content-Length', '0'))
        if not server.offer or not 0 < length <= _LIMIT:
            raise ValueError
        ticket, start, session, state = server.offer
        data = self.rfile.read(length).decode()
        mac, payload = data.split('\n', 1)
        if not hmac.compare_digest(mac, _sign(server.pair[1], 'edit:' + payload)):
            raise ValueError
        value = json.loads(payload)
        match = _PATH.fullmatch(value['hint'])
        if (not match or not match[4] or match[2] != match[3] or value['ticket'] != ticket
                or monotonic() - start > 2 or value['graph'] != session.graph_uuid):
            raise ValueError
        server.offer = None
        with server.lock:
            server.enqueue(match, (session, state, immutable(value), monotonic() - start))
        self._reply()

    def do_POST(self):
        if self.path == '/lecturer/v2/edit' and self._local():
            try:
                return self._receive()
            except (ValueError, KeyError, TypeError, RecursionError):
                return self.send_error(400)
        match = _PATH.fullmatch(self.path)
        if (not match or (match[1] and int(match[2]) > int(match[3]))
                or not self._local()
                or self.headers.get('Content-Length', '0') != '0'
                or 'Transfer-Encoding' in self.headers):
            self.send_error(400)
            return
        with self.server.lock:
            self.server.enqueue(match)
        self._reply()

    def log_message(self, *args):
        pass


class _Listener(HTTPServer):
    def __init__(self, address, handler):
        super().__init__(address, handler)
        self.cursor = None
        self.seen = self.initial = False
        self.lock = Lock()
        self.groups = set()
        self.reconcile = False
        self.pending = Event()
        self.timeout = .2

        self.pair = self.offer = self.delivery = None
        self.schema_changed = False

    def enqueue(self, match, delivery=None):
        if delivery and delivery[2].get('schema') is True:
            self.schema_changed = True
        self.delivery = None if self.pending.is_set() else delivery
        previous = self.cursor
        if match[1]:
            stream, first, last = match[1], int(match[2]), int(match[3])
            # The plugin can predate this listener. Its first numbered hint
            # establishes our cursor. Only later counters have a predecessor.
            if previous is None and first != 1 and match[4] and not self.seen:
                self.initial = True
            elif (previous is None and first != 1) or (previous is not None and previous != (stream, first - 1)):
                self.reconcile = True
            self.cursor = (stream, last)
        elif previous is not None:
            self.cursor = None
            self.reconcile = True
        self.seen = True
        # A single unhinted request in a burst requires checking all known rows.
        if not match[4]:
            self.groups = None
        elif self.groups is not None:
            self.groups.update(bytes.fromhex(match[4]))
        self.pending.set()

    def take(self):
        with self.lock:
            self.pending.clear()
            reconcile, self.reconcile = self.reconcile, False
            groups, self.groups = self.groups, set()
            initial, self.initial = self.initial, False
            delivery, self.delivery = self.delivery, None
            if self.schema_changed:
                self.schema_changed = False
                return {'reconcile': True, 'schema_changed': True}
            if reconcile or (initial and not groups):
                return {'reconcile': True}
            if not groups:
                return {}
            salt = int(self.cursor[0][:8], 16)
            def matches(block):
                group = (((block ^ salt) * 0x9e3779b1) & 0xffffffff) >> 24
                return group in groups
            options = {'matches': matches}
            if initial:
                options['initial'] = True
            if delivery:
                options['delivery'] = delivery
            return options

    def get_request(self):
        connection, address = super().get_request()
        connection.settimeout(.5)
        return connection, address


def listen(stop, check, *, port=12316, status=None, scope=None):
    issue = None
    while not stop.is_set():
        try:
            server = _Listener(('127.0.0.1', port), _Notice)
            break
        except OSError as error:
            reason = 'in use' if error.errno == errno.EADDRINUSE else 'unavailable'
            message = (f'Logseq change notifications unavailable. Port {port} is {reason}. '
                       'Polling continues while Lecturer retries. '
                       'Check whether Auto-generate is on in another Lecturer window.')
            if status and message != issue:
                status(message)
            issue = message
            stop.wait(1)
    else:
        return
    with server, pairing(scope is not None) as pair:
        server.pair, server.scope = pair, scope
        if issue and status and not stop.is_set():
            status(None)
        def receive():
            while not stop.is_set():
                server.handle_request()

        thread = Thread(target=receive, daemon=True)
        thread.start()
        try:
            while not stop.is_set():
                if server.pending.wait(.2) and not stop.is_set():
                    check(**server.take())
                    stop.wait(.1)  # Bound repeated requests and merge bursts.
        finally:
            thread.join(timeout=1)
