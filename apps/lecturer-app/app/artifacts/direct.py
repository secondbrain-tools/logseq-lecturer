"""Publish a completed build directly, using the existing Lecture job fence."""
from dataclasses import replace
from pathlib import Path
import os
import shutil
from tempfile import mkdtemp
from time import monotonic

from app.logseq.native import NativeDataError
from .current_build import _directory
from .publisher import GenerationStage, writable_tree_remove
from .published import DirectOutput, direct_pointer


class DirectPublisher:
    def __init__(self, jobs, check_cancel, *, reuse_staging=False):
        self.reuse_staging = reuse_staging
        self.jobs = jobs
        self.check_cancel = check_cancel
        self.timings = {}
        self.open_seconds = 0.0
        self.copy_seconds = 0.0
        self._started = monotonic()

    def mark(self, phase):
        now = monotonic()
        self.timings[phase] = now - self._started
        self._started = now

    def check_retained(self, job, root, current, carry):
        self.jobs.check_job(job, root)
        return {target: self.jobs.retained_source(job.identity, current, target, warm=self.reuse_staging)
                for target in carry}

    def stage(self, job):
        self.mark('current output and retained files')
        stage = DirectStage(self, job)
        self.open_seconds = monotonic() - self._started
        return stage

    def timing_summary(self, generated_seconds):
        parts = []
        for name, elapsed in self.timings.items():
            detail = ''
            if name == 'stage outputs':
                retained = elapsed - self.open_seconds - generated_seconds
                detail = (f' (open stage {self.open_seconds:.2f} s, generated files {generated_seconds:.2f} s, '
                          f'retained files and manifest {retained:.2f} s)')
            elif name == 'prepare replacements':
                detail = f' (copy, sync and verify {self.copy_seconds:.2f} s)'
            parts.append(f'{name} {elapsed:.2f} s{detail}')
        return ', '.join(parts)

    def reconcile(self, output, *, placement=None):
        return output


class DirectStage(GenerationStage):
    def __init__(self, adapter, job):
        publisher = adapter.jobs
        self.adapter = adapter
        self.mark = adapter.mark
        self.reuse_staging = adapter.reuse_staging
        self.check_cancel = adapter.check_cancel
        # These sources are private to this job. Only ordinary copies are installed.
        self.object_sources = {}
        parent = publisher.build_writer.root / '.publisher' / 'staging'
        _directory(parent)
        super().__init__(publisher, job, directory=Path(mkdtemp(prefix=job.id + '-', dir=parent)))

    def __exit__(self, kind, error, trace):
        try:
            super().__exit__(kind, error, trace)
        finally:
            # GenerationStage already cleans failed jobs. Direct Output never
            # seals its staging directories read-only like Generation History.
            if self.committed:
                try:
                    shutil.rmtree(self.directory)
                except PermissionError:
                    writable_tree_remove(self.directory)

    def reference_object(self, name, obj, digest, size):
        if name in self.object_sources:
            raise NativeDataError('ARTIFACT_PATH_COLLISION', name)
        self.object_sources[name] = obj
        return {'path': name, 'sha256': digest, 'bytes': size, 'storage': 'copy', 'cacheDigest': None}

    def copy_retained(self, dependency, source):
        # Hard-linking an installed file changes its ctime twice and invalidates
        # verification for the next edit. Prefer the immutable object when
        # available. The writer always installs independent regular files.
        for root in self.publisher.cache_roots:
            obj = root / 'objects/sha256' / dependency['sha256']
            try:
                if self.reuse_staging and not self.publisher.verify_hashes:
                    # Preserve the installed-file fallback for a lost cache object.
                    self.publisher.verify_cache_object(obj, dependency['sha256'], dependency['bytes'], warm=True)
                    return self.reference_object(dependency['path'], obj, dependency['sha256'], dependency['bytes'])
                return self.link(dependency['path'], obj)
            except NativeDataError as error:
                if error.code != 'CACHE_INTEGRITY_ERROR':
                    raise
            except OSError:
                # Missing objects and unavailable symlinks use the installed copy.
                continue
        path = self.directory / dependency['path']
        path.parent.mkdir(parents=True, exist_ok=True)
        try:
            if source.is_symlink() or any(parent.is_symlink() for parent in source.parents):
                raise NativeDataError('RETAINED_DEPENDENCY_CHANGED', dependency['path'])
            os.link(source, path)
        except OSError:
            return super().copy_retained(dependency, source)
        return dependency

    def record_carried_provenance(self, target, record, *, from_direct):
        pass

    def commit(self, manifest, *, before_commit=None):
        p = self.publisher
        job = self.job
        self.mark('stage outputs')
        sources = dict(self.object_sources)
        self.validate_candidate(manifest, warm=self.reuse_staging, object_sources=sources)
        self.mark('validate candidate')
        p.set_state(job, 'ready')
        with p.lock(job.identity) as root:
            # Replacements stay private until the optional final host check.
            # Job, cancellation and session checks continue through installation.
            p.check_job(job, root, local_only=self.reuse_staging)
            pointer = direct_pointer(manifest, job.data['publicationSequence'])
            candidate = DirectOutput(self.directory, pointer, manifest)
            placement = job.placement or (None, (), manifest['displayTitle'])
            options = {'reuse_staging': True} if self.reuse_staging else {}
            if sources:
                options['object_sources'] = sources
            with p.build_writer.prepare(candidate, placement=placement, direct=True, **options) as update:
                self.mark('prepare replacements')
                self.adapter.copy_seconds = update.copy_seconds
                if p.fault_hook:
                    p.fault_hook('before-pointer')
                if before_commit is not None:
                    before_commit()
                p.check_job(job, root)
                build = update.install(check=self.check_cancel)
                self.mark('install')
                self.committed = True
                result = replace(p.published(job.identity, verify_files=False), build=build)
                p.set_state(job, 'committed')
        p.notify_commit(result)
        return result
