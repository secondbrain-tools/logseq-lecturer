import importlib.util,pathlib,unittest
p=pathlib.Path(__file__).resolve().parents[1]/'rename/check_names.py';s=importlib.util.spec_from_file_location('check_names',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class CheckNamesTests(unittest.TestCase):
 def names(self,rel,text):return [name for _,_,name in m.scan(rel,text)]
 def test_stray_publisher_ident_in_current_code_is_reported(self):
  self.assertEqual(self.names('apps/lecturer-app/app/logseq/decoding.py',"X=':plugin.property.logseq-publisher/logseq_publisher_title'\n"),
                   ['logseq-publisher','logseq_publisher'])
  self.assertEqual(self.names('user-doc/README.md','Open the Publisher panel.\n'),['Publisher'])
 def test_domain_terms_history_and_kept_interfaces_are_allowed(self):
  self.assertEqual(self.names('apps/lecturer-app/app/x.py','publisher=GenerationPublisher(root)\n'),[])
  self.assertEqual(self.names('apps/lecturer-app/app/x.py',"source_publisher='Press'\n"),[])
  self.assertEqual(self.names('apps/lecturer-app/tests/verification-inputs/LR-01/result.json','"logseq-publisher"\n'),[])
 def test_former_transition_paths_and_lines_have_no_allowance(self):
  rel='apps/lecturer-plugin/src/transition/publisher-identity.js'
  self.assertEqual(self.names(rel,"export const PUBLISHER_IDENTITY=nativeIdentity({pluginId:'logseq-publisher'});\n"),['PUBLISHER_IDENTITY','logseq-publisher'])
  self.assertEqual(self.names('apps/lecturer-app/app/logseq/snapshot.py',"raise NativeDataError('PUBLISHER_GRAPH_NOT_MIGRATED')\n"),['PUBLISHER_GRAPH_NOT_MIGRATED'])
  self.assertEqual(self.names('apps/lecturer-plugin/docs/LIVE-HOST-CHECKLIST.md','Slide transitions on lp.Block nodes\n'),['lp.Block'])
  self.assertFalse(hasattr(m,'TRANSITION_FILES') or hasattr(m,'TRANSITION_LINES'))
