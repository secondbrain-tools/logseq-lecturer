from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json,hashlib
from uuid import uuid4
import pytest
from app.artifacts.publisher import GenerationPublisher,graph_key,sha
from app.template_architecture.materializer import ImmutableResourceCache
from app.logseq.native import PublicationIdentity,NativeDataError

@pytest.fixture(autouse=True)
def cleanup_owned_artifact_tree(tmp_path):
    yield
    from app.artifacts.publisher import writable_tree_remove
    writable_tree_remove(tmp_path/'artifacts')


IDENTITY=PublicationIdentity(str(uuid4()),str(uuid4()));EPOCH=str(uuid4());FP=sha(b'input')


def begin(p,**kwargs):
    return p.begin(IDENTITY,session_epoch=EPOCH,snapshot_id=str(uuid4()),snapshot_fingerprint=FP,config_fingerprint=FP,**kwargs)


def fill(stage,*,html=b'<html>Complete HTML</html>',pdf=b'%PDF-1.7\nComplete PDF\n%%EOF',cache=None):
    targets={}
    for target in stage.job.data['enabledTargets']:
        if target not in stage.job.data['requestedTargets']:continue
        entrypoint=target+'/index.'+('html' if target=='presentation' else 'pdf')
        dependencies=[stage.write(entrypoint,html if target=='presentation' else pdf)]
        if cache:dependencies.append(stage.link(target+'/image.png',cache.put(b'captured image')))
        targets[target]=stage.built_target(target,entrypoint,dependencies,[{'kind':'node','identity':IDENTITY.key,'sha256':FP}],FP)
    for target in ('presentation','document'):
        if target not in targets:targets[target]={'status':'not-generated' if target in stage.job.data['enabledTargets'] else 'disabled','provenance':'none'}
    return stage.manifest(display_title='Title',desired_fingerprints={'presentation':FP,'document':FP},targets=targets)


def publisher(tmp_path,**kwargs):return GenerationPublisher(tmp_path/'artifacts',session_validator=lambda epoch,graph:epoch==EPOCH and graph==IDENTITY.graph_uuid,**kwargs)


def commit(p):
    with p.stage(begin(p)) as stage:return stage.commit(fill(stage))


def test_complete_generation_schema_and_closure_are_pinned_atomically(tmp_path):
    cache=ImmutableResourceCache(tmp_path/'cache');events=[]
    p=publisher(tmp_path,cache_roots=[cache.root],on_commit=events.append)
    with p.stage(begin(p)) as stage:
        manifest=fill(stage,cache=cache);result=stage.commit(manifest)
    assert len(events)==1 and result.pointer['revision']==1
    assert p.current(IDENTITY).manifest==result.manifest
    assert not result.directory.stat().st_mode & 0o222
    assert (result.directory/'presentation/image.png').is_symlink()
    assert result.pointer['manifestSha256']==sha((result.directory/'manifest.json').read_bytes())
    assert result.directory.parent.parent==p.root/graph_key(IDENTITY.graph_uuid)/IDENTITY.publication_uuid
    assert not list((result.directory.parent.parent/'.staging').iterdir())


@pytest.mark.parametrize('failure',['pdf','missing-resource','unlisted-resource','wrong-closure','wrong-manifest','wrong-contracts'])
def test_failed_combined_job_preserves_complete_previous_pointer_and_metadata(tmp_path,failure):
    p=publisher(tmp_path);old=commit(p);old_pointer=(old.directory.parent.parent/'current.json').read_bytes()
    old_hashes={f.relative_to(old.directory).as_posix():sha(f.read_bytes()) for f in old.directory.rglob('*') if f.is_file()}
    with pytest.raises(NativeDataError):
        with p.stage(begin(p)) as stage:
            manifest=fill(stage)
            if failure=='pdf':(stage.directory/'document/index.pdf').write_bytes(b'failed PDF')
            if failure=='missing-resource':(stage.directory/'presentation/index.html').unlink()
            if failure=='unlisted-resource':stage.write('extra.js',b'extra')
            if failure=='wrong-closure':manifest['targets']['presentation']['dependencies'].append(manifest['targets']['presentation']['dependencies'][0])
            if failure=='wrong-manifest':manifest['snapshotFingerprint']='0'*64
            if failure=='wrong-contracts':manifest['contractHashes']['authoring']='0'*64
            stage.commit(manifest)
    assert (old.directory.parent.parent/'current.json').read_bytes()==old_pointer
    assert p.current(IDENTITY).directory==old.directory
    assert {f.relative_to(old.directory).as_posix():sha(f.read_bytes()) for f in old.directory.rglob('*') if f.is_file()}==old_hashes


@pytest.mark.parametrize('point',['before-finalize','after-finalize','before-pointer','after-pointer'])
def test_crash_boundaries_recover_old_or_complete_new_generation(tmp_path,point):
    p=publisher(tmp_path);old=commit(p)
    def crash(current):
        if current==point:raise RuntimeError('simulated interruption')
    p.fault_hook=crash
    with pytest.raises(RuntimeError):
        with p.stage(begin(p)) as stage:
            new_id=stage.generation_id;stage.commit(fill(stage,html=b'<html>New complete HTML</html>'))
    recovered=publisher(tmp_path).current(IDENTITY)
    assert recovered.manifest['generationId']==(new_id if point=='after-pointer' else old.manifest['generationId'])
    assert recovered.manifest['targets']['presentation']['builtGeneration']==recovered.manifest['targets']['document']['builtGeneration']
    assert not list((old.directory.parent.parent/'.staging').iterdir())


def test_cancelled_superseded_or_old_session_job_cannot_commit_or_emit_event(tmp_path):
    events=[];p=publisher(tmp_path,on_commit=events.append);old=commit(p)
    for reason in ('cancel','supersede','session'):
        job=begin(p)
        with pytest.raises(NativeDataError,match={'cancel':'GENERATION_CANCELLED','supersede':'GENERATION_SUPERSEDED','session':'GENERATION_SESSION_CHANGED'}[reason]):
            with p.stage(job) as stage:
                manifest=fill(stage)
                if reason=='cancel':p.cancel(job)
                if reason=='supersede':begin(p)
                if reason=='session':p.session_validator=lambda *args:False
                stage.commit(manifest)
        assert p.current(IDENTITY).directory==old.directory and len(events)==1


def test_concurrent_begin_and_commit_use_publication_sequence_and_revision(tmp_path):
    p=publisher(tmp_path);old=commit(p)
    first=begin(p);second=begin(p)
    with p.stage(first) as stage:
        manifest=fill(stage)
        with pytest.raises(NativeDataError,match='GENERATION_SUPERSEDED'):stage.commit(manifest)
    with p.stage(second) as stage:new=stage.commit(fill(stage))
    assert new.pointer['revision']==old.pointer['revision']+1
    with ThreadPoolExecutor(max_workers=4) as pool:jobs=list(pool.map(lambda _:begin(p),range(8)))
    assert len({j.data['publicationSequence'] for j in jobs})==8
    assert max(j.data['publicationSequence'] for j in jobs)==second.data['publicationSequence']+8


def test_mutable_checkout_links_and_escaping_paths_are_rejected(tmp_path):
    p=publisher(tmp_path);job=begin(p)
    with p.stage(job) as stage:
        with pytest.raises(NativeDataError):stage.write('../escape',b'x')
        mutable=tmp_path/'mutable';mutable.write_bytes(b'mutable')
        with pytest.raises(NativeDataError):stage.link('image.png',mutable)
        manifest=fill(stage)
        (stage.directory/'presentation/index.html').unlink();(stage.directory/'presentation/index.html').symlink_to(mutable)
        with pytest.raises(NativeDataError):stage.commit(manifest)


def test_private_current_pointer_integrity_and_graph_identity_are_enforced(tmp_path):
    p=publisher(tmp_path);result=commit(p);root=result.directory.parent.parent
    pointer=json.loads((root/'current.json').read_bytes());pointer['publicationUuid']=str(uuid4());(root/'current.json').write_text(json.dumps(pointer))
    with pytest.raises(NativeDataError,match='ARTIFACT_CURRENT_INTEGRITY_ERROR'):p.current(IDENTITY)


def test_late_staging_mutation_is_detected_after_finalization(tmp_path):
    p=publisher(tmp_path);old=commit(p)
    with pytest.raises(NativeDataError,match='ARTIFACT_FILE_INTEGRITY_ERROR'):
        with p.stage(begin(p)) as stage:
            manifest=fill(stage)
            p.fault_hook=lambda point:(stage.directory/'presentation/index.html').write_bytes(b'late mutation') if point=='before-finalize' else None
            stage.commit(manifest)
    assert p.current(IDENTITY).directory==old.directory


def test_commit_notification_failure_does_not_turn_success_into_failed_generation(tmp_path):
    def failed_notification(result):raise RuntimeError('subscriber disconnected')
    p=publisher(tmp_path,on_commit=failed_notification);result=commit(p)
    assert p.current(IDENTITY).directory==result.directory and p.notification_errors==['RuntimeError']


def test_schema_rejects_boolean_revision_missing_metadata_and_unsafe_uri_paths(tmp_path):
    from app.artifacts.validation import validate_contract
    p=publisher(tmp_path)
    with p.stage(begin(p)) as stage:
        manifest=fill(stage)
        for path in ['../escape','https://example.invalid','target/a?token=x','target/a#x','target/a%2fb','target\\escape']:
            altered=json.loads(json.dumps(manifest));altered['targets']['presentation']['entrypoint']=path
            with pytest.raises(NativeDataError):validate_contract(altered,'artifact-manifest.schema.json')
        for field in ['createdAt','snapshotFingerprint','targets','contractHashes']:
            altered=json.loads(json.dumps(manifest));del altered[field]
            with pytest.raises(NativeDataError):validate_contract(altered,'artifact-manifest.schema.json')
        pointer={'schemaVersion':1,'graphKey':graph_key(IDENTITY.graph_uuid),'publicationUuid':IDENTITY.publication_uuid,'generationId':stage.generation_id,'manifestSha256':FP,'revision':True}
        with pytest.raises(NativeDataError):validate_contract(pointer,'current-pointer.schema.json')

def test_staging_symlink_cannot_materialize_outside_owned_publication(tmp_path):
    p=publisher(tmp_path);root=p.artifact_root(IDENTITY);outside=tmp_path/'outside';outside.mkdir();(root/'.staging').symlink_to(outside,target_is_directory=True);job=begin(p)
    try:
        with pytest.raises(NativeDataError,match='ARTIFACT_STAGING_SYMLINK'):p.stage(job)
        assert not list(outside.iterdir())
    finally:p.cancel(job)


def test_continuation_rejects_replaced_session_before_reserving(tmp_path):
    p = publisher(tmp_path)
    job = begin(p)
    p.set_state(job, 'no-op')
    p.session_validator = lambda *_: False
    with pytest.raises(NativeDataError, match='GENERATION_SESSION_CHANGED'):
        begin(p, predecessor=job)
    p.session_validator = lambda *_: True
    next_job = begin(p)
    assert next_job.data['publicationSequence'] == 2
    p.cancel(next_job)


def test_history_rechecks_watcher_cancellation_before_pointer(tmp_path):
    from threading import Event
    cancel = Event()
    p = publisher(tmp_path, fault_hook=lambda point: cancel.set() if point == 'before-pointer' else None)
    with pytest.raises(NativeDataError, match='GENERATION_CANCELLED'):
        with p.stage(begin(p, cancel_event=cancel)) as stage:
            stage.commit(fill(stage))
    assert p.current(IDENTITY) is None
