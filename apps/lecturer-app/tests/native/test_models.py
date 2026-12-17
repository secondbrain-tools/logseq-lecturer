from dataclasses import FrozenInstanceError,replace
import hashlib,json,unittest
from app.authoring.models import *
P='00000000-0000-0000-0000-000000000001';C='00000000-0000-0000-0000-000000000002';G='00000000-0000-0000-0000-000000000003'
class ModelTests(unittest.TestCase):
    def test_plans_do_not_mutate_canonical_source_values(self):
        identity=PublicationIdentity(G,P);child=ContentNode(C,'block','First content',fields={'outputs':FieldValue('value',[])},parts=(ContentPart('markdown','Actual content'),));root=ContentNode(P,'publication','Title',children=(child,));publication=AuthoringPublication(identity,root,'snapshot','fingerprint',metadata={'author':['Native author']})
        occurrence=OccurrenceIdentity(identity,'document',C,(P,C));planned=PlannedNode(child,occurrence,settings={'view':'card'});plan=OutputPlan(publication,'document',(planned,));changed=replace(planned,settings={'view':'hero'})
        self.assertEqual(plan.roots[0].settings['view'],'card');self.assertEqual(child.fields['outputs'].value,());self.assertEqual(root.children[0].title,'First content')
        with self.assertRaises(TypeError):publication.metadata['author']='replacement'
        with self.assertRaises(FrozenInstanceError):child.title='replacement'
    def test_occurrence_hash_matches_contract_and_rejects_collision(self):
        identity=PublicationIdentity(G,P);a=OccurrenceIdentity(identity,'presentation',C,(P,C));b=replace(a,generated_step_key='code:example:lines:1-3')
        value=['logseq-lecturer-occurrence-v1',G,P,'presentation',C,[P,C],'authored'];self.assertEqual(a.anchor,'occ-'+hashlib.sha256(json.dumps(value,separators=(',',':')).encode()).hexdigest());self.assertNotEqual(a.anchor,b.anchor)
        other=replace(a,publication=PublicationIdentity('10000000-0000-0000-0000-000000000003',P));self.assertNotEqual(a.anchor,other.anchor)
        child=ContentNode(C,'block','Text');pub=AuthoringPublication(identity,ContentNode(P,'publication','Title',children=(child,)),'snapshot','fp');planned=PlannedNode(child,a)
        with self.assertRaisesRegex(NativeDataError,'OCCURRENCE_COLLISION'):OutputPlan(pub,'presentation',(planned,planned))
        OutputPlan(pub,'presentation',(planned,replace(planned,occurrence=b)))
if __name__=='__main__':unittest.main()
