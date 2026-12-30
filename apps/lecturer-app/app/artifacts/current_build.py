"""Incremental publication into a stable, self-contained filesystem build."""
from contextlib import contextmanager
from dataclasses import dataclass
import errno
import fcntl
from itertools import count
import json
import os
from pathlib import Path
import shutil
import stat
import tempfile
from time import monotonic
import unicodedata

from app.logseq.native import NativeDataError, PublicationIdentity, plain
from .filesystem import VerifiedFiles, atomic_json, directory_identity, fsync_directory, graph_key, open_regular, relative, sha
from .locations import OWNER_FILE, claim_directory, claim_parents, ownership, read_owner, require_owned, slug as _slug


@dataclass(frozen=True)
class CurrentBuild:
    directory: Path
    generation_id: str | None
    entrypoints: dict[str, str]
    files_written: int
    bytes_written: int


class BuildUpdateIncomplete(NativeDataError):
    def __init__(self, directory, cause, *, direct=False):
        super().__init__('BUILD_UPDATE_INCOMPLETE')
        prefix = 'Direct build update interrupted.' if direct else 'Generation committed.'
        self.detail = f'{prefix} Retry Generate to complete {directory}: {cause}'

    def __str__(self):
        return f'{self.code}: {self.detail}'


def _mode(path):
    try:
        return path.lstat().st_mode
    except (FileNotFoundError, NotADirectoryError):
        return 0


def _conflict(path):
    raise NativeDataError('BUILD_DESTINATION_CONFLICT', str(path))


def _directory(path):
    for parent in (*reversed(path.parents), path):
        mode = _mode(parent)
        if not mode:
            parent.mkdir(exist_ok=True)
            mode = _mode(parent)
            fsync_directory(parent.parent)
        if not stat.S_ISDIR(mode):
            _conflict(parent)


def _ancestors(paths):
    directories = set()
    for path in paths:
        for parent in path.parents:
            if not parent.parts or parent in directories:
                break  # The first visit already included all higher directories.
            directories.add(parent)
    return directories


def _rollback_files(previous_files, touched):
    """Include descendants when a replacement displaces a whole directory."""
    if not touched:
        return set()
    prefixes = {path.parts for path in touched}
    return {path for path in previous_files
            if any(path.parts[:end] in prefixes for end in range(1, len(path.parts) + 1))}


def _matches(path, record):
    return VerifiedFiles().matches(path, record, reuse=False)


@contextmanager
def _locked(path):
    fd = os.open(path, os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW | os.O_NONBLOCK, 0o600)
    with os.fdopen(fd, 'rb') as lock:
        if not stat.S_ISREG(os.fstat(lock.fileno()).st_mode):
            _conflict(path)
        fcntl.flock(lock, fcntl.LOCK_EX)
        yield


def _pdf_path(source_path, title, files, max_title_length, max_filename_bytes):
    unsafe = '/\\<>:"|?*%#'
    cleaned = ''.join(' ' if char in unsafe or char.isspace() or unicodedata.category(char).startswith('C')
                      else char for char in unicodedata.normalize('NFC', title))
    stem = ' '.join(cleaned.split()).rstrip(' .')
    if stem.lower().endswith('.pdf'):
        stem = stem[:-4]
    stem = stem.strip(' .') or 'Publication'
    if max_title_length > 0:
        stem = stem[:max_title_length].rstrip(' .')
    # Only the immediate child in the PDF directory can occupy its name.
    # A nested asset reserves that child's name even when it is a directory.
    prefix = source_path.parts[:-1]
    depth = len(prefix)
    occupied = {path.parts[depth].casefold() for path in files
                if path != source_path and len(path.parts) > depth and path.parts[:depth] == prefix}
    for number in count(1):
        suffix = '.pdf' if number == 1 else f' ({number}).pdf'
        budget = max_filename_bytes - len(suffix)
        if budget < 1:
            _conflict(source_path)
        prefix = stem.encode()[:budget].decode(errors='ignore').rstrip(' .') or 'P'
        name = prefix + suffix
        if name.casefold() not in occupied:
            return source_path.with_name(name)


@dataclass(frozen=True)
class _FolderReservation:
    name: str
    state_file: str


def _read_folder(record):
    mode = _mode(record)
    if not mode:
        return None
    if not stat.S_ISREG(mode):
        _conflict(record)
    try:
        data = json.loads(record.read_bytes())
        name = data['folder']
        state_file = data.get('stateFile', 'state.json')
        if not isinstance(name, str) or not name or not all(c.isalnum() or c == '-' for c in name):
            raise ValueError()
        if state_file not in ('state.json', 'named-state.json'):
            raise ValueError()
    except (KeyError, TypeError, ValueError):
        _conflict(record)
    return _FolderReservation(name, state_file)


def _reserve_folder(record, destination, label, fallback, identity, *, state_file='state.json'):
    saved = _read_folder(record)
    if saved is not None:
        return saved
    claimed = {
        reservation.name for owner in record.parent.parent.iterdir()
        if stat.S_ISDIR(_mode(owner)) and (reservation := _read_folder(owner / record.name)) is not None
    }
    base = _slug(label, fallback)
    compact_id = identity.replace('-', '')
    for folder in (base, f'{base}--{compact_id[:8]}', f'{base}--{compact_id}'):
        if folder not in claimed and not _mode(destination / folder):
            atomic_json(record, {'folder': folder, 'stateFile': state_file})
            return _FolderReservation(folder, state_file)
    _conflict(destination / base)


class CurrentBuildWriter:
    def __init__(self, output_directory, artifact_root, *, graph_label=None, max_pdf_title_length=0,
                 verified_files=None, verify_hashes=False):
        self.root = Path(os.path.abspath(output_directory)) / 'builds'
        self.store = Path(os.path.abspath(artifact_root))
        self.graph_label = graph_label
        self.max_pdf_title_length = max_pdf_title_length
        self.verified_files = verified_files if verified_files is not None else VerifiedFiles()
        self.verify_hashes = verify_hashes
        if self.store.is_relative_to(self.root) or (
            self.root.is_relative_to(self.store) and self.root.parent != self.store
        ):
            _conflict(self.root)

    def _destination(self, generation, state_dir):
        graph = generation.manifest['graphKey']
        publication = generation.manifest['publicationUuid']
        graph_record = state_dir.parent / 'graph-folder.json'
        publication_record = state_dir / 'publication-folder.json'
        folder = _read_folder(publication_record)
        if folder is not None:
            graph_folder = _read_folder(graph_record)
            if graph_folder is None:
                _conflict(graph_record)
            return self.root / graph_folder.name / folder.name, folder.state_file

        with _locked(self.root / '.publisher' / 'names.lock'):
            label = self.graph_label() if self.graph_label is not None else ''
            graph_folder = _reserve_folder(graph_record, self.root, label, 'graph', graph)
            # A new readable reservation owns separate state. Older ID-based
            # output and its ownership record are left on disk as-is.
            folder = _reserve_folder(publication_record, self.root / graph_folder.name,
                                     generation.manifest['displayTitle'], 'publication', publication,
                                     state_file='named-state.json')
            return self.root / graph_folder.name / folder.name, folder.state_file

    def _state_dir(self, identity):
        return self.root / '.publisher' / graph_key(identity.graph_uuid) / identity.publication_uuid

    def _layout_record(self, identity):
        return self.root / '.publisher' / f'build-{sha(identity.key.encode())}.json'

    def has_allocation(self, identity):
        return bool(_mode(self._layout_record(identity)))

    def _adopt_previous(self, generation, identity, placement):
        graph_label, ancestors, title = placement
        if graph_label is None or ancestors:
            return None
        state_dir = self._state_dir(identity)
        previous_graph = _read_folder(state_dir.parent / 'graph-folder.json')
        previous = _read_folder(state_dir / 'publication-folder.json')
        if (previous_graph is None or previous_graph.name != _slug(graph_label, 'graph')
                or previous is None or previous.name != _slug(title, 'publication')):
            return None
        graph_dir = self.root / previous_graph.name
        destination = graph_dir / previous.name
        state_path = state_dir / previous.state_file
        graph_owner = ownership(identity, 'graph')
        leaf_owner = ownership(identity, 'publication')
        if (
            not stat.S_ISDIR(_mode(graph_dir)) or not stat.S_ISDIR(_mode(destination))
            or not stat.S_ISREG(_mode(state_path))
            or (_mode(graph_dir / OWNER_FILE) and read_owner(graph_dir) != graph_owner)
            or (_mode(destination / OWNER_FILE) and read_owner(destination) != leaf_owner)
        ):
            return None
        state = json.loads(state_path.read_bytes())
        if state.get('store') != str(self.store) or not isinstance(state.get('files'), list):
            return None
        records = {record['path']: record for target in generation.manifest['targets'].values()
                   for record in target.get('dependencies', ())}

        def matches_owned_file(name):
            path = relative(name)
            if any(not stat.S_ISDIR(_mode(destination / parent))
                   for parent in path.parents if parent != Path('.')):
                return False
            record = records.get(name)
            if record is None and path.parent == Path('document') and path.suffix == '.pdf':
                record = records.get(generation.manifest['targets']['document'].get('entrypoint'))
            file = destination / path
            return record is not None and stat.S_ISREG(_mode(file)) and _matches(file, record)

        if not any(matches_owned_file(name) for name in state['files']):
            return None
        for folder, owner in ((graph_dir, graph_owner), (destination, leaf_owner)):
            if not _mode(folder / OWNER_FILE):
                atomic_json(folder / OWNER_FILE, owner)
        return destination, previous.state_file

    def _layout_destination(self, generation, identity, placement):
        record = self._layout_record(identity)
        owner = ownership(identity, 'publication')
        with _locked(record.parent / 'names.lock'):
            if _mode(record):
                if not stat.S_ISREG(_mode(record)):
                    _conflict(record)
                try:
                    value = json.loads(record.read_bytes())
                    path = relative(value['folder'])
                    state_file = value['stateFile']
                    if state_file not in ('hierarchical-state.json', 'named-state.json', 'state.json'):
                        raise ValueError()
                    if any(part.startswith('.') for part in path.parts) or value['owner'] != owner:
                        raise ValueError()
                    parents = [parent for parent in reversed(path.parents) if parent != Path('.')]
                    owners = value['parents']
                    if not isinstance(owners, list) or len(parents) != len(owners) or any(
                        not isinstance(metadata, dict) or metadata.get('graphUuid') != identity.graph_uuid
                        or metadata.get('kind') not in ('graph', 'ancestor') for metadata in owners
                    ):
                        raise ValueError()
                    for parent, metadata in zip(parents, owners):
                        self._restore_owned_directory(self.root / parent, metadata)
                    destination = self._restore_owned_directory(self.root / path, owner)
                except (KeyError, TypeError, ValueError):
                    _conflict(record)
            else:
                existing = self._adopt_previous(generation, identity, placement)
                if existing is None:
                    parent = claim_parents(self.root, identity, placement)
                    destination = claim_directory(parent, placement[2], owner)
                    state_file = 'hierarchical-state.json'
                else:
                    destination, state_file = existing
                path = destination.relative_to(self.root)
                parents = [read_owner(self.root / parent) for parent in reversed(path.parents) if parent != Path('.')]
                atomic_json(record, {'folder': path.as_posix(), 'stateFile': state_file, 'owner': owner, 'parents': parents})
            state_dir = (record.parent / 'build-state' / path if state_file == 'hierarchical-state.json'
                         else self._state_dir(identity))
            return destination, state_dir, state_file

    def _restore_owned_directory(self, path, owner):
        if not _mode(path):
            try:
                path.mkdir()
            except FileExistsError:
                pass
            else:
                atomic_json(path / OWNER_FILE, owner)
                fsync_directory(path.parent)
        return require_owned(self.root, path, owner)

    def _existing(self, identity):
        record = self._layout_record(identity)
        if not _mode(record):
            return None
        return self._layout_destination(None, identity, None)

    def publication_state(self, identity):
        location = self._existing(identity)
        if location is None:
            return None
        destination, state_dir, name = location
        state_file = state_dir / name
        recover_install(destination, state_file)
        if not _mode(state_file):
            return None
        if not stat.S_ISREG(_mode(state_file)):
            _conflict(state_file)
        state = json.loads(state_file.read_bytes())
        if state['store'] != str(self.store):
            _conflict(state_file)
        return destination, state

    @contextmanager
    def prepare(self, generation, *, placement=None, direct=False, rollback=False, reuse_staging=False, object_sources=None):
        manifest = generation.manifest
        identity = PublicationIdentity(manifest['graphUuid'], manifest['publicationUuid'])
        claimed = placement is not None or self.has_allocation(identity)
        if claimed:
            meta = self.root / '.publisher'
            _directory(meta)
            lock = self._layout_record(identity).with_suffix('.lock')
        else:
            state_dir = self._state_dir(identity)
            _directory(state_dir)
            lock = state_dir / 'lock'
        with _locked(lock):
            if claimed:
                destination, state_dir, state_file = self._layout_destination(generation, identity, placement)
                _directory(state_dir)
            else:
                destination, state_file = self._destination(generation, state_dir)
            _directory(destination.parent)
            update = _PreparedBuild(destination, state_dir, state_file, str(self.store), generation,
                                    self.max_pdf_title_length, claimed=claimed, direct=direct, rollback=rollback,
                                    verified_files=self.verified_files, verify_hashes=self.verify_hashes)
            try:
                update.reuse_staging = direct and reuse_staging
                recover_install(destination, update.state_file)
                update.prepare(object_sources=object_sources)
                yield update
            finally:
                if update.staging is not None and not update.install_started:
                    shutil.rmtree(update.staging)

    def reconcile(self, generation, *, placement=None):
        destination = self.root
        try:
            with self.prepare(generation, placement=placement) as update:
                destination = update.destination
                return update.install()
        except OSError as error:
            raise BuildUpdateIncomplete(destination, error) from error


class _PreparedBuild:
    def __init__(self, destination, state_dir, state_file, store, generation, max_pdf_title_length, *,
                 claimed=False, direct=False, rollback=False, verified_files, verify_hashes,
                 flat=False, reserved=(OWNER_FILE,)):
        self.destination = destination
        self.state_dir = state_dir
        self.state_file = state_dir / state_file
        self.store = store
        self.generation = generation
        self.max_pdf_title_length = max_pdf_title_length
        self.claimed = claimed
        self.direct = direct
        self.rollback = direct or rollback
        self.staging = None
        self.reuse_staging = False
        self.install_started = False
        self.verified_files = verified_files
        self.verify_hashes = verify_hashes
        # An Explicit build location installs the Presentation at the top and the PDF beside it.
        self.flat = flat
        self.reserved = frozenset(reserved)
        self.installed_paths = {}
        self.checked_directories = {}
        self.copy_seconds = 0.0

    def _unchanged(self, destination, record, *, info=None):
        if self.reuse_staging and not self.verify_hashes:
            if self.verified_files.unchanged(destination, record, scope=self.store, info=info):
                return True
        return self.verified_files.matches(destination, record, scope=self.store, reuse=not self.verify_hashes)

    def _read_state(self):
        mode = _mode(self.state_file)
        if not mode:
            if _mode(self.destination) and (
                not self.claimed
                or not stat.S_ISDIR(_mode(self.destination))
                or not stat.S_ISREG(_mode(self.destination / OWNER_FILE))
                or any(child.name not in self.reserved for child in self.destination.iterdir())
            ):
                _conflict(self.destination)
            return {}
        if not stat.S_ISREG(mode):
            _conflict(self.state_file)
        try:
            state = json.loads(self.state_file.read_bytes())
            if state['store'] != self.store or not isinstance(state['pending'], bool):
                raise ValueError()
            for key in ('files', 'directories'):
                if not isinstance(state[key], list):
                    raise ValueError()
                state[key] = {relative(name) for name in state[key]}
        except (KeyError, TypeError, ValueError):
            _conflict(self.state_file)
        mode = _mode(self.destination)
        if mode and not stat.S_ISDIR(mode):
            _conflict(self.destination)
        return state

    @staticmethod
    def _flat(path, pdf):
        """The installed path in a flat layout: Presentation files at the top, the PDF beside them."""
        if path.parts[0] == 'presentation' and len(path.parts) > 1:
            return Path(*path.parts[1:])
        if path == pdf:
            return Path(path.name)
        return path

    def _check_obsolete_tree(self, directory, owned_files, owned_dirs):
        if directory not in owned_dirs:
            _conflict(self.destination / directory)
        for child in (self.destination / directory).iterdir():
            path = child.relative_to(self.destination)
            mode = _mode(child)
            if stat.S_ISDIR(mode):
                self._check_obsolete_tree(path, owned_files, owned_dirs)
            elif not stat.S_ISREG(mode) or path not in owned_files:
                _conflict(child)

    def _replacement_directory(self):
        # The existing per-build writer lock covers preparation through install.
        # Only reuse an empty, owned directory. Never adopt any previous bytes.
        if self.reuse_staging:
            for child in self.state_dir.glob('stage-*'):
                if not stat.S_ISDIR(_mode(child)):
                    continue
                marker = child / '.owner'
                if (stat.S_ISREG(_mode(marker)) and marker.read_text() == self.store
                        and list(child.iterdir()) == [marker]):
                    return child
        folder = Path(tempfile.mkdtemp(prefix='stage-', dir=self.state_dir))
        (folder / '.owner').write_text(self.store)
        return folder

    def _remove_staging(self):
        for child in self.state_dir.glob('stage-*'):
            if stat.S_ISDIR(_mode(child)):
                marker = child / '.owner'
                if stat.S_ISREG(_mode(marker)) and marker.read_text() == self.store:
                    if self.reuse_staging and child == self.staging and list(child.iterdir()) == [marker]:
                        continue
                    shutil.rmtree(child)

    def _build_mode(self, path):
        for parent in reversed(path.parents):
            if stat.S_ISLNK(_mode(self.destination / parent)):
                _conflict(self.destination / parent)
        return _mode(self.destination / path)

    def prepare(self, *, object_sources=None):
        self.previous = self._read_state()
        owned_files = self.previous.get('files', set())
        owned_dirs = self.previous.get('directories', set())
        manifest = self.generation.manifest
        targets = {name: target for name, target in manifest['targets'].items() if 'entrypoint' in target}
        entrypoints = {name: relative(target['entrypoint']) for name, target in targets.items()}
        files = {relative(record['path']): record for target in targets.values() for record in target['dependencies']}
        if self.flat:
            pdf = entrypoints.get('document')
            files = {self._flat(path, pdf): record for path, record in files.items()}
            entrypoints = {name: self._flat(path, pdf) for name, path in entrypoints.items()}
            if any(path.parts[0] in self.reserved for path in files):
                _conflict(self.destination)
        if 'document' in entrypoints:
            source_pdf = entrypoints['document']
            max_bytes = os.pathconf(self.destination.parent, 'PC_NAME_MAX')
            named_pdf = _pdf_path(source_pdf, manifest['displayTitle'], files, self.max_pdf_title_length,
                                  max_bytes if max_bytes > 0 else 255)
            files[named_pdf] = files.pop(source_pdf)
            entrypoints['document'] = named_pdf
        self.installed_paths = {record['path']: path.as_posix() for path, record in files.items()}
        self.entrypoints = {name: (self.destination / path).as_posix() for name, path in entrypoints.items()}
        desired_dirs = _ancestors(files)
        self.blockers = set()
        self.create_dirs = set()
        device = self.state_dir.stat().st_dev
        existing_base = self.destination if _mode(self.destination) else self.destination.parent
        base_info = existing_base.lstat()
        if not stat.S_ISDIR(base_info.st_mode) or base_info.st_dev != device:
            _conflict(existing_base)
        if self.reuse_staging and not self.verify_hashes and existing_base == self.destination:
            self.checked_directories[existing_base] = directory_identity(base_info)
        for path in sorted(desired_dirs, key=lambda path: (len(path.parts), path)):
            destination = self.destination / path
            mode = self._build_mode(path)
            if not mode:
                self.create_dirs.add(path)
            elif stat.S_ISREG(mode) and path in owned_files:
                self.blockers.add(path)
                self.create_dirs.add(path)
            else:
                info = destination.lstat()
                if not stat.S_ISDIR(info.st_mode) or info.st_dev != device:
                    _conflict(destination)
                if destination.parent in self.checked_directories:
                    self.checked_directories[destination] = directory_identity(info)

        self.replacements = {}
        for path, record in sorted(files.items()):
            destination = self.destination / path
            info = None
            if destination.parent in self.checked_directories:
                # The directory pass already walked the entire parent chain.
                # Reuse the leaf stat only for this comparison, under the writer lock.
                try:
                    info = destination.lstat()
                    mode = info.st_mode
                except FileNotFoundError:
                    mode = 0
            else:
                mode = self._build_mode(path)
            if stat.S_ISDIR(mode):
                self._check_obsolete_tree(path, owned_files, owned_dirs)
                self.blockers.add(path)
            elif mode:
                if not stat.S_ISREG(mode) or path not in owned_files:
                    _conflict(destination)
                if self._unchanged(destination, record, info=info):
                    continue
            self.replacements[path] = record['bytes']

        self.obsolete = owned_files - files.keys() - desired_dirs
        self.old_dirs = owned_dirs - desired_dirs - files.keys()
        for path in sorted(self.obsolete | self.old_dirs):
            destination = self.destination / path
            mode = self._build_mode(path)
            if mode and not ((stat.S_ISREG(mode) and path in owned_files)
                             or (stat.S_ISDIR(mode) and path in owned_dirs)):
                _conflict(destination)

        self.records = files
        self.files = set(files)
        self.directories = (owned_dirs & desired_dirs) | self.create_dirs
        if self.replacements or self.blockers:
            started = monotonic()
            self.staging = self._replacement_directory()
            for index, path in enumerate(self.replacements):
                staged = self.staging / str(index)
                name = files[path]['path']
                obj = object_sources.get(name) if object_sources else None
                source_path = self.generation.directory / relative(name)
                if (obj is None and self.direct and not source_path.is_symlink()
                        and source_path.is_relative_to(self.generation.directory)):
                    os.replace(source_path, staged)
                    with staged.open('rb') as stream:
                        os.fsync(stream.fileno())
                else:
                    # Never move a shared cache object into the replacement directory.
                    source_file = open_regular(obj) if obj is not None else source_path.open('rb')
                    with source_file as source, staged.open('xb') as output:
                        shutil.copyfileobj(source, output)
                        output.flush()
                        os.fsync(output.fileno())
                if not _matches(staged, files[path]):
                    raise NativeDataError('BUILD_SOURCE_INTEGRITY_ERROR', str(path))
            self.copy_seconds = monotonic() - started

    def _write_state(self, files, directories, *, pending):
        state = {
            'store': self.store,
            'generationId': self.generation.manifest['generationId'],
            'revision': self.generation.pointer['revision'],
            'files': sorted(path.as_posix() for path in files),
            'directories': sorted(path.as_posix() for path in directories),
            'pending': pending,
        }
        if self.direct:
            if pending:
                state.pop('generationId')
            else:
                manifest = plain(self.generation.manifest)
                for name, installed in self.entrypoints.items():
                    target = manifest['targets'][name]
                    target['entrypoint'] = Path(installed).relative_to(self.destination).as_posix()
                    for dependency in target['dependencies']:
                        dependency['path'] = self.installed_paths.get(dependency['path'], dependency['path'])
                        dependency.update(storage='copy', cacheDigest=None)
                manifest['deliveryToken'] = manifest.pop('generationId')
                state.pop('generationId')
                state.update(direct=manifest)
        atomic_json(self.state_file, state)

    def _journal(self):
        journal = self.state_file.with_suffix('.rollback.json')
        with tempfile.TemporaryDirectory(prefix='prepare-rollback-', dir=self.state_dir, delete=False) as directory:
            backup = Path(directory)
            backups = []
            previous_files = self.previous.get('files', set())
            affected = _rollback_files(previous_files, self.replacements.keys() | self.obsolete | self.blockers)
            for path in sorted(affected):
                source = self.destination / path
                if not stat.S_ISREG(self._build_mode(path)):
                    continue
                name = str(len(backups))
                try:
                    os.link(source, backup / name)
                except OSError as error:
                    if error.errno not in (errno.EPERM, errno.EOPNOTSUPP, errno.EXDEV, errno.EMLINK, errno.ENOSYS):
                        raise
                    shutil.copy2(source, backup / name)
                    with (backup / name).open('rb') as stream:
                        os.fsync(stream.fileno())
                backups.append([path.as_posix(), name])
            fsync_directory(backup)
            previous = json.loads(self.state_file.read_bytes()) if self.previous else None
            try:
                atomic_json(journal, {
                    'backup': backup.name, 'before': previous,
                    'token': self.generation.manifest['generationId'],
                    'destination': str(self.destination), 'files': backups,
                    'replacements': [self.records[path] | {'path': path.as_posix()} for path in self.replacements],
                    'createdDirectories': [path.as_posix() for path in sorted(self.create_dirs)],
                    'oldDirectories': [path.as_posix() for path in sorted(self.previous.get('directories', set()))],
                })
            except BaseException:
                shutil.rmtree(backup)
                raise

    def _install(self, check):
        files = self.files
        dirs = self.directories
        same_generation = self.previous.get('generationId') == self.generation.manifest['generationId']
        if (same_generation and not self.previous['pending'] and not self.replacements
                and not self.obsolete and not self.old_dirs and self.destination.is_dir()):
            self._remove_staging()
            return

        if self.rollback:
            self._journal()
        self.install_started = True
        self._write_state(files | self.previous.get('files', set()),
                          dirs | self.previous.get('directories', set()), pending=True)
        if not self.destination.is_dir():
            self.destination.mkdir()
            fsync_directory(self.destination.parent)

        for index, path in enumerate(sorted(self.blockers)):
            os.replace(self.destination / path, self.staging / f'old-{index}')
            fsync_directory((self.destination / path).parent)
            fsync_directory(self.staging)

        for path in sorted(self.create_dirs, key=lambda path: (len(path.parts), path)):
            destination = self.destination / path
            destination.mkdir()
            fsync_directory(destination.parent)

        for index, path in enumerate(self.replacements):
            destination = self.destination / path
            os.replace(self.staging / str(index), destination)
            fsync_directory(destination.parent)

        for path in sorted(self.obsolete):
            destination = self.destination / path
            if stat.S_ISREG(self._build_mode(path)):
                destination.unlink()
                fsync_directory(destination.parent)

        for path in sorted(self.old_dirs, key=lambda path: (-len(path.parts), path)):
            destination = self.destination / path
            if stat.S_ISDIR(self._build_mode(path)) and not any(destination.iterdir()):
                destination.rmdir()
                fsync_directory(destination.parent)

        if check is not None:
            check()
        self._write_state(files, dirs, pending=False)
        if self.rollback:
            recover_install(self.destination, self.state_file)
        self._remove_staging()

    def install(self, *, check=None):
        # Reject a replaced parent before writing the journal or moving any files.
        for directory, expected in self.checked_directories.items():
            if directory_identity(directory.lstat()) != expected:
                _conflict(directory)
        try:
            self._install(check)
        except (OSError, NativeDataError) as error:
            if self.rollback:
                recover_install(self.destination, self.state_file)
            if isinstance(error, NativeDataError) and error.code in ('GENERATION_CANCELLED', 'NATIVE_CANCELLED', 'GENERATION_SESSION_CHANGED'):
                raise
            raise BuildUpdateIncomplete(self.destination, error, direct=self.direct) from error
        return CurrentBuild(
            self.destination, None if self.direct else self.generation.manifest['generationId'], self.entrypoints,
            len(self.replacements), sum(self.replacements.values()),
        )


def recover_install(destination, state_file):
    journal = state_file.with_suffix('.rollback.json')
    if not _mode(journal):
        return
    try:
        if not stat.S_ISREG(_mode(journal)) or not stat.S_ISDIR(_mode(destination)):
            _conflict(journal)
        data = json.loads(journal.read_bytes())
        backup_name = data['backup']
        if data['destination'] != str(destination) or not backup_name.startswith('prepare-rollback-') or len(relative(backup_name).parts) != 1:
            _conflict(journal)
        backup = journal.parent / backup_name
        state = json.loads(state_file.read_bytes()) if stat.S_ISREG(_mode(state_file)) else None
        current = (state or {}).get('direct', {}).get('deliveryToken') or (state or {}).get('generationId')
        if not ((state and not state['pending'] and current == data['token']) or state == data['before']):
            if not stat.S_ISDIR(_mode(backup)):
                _conflict(backup)
            for record in data['replacements']:
                path = destination / relative(record['path'])
                if any(stat.S_ISLNK(_mode(parent)) for parent in path.parents):
                    _conflict(path)
                if _matches(path, record):
                    path.unlink()
                    fsync_directory(path.parent)
            for name in sorted(data['createdDirectories'], key=lambda name: (-len(relative(name).parts), name)):
                path = destination / relative(name)
                if stat.S_ISDIR(_mode(path)) and not any(path.iterdir()):
                    path.rmdir()
                    fsync_directory(path.parent)
            for name in data['oldDirectories']:
                _directory(destination / relative(name))
            for name, index in data['files']:
                path = destination / relative(name)
                source = backup / relative(index)
                if not stat.S_ISREG(_mode(source)) or len(relative(index).parts) != 1:
                    _conflict(source)
                _directory(path.parent)
                if _mode(path) and not stat.S_ISREG(_mode(path)):
                    _conflict(path)
                shutil.copy2(source, backup / '.restore')
                with (backup / '.restore').open('rb') as stream:
                    os.fsync(stream.fileno())
                os.replace(backup / '.restore', path)
                fsync_directory(path.parent)
            if data['before'] is None:
                state_file.unlink(missing_ok=True)
                fsync_directory(state_file.parent)
            else:
                atomic_json(state_file, data['before'])
        journal.unlink()
        fsync_directory(journal.parent)
        if stat.S_ISDIR(_mode(backup)):
            shutil.rmtree(backup)
    except (OSError, ValueError, KeyError, TypeError) as error:
        raise BuildUpdateIncomplete(destination, error, direct=True) from error


EXPLICIT_METADATA = '.lecturer'


class ExplicitBuildWriter(CurrentBuildWriter):
    """The Current build of one Publication in an Explicit build location (direct mode only).

    The directory holds the Presentation closure with ``index.html`` at the top and the PDF beside
    it, its ownership record and, in ``.lecturer/``, the installation state and journal. It is
    neither allocated nor registered in an output directory.
    """

    def __init__(self, directory, artifact_root, *, max_pdf_title_length=0, verified_files=None,
                 verify_hashes=False):
        self.destination = Path(os.path.abspath(directory))
        self.root = self.destination / EXPLICIT_METADATA
        self.store = Path(os.path.abspath(artifact_root))
        self.graph_label = None
        self.max_pdf_title_length = max_pdf_title_length
        self.verified_files = verified_files if verified_files is not None else VerifiedFiles()
        self.verify_hashes = verify_hashes
        if self.store.is_relative_to(self.destination) or self.destination.is_relative_to(self.store):
            _conflict(self.destination)

    def _state_dir(self, identity=None):
        return self.root / 'state'

    def has_allocation(self, identity):
        return read_owner(self.destination) == ownership(identity, 'publication')

    def claim(self, identity):
        """Take the directory for ``identity`` before any write, or refuse it unchanged.

        The directory may be missing, empty, or owned by the same Publication.
        """
        mode = _mode(self.destination)
        owner = ownership(identity, 'publication')
        if mode:
            if not stat.S_ISDIR(mode):
                _conflict(self.destination)
            current = read_owner(self.destination)
            if current is None:
                if _mode(self.destination / OWNER_FILE) or any(self.destination.iterdir()):
                    _conflict(self.destination)
            elif current != owner:
                _conflict(self.destination)
            else:
                return self.destination
        _directory(self.destination)
        atomic_json(self.destination / OWNER_FILE, owner)
        fsync_directory(self.destination)
        return self.destination

    def _existing(self, identity):
        if not self.has_allocation(identity):
            return None
        return self.destination, self._state_dir(identity), 'state.json'

    @contextmanager
    def prepare(self, generation, *, placement=None, direct=False, rollback=False):
        if not direct:
            raise NativeDataError('EXPLICIT_LOCATION_REQUIRES_DIRECT')
        manifest = generation.manifest
        identity = PublicationIdentity(manifest['graphUuid'], manifest['publicationUuid'])
        if not self.has_allocation(identity):
            _conflict(self.destination)
        state_dir = self._state_dir(identity)
        _directory(state_dir)
        with _locked(state_dir / 'lock'):
            update = _PreparedBuild(self.destination, state_dir, 'state.json', str(self.store), generation,
                                    self.max_pdf_title_length, claimed=True, direct=True, rollback=rollback,
                                    verified_files=self.verified_files, verify_hashes=self.verify_hashes,
                                    flat=True, reserved=(OWNER_FILE, EXPLICIT_METADATA))
            try:
                recover_install(self.destination, update.state_file)
                update.prepare()
                yield update
            finally:
                if update.staging is not None and not update.install_started:
                    shutil.rmtree(update.staging)

    def reconcile(self, generation, *, placement=None):
        raise NativeDataError('EXPLICIT_LOCATION_REQUIRES_DIRECT')
