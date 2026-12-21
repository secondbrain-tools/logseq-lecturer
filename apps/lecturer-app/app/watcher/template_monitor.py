"""Immutable source invalidation; never synchronize files into artifacts."""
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

class TemplateMonitor:
    def __init__(self,config=None):
        self.config=config or {};self.change_callback=None;self.error_callback=None;self.is_running=False;self.stop=Event();self.thread=None;self.roots=();self.previous=None
        self._digests = {}
    def signature(self):
        data={};observed={}
        ignored={'.git','__pycache__','node_modules','.venv','.cache'}
        for root in self.roots:
            if not root.exists():data[str(root)]='missing';continue
            paths=[]
            for directory,folders,files in os.walk(root,followlinks=False):
                folders[:]=sorted(v for v in folders if v not in ignored and v!='.env' and not v.startswith('.env.'))
                paths.extend(Path(directory)/v for v in [*folders,*sorted(files)])
            for path in sorted(paths):
                if any(v in ignored or v=='.env' or v.startswith('.env.') for v in path.relative_to(root).parts):continue
                if path.is_symlink():data[str(path)]='symlink';continue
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
        return fingerprint(data)
    def start_monitoring(self,roots):
        self.stop_monitoring();self.roots=tuple(Path(p).absolute() for p in ([roots] if isinstance(roots,(str,Path)) else roots));self.previous=None;self._digests={};self.stop=Event();self.is_running=True;self.thread=Thread(target=self._run,args=(self.stop,),daemon=True);self.thread.start()
    def _run(self,stop):
        try:
            while not stop.is_set():
                try:
                    value=self.signature();old=self.previous;self.previous=value
                    if not stop.is_set() and old is not None and value!=old and self.change_callback:self.change_callback([str(p) for p in self.roots])
                except Exception as error:
                    if self.error_callback:self.error_callback(error)
                stop.wait(max(.1,watcher_ms(self.config, 'poll-interval-ms')/1000))
        finally:
            if self.stop is stop:self.is_running=False
    def stop_monitoring(self):
        self.stop.set();self.is_running=False
        if self.thread:self.thread.join(timeout=2)
