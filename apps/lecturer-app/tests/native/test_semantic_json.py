import unittest
from app.contracts import load_contracts
from app.contracts.semantics import normalize,verify
from app.logseq.native import plain
class SemanticJsonTests(unittest.TestCase):
 def test_shared_vectors_and_nonfinite_json_rejection(self):
  contract=load_contracts()['authoring-contract.json'];self.assertEqual(verify(plain(contract)),24)
  field=next(f for f in contract['fields'] if f['constraints']['validation']=='json-object')
  for literal in ['NaN','Infinity','-Infinity']:
   with self.assertRaisesRegex(ValueError,'INVALID_JSON'):normalize(field,'{"value":'+literal+'}')
if __name__=='__main__':unittest.main()
