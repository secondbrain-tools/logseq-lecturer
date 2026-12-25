"""Filesystem primitives shared by the publishing adapters."""

from collections import OrderedDict
from functools import lru_cache
import errno
import hashlib
import json
import os
from pathlib import Path
import tempfile
import stat
from threading import RLock

from app.logseq.native import NativeDataError, native_uuid, plain


def directory_identity(info):
    # Sibling file activity changes directory timestamps even on shared /tmp.
    return info.st_dev, info.st_ino, info.st_mode


def file_version(info):
    return (info.st_dev, info.st_ino, info.st_mode, info.st_size,
            info.st_mtime_ns, info.st_ctime_ns)


def open_regular(path):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    return os.fdopen(fd, 'rb')


class VerifiedFiles:
    """Bounded digest evidence for regular files in a Publishing scope."""

    def __init__(self, *, capacity=4096):
        self.capacity = capacity
        self._versions = OrderedDict()
        self._lock = RLock()

    def unchanged(self, path, record, *, scope, readonly=False, info=None):
        """Compare a current lstat result with a previously verified regular file."""
        key = (scope, path, record['sha256'], record['bytes'])
        with self._lock:
            verified = self._versions.get(key)
        if verified is None:
            return False
        if info is None:
            try:
                info = path.lstat()
            except (FileNotFoundError, NotADirectoryError):
                return False
        return (stat.S_ISREG(info.st_mode) and not (readonly and info.st_mode & 0o222)
                and file_version(info) == verified)

    def matches(self, path, record, *, scope=None, reuse=True, readonly=False):
        expected = record['sha256']
        size = record['bytes']
        key = (scope, path, expected, size)
        try:
            with open_regular(path) as source:
                before = os.fstat(source.fileno())
                if (not stat.S_ISREG(before.st_mode) or before.st_size != size
                        or (readonly and before.st_mode & 0o222)):
                    return False
                version = file_version(before)
                reuse = reuse and before.st_ino > 0 and before.st_ctime_ns > 0
                with self._lock:
                    verified = reuse and self._versions.get(key) == version
                if not verified and hashlib.file_digest(source, 'sha256').hexdigest() != expected:
                    return False
                if version != file_version(os.fstat(source.fileno())) or version != file_version(path.lstat()):
                    return False
                if reuse:
                    with self._lock:
                        self._versions[key] = version
                        self._versions.move_to_end(key)
                        if len(self._versions) > self.capacity:
                            self._versions.popitem(last=False)
                return True
        except OSError as error:
            if error.errno in (errno.ENOENT, errno.ENOTDIR, errno.ELOOP):
                return False
            raise


def canonical(value):return json.dumps(plain(value),sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def sha(data):return hashlib.sha256(data).hexdigest()
def graph_key(uuid):return sha(('native-db\0'+native_uuid(uuid)).encode())


def relative(value):
    # Only the spelling of a relative path is reusable. Every filesystem
    # lookup still checks its own root, directory identities and file version.
    if type(value) is str and len(value) <= 512:
        return _cached_relative(value)
    return _parse_relative(value)


def _parse_relative(value):
    if not isinstance(value,str) or not value or value.startswith('/') or any(c in value for c in '\\:%?#') or any(ord(c)<32 or ord(c)==127 for c in value):
        raise NativeDataError('ARTIFACT_PATH_INVALID')
    path=Path(value)
    if any(part in ('.','..') for part in value.split('/')) or any(part=='' for part in value.split('/')):
        raise NativeDataError('ARTIFACT_PATH_INVALID')
    return path


_cached_relative = lru_cache(maxsize=2048)(_parse_relative)


def fsync_directory(path):
    fd=os.open(path,os.O_RDONLY|os.O_DIRECTORY)
    try:os.fsync(fd)
    finally:os.close(fd)


def atomic_json(path,value):
    if path.is_symlink() or any(p.is_symlink() for p in path.parents):raise NativeDataError('MUTABLE_STATE_SYMLINK')
    fd,name=tempfile.mkstemp(prefix='.pending-',dir=path.parent)
    try:
        with os.fdopen(fd,'wb') as stream:
            stream.write(canonical(value));stream.flush();os.fsync(stream.fileno())
        os.replace(name,path);fsync_directory(path.parent)
    finally:
        Path(name).unlink(missing_ok=True)


