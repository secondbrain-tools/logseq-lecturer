"""Publish a completed build directly, using the existing Lecture job fence."""
from dataclasses import replace
from pathlib import Path
import os
from tempfile import mkdtemp

from app.logseq.native import NativeDataError
from .current_build import _directory
from .publisher import GenerationStage, writable_tree_remove
from .published import DirectOutput, direct_pointer


class DirectPublisher:
    def __init__(self, jobs, check_cancel):
        self.jobs = jobs
        self.check_cancel = check_cancel

    def stage(self, job):
        return DirectStage(self.jobs, job, self.check_cancel)

    def reconcile(self, output, *, placement=None):
        return output


class DirectStage(GenerationStage):
    def __init__(self, publisher, job, check_cancel):
        self.check_cancel = check_cancel
        parent = publisher.build_writer.root / '.publisher' / 'staging'
        _directory(parent)
        super().__init__(publisher, job, directory=Path(mkdtemp(prefix=job.id + '-', dir=parent)))

    def __exit__(self, kind, error, trace):
        try:
            super().__exit__(kind, error, trace)
        finally:
            writable_tree_remove(self.directory)

    def copy_retained(self, dependency, source):
        # Hard-linking an installed file changes its ctime twice and invalidates
        # verification for the next edit. Prefer the same private cache links
        # used for newly rendered resources. The writer installs regular files.
        for root in self.publisher.cache_roots:
            obj = root / 'objects/sha256' / dependency['sha256']
            try:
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

    def commit(self, manifest):
        p = self.publisher
        job = self.job
        self.validate_candidate(manifest)
        p.set_state(job, 'ready')
        with p.lock(job.identity) as root:
            p.check_job(job, root)
            pointer = direct_pointer(manifest, job.data['publicationSequence'])
            candidate = DirectOutput(self.directory, pointer, manifest)
            placement = job.placement or (None, (), manifest['displayTitle'])
            with p.build_writer.prepare(candidate, placement=placement, direct=True) as update:
                if p.fault_hook:
                    p.fault_hook('before-pointer')
                p.check_job(job, root)
                build = update.install(check=self.check_cancel)
                self.committed = True
                result = replace(p.published(job.identity, verify_files=False), build=build)
                p.set_state(job, 'committed')
        p.notify_commit(result)
        return result
