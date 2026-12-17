from dataclasses import replace
import unittest
import test_target_snapshot as fixture
from app.logseq.target_snapshot import TargetSnapshotBuilder
from app.template_architecture.input_resources import bind_native_inputs
from app.template_architecture.materializer import check_declared_resources
from app.logseq.native import NativeDataError

class InputResourcesTests(unittest.TestCase):
    def setUp(self):fixture.TargetSnapshotTests.setUp(self)
    def test_citations_become_owned_resources_of_the_composition(self):
        prepared=TargetSnapshotBuilder(self.repo,self.compositions).prepare(self.identity,'document')
        composition,captured=bind_native_inputs(prepared.composition,prepared.resources,prepared.snapshot,prepared.plan)
        owned={r.relative_path.as_posix() for r in captured.resources if r.artifact_id=='lecturer-native-inputs'}
        self.assertEqual(owned,{'resources/inputs/citation-registry.json','resources/inputs/formatted-entries.json'})
        check_declared_resources(composition,captured)
    def test_a_declared_input_that_is_not_captured_fails(self):
        prepared=TargetSnapshotBuilder(self.repo,self.compositions).prepare(self.identity,'document')
        composition,captured=bind_native_inputs(prepared.composition,prepared.resources,prepared.snapshot,prepared.plan)
        rest=replace(captured,resources=tuple(r for r in captured.resources if not r.relative_path.as_posix().endswith('formatted-entries.json')))
        with self.assertRaisesRegex(NativeDataError,'DECLARED_RESOURCE_MISSING'):check_declared_resources(composition,rest)

if __name__=='__main__':unittest.main()
