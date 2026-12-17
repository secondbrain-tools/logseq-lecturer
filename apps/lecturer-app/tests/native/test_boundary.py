from dataclasses import replace
import unittest
import test_snapshot as fixture
from app.contracts import immutable
from app.authoring.boundary import validate_model
from app.authoring.serialization import model_bytes
from app.authoring.diagnostics import PreflightError
from app.logseq.native import plain
class BoundaryTests(unittest.TestCase):
 def setUp(self):fixture.SnapshotTests.setUp(self)
 def snapshot(self):
  from app.logseq.snapshot import SnapshotAcquirer
  return SnapshotAcquirer(self.repo).acquire(self.identity)
 def test_real_captured_boundary_is_deterministic_and_keeps_first_content(self):
  snapshot=self.snapshot();a=validate_model(snapshot,['document']);b=validate_model(snapshot,['document']);self.assertEqual(model_bytes(a),model_bytes(b));self.assertFalse(a.report.errors)
  first=a.plans['document'].roots[0].children[0];self.assertEqual(first.source.source_uuid,self.child['uuid']);self.assertIn('The first actual content block',first.source.parts[0].text)
  data=model_bytes(a).decode();self.assertNotIn('"id":',data);self.assertNotIn('"parent":',data);self.assertTrue(any(r['path']=='publication.outputs' and r['level']=='lecturer' for r in a.report.resolutions))
 def test_incomplete_reference_reports_graph_publication_and_source_before_output(self):
  snapshot=self.snapshot();entities=plain(snapshot.entities);entities[self.child['id']]['title']='[[00000000-0000-0000-0000-000000009999]]';entities[self.child['id']]['refs']=[{'id':99999}];snapshot=replace(snapshot,entities=immutable(entities))
  with self.assertRaises(PreflightError) as caught:validate_model(snapshot,['document'])
  diagnostic=caught.exception.report.errors[0];self.assertEqual(diagnostic.code,'REFERENCE_MISSING');self.assertEqual(diagnostic.graph_uuid,self.identity.graph_uuid);self.assertEqual(diagnostic.publication_uuid,self.identity.publication_uuid);self.assertEqual(diagnostic.node_uuid,self.child['uuid'])
 def test_loose_untagged_content_is_skipped_before_presentation_parsing(self):
  snapshot=self.snapshot();entities=plain(snapshot.entities);child=entities[self.child['id']]
  child['tags']=[];child['title']='[[00000000-0000-0000-0000-000000009999]]';child['refs']=[{'id':99999}]
  snapshot=replace(snapshot,entities=immutable(entities))
  presentation=validate_model(snapshot,['presentation'])
  self.assertFalse(presentation.report.errors);self.assertNotIn(self.child['uuid'],presentation.plans['presentation'].canonical_occurrences)
  with self.assertRaises(PreflightError) as caught:validate_model(snapshot,['document'])
  self.assertEqual(caught.exception.report.errors[0].code,'REFERENCE_MISSING')
 def test_visible_incompatible_native_schema_fails_with_field_provenance(self):
  snapshot=self.snapshot();entities=plain(snapshot.entities);field=snapshot.schema.properties['view'];entities[self.child['id']][':plugin.property.logseq-lecturer/logseq_lecturer_view']={'id':self.host.fixture['captures']['renamedChoice']['raw']['id']}
  properties=plain(snapshot.schema.properties);properties['view'][':logseq.property/type']='checkbox';snapshot=replace(snapshot,entities=immutable(entities),schema=replace(snapshot.schema,properties=immutable(properties)))
  with self.assertRaises(PreflightError) as caught:validate_model(snapshot,['document'])
  self.assertEqual(caught.exception.report.errors[0].code,'NATIVE_PROPERTY_SCHEMA_MISMATCH');self.assertEqual(caught.exception.report.errors[0].field,'view')
