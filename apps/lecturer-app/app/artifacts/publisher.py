"""Same-filesystem immutable generations and one atomic publication pointer.

No cross-publication/global-index transaction is claimed. All mutable job/control
files sit outside generations; previews read only a validated current pointer.
"""
from __future__ import annotations
from contextlib import contextmanager, nullcontext
from dataclasses import dataclass, replace
from datetime import datetime,timezone
import fcntl
import json
import os
from pathlib import Path
import re
import shutil
import stat
from uuid import uuid4
from threading import RLock
from app.contracts import load_contracts,immutable
from app.logseq.native import PublicationIdentity,NativeDataError,native_uuid,plain
from app.template_architecture.materializer import ImmutableResourceCache, stream_digest
from app.template_architecture.materializer import file_digest as file_digest
from .validation import validate_contract
from .filesystem import VerifiedFiles, atomic_json, canonical, directory_identity, fsync_directory, graph_key, relative, sha
from .locations import ArtifactLocations, directory as safe_directory

TARGETS=('presentation','document')


def _contract_hashes():
    files = load_contracts()['manifest']['files']
    return {
        'authoring': files['authoring-contract.json'],
        'source': files['source-record-contract.json'],
        'reference': files['reference-occurrence-contract.json'],
        'artifact': files['artifact-manifest.schema.json'],
        'capability': files['capability-materialization-contract.json'],
    }


def _check_parents(path, name, parents):
    # Recheck the recorded identities at the end of each target pass.
    for parent in path.parents:
        if parent in parents:
            break
        info = parent.lstat()
        if not stat.S_ISDIR(info.st_mode):
            raise NativeDataError('ARTIFACT_DEPENDENCY_ESCAPE', name)
        parents[parent] = directory_identity(info)


def writable_tree_remove(path):
    if not path.exists():return
    for root,dirs,files in os.walk(path,followlinks=False):
        Path(root).chmod(0o700)
    shutil.rmtree(path)


@dataclass(frozen=True)
class GenerationJob:
    data: object
    placement: tuple | None = None
    cancel_event: object = None
    def __post_init__(self):
        validate_contract(self.data,'generation-job.schema.json')
        object.__setattr__(self,'data',immutable(dict(self.data)))
    @property
    def identity(self):return PublicationIdentity(self.data['graphUuid'],self.data['publicationUuid'])
    @property
    def id(self):return self.data['jobId']


@dataclass(frozen=True)
class CommittedGeneration:
    directory: Path
    pointer: object
    manifest: object
    build: object = None
    def __post_init__(self):
        object.__setattr__(self,'pointer',immutable(dict(self.pointer)))
        object.__setattr__(self,'manifest',immutable(dict(self.manifest)))


class GenerationPublisher:
    def __init__(self,root,*,cache_roots=(),session_validator=None,local_session_validator=None,on_commit=None,fault_hook=None,build_writer=None,
                 verify_hashes=False):
        self.root=Path(root).absolute();self.cache_roots=tuple(Path(p).absolute() for p in cache_roots)
        if self.root.is_symlink() or any(p.is_symlink() for p in self.root.parents):
            raise NativeDataError('ARTIFACT_ROOT_SYMLINK')
        self.root.mkdir(parents=True,exist_ok=True)
        for cache_root in self.cache_roots:ImmutableResourceCache(cache_root)
        self.local_session_validator = local_session_validator
        self.session_validator=session_validator;self.on_commit=on_commit;self.fault_hook=fault_hook
        self.build_writer=build_writer
        self.locations = ArtifactLocations(self.root)
        self.notification_errors=[];self._job_locks={};self._active_stages=set();self._locks={}
        self.verified_files = build_writer.verified_files if build_writer is not None else VerifiedFiles()
        self.verify_hashes = verify_hashes or (build_writer is not None and build_writer.verify_hashes)

    def _legacy_directory(self, identity):
        path = safe_directory(self.root / graph_key(identity.graph_uuid) / identity.publication_uuid)
        marker = path / '.readable-layout.json'
        if (marker.exists() or marker.is_symlink()) and self.locations.record(identity) is None:
            raise NativeDataError('ARTIFACT_LOCATION_INTEGRITY_ERROR')
        return path

    def artifact_root(self, identity):
        """Stable job, lock and history receipt directory."""
        record = self.locations.record(identity)
        folder = self._legacy_directory(identity) if record is None or record['legacy'] else self.locations.path(identity, record)
        return safe_directory(folder, create=True)

    def active_directory(self, identity):
        record = self.locations.record(identity)
        if record is not None and record['active']:
            return self.locations.path(identity, record)
        return self._legacy_directory(identity)

    def generation_directory(self, identity, generation_id):
        generation_id = native_uuid(generation_id)
        record = self.locations.record(identity)
        if record is not None and generation_id in record['generations']:
            path = self.locations.path(identity, record)
            return safe_directory(path / 'generations' / f"generation-{record['generations'][generation_id]}")
        if record is not None and not record['legacy']:
            raise NativeDataError('ARTIFACT_LOCATION_INTEGRITY_ERROR')
        return safe_directory(self._legacy_directory(identity) / 'generations' / generation_id)

    @contextmanager
    def lock(self,identity):
        root=self.artifact_root(identity);record=self._locks.setdefault(identity.key,[RLock(),0,None])
        with record[0]:
            if record[1]==0:
                record[2]=(root/'.publication.lock').open('a+b');fcntl.flock(record[2],fcntl.LOCK_EX)
            record[1]+=1
            try:yield root
            finally:
                record[1]-=1
                if record[1]==0:
                    fcntl.flock(record[2],fcntl.LOCK_UN);record[2].close();record[2]=None

    def _read_generation(self,identity,pointer,*,verify_files=True):
        validate_contract(pointer,'current-pointer.schema.json')
        if pointer['graphKey']!=graph_key(identity.graph_uuid) or pointer['publicationUuid']!=identity.publication_uuid:raise ValueError()
        directory = self.generation_directory(identity, pointer['generationId'])
        if any(p.is_symlink() for p in (directory,directory.parent)) or (directory/'manifest.json').is_symlink() or directory.stat().st_mode & 0o222:raise ValueError()
        data=(directory/'manifest.json').read_bytes()
        if sha(data)!=pointer['manifestSha256']:raise ValueError()
        manifest=json.loads(data);validate_contract(manifest,'artifact-manifest.schema.json')
        if manifest['graphUuid']!=identity.graph_uuid or manifest['publicationUuid']!=identity.publication_uuid or manifest['generationId']!=pointer['generationId'] or manifest['graphKey']!=pointer['graphKey']:raise ValueError()
        if verify_files:self.validate_files(directory,manifest)
        return CommittedGeneration(directory,pointer,manifest)

    def current_pointer(self, identity):
        try:
            root = self.active_directory(identity)
            path = root / 'current.json'
            if path.is_symlink():
                raise ValueError()
            if not path.exists():
                record = self.locations.record(identity)
                if record is not None and record['active'] and root == self.locations.path(identity, record):
                    raise ValueError()
                return None
            pointer = json.loads(path.read_bytes())
            validate_contract(pointer, 'current-pointer.schema.json')
            if pointer['graphKey'] != graph_key(identity.graph_uuid) or pointer['publicationUuid'] != identity.publication_uuid:
                raise ValueError()
            record = self.locations.record(identity)
            if record and record['active'] and root == self.locations.path(identity, record) and pointer['generationId'] not in record['generations']:
                raise ValueError()
            return pointer
        except (OSError, ValueError, KeyError) as error:
            raise NativeDataError('ARTIFACT_CURRENT_INTEGRITY_ERROR') from error

    def current(self, identity, *, verify_files=True):
        pointer = self.current_pointer(identity)
        if pointer is None:
            return None
        try:
            return self._read_generation(identity, pointer, verify_files=verify_files)
        except (OSError, ValueError, KeyError) as error:
            raise NativeDataError('ARTIFACT_CURRENT_INTEGRITY_ERROR') from error

    def direct_current(self, identity):
        if self.build_writer is None or not self.build_writer.has_allocation(identity):
            return None
        from .published import read_direct

        with self.lock(identity):
            return read_direct(self.build_writer, identity)

    def published(self, identity, *, verify_files=True):
        if self.build_writer is not None and self.build_writer.has_allocation(identity):
            with self.lock(identity):
                output = self.direct_current(identity)
                if output is not None:
                    if verify_files:
                        self.validate_files(output.directory, output.manifest, allow_unowned=True)
                    return output
                return self.current(identity, verify_files=verify_files)
        return self.current(identity, verify_files=verify_files)

    def remember(self,identity,pointer):
        # History is a receipt of a published pointer, never discovery of an
        # arbitrary finalized directory left by an interrupted commit.
        directory=self.artifact_root(identity)/'history'
        if directory.is_symlink():raise NativeDataError('ARTIFACT_HISTORY_INTEGRITY_ERROR')
        directory.mkdir(exist_ok=True)
        path=directory/(pointer['generationId']+'.json')
        if path.exists():
            if path.is_symlink() or json.loads(path.read_bytes())!=plain(pointer):raise NativeDataError('ARTIFACT_HISTORY_INTEGRITY_ERROR')
        else:atomic_json(path,plain(pointer))

    def generation_pointer(self, identity, generation_id):
        generation_id = native_uuid(generation_id)
        current = self.current_pointer(identity)
        if current and current['generationId'] == generation_id:
            return current
        record = self.locations.record(identity)
        root = self._legacy_directory(identity) if record is None or record['legacy'] else self.locations.path(identity, record)
        path = root / 'history' / (generation_id + '.json')
        if not path.exists() and not path.is_symlink():
            return None
        try:
            if path.is_symlink() or path.parent.is_symlink():
                raise ValueError()
            pointer = json.loads(path.read_bytes())
            validate_contract(pointer, 'current-pointer.schema.json')
            if (pointer['generationId'] != generation_id or current is None or pointer['revision'] >= current['revision']
                or pointer['graphKey'] != graph_key(identity.graph_uuid) or pointer['publicationUuid'] != identity.publication_uuid):
                raise ValueError()
            return pointer
        except (OSError, ValueError, KeyError) as error:
            raise NativeDataError('ARTIFACT_HISTORY_INTEGRITY_ERROR') from error

    def generation(self, identity, generation_id, *, verify_files=True):
        pointer = self.generation_pointer(identity, generation_id)
        if pointer is None:
            return None
        try:
            return self._read_generation(identity, pointer, verify_files=verify_files)
        except (OSError, ValueError, KeyError) as error:
            raise NativeDataError('ARTIFACT_HISTORY_INTEGRITY_ERROR') from error

    def resolve_identity(self, key, publication_uuid):
        if not re.fullmatch('[a-f0-9]{64}', key) or native_uuid(publication_uuid) != publication_uuid:
            raise NativeDataError('ARTIFACT_LOCATION_INTEGRITY_ERROR')
        record = self.locations.read().get(f'{key}/{publication_uuid}')
        if record is not None:
            return PublicationIdentity(record['graphUuid'], publication_uuid)
        root = safe_directory(self.root / key / publication_uuid)
        path = root / 'current.json'
        if path.is_symlink():
            raise NativeDataError('ARTIFACT_CURRENT_INTEGRITY_ERROR')
        pointer = json.loads(path.read_bytes())
        validate_contract(pointer, 'current-pointer.schema.json')
        manifest_path = safe_directory(root / 'generations' / native_uuid(pointer['generationId'])) / 'manifest.json'
        if manifest_path.is_symlink():
            raise NativeDataError('ARTIFACT_CURRENT_INTEGRITY_ERROR')
        manifest = json.loads(manifest_path.read_bytes())
        identity = PublicationIdentity(manifest['graphUuid'], publication_uuid)
        if graph_key(identity.graph_uuid) != key:
            raise NativeDataError('ARTIFACT_LOCATION_INTEGRITY_ERROR')
        return identity

    def begin(self,identity,*,session_epoch,snapshot_id,snapshot_fingerprint,config_fingerprint,
              enabled=TARGETS,requested=TARGETS,placement=None,predecessor=None,cancel_event=None):
        # Collection cannot race the lifetime of a staged/export job. The
        # kernel releases these shared leases on process interruption.
        lease=(self.root/'.collection.lock').open('a+b');fcntl.flock(lease,fcntl.LOCK_SH)
        try:
            if placement is not None and self.locations.record(identity) is None:
                legacy = self._legacy_directory(identity)
                previous = any((legacy / name).exists() for name in ('current.json', 'control.json', 'generations'))
                self.locations.reserve(identity, placement, legacy=previous)
            return self._begin_locked(identity,session_epoch=session_epoch,snapshot_id=snapshot_id,snapshot_fingerprint=snapshot_fingerprint,config_fingerprint=config_fingerprint,enabled=enabled,requested=requested,lease=lease,placement=placement,
                                      predecessor=predecessor,cancel_event=cancel_event)
        except BaseException:lease.close();raise

    def _begin_locked(self,identity,*,session_epoch,snapshot_id,snapshot_fingerprint,config_fingerprint,enabled,requested,lease,placement,predecessor,cancel_event):
        with self.lock(identity) as root:
            current=self.current(identity)
            control_path=root/'control.json'
            control=json.loads(control_path.read_bytes()) if control_path.exists() else {'sequence':0}
            # Check and reserve under one lock. A no-op still owns a control job,
            # even though its manifest belongs to an earlier job.
            if predecessor is not None:
                self._check_control(predecessor, control)
                if predecessor.identity != identity or predecessor.data['hostSessionEpoch'] != session_epoch:
                    raise NativeDataError('GENERATION_SESSION_CHANGED')
            if cancel_event is not None and cancel_event.is_set():
                raise NativeDataError('GENERATION_CANCELLED')
            sequence=control['sequence']+1;job_id=str(uuid4())
            job=GenerationJob({'schemaVersion':1,'jobId':job_id,'graphUuid':identity.graph_uuid,
                'publicationUuid':identity.publication_uuid,'hostSessionEpoch':native_uuid(session_epoch),
                'publicationSequence':sequence,'basePointerRevision':current.pointer['revision'] if current else 0,
                'snapshotId':native_uuid(snapshot_id),'snapshotFingerprint':snapshot_fingerprint,
                'configFingerprint':config_fingerprint,'enabledTargets':list(enabled),'requestedTargets':list(requested),
                'state':'queued','diagnostics':[]}, placement, cancel_event)
            atomic_json(control_path,{'sequence':sequence,'jobId':job_id,'cancelled':False})
            self._job_locks[job.id]=lease
            self.set_state(job,'queued')
            return job

    def set_state(self,job,state,diagnostics=()):
        path=self.artifact_root(job.identity)/'jobs';path.mkdir(exist_ok=True)
        data={**plain(job.data),'state':state,'diagnostics':list(diagnostics)}
        validate_contract(data,'generation-job.schema.json');atomic_json(path/(job.id+'.json'),data)
        if state in ('committed','no-op','failed','cancelled','superseded') and job.id not in self._active_stages:self.release_job(job.id)

    def release_job(self,id):
        lease=self._job_locks.pop(id,None)
        if lease:lease.close()

    def bind_snapshot(self,job,*,snapshot_id,snapshot_fingerprint,config_fingerprint,enabled,requested,local_only=False):
        """Reserve order before expensive preflight, then seal its accepted inputs."""
        with self.lock(job.identity) as root:
            self.check_job(job,root,local_only=local_only)
            bound=GenerationJob({**plain(job.data),'snapshotId':native_uuid(snapshot_id),'snapshotFingerprint':snapshot_fingerprint,'configFingerprint':config_fingerprint,'enabledTargets':list(enabled),'requestedTargets':list(requested)}, job.placement, job.cancel_event)
            self.set_state(bound,'queued');return bound

    def cancel(self,job):
        with self.lock(job.identity) as root:
            control=json.loads((root/'control.json').read_bytes())
            if control['jobId']==job.id:
                control['cancelled']=True;atomic_json(root/'control.json',control)
            self.set_state(job,'cancelled')

    def _check_control(self,job,control,*,local_only=False):
        if control['jobId']!=job.id or control['sequence']!=job.data['publicationSequence']:
            raise NativeDataError('GENERATION_SUPERSEDED')
        if control['cancelled']:raise NativeDataError('GENERATION_CANCELLED')
        validate = self.session_validator
        if local_only and self.local_session_validator is not None:
            validate = self.local_session_validator
        if validate is None or not validate(job.data['hostSessionEpoch'],job.data['graphUuid']):
            raise NativeDataError('GENERATION_SESSION_CHANGED')
        if job.cancel_event is not None and job.cancel_event.is_set():
            raise NativeDataError('GENERATION_CANCELLED')

    def check_job(self,job,root,*,local_only=False):
        self._check_control(job, json.loads((root/'control.json').read_bytes()), local_only=local_only)
        # Job currency only depends on the validated pointer's revision. The
        # lifecycle verifies a reused closure and commit verifies the new one.
        current=self.current(job.identity,verify_files=False)
        if (current.pointer['revision'] if current else 0)!=job.data['basePointerRevision']:
            raise NativeDataError('GENERATION_BASE_REVISION_CHANGED')

    def stage(self,job):return GenerationStage(self,job)

    def prepare_build(self, generation, *, placement=None):
        if self.build_writer is None:
            return nullcontext()
        identity = PublicationIdentity(generation.manifest['graphUuid'], generation.manifest['publicationUuid'])
        from .published import DirectOutput

        rollback = isinstance(self.published(identity, verify_files=False), DirectOutput)
        return self.build_writer.prepare(generation, placement=placement, rollback=rollback)

    def reconcile_build(self, generation, *, placement=None):
        if self.build_writer is None:
            return generation
        return replace(generation, build=self.build_writer.reconcile(generation, placement=placement))

    def notify_commit(self, generation):
        if self.on_commit:
            try:
                self.on_commit(generation)
            except Exception as error:
                self.notification_errors.append(type(error).__name__)

    def dependency_path(self, directory, dependency, *, parents=None):
        name = dependency['path']
        path = directory / relative(name)
        if parents is None:
            if any(p.is_symlink() for p in path.parents if p != directory.parent):
                raise NativeDataError('ARTIFACT_DEPENDENCY_ESCAPE', name)
        else:
            _check_parents(path, name, parents)
        if dependency['storage'] == 'immutable-cache-link':
            if not path.is_symlink() or dependency['cacheDigest'] != dependency['sha256']:
                raise NativeDataError('ARTIFACT_CACHE_LINK_INVALID', name)
            destination = Path(os.readlink(path))
            if not destination.is_absolute() or not any(
                destination == root / 'objects/sha256' / dependency['cacheDigest']
                for root in self.cache_roots
            ):
                raise NativeDataError('ARTIFACT_DEPENDENCY_ESCAPE', name)
            return destination
        if path.is_symlink() or dependency['cacheDigest'] is not None:
            raise NativeDataError('ARTIFACT_COPY_INVALID', name)
        return path

    def retained_source(self, identity, current, target, *, warm=False):
        prior = current.manifest['targets'][target]
        try:
            self.validate_target(current.directory, current.manifest, target, warm=warm)
            return current.directory, prior, False
        except (OSError, NativeDataError) as error:
            if current.build is None or current.build.generation_id is not None:
                raise NativeDataError('RETAINED_TARGET_UNAVAILABLE', target) from error
            history = self.current(identity, verify_files=False)
            if history is not None:
                archived = history.manifest['targets'][target]
                if (archived.get('builtGeneration') == prior['builtGeneration']
                        and archived.get('inputFingerprint') == prior['inputFingerprint']
                        and archived['status'] in ('fresh', 'stale')):
                    def closure(record):
                        return {
                            '' if dep['path'] == record['entrypoint'] else dep['path']: (dep['sha256'], dep['bytes'])
                            for dep in record['dependencies']
                        }

                    if closure(archived) == closure(prior):
                        try:
                            self.validate_target(history.directory, history.manifest, target)
                        except (OSError, NativeDataError):
                            pass
                        else:
                            return history.directory, archived, True
            raise NativeDataError('RETAINED_TARGET_UNAVAILABLE', target) from error

    def validate_files(self, directory, manifest, *, allow_unowned=False, warm=False, object_sources=None):
        for target in TARGETS:
            self.validate_target(directory, manifest, target, warm=warm, object_sources=object_sources)
        declared = {}
        for record in manifest['targets'].values():
            for dependency in record.get('dependencies', ()):
                name = dependency['path']
                if name in declared and declared[name] != dependency:
                    raise NativeDataError('ARTIFACT_PATH_COLLISION', name)
                declared[name] = dependency
        if not allow_unowned:
            actual = {p.relative_to(directory).as_posix() for p in directory.rglob('*') if p.is_file() or p.is_symlink()}
            expected = set(declared)
            if object_sources:
                # A private object reference replaces exactly one staged file.
                # A separate file at the same path must not shadow the reference.
                if not object_sources.keys() <= expected:
                    raise NativeDataError('ARTIFACT_UNDECLARED_FILES')
                for name in expected:
                    parent = name.rpartition('/')[0]
                    while parent:
                        if parent in expected:
                            raise NativeDataError('ARTIFACT_PATH_COLLISION', name)
                        parent = parent.rpartition('/')[0]
                expected.difference_update(object_sources)
            if actual - {'manifest.json'} != expected:
                raise NativeDataError('ARTIFACT_UNDECLARED_FILES')
        return declared

    def validate_target(self, directory, manifest, target, *, warm=False, object_sources=None):
        record = manifest['targets'][target]
        if record['status'] in ('disabled', 'not-generated'):
            return
        paths=[d['path'] for d in record['dependencies']]
        if len(paths)!=len(set(paths)) or paths.count(record['entrypoint'])!=1:
            raise NativeDataError('ARTIFACT_CLOSURE_INVALID',target)
        if not record['inputs']:raise NativeDataError('ARTIFACT_INPUTS_REQUIRED',target)
        parents = {} if object_sources or (warm and not self.verify_hashes) else None
        for dependency in record['dependencies']:
            name = dependency['path']
            if object_sources and name in object_sources:
                relative(name)
                obj = object_sources[name]
                digest = dependency['sha256']
                if (dependency['storage'] != 'copy' or dependency['cacheDigest'] is not None
                        or not any(obj == root / 'objects/sha256' / digest for root in self.cache_roots)):
                    raise NativeDataError('ARTIFACT_DEPENDENCY_ESCAPE', name)
                _check_parents(obj, name, parents)
                self.verify_cache_object(obj, digest, dependency['bytes'], warm=warm)
                continue
            path = self.dependency_path(directory, dependency, parents=parents)
            if dependency['storage'] == 'immutable-cache-link':
                self.verify_cache_object(path, dependency['sha256'], dependency['bytes'])
            elif warm and not self.verify_hashes and self.verified_files.unchanged(path, dependency, scope=str(self.root)):
                continue
            elif not self.verified_files.matches(path, dependency, scope=str(self.root), reuse=not self.verify_hashes):
                raise NativeDataError('ARTIFACT_FILE_INTEGRITY_ERROR', name)
        if parents and any(directory_identity(parent.lstat()) != version for parent, version in parents.items()):
            raise NativeDataError('ARTIFACT_DEPENDENCY_ESCAPE', target)
        name = record['entrypoint']
        entry_path = object_sources[name] if object_sources and name in object_sources else directory / name
        # File integrity was checked above. Inspect only the bytes required
        # by the format checks, especially when carrying a large previous PDF.
        with entry_path.open('rb') as stream:
            if target == 'document':
                if stream.read(5) != b'%PDF-':
                    raise NativeDataError('ARTIFACT_PDF_INVALID')
                size = stream.seek(0, os.SEEK_END)
                stream.seek(max(0, size - 1024))
                if b'%%EOF' not in stream.read(1024):
                    raise NativeDataError('ARTIFACT_PDF_INVALID')
            elif target == 'presentation':
                if not any(chunk.strip() for chunk in iter(lambda: stream.read(8192), b'')):
                    raise NativeDataError('ARTIFACT_HTML_INVALID')

    def verify_cache_object(self, path, digest, size, *, warm=False):
        record = {'sha256': digest, 'bytes': size}
        scope = str(self.root)
        if warm and not self.verify_hashes and self.verified_files.unchanged(
                path, record, scope=scope, readonly=True):
            return
        if not self.verified_files.matches(path, record, scope=scope, reuse=not self.verify_hashes, readonly=True):
            raise NativeDataError('CACHE_INTEGRITY_ERROR', digest)


def presentation_delivery_id(target):
    for entry in target.get('inputs', ()):
        if entry['kind'] == 'composition' and entry['identity'].startswith('direct-delivery:'):
            token = native_uuid(entry['identity'].removeprefix('direct-delivery:'))
            if sha(token.encode()) != entry['sha256']:
                raise NativeDataError('ARTIFACT_CLOSURE_INVALID', 'presentation')
            return token
    return target.get('builtGeneration')


class GenerationStage:
    def __init__(self, publisher, job, *, directory=None):
        self.publisher=publisher;self.job=job;self.generation_id=str(uuid4());self.committed=False
        if directory is None:
            parent = publisher.artifact_root(job.identity) / '.staging'
            if parent.is_symlink():
                raise NativeDataError('ARTIFACT_STAGING_SYMLINK')
            safe_directory(parent, create=True)
            directory = parent / job.id
            directory.mkdir(exist_ok=False)
        self.directory = directory
        publisher._active_stages.add(job.id)
        publisher.set_state(job,'staging')

    def __enter__(self):return self
    def __exit__(self,kind,error,trace):
        try:
            if not self.committed:
                writable_tree_remove(self.directory)
                state='cancelled' if getattr(error,'code',None)=='GENERATION_CANCELLED' else 'superseded' if getattr(error,'code',None)=='GENERATION_SUPERSEDED' else 'failed'
                self.publisher.set_state(self.job,state)
        finally:
            self.publisher._active_stages.discard(self.job.id);self.publisher.release_job(self.job.id)

    def write(self,name,data):
        if self.committed:raise NativeDataError('GENERATION_ALREADY_COMMITTED')
        path=self.directory/relative(name)
        if any(p.is_symlink() for p in path.parents):raise NativeDataError('ARTIFACT_DEPENDENCY_ESCAPE')
        path.parent.mkdir(parents=True,exist_ok=True)
        with path.open('xb') as stream:stream.write(data)
        return {'path':name,'sha256':sha(data),'bytes':len(data),'storage':'copy','cacheDigest':None}

    def copy_retained(self, dependency, source):
        if self.committed:
            raise NativeDataError('GENERATION_ALREADY_COMMITTED')
        name = dependency['path']
        path = self.directory / relative(name)
        if any(parent.is_symlink() for parent in path.parents):
            raise NativeDataError('ARTIFACT_DEPENDENCY_ESCAPE', name)
        path.parent.mkdir(parents=True, exist_ok=True)
        with source.open('rb') as input_stream, path.open('xb') as output:
            actual = stream_digest(input_stream, output)
        if actual != (dependency['sha256'], dependency['bytes']):
            raise NativeDataError('RETAINED_DEPENDENCY_CHANGED', name)
        return dependency

    def link(self,name,cache_object):
        obj=Path(cache_object).absolute();name=relative(name).as_posix();digest=obj.name
        if not re.fullmatch('[a-f0-9]{64}',digest) or not any(obj==root/'objects/sha256'/digest for root in self.publisher.cache_roots):
            raise NativeDataError('ARTIFACT_DEPENDENCY_ESCAPE')
        size = obj.stat().st_size
        self.publisher.verify_cache_object(obj, digest, size)
        path=self.directory/name
        if any(p.is_symlink() for p in path.parents):raise NativeDataError('ARTIFACT_DEPENDENCY_ESCAPE')
        path.parent.mkdir(parents=True,exist_ok=True);os.symlink(obj,path)
        return {'path':name,'sha256':digest,'bytes':size,'storage':'immutable-cache-link','cacheDigest':digest}

    def manifest(self,*,display_title,desired_fingerprints,targets,created_at=None):
        job = self.job.data
        return {'schemaVersion':1,'graphUuid':job['graphUuid'],'graphKey':graph_key(job['graphUuid']),
            'publicationUuid':job['publicationUuid'],'generationId':self.generation_id,
            'createdAt':created_at or datetime.now(timezone.utc).isoformat(),'displayTitle':display_title,
            'jobId':job['jobId'],'snapshotId':job['snapshotId'],'snapshotFingerprint':job['snapshotFingerprint'],
            'contractHashes': _contract_hashes(),
            'policy':{'enabledTargets':list(job['enabledTargets'])},'requestedTargets':list(job['requestedTargets']),
            'desiredTargetFingerprints':dict(desired_fingerprints),'tombstone':not job['enabledTargets'],'targets':plain(targets)}

    def built_target(self,target,entrypoint,dependencies,inputs,input_fingerprint):
        if target not in self.job.data['enabledTargets'] or target not in self.job.data['requestedTargets']:
            raise NativeDataError('GENERATION_TARGET_NOT_REQUESTED')
        return {'status':'fresh','provenance':'rebuilt','entrypoint':entrypoint,
            'builtGeneration':self.generation_id,'snapshotId':self.job.data['snapshotId'],
            'inputFingerprint':input_fingerprint,'inputs':plain(inputs),'dependencies':plain(dependencies)}

    def record_carried_provenance(self, target, record, *, from_direct):
        if not from_direct or self.publisher.generation_pointer(self.job.identity, record['builtGeneration']):
            return
        if target == 'presentation':
            token = presentation_delivery_id(record)
            record['inputs'] = [
                entry for entry in record['inputs'] if not entry['identity'].startswith('direct-delivery:')
            ] + [{'kind': 'composition', 'identity': 'direct-delivery:' + token, 'sha256': sha(token.encode())}]
        # The retained closure becomes part of history when it is imported.
        record['builtGeneration'] = self.generation_id

    def validate_candidate(self, manifest, *, warm=False, object_sources=None):
        p=self.publisher;job=self.job
        validate_contract(manifest,'artifact-manifest.schema.json')
        if manifest['generationId']!=self.generation_id or manifest['jobId']!=job.id or manifest['graphUuid']!=job.data['graphUuid'] or manifest['publicationUuid']!=job.data['publicationUuid'] or manifest['policy']['enabledTargets']!=list(job.data['enabledTargets']) or manifest['requestedTargets']!=list(job.data['requestedTargets']):
            raise NativeDataError('GENERATION_MANIFEST_JOB_MISMATCH')
        expected_contracts = _contract_hashes()
        if manifest['graphKey']!=graph_key(job.data['graphUuid']) or manifest['snapshotId']!=job.data['snapshotId'] or manifest['snapshotFingerprint']!=job.data['snapshotFingerprint'] or manifest['contractHashes']!=expected_contracts:
            raise NativeDataError('GENERATION_MANIFEST_JOB_MISMATCH')
        for target in set(job.data['enabledTargets'])&set(job.data['requestedTargets']):
            record=manifest['targets'][target]
            if record.get('provenance')!='rebuilt' or record.get('builtGeneration')!=self.generation_id or record.get('snapshotId')!=job.data['snapshotId'] or record.get('inputFingerprint')!=manifest['desiredTargetFingerprints'][target]:
                raise NativeDataError('GENERATION_REQUIRED_TARGET_MISSING',target)
        p.validate_files(self.directory, manifest, warm=warm, object_sources=object_sources)
    def commit(self, manifest, *, before_commit=None):
        p=self.publisher;job=self.job
        self.validate_candidate(manifest)
        data=canonical(manifest)
        with (self.directory/'manifest.json').open('xb') as stream:stream.write(data)
        p.set_state(job,'ready')
        installation_error = None
        with p.lock(job.identity) as root:
            p.check_job(job,root)
            if p.fault_hook:p.fault_hook('before-finalize')
            for path in self.directory.rglob('*'):
                if path.is_file() and not path.is_symlink():
                    with path.open('rb') as stream:os.fsync(stream.fileno())
                    path.chmod(0o444)
            for path in sorted([self.directory,*[d for d in self.directory.rglob('*') if d.is_dir()]],key=lambda d:len(d.parts),reverse=True):
                fsync_directory(path)
                if path!=self.directory:path.chmod(0o555)
            location = p.locations.record(job.identity)
            if location is not None:
                final = p.locations.allocate_generation(job.identity, self.generation_id)
                generations = final.parent
            else:
                generations = safe_directory(root / 'generations', create=True)
                final = generations / self.generation_id
            os.rename(self.directory,final);final.chmod(0o555);fsync_directory(final);fsync_directory(generations)
            if p.fault_hook:p.fault_hook('after-finalize')
            p.validate_files(final,manifest)
            # Recheck epoch/cancellation immediately before the commit point.
            p.check_job(job,root)
            pointer={'schemaVersion':1,'graphKey':manifest['graphKey'],'publicationUuid':manifest['publicationUuid'],
                'generationId':self.generation_id,'manifestSha256':sha(data),'revision':job.data['basePointerRevision']+1}
            validate_contract(pointer,'current-pointer.schema.json')
            result=CommittedGeneration(final,pointer,manifest)
            with p.prepare_build(result, placement=job.placement) as update:
                if p.fault_hook:p.fault_hook('before-pointer')
                if before_commit is not None:
                    before_commit()
                p.check_job(job,root)
                previous=p.current(job.identity,verify_files=False)
                if previous is not None:p.remember(job.identity,previous.pointer)
                atomic_json(generations.parent / 'current.json', pointer)
                if location is not None and not location['active']:
                    if location['legacy']:
                        atomic_json(root / '.readable-layout.json', {'version': 1, 'publicationUuid': job.identity.publication_uuid})
                    p.locations.activate(job.identity)
                self.committed=True
                p.remember(job.identity,pointer);p.set_state(job,'committed')
                if p.fault_hook:p.fault_hook('after-pointer')
                try:
                    if update is not None:
                        result=replace(result,build=update.install())
                except Exception as error:
                    installation_error = error
        p.notify_commit(result)
        if installation_error is not None:
            raise installation_error
        return result
