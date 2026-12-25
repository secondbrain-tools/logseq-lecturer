"""Immutable source invalidation; never synchronize files into artifacts."""
from dataclasses import dataclass
from pathlib import Path
import os
import time
from app.application.settings import watcher_ms
from threading import Event,Thread
from app.logseq.native import fingerprint
from app.artifacts.publisher import file_digest


# A cached digest is reused only for a file whose timestamps are older than this
# margin when it was hashed. Coarse kernel and filesystem clocks can give a
# same-size rewrite in the same tick an unchanged mtime and ctime.
_RACY_MARGIN_NS = 2_000_000_000
_now = time.time_ns


def _file_version(path):
    info = path.stat()
    return info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns, info.st_ctime_ns

@dataclass(frozen=True, eq=False)
class TemplateRevision:
    """One uninterrupted observation of the monitored roots."""
    roots: tuple[Path, ...]


class TemplateMonitor:
    def __init__(self,config=None):
        self.config=config or {};self.change_callback=None;self.error_callback=None;self.is_running=False;self.stop=Event();self.thread=None;self.roots=();self.previous=None
        self._digests = {}
        self.revision = None
    def pending_revision(self):
        """Read a late first observation without waiting or crossing a restart."""
        stop = self.stop

        def read():
            revision = self.revision
            return None if stop.is_set() else revision

        return read

    def signature(self):
        def fail(error):
            raise error

        data={};observed={}
        covered = bool(self.roots)
        ignored={'.git','__pycache__','node_modules','.venv','.cache'}
        for root in self.roots:
            if not root.is_dir():
                covered = False
                data[str(root)] = 'missing'
                continue
            if root.is_symlink():
                covered = False
            paths=[]
            for directory,folders,files in os.walk(root,followlinks=False,onerror=fail):
                if '.venv' in folders or '.cache' in folders:
                    covered = False
                folders[:]=sorted(v for v in folders if v not in ignored and v!='.env' and not v.startswith('.env.'))
                paths.extend(Path(directory)/v for v in [*folders,*sorted(files)])
            for path in sorted(paths):
                if any(v in ignored or v=='.env' or v.startswith('.env.') for v in path.relative_to(root).parts):continue
                if path.is_symlink():
                    covered = False
                    data[str(path)] = 'symlink'
                    continue
                if path.is_file():
                    version = _file_version(path)
                    previous = self._digests.get(path)
                    if (previous is not None and previous[0] == version
                            and previous[2] - max(version[3], version[4]) > _RACY_MARGIN_NS):
                        digest, hashed_at = previous[1], previous[2]
                    else:
                        hashed_at = _now()
                        digest, size = file_digest(path)
                        if size != version[2] or _file_version(path) != version:
                            raise ValueError(f'TEMPLATE_WATCH_RESOURCE_CHANGED ({path})')
                    observed[path] = (version, digest, hashed_at)
                    data[str(path)] = digest
        self._digests = observed
        self._covered = covered
        return fingerprint(data)
    def start_monitoring(self,roots):
        self.stop_monitoring();self.roots=tuple(Path(p).absolute() for p in ([roots] if isinstance(roots,(str,Path)) else roots));self.previous=None;self._digests={};self.stop=Event();self.is_running=True;self.thread=Thread(target=self._run,args=(self.stop,),daemon=True);self.thread.start()
    def _observe(self, stop):
        try:
            value = self.signature()
        except Exception:
            if not stop.is_set():
                self.revision = None
            raise
        if stop.is_set():
            return
        old = self.previous
        self.previous = value
        if old != value or self.revision is None or bool(self.revision.roots) != self._covered:
            # Empty roots disable reuse when coverage is incomplete.
            self.revision = TemplateRevision(self.roots if self._covered else ())
            if old is not None and self.change_callback:
                self.change_callback([str(p) for p in self.roots])

    def _run(self,stop):
        try:
            while not stop.is_set():
                try:
                    self._observe(stop)
                except Exception as error:
                    if not stop.is_set() and self.error_callback:
                        self.error_callback(error)
                stop.wait(max(.1,watcher_ms(self.config, 'poll-interval-ms')/1000))
        finally:
            if self.stop is stop:self.is_running=False
    def stop_monitoring(self):
        self.stop.set();self.is_running=False;self.revision=None
        if self.thread:self.thread.join(timeout=2)
