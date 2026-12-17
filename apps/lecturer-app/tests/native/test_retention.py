from pathlib import Path
from uuid import uuid4
import json,os,time
import shutil
import pytest
from app.artifacts.leases import LeaseStore
from app.artifacts.retention import ArtifactRetention
from app.artifacts.lifecycle import OutputLifecycle
from app.artifacts.publisher import writable_tree_remove,sha
from app.template_architecture.materializer import ImmutableResourceCache
from test_generation_publisher import publisher,begin,fill,commit,IDENTITY,FP

@pytest.fixture(autouse=True)
def cleanup(tmp_path):
    yield
    writable_tree_remove(tmp_path/'artifacts')

def test_active_preview_lease_and_carried_built_generation_protect_history(tmp_path):
    p=publisher(tmp_path);a=commit(p);lease_root=tmp_path/'leases';leases=LeaseStore(lease_root);lease=leases.acquire(IDENTITY,a.manifest['generationId'],ttl=60)
    b=commit(p);collector=ArtifactRetention(p,lease_roots=[lease_root],keep=1,grace_seconds=0)
    assert not collector.collect().generations
    leases.release(lease.id,lease.token);deleted=collector.collect();assert deleted.generations==[a.manifest['generationId']]
    assert p.current(IDENTITY).directory==b.directory and p.generation(IDENTITY,a.manifest['generationId']) is None
    job=begin(p,requested=());carried=OutputLifecycle(p).publish(job,desired_fingerprints={'presentation':sha(b'changed'),'document':FP},display_title='Carried',renderers={})
    assert carried.manifest['targets']['presentation']['builtGeneration']==b.manifest['generationId']
    protected=collector.collect();assert not protected.generations and b.manifest['generationId'] in protected.protected

def test_expired_leases_release_only_unreferenced_cache_and_jobs_hold_collection(tmp_path):
    cache=ImmutableResourceCache(tmp_path/'artifacts/.resource-cache');p=publisher(tmp_path,cache_roots=[cache.root]);clock=[100.0];leases=LeaseStore(tmp_path/'leases',clock=lambda:clock[0])
    with p.stage(begin(p)) as stage:a=stage.commit(fill(stage,cache=cache))
    linked=next(v['cacheDigest'] for v in a.manifest['targets']['presentation']['dependencies'] if v['cacheDigest']);unused=cache.put(b'unreferenced')
    lease=leases.acquire(IDENTITY,a.manifest['generationId'],ttl=20);b=commit(p)
    collector=ArtifactRetention(p,lease_roots=[leases.root],keep=1,grace_seconds=0,clock=lambda:time.time())
    # A distinct live job prevents all collection, including cache deletion.
    job=begin(p);assert collector.collect().busy;p.cancel(job)
    result=collector.collect();assert a.manifest['generationId'] in result.generations
    assert linked in result.cache and unused.name in result.cache
    assert p.current(IDENTITY).directory==b.directory

def test_cancelled_stage_still_holds_collection_until_workspace_closed(tmp_path):
    p=publisher(tmp_path);commit(p);job=begin(p);collector=ArtifactRetention(p,grace_seconds=0)
    with p.stage(job):
        p.cancel(job);assert collector.collect().busy
    assert not collector.collect().busy

def test_crash_orphan_staging_and_current_recovery_are_conservative(tmp_path):
    p=publisher(tmp_path);a=commit(p)
    p.fault_hook=lambda point:(_ for _ in ()).throw(RuntimeError('crash')) if point=='after-finalize' else None
    with pytest.raises(RuntimeError):
        with p.stage(begin(p)) as stage:
            orphan=stage.generation_id;stage.commit(fill(stage))
    root=a.directory.parent.parent;unknown=root/'generations/not-owned';unknown.mkdir();(unknown/'keep').write_text('user data')
    result=ArtifactRetention(p,grace_seconds=0,keep=1).collect();assert orphan in result.generations and (unknown/'keep').exists();assert p.current(IDENTITY).directory==a.directory
    broken=tmp_path/'leases';broken.mkdir();(broken/(str(uuid4())+'.json')).write_text('{}')
    assert ArtifactRetention(p,lease_roots=[broken],grace_seconds=0).collect().diagnostics==['LEASE_STORE_CORRUPT']

def test_runtime_controller_and_persistent_lease_protect_history_across_second_controller(tmp_path):
    from app.presentation.sessions import RuntimeSessionService
    from test_runtime_sessions import generation
    p=publisher(tmp_path);service=RuntimeSessionService(tmp_path/'sessions',p,start_timeout=2);a,_=generation(p,service);s=service.open(a,enabled=('fixture',))
    other=None
    try:
        b,_=generation(p,service);other=RuntimeSessionService(tmp_path/'sessions',p,start_timeout=2)
        assert s.launches['fixture'].process.poll() is None
        collector=ArtifactRetention(p,session_roots=[service.root],keep=1,grace_seconds=0)
        assert not collector.collect().generations
        service.stop(s.id);result=collector.collect();assert a.manifest['generationId'] in result.generations
        assert p.current(IDENTITY).directory==b.directory
    finally:
        service.close()
        if other:other.close()


def test_collection_resolves_both_layouts_and_holds_if_registry_disappears(tmp_path):
    p = publisher(tmp_path)
    old = commit(p)
    placement = (None, (), 'Lectures')
    lease_store = LeaseStore(tmp_path / 'leases')
    lease = lease_store.acquire(IDENTITY, old.manifest['generationId'], ttl=60)
    with p.stage(begin(p, placement=placement)) as stage:
        first = stage.commit(fill(stage))
    with p.stage(begin(p, placement=placement)) as stage:
        latest = stage.commit(fill(stage))
    collector = ArtifactRetention(p, lease_roots=[lease_store.root], grace_seconds=0, keep=1)
    collected = collector.collect()
    assert collected.generations == [first.manifest['generationId']]
    assert p.generation(IDENTITY, old.manifest['generationId']).directory == old.directory
    assert p.current(IDENTITY).directory == latest.directory
    lease_store.release(lease.id, lease.token)
    shutil.rmtree(p.locations.file.parent)
    assert collector.collect().diagnostics == ['ARTIFACT_LOCATION_INTEGRITY_ERROR']
    assert old.directory.exists() and latest.directory.exists()
