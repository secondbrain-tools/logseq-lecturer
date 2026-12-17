"""Conservative collection of owned immutable generations and cache objects."""
from dataclasses import dataclass,field
from pathlib import Path
from contextlib import contextmanager
import fcntl,json,os,re,time
from app.logseq.native import PublicationIdentity,NativeDataError,native_uuid
from .publisher import writable_tree_remove,fsync_directory,file_digest,atomic_json
from .leases import LeaseStore

@dataclass
class CollectionResult:
    generations:list=field(default_factory=list)
    staging:list=field(default_factory=list)
    cache:list=field(default_factory=list)
    protected:list=field(default_factory=list)
    diagnostics:list=field(default_factory=list)
    busy:bool=False

class ArtifactRetention:
    def __init__(self,publisher,*,lease_roots=None,session_roots=None,keep=3,grace_seconds=3600,clock=time.time,dry_run=False):
        if type(keep)is not int or keep<1 or grace_seconds<0:raise ValueError('RETENTION_POLICY_INVALID')
        preview=publisher.root.parent/'.lecturer-preview'
        if lease_roots is None:lease_roots=[preview/'leases',*preview.glob('*/leases')]
        if session_roots is None:session_roots=[publisher.root.parent/'.lecturer-sessions']
        self.publisher=publisher;self.lease_roots=tuple(Path(p) for p in lease_roots);self.session_roots=tuple(Path(p) for p in session_roots);self.keep=keep;self.grace=grace_seconds;self.clock=clock
        # A dry run reports what collection would remove and removes nothing.
        self.dry_run=dry_run
    @staticmethod
    def _uuid(value):
        try:return native_uuid(value)==value
        except ValueError:return False
    def _leases(self):
        values=[]
        for root in self.lease_roots:values.extend(LeaseStore(root,clock=self.clock).active())
        for root in self.session_roots:
            values.extend(LeaseStore(root/'leases',clock=self.clock).active())
            for path in root.glob('sessions/*/*/*/*/session.json'):
                if any(p.is_symlink() for p in (path,*path.parents)):raise NativeDataError('RETENTION_SESSION_INTEGRITY_ERROR')
                value=json.loads(path.read_bytes())
                identity=PublicationIdentity(value['graphUuid'],value['publicationUuid']);native_uuid(value['generationId'])
                if value['state'] in ('starting','active') and value['expiresAt']>self.clock():values.append(value)
        return values
    def collect(self):
        p=self.publisher;result=CollectionResult();cutoff=self.clock()-self.grace
        with (p.root/'.collection.lock').open('a+b') as lock:
            try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            except BlockingIOError:result.busy=True;return result
            try:leases=self._leases()
            except (NativeDataError,ValueError,KeyError,OSError) as error:result.diagnostics.append(getattr(error,'code','RETENTION_LEASE_INTEGRITY_ERROR'));return result
            remaining=[];safe=True
            staging_roots = []
            try:
                records = p.locations.read()
            except (OSError, ValueError) as error:
                result.diagnostics.append(getattr(error, 'code', 'ARTIFACT_LOCATION_INTEGRITY_ERROR'))
                return result
            locations = {}
            registered = {p.root / record['path'] for record in records.values()}
            for folder in sorted(p.root.glob('*/*')):
                if folder not in registered and self._uuid(folder.name) and re.fullmatch('[a-f0-9]{64}', folder.parent.name):
                    locations[f'{folder.parent.name}/{folder.name}'] = folder
            for key, record in records.items():
                locations.setdefault(key, p.root / record['path'])
            for key, folder in locations.items():
                try:
                    record = records.get(key)
                    if record is None:
                        if folder.is_symlink() or folder.parent.is_symlink():
                            raise NativeDataError('RETENTION_IDENTITY_MISMATCH')
                        pointer = folder / 'current.json'
                        if pointer.exists():
                            identity = p.resolve_identity(folder.parent.name, folder.name)
                        else:
                            candidates = list(folder.glob('generations/*/manifest.json')) + list(folder.glob('jobs/*.json'))
                            if not candidates:
                                continue
                            identity = PublicationIdentity(json.loads(candidates[0].read_bytes())['graphUuid'], folder.name)
                    else:
                        identity = PublicationIdentity(record['graphUuid'], key.split('/')[-1])
                    if p.locations.key(identity) != key:
                        raise NativeDataError('RETENTION_IDENTITY_MISMATCH')
                    with p.lock(identity) as root:
                        current=p.current(identity)
                        if current is not None:p.remember(identity,current.pointer)
                        published={};orphans={}
                        folders = {root: None}
                        if record is not None:
                            mapped = {f'generation-{number}': uuid for uuid, number in record['generations'].items()}
                            folders[p.locations.path(identity, record)] = mapped
                        candidates = []
                        for publication, mapped in folders.items():
                            generations = publication / 'generations'
                            if generations.is_symlink():
                                raise NativeDataError('RETENTION_GENERATION_SYMLINK')
                            if not generations.exists():
                                continue
                            for directory in sorted(generations.iterdir()):
                                if mapped is None and not self._uuid(directory.name):
                                    continue
                                generation_id = directory.name if mapped is None else mapped.get(directory.name)
                                if generation_id is None:
                                    raise NativeDataError('RETENTION_ORPHAN_OWNER_UNKNOWN')
                                candidates.append((generation_id, directory))
                        for generation_id, directory in candidates:
                            if directory.is_symlink() or p.generation_directory(identity, generation_id) != directory:
                                raise NativeDataError('RETENTION_GENERATION_SYMLINK')
                            committed=p.generation(identity,generation_id)
                            if committed is not None:published[generation_id]=committed
                            else:
                                # Finalization before a failed pointer commit is
                                # collectible only when it is still a valid owned generation.
                                value=json.loads((directory/'manifest.json').read_bytes())
                                if value['generationId']!=generation_id or value['graphUuid']!=identity.graph_uuid or value['publicationUuid']!=identity.publication_uuid:raise NativeDataError('RETENTION_ORPHAN_INTEGRITY_ERROR')
                                from .validation import validate_contract
                                validate_contract(value,'artifact-manifest.schema.json');p.validate_files(directory,value)
                                job_path=root/'jobs'/(value['jobId']+'.json')
                                if not job_path.is_file() or job_path.is_symlink():raise NativeDataError('RETENTION_ORPHAN_OWNER_UNKNOWN')
                                owner=json.loads(job_path.read_bytes());validate_contract(owner,'generation-job.schema.json')
                                if owner['graphUuid']!=identity.graph_uuid or owner['publicationUuid']!=identity.publication_uuid or owner['snapshotId']!=value['snapshotId']:raise NativeDataError('RETENTION_ORPHAN_OWNER_UNKNOWN')
                                orphans[generation_id]=directory
                        leases=self._leases()
                        ordered=sorted(published,key=lambda id:published[id].pointer['revision'],reverse=True)
                        protected=set(ordered[:self.keep])|({current.manifest['generationId']} if current else set())
                        protected.update(v['generationId'] for v in leases if v['graphUuid']==identity.graph_uuid and v['publicationUuid']==identity.publication_uuid)
                        protected.update(id for id,g in published.items() if g.directory.stat().st_mtime>=cutoff)
                        todo=list(protected)
                        while todo:
                            id=todo.pop();generation=published.get(id)
                            if generation is None:raise NativeDataError('RETENTION_LEASE_GENERATION_MISSING')
                            for target in generation.manifest['targets'].values():
                                prior=target.get('builtGeneration')
                                if prior and prior not in protected:protected.add(prior);todo.append(prior)
                        removed = set()
                        for id,generation in published.items():
                            if id in protected:remaining.append(generation);result.protected.append(id);continue
                            # Remove the historical route before its resources.
                            if not self.dry_run:(root/'history'/(id+'.json')).unlink(missing_ok=True);fsync_directory(root/'history');writable_tree_remove(generation.directory)
                            result.generations.append(id)
                            removed.add(id)
                        for id,directory in orphans.items():
                            if directory.stat().st_mtime < cutoff:
                                if not self.dry_run:writable_tree_remove(directory)
                                result.generations.append(id)
                                removed.add(id)
                        if not self.dry_run and record is not None and removed.intersection(record['generations']):
                            p.locations.forget_generations(identity, removed)
                        staging=root/'.staging'
                        if staging.is_symlink():raise NativeDataError('RETENTION_STAGING_SYMLINK')
                        if staging.exists():
                            staging_roots.append(staging)
                            for directory in staging.iterdir():
                                if self._uuid(directory.name) and directory.is_dir() and not directory.is_symlink() and directory.stat().st_mtime<cutoff:
                                    job=root/'jobs'/(directory.name+'.json')
                                    if not job.is_file() or job.is_symlink():continue
                                    raw=json.loads(job.read_bytes())
                                    if raw['jobId']!=directory.name or raw['graphUuid']!=identity.graph_uuid or raw['publicationUuid']!=identity.publication_uuid:raise NativeDataError('RETENTION_JOB_INTEGRITY_ERROR')
                                    result.staging.append(directory.name)
                                    if self.dry_run:continue
                                    writable_tree_remove(directory)
                                    atomic_json(job,{**raw,'state':'failed','diagnostics':[{'code':'GENERATION_INTERRUPTED','message':'Recovered abandoned staging'}]})
                except (OSError,ValueError,KeyError,TypeError) as error:
                    safe=False;result.diagnostics.append(getattr(error,'code','RETENTION_INTEGRITY_ERROR'))
            # No current pointer or staging/cache state is guessed after damage.
            if not safe:return result
            used={d['cacheDigest'] for generation in remaining for record in generation.manifest['targets'].values() for d in record.get('dependencies',()) if d.get('cacheDigest')}
            for link in (path for staging in staging_roots for path in staging.rglob('*')):
                if link.is_symlink():
                    destination=Path(os.readlink(link))
                    for cache in p.cache_roots:
                        if destination.parent==cache/'objects/sha256':used.add(destination.name)
            for cache in p.cache_roots:
                if not cache.is_relative_to(p.root):
                    result.diagnostics.append('RETENTION_SHARED_EXTERNAL_CACHE_REQUIRES_GLOBAL_OWNER');continue
                objects=cache/'objects/sha256'
                for path in objects.iterdir():
                    if not re.fullmatch('[a-f0-9]{64}',path.name):continue
                    if path.is_symlink() or not path.is_file():result.diagnostics.append('RETENTION_CACHE_INTEGRITY_ERROR');continue
                    if path.name not in used and path.stat().st_mtime<cutoff:
                        if path.stat().st_mode&0o222 or file_digest(path)[0]!=path.name:result.diagnostics.append('RETENTION_CACHE_INTEGRITY_ERROR');continue
                        if not self.dry_run:path.unlink()
                        result.cache.append(path.name)
                if not self.dry_run:fsync_directory(objects)
        return result
