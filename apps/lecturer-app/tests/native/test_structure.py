from dataclasses import replace
from types import SimpleNamespace
import unittest
from app.authoring.models import ContentNode,FieldValue
from app.authoring.native_adapter import NormalizedNodes
from app.authoring.structure import build_publication
from app.logseq.native import PublicationIdentity,NativeDataError
P='00000000-0000-0000-0000-000000000001';A='00000000-0000-0000-0000-000000000002';B='00000000-0000-0000-0000-000000000003';C='00000000-0000-0000-0000-000000000004';G='00000000-0000-0000-0000-000000000005'
class StructureTests(unittest.TestCase):
    def snapshot(self,children):return SimpleNamespace(root_uuid=P,children=children,identity=PublicationIdentity(G,P),snapshot_id='snapshot',fingerprint='fingerprint',sources={},schema=SimpleNamespace(types={}),entities={})
    def test_first_child_and_first_slide_survive_and_dates_stay_authored(self):
        nodes={P:ContentNode(P,'publication','Native root title',fields={'date_mode':FieldValue('value','fixed'),'publication_date':FieldValue('value','2024-02-29')}),A:ContentNode(A,'slide','First native slide'),B:ContentNode(B,'block','First actual content'),C:ContentNode(C,'slide','Second slide')}
        result=build_publication(self.snapshot({P:(A,C),A:(B,),B:(),C:()}),NormalizedNodes(nodes,()))
        self.assertEqual(result.publication.root.children[0].source_uuid,A);self.assertEqual(result.publication.root.children[0].children[0].title,'First actual content');self.assertEqual(result.publication.metadata['title'],'Native root title');self.assertEqual(result.publication.metadata['authored']['publication_date'].value,'2024-02-29')
    def test_transparent_containers_context_and_direct_document_content(self):
        nodes={P:ContentNode(P,'publication','Title'),A:ContentNode(A,'group','Wrapper'),B:ContentNode(B,'chapter','Native chapter'),C:ContentNode(C,'block','Direct document content')}
        result=build_publication(self.snapshot({P:(A,C),A:(B,),B:(),C:()}),NormalizedNodes(nodes,()));self.assertIn(C,result.presentation_placement_required);self.assertEqual(result.publication.root.children[0].children[0].kind,'chapter')
        nodes[B]=ContentNode(B,'browser-pane','Invalid outside slide')
        with self.assertRaisesRegex(NativeDataError,'AUTHORING_CONTEXT_INVALID'):build_publication(self.snapshot({P:(A,),A:(B,),B:()}),NormalizedNodes(nodes,()))
    def test_cycles_and_duplicate_placement_fail_before_rendering(self):
        nodes={P:ContentNode(P,'publication','Title'),A:ContentNode(A,'block','Content')}
        with self.assertRaisesRegex(NativeDataError,'AUTHORING_CONTAINMENT_CYCLE'):build_publication(self.snapshot({P:(A,),A:(P,)}),NormalizedNodes(nodes,()))
if __name__=='__main__':unittest.main()
