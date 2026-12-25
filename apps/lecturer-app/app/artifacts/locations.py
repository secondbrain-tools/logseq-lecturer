"""Readable directory ownership and the artifact identity-to-location registry."""
from contextlib import ExitStack, contextmanager
import fcntl
import json
import os
from itertools import count
from pathlib import Path
import stat
import unicodedata

from app.logseq.native import NativeDataError, PublicationIdentity, native_uuid

from .filesystem import atomic_json, fsync_directory, graph_key, relative

OWNER_FILE = '.lecturer-owner.json'


def _mode(path):
    try:
        return path.lstat().st_mode
    except FileNotFoundError:
        return 0


def directory(path, *, create=False):
    for folder in (*reversed(path.parents), path):
        mode = _mode(folder)
        if not mode and create:
            folder.mkdir(exist_ok=True)
            fsync_directory(folder.parent)
            mode = _mode(folder)
        if mode and not stat.S_ISDIR(mode):
            raise NativeDataError('OUTPUT_LOCATION_CONFLICT', str(folder))
    return path


@contextmanager
def lock_file(path, *, blocking=True):
    directory(path.parent, create=True)
    fd = os.open(path, os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW | os.O_NONBLOCK, 0o600)
    with os.fdopen(fd, 'rb') as stream:
        if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
            raise NativeDataError('OUTPUT_LOCATION_CONFLICT', str(path))
        flags = fcntl.LOCK_EX if blocking else fcntl.LOCK_EX | fcntl.LOCK_NB
        fcntl.flock(stream, flags)
        yield


class AutomaticClaims:
    """Hold one advisory lock per Publication for the lifetime of a desktop watcher."""

    def __init__(self):
        self._held = {}

    def select(self, root, identities):
        wanted = {root / '.auto-generate' / f'{graph_key(i.graph_uuid)}-{i.publication_uuid}.lock'
                  for i in identities}
        # Never release retained identities between edits. Roll back partial
        # acquisition if just one Lecture in the new selection is busy.
        added = {}
        with ExitStack() as rollback:
            for path in sorted(wanted - self._held.keys()):
                lease = ExitStack()
                rollback.callback(lease.close)
                try:
                    lease.enter_context(lock_file(path, blocking=False))
                except BlockingIOError as error:
                    raise NativeDataError('AUTO_GENERATE_IN_USE') from error
                added[path] = lease
            rollback.pop_all()
        self._held.update(added)
        for path in self._held.keys() - wanted:
            self._held.pop(path).close()

    def close(self):
        for lease in self._held.values():
            lease.close()
        self._held.clear()


def slug(label, fallback):
    normalized = unicodedata.normalize('NFKC', label).casefold()
    words = ''.join(c if c.isalnum() else ' ' for c in normalized).split()
    name = '-'.join(words).encode()[:64].decode(errors='ignore').rstrip('-') or fallback
    reserved = {'con', 'prn', 'aux', 'nul', *(f'{kind}{n}' for kind in ('com', 'lpt') for n in range(1, 10))}
    return f'{name}-folder' if name in reserved else name


def _name_key(name):
    return unicodedata.normalize('NFKC', name).casefold()


def ownership(identity, kind, ancestors=()):
    value = {'kind': kind, 'graphUuid': identity.graph_uuid}
    if ancestors:
        value['ancestors'] = list(ancestors)
    if kind == 'publication':
        value['publicationUuid'] = identity.publication_uuid
    return value


def read_owner(path):
    if not stat.S_ISDIR(_mode(path)):
        return None
    marker = path / OWNER_FILE
    if not stat.S_ISREG(_mode(marker)):
        return None
    try:
        return json.loads(marker.read_bytes())
    except (OSError, ValueError):
        return None


def require_owned(root, path, owner):
    directory(path)
    if not path.is_relative_to(root) or read_owner(path) != owner:
        raise NativeDataError('OUTPUT_LOCATION_CONFLICT', str(path))
    return path


def claim_directory(parent, label, owner):
    directory(parent, create=True)
    children = list(parent.iterdir())
    owned = [child for child in children if not child.name.startswith('.') and read_owner(child) == owner]
    if len(owned) > 1:
        raise NativeDataError('OUTPUT_LOCATION_CONFLICT', str(parent))
    if owned:
        return owned[0]
    occupied = {_name_key(child.name) for child in children}
    base = slug(label, owner['kind'])
    for number in count(1):
        name = base if number == 1 else f'{base}_{number}'
        if _name_key(name) in occupied:
            continue
        path = parent / name
        try:
            path.mkdir()
        except FileExistsError:
            continue
        atomic_json(path / OWNER_FILE, owner)
        fsync_directory(parent)
        return path


def claim_parents(root, identity, placement):
    graph_label, ancestors, _ = placement
    parent = root
    if graph_label is not None:
        parent = claim_directory(parent, graph_label, ownership(identity, 'graph'))
    chain = []
    for uuid, title in ancestors:
        chain.append(uuid)
        parent = claim_directory(parent, title, ownership(identity, 'ancestor', chain))
    return parent


class ArtifactLocations:
    def __init__(self, root):
        self.root = root
        self.file = root / '.publisher' / 'locations.json'
        self.marker = root / '.readable-layout.initialized'
        self._cached = None

    @staticmethod
    def key(identity):
        return f'{graph_key(identity.graph_uuid)}/{identity.publication_uuid}'

    def read(self):
        directory(self.file.parent)
        if not _mode(self.file):
            if _mode(self.marker):
                raise NativeDataError('ARTIFACT_LOCATION_INTEGRITY_ERROR')
            return {}
        if not stat.S_ISREG(_mode(self.file)):
            raise NativeDataError('ARTIFACT_LOCATION_INTEGRITY_ERROR')
        try:
            with self.file.open('rb') as stream:
                info = os.fstat(stream.fileno())
                version = (info.st_dev, info.st_ino, info.st_mtime_ns, info.st_ctime_ns, info.st_size)
                cached = self._cached
                if cached and cached[0] == version:
                    return cached[1]
                data = json.load(stream)
            records = data['publications']
            if data['version'] != 1 or not isinstance(records, dict):
                raise ValueError()
            seen = set()
            for key, record in records.items():
                identity = PublicationIdentity(record['graphUuid'], key.split('/')[-1])
                path = relative(record['path'])
                generations = record['generations']
                if (
                    self.key(identity) != key or any(part.startswith('.') for part in path.parts)
                    or _name_key(str(path)) in seen or type(record['active']) is not bool
                    or type(record['legacy']) is not bool or type(record['sequence']) is not int
                    or record['sequence'] < 0 or not isinstance(generations, dict)
                    or len(set(generations.values())) != len(generations)
                    or any(native_uuid(generation) != generation or type(number) is not int
                           or not 1 <= number <= record['sequence'] for generation, number in generations.items())
                ):
                    raise ValueError()
                seen.add(_name_key(str(path)))
        except (OSError, KeyError, TypeError, ValueError) as error:
            raise NativeDataError('ARTIFACT_LOCATION_INTEGRITY_ERROR') from error
        self._cached = (version, records)
        return records

    def _write(self, records):
        atomic_json(self.file, {'version': 1, 'publications': records})
        self._cached = None

    def record(self, identity):
        return self.read().get(self.key(identity))

    def path(self, identity, record):
        return require_owned(self.root, self.root / relative(record['path']), ownership(identity, 'publication'))

    def reserve(self, identity, placement, *, legacy):
        key = self.key(identity)
        with lock_file(self.file.with_suffix('.lock')):
            records = dict(self.read())
            if key in records:
                self.path(identity, records[key])
                return
            parent = claim_parents(self.root, identity, placement)
            path = claim_directory(parent, placement[2], ownership(identity, 'publication'))
            records[key] = {'graphUuid': identity.graph_uuid, 'path': path.relative_to(self.root).as_posix(),
                            'legacy': legacy, 'active': False, 'sequence': 0, 'generations': {}}
            self._write(records)
            if not _mode(self.marker):
                atomic_json(self.marker, {'version': 1})

    def allocate_generation(self, identity, generation_id):
        key = self.key(identity)
        with lock_file(self.file.with_suffix('.lock')):
            records = dict(self.read())
            record = records[key]
            folder = directory(self.path(identity, record) / 'generations', create=True)
            number = record['sequence'] + 1
            while _mode(folder / f'generation-{number}'):
                number += 1
            records[key] = {**record, 'sequence': number,
                            'generations': {**record['generations'], generation_id: number}}
            self._write(records)
        return folder / f'generation-{number}'

    def activate(self, identity):
        key = self.key(identity)
        with lock_file(self.file.with_suffix('.lock')):
            records = dict(self.read())
            record = records[key]
            if not record['active']:
                records[key] = {**record, 'active': True}
                self._write(records)

    def forget_generations(self, identity, generation_ids):
        key = self.key(identity)
        with lock_file(self.file.with_suffix('.lock')):
            records = dict(self.read())
            record = records[key]
            remaining = {uuid: number for uuid, number in record['generations'].items() if uuid not in generation_ids}
            if remaining != record['generations']:
                records[key] = {**record, 'generations': remaining}
                self._write(records)
