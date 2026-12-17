"""Proof logs are development output below output/proof-logs/ (ADR-suite-012)."""
import importlib.util,json,os,pathlib,subprocess,tempfile,unittest
from unittest.mock import patch
APP=pathlib.Path(__file__).resolve().parents[2]/'apps/lecturer-app'
spec=importlib.util.spec_from_file_location('proof_logs',APP/'scripts/verification/proof_logs.py');proof_logs=importlib.util.module_from_spec(spec);spec.loader.exec_module(proof_logs)

class PythonProofLogTests(unittest.TestCase):
    def test_default_root_is_the_ignored_output_folder(self):
        with patch.dict(os.environ,{},clear=False):
            os.environ.pop('LECTURER_PROOF_LOG_DIR',None)
            self.assertEqual(proof_logs.proof_log_root(),APP/'output/proof-logs')
    def test_environment_selects_the_root_and_folders_are_created(self):
        with tempfile.TemporaryDirectory() as d,patch.dict(os.environ,{'LECTURER_PROOF_LOG_DIR':d}):
            folder=proof_logs.proof_log_dir('M10-04/qualification')
            report=proof_logs.proof_log_dir('M10-08/field-producers.json')
            self.assertEqual(folder,pathlib.Path(d)/'M10-04/qualification');self.assertTrue(folder.is_dir())
            self.assertEqual(report,pathlib.Path(d)/'M10-08/field-producers.json');self.assertTrue(report.parent.is_dir());self.assertFalse(report.exists())
    def test_paths_outside_the_root_are_rejected(self):
        for bad in ['../escape','/tmp/absolute','']:
            with self.subTest(task=bad),self.assertRaises(ValueError):proof_logs.proof_log_dir(bad)
    def test_output_folder_is_ignored(self):
        result=subprocess.run(['git','check-ignore','-q',str(APP/'output/proof-logs/M6-05/templates.json')],cwd=APP)
        self.assertEqual(result.returncode,0)

class JavaScriptProofLogTests(unittest.TestCase):
    def node(self,script,env):
        code=f"import {{proofLogPath,proofLogRoot}} from {json.dumps((APP/'tests/e2e/proof-logs.mjs').as_uri())};{script}"
        return subprocess.run(['node','--input-type=module','-e',code],capture_output=True,text=True,env={**os.environ,**env})
    def test_default_and_configured_paths(self):
        environment={k:v for k,v in os.environ.items() if k!='LECTURER_PROOF_LOG_DIR'}
        result=subprocess.run(['node','--input-type=module','-e',f"import {{proofLogPath}} from {json.dumps((APP/'tests/e2e/proof-logs.mjs').as_uri())};console.log(proofLogPath('/app','M8-01','browser.json'))"],capture_output=True,text=True,env=environment)
        self.assertEqual(result.stdout.strip(),'/app/output/proof-logs/M8-01/browser.json',result.stderr)
        result=self.node("console.log(proofLogPath('/app','M8-01/browser.json'))",{'LECTURER_PROOF_LOG_DIR':'/logs'})
        self.assertEqual(result.stdout.strip(),'/logs/M8-01/browser.json',result.stderr)
    def test_escaping_paths_are_rejected(self):
        result=self.node("proofLogPath('/app','../escape')",{})
        self.assertNotEqual(result.returncode,0);self.assertIn('Invalid proof log path',result.stderr)

if __name__=='__main__':unittest.main()
