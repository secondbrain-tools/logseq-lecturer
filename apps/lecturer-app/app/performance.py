"""Bounded process-local caches for pure, content-addressed computations."""
from contextlib import contextmanager
from contextvars import ContextVar
from time import monotonic
import logging
from collections import OrderedDict
from collections.abc import Mapping
from pathlib import Path
from threading import RLock
from hashlib import sha256


class ContentCache:
    def __init__(self, max_entries=32, max_bytes=64*1024*1024):
        self.max_entries=max_entries;self.max_bytes=max_bytes
        self._items=OrderedDict();self._bytes=0;self._lock=RLock()

    def clear(self):
        with self._lock:
            self._items.clear();self._bytes=0

    def get(self,key):
        with self._lock:
            item=self._items.get(key)
            if item is None:return None
            self._items.move_to_end(key)
            return item[0]

    def put_if_current(self, key, expected, replacements):
        """Install related metadata only if no foreground job replaced the base."""
        with self._lock:
            if self.get(key) is not expected:
                return False
            for name, value in replacements.items():
                self.put(name, value)
            return True

    def put(self,key,value,*,size=0,evict_first=False):
        if size>self.max_bytes:return
        with self._lock:
            old=self._items.pop(key,None)
            if old:self._bytes-=old[1]
            self._items[key]=(value,size,evict_first);self._bytes+=size
            while len(self._items)>self.max_entries or self._bytes>self.max_bytes:
                # Prefer the oldest disposable entry, including the incoming
                # entry itself if it would displace more reusable inputs.
                victim = next((k for k, item in self._items.items() if item[2]), next(iter(self._items)))
                self._bytes -= self._items.pop(victim)[1]


class ObservedMetadata(Mapping):
    """Conservatively record template reads, including dynamic iteration."""
    def __init__(self,values):self.values_map=values;self.reads=set()
    def __getitem__(self,key):
        self.reads.add(key)
        return self.values_map[key]
    def __iter__(self):
        self.reads.update(self.values_map)
        return iter(self.values_map)
    def __len__(self):return len(self.values_map)
    def __repr__(self):
        self.reads.update(self.values_map)
        return repr(dict(self.values_map))


def implementation_digest(*,verify_hashes=False):
    """Application file scanning is an explicit development option."""
    if not verify_hashes:return 'application-hash-checks-disabled'
    root=Path(__file__).parent
    digest=sha256()
    for path in sorted(root.rglob('*')):
        relative=path.relative_to(root)
        if '__pycache__' in relative.parts or not path.is_file():continue
        if path.suffix=='.py' or relative.parts[0] in ('contracts','fonts','typst-packages'):
            digest.update(relative.as_posix().encode());digest.update(sha256(path.read_bytes()).digest())
    return digest.hexdigest()


# Context-local so concurrent exports keep their own progress sink.

_progress_sink = ContextVar('export_progress_sink', default=None)


def report_progress(message):
    logging.getLogger(__name__).info(message)
    sink = _progress_sink.get()
    if sink is not None:
        sink(message)


@contextmanager
def export_progress(callback=None):
    token = _progress_sink.set(callback)
    try:
        yield
    finally:
        _progress_sink.reset(token)


@contextmanager
def timed_step(label):
    started = monotonic()
    report_progress(label + ' — started')
    try:
        yield
    except BaseException:
        report_progress(f'{label} — failed after {monotonic() - started:.2f} s')
        raise
    else:
        report_progress(f'{label} — completed in {monotonic() - started:.2f} s')
