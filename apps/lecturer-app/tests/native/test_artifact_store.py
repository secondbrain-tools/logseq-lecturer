from dataclasses import replace
from uuid import uuid4
import json
from pathlib import Path
import pytest
from app.logseq.native import PublicationIdentity
from app.artifacts.models import ArtifactStore
from app.artifacts.publisher import GenerationPublisher,writable_tree_remove,sha
from app.artifacts.lifecycle import OutputLifecycle
from test_generation_publisher import EPOCH,FP
from test_output_lifecycle import renderer


def publish(p,identity,*,title='Same / title',enabled=('presentation','document'),requested=('presentation','document'),pdf_fp=FP):
 job=p.begin(identity,session_epoch=EPOCH,snapshot_id=str(uuid4()),snapshot_fingerprint=FP,config_fingerprint=FP,enabled=enabled,requested=requested)
 return OutputLifecycle(p).publish(job,desired_fingerprints={'presentation':FP,'document':pdf_fp},display_title=title,renderers={'presentation':renderer(),'document':renderer(pdf_fp)})


@pytest.fixture
def setup(tmp_path):
 p=GenerationPublisher(tmp_path/'artifacts',session_validator=lambda *args:True)
 yield p
 writable_tree_remove(p.root)


def test_duplicate_titles_slug_collisions_and_same_uuid_in_different_graph_stay_independent(setup):
 p=setup;graph=str(uuid4());uuid=str(uuid4());identities=[PublicationIdentity(graph,uuid),PublicationIdentity(graph,str(uuid4())),PublicationIdentity(str(uuid4()),uuid)]
 for identity in identities:publish(p,identity)
 store=ArtifactStore(publisher=p)
 assert len(store.get_all())==3
 paths=[store.action(identity,'presentation').path for identity in identities]
 assert len(set(paths))==3
 renamed=publish(p,identities[0],title='Renamed title')
 store.load();assert len(store.get_all())==3 and store.get(identities[0]).name=='Renamed title'
 assert store.get(identities[0]).identity==identities[0]


def test_stale_or_forged_index_never_overrides_committed_current_paths(setup):
 p=setup;identity=PublicationIdentity(str(uuid4()),str(uuid4()));old=publish(p,identity)
 store=ArtifactStore(publisher=p)
 store._index.write_text(json.dumps({'entries':[{'identity':identity.key,'html_path':'/etc/passwd','displayTitle':'Forged'}]}))
 current=publish(p,identity,title='Committed new title')
 store.load();action=store.action(identity,'presentation')
 assert action.path.is_relative_to(current.directory) and not action.path.is_relative_to(old.directory)
 assert store.get_all()[0].name=='Committed new title'


def test_actions_reread_pointer_and_disabled_outputs_cannot_be_opened_from_old_rows(setup):
 p=setup;identity=PublicationIdentity(str(uuid4()),str(uuid4()));publish(p,identity)
 store=ArtifactStore(publisher=p);old_row=store.get_all()[0]
 partial=publish(p,identity,requested=('presentation',),pdf_fp=sha(b'changed'))
 action=store.action(identity,'document')
 assert action.freshness=='stale' and action.provenance=='carried-forward'
 assert action.generation_id==partial.manifest['generationId'] and action.built_generation!=action.generation_id
 assert 'retained' in store.get(identity).status_label
 publish(p,identity,enabled=(),requested=())
 assert old_row.has_html() and store.action(old_row.identity,'presentation') is None and store.action(old_row.identity,'document') is None


def test_unbuilt_outputs_have_no_actions_and_index_dismissal_does_not_delete_generations(setup):
 p=setup;identity=PublicationIdentity(str(uuid4()),str(uuid4()));generation=publish(p,identity,requested=('presentation',))
 store=ArtifactStore(publisher=p)
 assert store.action(identity,'document') is None and store.action(identity,'presentation') is not None
 store.remove(store.get(identity));assert store.get_all()==[] and generation.directory.exists()
 assert p.current(identity).directory==generation.directory
