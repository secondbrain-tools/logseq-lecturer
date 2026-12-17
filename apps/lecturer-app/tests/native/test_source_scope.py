"""Actual captured sources, with explicit synthetic authored placement variants."""
from dataclasses import replace
from pathlib import Path
from types import SimpleNamespace
import json,unittest
from app.authoring.models import ContentNode,FieldValue
from app.authoring.native_adapter import NormalizedNodes
from app.authoring.structure import build_publication
from app.authoring.planner import TargetPlanner
from app.logseq.native import PublicationIdentity,NativeDataError
from app.logseq.repository import SchemaBindings
from app.logseq.snapshot import SourceRecordInput
ROOT=Path(__file__).resolve().parents[2];P='00000000-0000-0000-0000-000000000091';A='00000000-0000-0000-0000-000000000092';B='00000000-0000-0000-0000-000000000093';C='00000000-0000-0000-0000-000000000094'
class SourceScopeTests(unittest.TestCase):
 def setUp(self):
  manifest=json.loads((ROOT/'tests/fixtures/logseq2/source-manifest.json').read_text());self.fixture=json.loads((ROOT/manifest['fixture']['path']).read_text());f=self.fixture;entities={}
  for name in ['captures','tagDefinitions','propertyDefinitions','choiceDefinitions','referencedValues']:
   for raw in f[name].values():
    if isinstance(raw,dict) and 'id' in raw:entities[raw['id']]=raw
  sources={}
  for key in ['book','incomplete','duplicate.a','duplicate.b']:
   raw=f['captures'][key];contributors=tuple(sorted([v for v in f['captures'].values() if v.get('parent',{}).get('id')==raw['id'] and v.get('uuid') in f['contributorOrder']],key=lambda r:r['order']));sources[raw['uuid']]=SourceRecordInput(raw['uuid'],raw,contributors)
  self.entities=entities;self.sources=sources
 def build(self,hidden=True,duplicates=False):
  f=self.fixture;one=f['captures']['duplicate.a' if duplicates else 'book'];two=f['captures']['duplicate.b' if duplicates else 'incomplete']
  nodes={P:ContentNode(P,'publication','Source scope'),A:ContentNode(A,'block','Cite [['+one['uuid']+']]'),B:ContentNode(B,'group','Excluded group',fields={'visibility':FieldValue('value','hidden' if hidden else 'show')}),C:ContentNode(C,'block','Cite [['+two['uuid']+']]')}
  rows={100001:{'id':100001,'uuid':P,'title':'Source scope'},100002:{'id':100002,'uuid':A,'title':nodes[A].title,'refs':[{'id':one['id']}]},100003:{'id':100003,'uuid':B,'title':'Excluded group'},100004:{'id':100004,'uuid':C,'title':nodes[C].title,'refs':[{'id':two['id']}]}}
  schema=SchemaBindings(self.entities,f['tagDefinitions'],f['propertyDefinitions'],f['choiceDefinitions']);snapshot=SimpleNamespace(identity=PublicationIdentity(f['graphUuid'],P),root_uuid=P,snapshot_id='scope',fingerprint='scope-fingerprint',children={P:(A,B),A:(),B:(C,),C:()},entities={**self.entities,**rows},schema=schema,sources=self.sources,assets=())
  structure=build_publication(snapshot,NormalizedNodes(nodes,()));return TargetPlanner(snapshot).plan(structure,'document')
 def test_excluded_incomplete_and_unused_colliding_sources_do_not_enter_registry(self):
  plan=self.build();self.assertEqual(len(plan.generated['source_records']),1);self.assertEqual(len(plan.generated['citation_order']),1)
  with self.assertRaisesRegex(NativeDataError,'SOURCE_METADATA_REQUIRED'):self.build(hidden=False)
 def test_colliding_keys_fail_only_when_both_sources_are_cited(self):
  self.assertEqual(len(self.build(duplicates=True).generated['source_records']),1)
  with self.assertRaisesRegex(NativeDataError,'SOURCE_KEY_COLLISION'):self.build(hidden=False,duplicates=True)
if __name__=='__main__':unittest.main()
