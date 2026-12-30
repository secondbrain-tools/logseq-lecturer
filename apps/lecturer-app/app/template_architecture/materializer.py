"""Capture selected resources and materialize only snapshot-owned immutable bytes.

The cache is append-only. Collection belongs to the generation/lease owner; this
module deliberately never deletes an object that a committed output may use.
"""
from __future__ import annotations
from contextlib import contextmanager
from dataclasses import dataclass, field
import errno
import hashlib
import json
import os
from pathlib import Path
import shutil
import stat
import tempfile
from time import time_ns
from collections.abc import Mapping
from app.application.file_version import digest_outside_write_tick
from app.logseq.native import NativeDataError, plain
from app.performance import report_progress
from .models import ArtifactManifest, ArtifactType, AssetMode, ResolvedComposition


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


RESOURCE_BLOCK_SIZE = 1024 * 1024
APP_DISK_THRESHOLD = 16 * 1024 * 1024


def stream_digest(source, destination=None):
    hasher = hashlib.sha256()
    size = 0
    while block := source.read(RESOURCE_BLOCK_SIZE):
        hasher.update(block)
        size += len(block)
        if destination is not None:
            destination.write(block)
    return hasher.hexdigest(), size


def file_digest(path):
    with path.open('rb') as stream:
        return stream_digest(stream)


def safe_relative(value: str | Path) -> Path:
    path = Path(value)
    if path.is_absolute() or not path.parts or any(p in ('..', '.') for p in path.parts):
        raise NativeDataError('RESOURCE_PATH_INVALID', str(value))
    return path


def artifact_resource_path(manifest, relative_path):
    relative = safe_relative(relative_path)
    if manifest.type == ArtifactType.THEME:
        return safe_relative(Path("themes") / manifest.id / relative)
    return safe_relative(Path(manifest.output_root) / relative if manifest.output_root else relative)


def _declaration_error(code, artifact, value):
    error = NativeDataError(code, detail=f'{artifact.id} / {value}')
    error.params = {'artifact': artifact.id, 'file' if code == 'DECLARED_RESOURCE_MISSING' else 'role': str(value)}
    return error


def check_declared_resources(composition, captured):
    """Every file that a manifest names in ``resources`` is part of the captured composition."""
    files = {(r.artifact_type, r.artifact_id, r.relative_path) for r in captured.resources}
    for artifact in composition.all_artifacts:
        for role, paths in artifact.resources.items():
            paths = (paths,) if isinstance(paths, str) else paths
            if not isinstance(role, str) or not role or not isinstance(paths, (tuple, list)) or not paths:
                raise _declaration_error('DECLARED_RESOURCES_INVALID', artifact, role)
            for path in paths:
                if (artifact.type.value, artifact.id, artifact_resource_path(artifact, path)) not in files:
                    raise _declaration_error('DECLARED_RESOURCE_MISSING', artifact, path)


@dataclass(frozen=True)
class GeneratedFile:
    """Keep the digest with its immutable bytes, independent of any disk copy."""
    data: bytes
    sha256: str = field(init=False)

    def __post_init__(self):
        if not isinstance(self.data, bytes):
            raise NativeDataError('GENERATED_RESOURCE_BYTES_REQUIRED')
        object.__setattr__(self, 'sha256', digest(self.data))


@dataclass(frozen=True)
class CapturedResource:
    relative_path: Path
    data: bytes | None
    sha256: str
    artifact_id: str
    artifact_type: str
    generated: bool = False
    cache_object: Path | None = None
    stored_size: int = 0

    @property
    def size(self):
        return len(self.data) if self.data is not None else self.stored_size

    def read_bytes(self):
        if self.data is not None:
            return self.data
        data = self.cache_object.read_bytes()
        if len(data) != self.size or digest(data) != self.sha256:
            raise NativeDataError('CACHE_INTEGRITY_ERROR', self.sha256)
        return data


@dataclass(frozen=True)
class CompositionSnapshot:
    resources: tuple[CapturedResource, ...]
    manifest_bytes: tuple[tuple[str, bytes], ...]
    fingerprint: str

    @property
    def composition_fingerprint(self):return self.fingerprint

    def with_owned(self,artifact,files,*,generated=False):
        """Attach closed Lecturer-produced inputs with explicit role ownership."""
        if artifact.source is not None or artifact.type!=ArtifactType.APP or not artifact.id.startswith('lecturer-native-'):
            raise NativeDataError('INTRINSIC_INPUT_OWNER_REQUIRED')
        owned={r.relative_path:r for r in self.resources};records=[]
        for name,data in files.items():
            path=safe_relative(name)
            if not isinstance(data,bytes) or path in owned:raise NativeDataError('INTRINSIC_INPUT_PATH_COLLISION',name)
            sha256 = digest(data)
            owned[path] = CapturedResource(path, data, sha256, artifact.id, artifact.type.value, generated)
            records.append((path.as_posix(), sha256))
        descriptor=json.dumps({'id':artifact.id,'type':artifact.type.value,'resources':plain(artifact.resources),'files':sorted(records)},sort_keys=True,separators=(',',':')).encode()
        manifests=(*self.manifest_bytes,(artifact.type.value+'/'+artifact.id,descriptor))
        return CompositionSnapshot(tuple(owned.values()),manifests,digest(json.dumps({'base':self.fingerprint,'owner':artifact.id,'files':sorted(records),'manifest':digest(descriptor)},sort_keys=True,separators=(',',':')).encode()))

    def with_generated(self, generated: Mapping[str, bytes | GeneratedFile]):
        resources={r.relative_path:r for r in self.resources}
        for name, value in generated.items():
            if isinstance(value, GeneratedFile):
                data, sha256 = value.data, value.sha256
            elif isinstance(value, bytes):
                data, sha256 = value, digest(value)
            else:
                raise NativeDataError('GENERATED_RESOURCE_BYTES_REQUIRED', name)
            path = safe_relative(name)
            previous = resources.get(path)
            if previous is None or (previous.size, previous.sha256) != (len(data), sha256):
                resources[path]=CapturedResource(path,data,sha256,'lecturer','generated',True)
        fingerprint=digest(json.dumps({'base':self.fingerprint,'files':[(r.relative_path.as_posix(),r.sha256,r.artifact_id,r.artifact_type,r.generated) for r in resources.values()]},sort_keys=True,separators=(',',':')).encode())
        return CompositionSnapshot(tuple(resources.values()),self.manifest_bytes,fingerprint)


@dataclass(frozen=True)
class MaterializedFile:
    relative_path: Path
    source: Path  # Always an owned immutable cache object, never a checkout.
    target: Path
    strategy: str
    artifact_id: str
    artifact_type: str
    sha256: str
    size: int


@dataclass(frozen=True)
class MaterializationResult:
    output_dir: Path
    effective_mode: AssetMode
    files: tuple[MaterializedFile, ...]
    diagnostics: tuple[str, ...] = ()
    requested_mode: AssetMode = AssetMode.AUTO
    composition_fingerprint: str = ''
    manifest_bytes: tuple[tuple[str, bytes], ...] = ()

    def provenance(self):
        return {'requestedMode': self.requested_mode.value,
                'effectiveMode': self.effective_mode.value,
                'compositionFingerprint': self.composition_fingerprint,
                'diagnostics': list(self.diagnostics),
                'resources': [{'path': f.relative_path.as_posix(), 'sha256': f.sha256,
                               'size': f.size, 'strategy': f.strategy,
                               'cacheObject': str(f.source),
                               'artifactId': f.artifact_id, 'artifactType': f.artifact_type}
                              for f in self.files],
                'manifests': [{'artifact': name, 'sha256': digest(data)}
                              for name, data in self.manifest_bytes]}


class ImmutableResourceCache:
    def __init__(self, root: str | Path):
        self.root = Path(root).absolute()
        self.objects = self.root / 'objects' / 'sha256'
        # A user-configured mutable source directory must not be used as cache.
        for parent in [self.root, *self.root.parents]:
            if parent.is_symlink():
                raise NativeDataError('RESOURCE_CACHE_SYMLINK_ROOT')
        self.objects.mkdir(parents=True, exist_ok=True)
        if self.objects.is_symlink() or self.objects.parent.is_symlink():
            raise NativeDataError('RESOURCE_CACHE_SYMLINK_ROOT')

    @staticmethod
    def verify(path: Path, sha: str, size: int):
        try:
            mode = path.lstat().st_mode
            if not stat.S_ISREG(mode) or mode & 0o222 or file_digest(path) != (sha, size):
                raise ValueError()
        except (OSError, ValueError) as error:
            raise NativeDataError('CACHE_INTEGRITY_ERROR', sha) from error

    def put(self, data: bytes) -> Path:
        sha = digest(data)
        target = self.objects / sha
        if target.exists() or target.is_symlink():
            self.verify(target, sha, len(data))
            return target
        with self._pending() as (temporary, stream):
            stream.write(data)
            self._publish(temporary, stream, sha, len(data))
        return target

    def capture_file(self, path):
        with self._pending() as (temporary, destination):
            with _stable_source(path) as (source, before):
                sha, size = stream_digest(source, destination)
                if size != before.st_size:
                    raise NativeDataError('COMPOSITION_RESOURCES_CHANGED', str(path))
            return self._publish(temporary, destination, sha, size), sha, size

    @contextmanager
    def _pending(self):
        fd, name = tempfile.mkstemp(prefix='.pending-', dir=self.objects)
        temporary = Path(name)
        try:
            with os.fdopen(fd, 'wb') as stream:
                yield temporary, stream
        finally:
            temporary.unlink(missing_ok=True)

    def _publish(self, temporary, stream, sha, size):
        target = self.objects / sha
        if not target.exists() and not target.is_symlink():
            stream.flush()
            os.fchmod(stream.fileno(), 0o444)
            os.fsync(stream.fileno())
            try:
                # Atomic no-replace publication; no partially written object is
                # visible. The only hardlink is between two owned cache files.
                os.link(temporary, target)
            except FileExistsError:
                pass
            directory = os.open(self.objects, os.O_RDONLY | os.O_DIRECTORY)
            try:
                os.fsync(directory)
            finally:
                os.close(directory)
        self.verify(target, sha, size)
        return target


def _source_identity(info):
    return (info.st_dev, info.st_ino, info.st_mode, info.st_size, info.st_mtime_ns, info.st_ctime_ns)


def _reusable_source(version, started):
    # Admit only observations that were already stable when the read began.
    _, inode, _, _, mtime_ns, ctime_ns = version
    return bool(inode and ctime_ns) and digest_outside_write_tick(started, mtime_ns, ctime_ns)


@contextmanager
def _stable_source(path):
    try:
        fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        with os.fdopen(fd, 'rb') as stream:
            before = os.fstat(stream.fileno())
            if not stat.S_ISREG(before.st_mode):
                raise NativeDataError('RESOURCE_REGULAR_FILE_REQUIRED', str(path))
            yield stream, before
            after = os.fstat(stream.fileno())
            if (_source_identity(before) != _source_identity(after)
                    or _source_identity(after) != _source_identity(path.lstat())):
                raise NativeDataError('COMPOSITION_RESOURCES_CHANGED', str(path))
    except OSError as error:
        raise NativeDataError('RESOURCE_READ_FAILED', str(path)) from error


class TemplateMaterializer:
    def __init__(self, *, preserve_manifests=False, cache_dir: str | Path | None = None,
                 max_bytes=512 * 1024 * 1024, verify_hashes=False, verify_cache_object=None, resource_cache=None, monitored_roots=()):
        self.monitored_roots = monitored_roots
        self.resource_cache = resource_cache
        self.verify_hashes = verify_hashes
        self.preserve_manifests = preserve_manifests
        self.cache_dir = cache_dir
        self.max_bytes = max_bytes
        self._verify_cache_object = verify_cache_object or ImmutableResourceCache.verify
        # Verified source versions: path+source identity -> captured immutable
        # object with its own independently verified version. Infrastructure
        # state only; a miss, stale association or strict verification falls
        # back to the streamed capture.
        self._file_versions: dict[tuple[str, tuple], tuple] = {}

    def _capture_spilled(self, cache: ImmutableResourceCache, entry: Path):
        """Capture a large selected file, reusing a verified unchanged version."""
        key = str(entry.absolute())
        identity = None
        try:
            fd = os.open(key, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        except OSError:
            fd = None
        if fd is not None:
            with os.fdopen(fd, 'rb') as stream:
                before = os.fstat(stream.fileno())
                after = os.fstat(stream.fileno())
                if stat.S_ISREG(before.st_mode) and _source_identity(before) == _source_identity(after):
                    identity = _source_identity(before)
                    record = self._file_versions.get((key, identity))
                    if record is not None and not self.verify_hashes:
                        obj, sha, size, object_identity = record
                        try:
                            obj_info = obj.lstat()
                            if (stat.S_ISREG(obj_info.st_mode) and not obj_info.st_mode & 0o222
                                    and _source_identity(obj_info) == object_identity
                                    and identity == _source_identity(entry.lstat())):
                                return obj, sha, size
                        except OSError:
                            pass
        started = time_ns()
        obj, sha, size = cache.capture_file(entry)
        try:
            closed_fd = os.open(key, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
            with os.fdopen(closed_fd, 'rb') as stream:
                confirmed = os.fstat(stream.fileno())
        except OSError:
            return obj, sha, size
        if _source_identity(confirmed) == identity:
            object_identity = _source_identity(obj.lstat())
            self._verify_cache_object(obj, sha, size)
            if object_identity != _source_identity(obj.lstat()):
                raise NativeDataError('CACHE_INTEGRITY_ERROR', sha)
            if _reusable_source(identity, started):
                self._file_versions[(key, identity)] = (obj, sha, size, object_identity)
                while len(self._file_versions) > 64:
                    self._file_versions.pop(next(iter(self._file_versions)))
        return obj, sha, size

    def _capture_once(self, composition):
        resources = []
        manifests = []
        total = 0
        cache = None
        artifacts = (*composition.all_artifacts, *((composition.preset,) if composition.preset else ()))
        reuse = self.resource_cache if not self.verify_hashes and not self.monitored_roots else None
        key = ('template-resources', tuple((m.type.value, m.id, m.source) for m in artifacts))
        previous = (reuse.get(key) or {}) if reuse is not None else {}
        versions = {}
        started = time_ns()
        for manifest in artifacts:
            if manifest.manifest_path is not None:
                data = self._read_regular(manifest.manifest_path)
                if self.verify_hashes and digest(data) != manifest.manifest_sha256:
                    raise NativeDataError('COMPOSITION_MANIFEST_CHANGED', manifest.id)
                manifests.append((f'{manifest.type.value}/{manifest.id}', data))
            if manifest.source is None:
                continue
            source = manifest.source.absolute()
            if source.is_symlink() or any(parent.is_symlink() for parent in source.parents):
                raise NativeDataError('RESOURCE_SOURCE_SYMLINK', manifest.id)
            if not source.exists():
                raise NativeDataError('RESOURCE_SOURCE_MISSING', manifest.id)
            entries = [source] if source.is_file() else sorted(source.rglob('*'))
            for entry in entries:
                relative = Path(entry.name) if source.is_file() else entry.relative_to(source)
                if any(part in {'node_modules', '.git', '.pnpm', '__pycache__', '.pytest_cache'} for part in relative.parts):
                    continue
                if any(part=='.env' or part.startswith('.env.') for part in relative.parts):continue
                if manifest.include_paths is not None and relative.as_posix() not in manifest.include_paths:continue
                if entry.is_symlink():
                    raise NativeDataError('RESOURCE_SOURCE_SYMLINK', str(entry))
                if entry.is_dir():
                    continue
                if not self.preserve_manifests and manifest.include_paths is None and entry.name in {'manifest.yaml', 'manifest.yml', 'manifest.json'}:
                    continue
                if self._should_skip_entry(manifest, relative):
                    continue
                path = artifact_resource_path(manifest, relative)
                remaining = self.max_bytes - total
                spill = self.cache_dir is not None and manifest.type == ArtifactType.APP
                if spill and entry.stat().st_size > min(remaining, APP_DISK_THRESHOLD):
                    if cache is None:
                        cache = ImmutableResourceCache(self.cache_dir)
                    obj, sha, size = self._capture_spilled(cache, entry)
                    resource = CapturedResource(path, None, sha, manifest.id, manifest.type.value,
                                                self._generated(entry), obj, size)
                else:
                    limit = min(remaining, APP_DISK_THRESHOLD) if spill else remaining
                    version = _source_identity(entry.lstat()) if reuse is not None else None
                    record = previous.get(entry)
                    if record and record[0] == version and len(record[1]) <= limit:
                        _, data, sha = record
                    else:
                        data = self._read_regular(entry, limit=limit)
                        sha = digest(data)
                    if reuse is not None:
                        if version != _source_identity(entry.lstat()):
                            raise NativeDataError('COMPOSITION_RESOURCES_CHANGED', str(entry))
                        if _reusable_source(version, started):
                            versions[entry] = (version, data, sha)
                    total += len(data)
                    resource = CapturedResource(path, data, sha, manifest.id,
                                                manifest.type.value, self._generated(entry))
                resources.append(resource)
        if reuse is not None:
            reuse.put(key, versions, size=total)
        return tuple(resources), tuple(manifests)

    def capture(self, composition: ResolvedComposition, *, generated: Mapping[str, bytes] | None = None):
        cache = self.resource_cache
        monitored = (cache is not None and self.monitored_roots and not self.verify_hashes and generated is None
                     and self._covered(composition))
        if monitored:
            key = ('monitored-resources', self.cache_dir, composition.requested_output)
            previous = cache.get(key)
            # A resolver returns the identical object only for an unchanged
            # monitor revision, target and normalized design selection.
            if previous is not None and previous[0] is composition:
                snapshot = previous[1]
                for resource in snapshot.resources:
                    if resource.cache_object is not None:
                        if not resource.cache_object.exists():
                            break  # Capture the missing object from source again.
                        self._verify_cache_object(resource.cache_object, resource.sha256, resource.size)
                else:
                    report_progress(f'{composition.requested_output}: reused monitored template resources')
                    return snapshot
        first = self._capture_once(composition)
        if self.verify_hashes:
            second = self._capture_once(composition)
            if first != second:
                raise NativeDataError('COMPOSITION_RESOURCES_CHANGED')
        # Ordered artifacts may deliberately overlay a template resource. The
        # final path owner and every selected manifest remain in provenance.
        resources = {r.relative_path: r for r in first[0]}
        for path, data in (generated or {}).items():
            if not isinstance(data, bytes):
                raise NativeDataError('GENERATED_RESOURCE_BYTES_REQUIRED', path)
            relative = safe_relative(path)
            resources[relative] = CapturedResource(relative, data, digest(data),
                                                  'lecturer', 'generated', True)
        canonical = {'target': composition.requested_output,
                     'artifacts': [(a.type.value, a.id, a.manifest_sha256) for a in composition.all_artifacts],
                     'preset': composition.preset.id if composition.preset else None,
                     'authoringDefaults': plain(composition.authoring_defaults),
                     'resources': [(r.relative_path.as_posix(), r.sha256, r.artifact_id, r.artifact_type, r.generated)
                                   for r in resources.values()],
                     'manifests': [(name, digest(data)) for name, data in first[1]]}
        fingerprint = digest(json.dumps(canonical, sort_keys=True, ensure_ascii=False,
                                        separators=(',', ':'), allow_nan=False).encode())
        snapshot = CompositionSnapshot(tuple(resources.values()), first[1], fingerprint)
        if monitored:
            size = sum(r.size for r in snapshot.resources if r.data is not None)
            size += sum(len(data) for _, data in snapshot.manifest_bytes)
            cache.put(key, (composition, snapshot), size=size)
        return snapshot

    def _covered(self, composition):
        artifacts = (*composition.all_artifacts, *((composition.preset,) if composition.preset else ()))
        for artifact in artifacts:
            for path in (artifact.source, artifact.manifest_path):
                if path is None:
                    continue
                root = next((r for r in self.monitored_roots if path.is_relative_to(r)), None)
                if root is None or any(part in {'.git', '__pycache__', 'node_modules', '.env'}
                                       or part.startswith('.env.') for part in path.relative_to(root).parts):
                    return False
        return True

    def materialize_compile_inputs(self, composition, workspace, *, snapshot: CompositionSnapshot):
        """Use regular, read-only files within the private compiler root."""
        return self.materialize(composition, workspace, mode=AssetMode.COPY, snapshot=snapshot,
                                _reuse_compile_inputs=True)

    def materialize(self, composition, output_dir, *, mode=None, publish=False,
                    snapshot: CompositionSnapshot | None = None, generated=None,
                    _reuse_compile_inputs=False, direct_stage=False):
        if snapshot is not None and generated is not None:
            raise NativeDataError('RESOURCE_SNAPSHOT_ALREADY_CAPTURED')
        snapshot = snapshot or self.capture(composition, generated=generated)
        output = Path(output_dir).absolute()
        if output.is_symlink() or any(p.is_symlink() for p in output.parents):
            raise NativeDataError('RESOURCE_OUTPUT_SYMLINK')
        output.mkdir(parents=True, exist_ok=True)
        requested = AssetMode(mode or composition.asset_mode)
        effective = requested
        diagnostics = []
        cache = ImmutableResourceCache(self.cache_dir or output.parent / '.lecturer-resource-cache')
        objects = [(r, self._cache_object(cache, r)) for r in snapshot.resources]
        if requested == AssetMode.AUTO:
            effective = AssetMode.COPY if publish else AssetMode.HYBRID
            if not publish and not self._links_available(output, cache):
                effective = AssetMode.COPY
                diagnostics.append('IMMUTABLE_LINK_COPY_FALLBACK')
        # Direct staging is private. The writer copies changed objects into its
        # journal and verifies them before installation. No link is published.
        link_stage = direct_stage and (effective != AssetMode.COPY or
                                       (requested == AssetMode.COPY and self._links_available(output, cache)))
        files = []
        created = []
        try:
            for resource, obj in objects:
                target = output / resource.relative_path
                # Reject preexisting paths and symlink ancestors; no in-place
                # mutation of a prior workspace or committed generation.
                if target.exists() or target.is_symlink():
                    raise NativeDataError('RESOURCE_OUTPUT_EXISTS', str(resource.relative_path))
                if any(p.is_symlink() for p in target.parents):
                    raise NativeDataError('RESOURCE_OUTPUT_SYMLINK')
                target.parent.mkdir(parents=True, exist_ok=True)
                strategy = 'copy' if effective == AssetMode.COPY or (effective == AssetMode.HYBRID and resource.generated) else 'symlink'
                if link_stage and resource.relative_path.as_posix() not in ('index.html', 'main.pdf'):
                    strategy = 'symlink'
                if strategy == 'symlink':
                    try:
                        os.symlink(obj, target)
                    except (OSError, NotImplementedError, AttributeError) as error:
                        raise NativeDataError('IMMUTABLE_LINK_UNAVAILABLE', str(resource.relative_path)) from error
                elif _reuse_compile_inputs and self._link_compile_input(obj, target):
                    strategy = 'hardlink'
                else:
                    with target.open('xb') as stream:
                        created.append(target)
                        with obj.open('rb') as source:
                            shutil.copyfileobj(source, stream, RESOURCE_BLOCK_SIZE)
                if strategy != 'copy':
                    created.append(target)
                if strategy == 'copy' and file_digest(target) != (resource.sha256, resource.size):
                    raise NativeDataError('RESOURCE_MATERIALIZATION_INTEGRITY_ERROR')
                files.append(MaterializedFile(resource.relative_path, obj, target, strategy,
                                             resource.artifact_id, resource.artifact_type,
                                             resource.sha256, resource.size))
        except BaseException:
            for path in reversed(created):
                path.unlink(missing_ok=True)
            raise
        fingerprint = digest(json.dumps({'snapshot': snapshot.fingerprint, 'requestedMode': requested.value,
                                         'effectiveMode': effective.value}, sort_keys=True).encode())
        return MaterializationResult(output, effective, tuple(files), tuple(diagnostics), requested,
                                     fingerprint, snapshot.manifest_bytes)

    @staticmethod
    def _link_compile_input(source, target):
        try:
            os.link(source, target, follow_symlinks=False)
        except OSError as error:
            if error.errno not in (errno.EXDEV, errno.EPERM, errno.EOPNOTSUPP, errno.ENOSYS, errno.EMLINK):
                raise
            return False
        return True

    def direct_objects(self, snapshot: CompositionSnapshot):
        """Supply private cache sources for validation by the Direct Output stage."""
        cache = ImmutableResourceCache(self.cache_dir)
        for resource in snapshot.resources:
            obj = cache.objects / resource.sha256
            if not obj.exists():
                obj = self._cache_object(cache, resource)
            # DirectStage verifies every object before the writer can use it.
            yield resource, obj

    def _cache_object(self, cache, resource):
        if resource.cache_object is None:
            return cache.put(resource.data)
        if resource.cache_object == cache.objects / resource.sha256:
            self._verify_cache_object(resource.cache_object, resource.sha256, resource.size)
            return resource.cache_object
        cache.verify(resource.cache_object, resource.sha256, resource.size)
        obj, sha, size = cache.capture_file(resource.cache_object)
        if (sha, size) != (resource.sha256, resource.size):
            raise NativeDataError('CACHE_INTEGRITY_ERROR', resource.sha256)
        return obj

    @staticmethod
    def _read_regular(path, *, limit=None):
        with _stable_source(path) as (stream, before):
            if limit is not None and before.st_size > limit:
                raise NativeDataError('RESOURCE_SNAPSHOT_SIZE_LIMIT', str(path))
            data = stream.read(before.st_size + 1)
            if len(data) != before.st_size:
                raise NativeDataError('COMPOSITION_RESOURCES_CHANGED', str(path))
            return data

    @staticmethod
    def _links_available(output, cache):
        source = cache.put(b'lecturer immutable symlink capability probe\n')
        with tempfile.TemporaryDirectory(prefix='.link-probe-', dir=output) as folder:
            link = Path(folder) / 'probe'
            try:
                os.symlink(source, link)
                return link.read_bytes() == source.read_bytes()
            except (OSError, NotImplementedError, AttributeError):
                return False

    @staticmethod
    def _generated(path):
        return path.suffix.lower() in {'.html', '.htm', '.typ', '.js', '.css', '.json', '.yaml', '.yml', '.md', '.txt', '.sh', '.py'}

    @staticmethod
    def _should_skip_entry(manifest, relative_path):
        return manifest.template_mode == 'augment' and len(relative_path.parts) == 1 and TemplateMaterializer._is_template_entrypoint(relative_path.name)

    @staticmethod
    def _is_template_entrypoint(filename):
        return filename.strip().lower() in {'presentation.html', '__presentation.html', 'presentation.typ', 'presentation_next.typ', 'presentation orig.typ'}
