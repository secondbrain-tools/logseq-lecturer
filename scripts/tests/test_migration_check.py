"""The migration check accepts declared removed prefixes and nothing more (ADR-suite-012)."""
import hashlib,importlib.util,json,pathlib,tempfile,unittest
p=pathlib.Path(__file__).resolve().parents[1]/'migration_check.py';s=importlib.util.spec_from_file_location('migration_check',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
LOG='apps/publisher/docs/migration/evidence/M8-01/browser.json'
BASELINE='apps/publisher/docs/migration/evidence/LR-01/result.json'
SOURCE='apps/publisher/app/cli.py'

class MigrationCheckTests(unittest.TestCase):
    def scenario(self,*,delete=(),change=(),declared=None):
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d);rows=[]
            for target in [LOG,BASELINE,SOURCE]:
                data=target.encode();rows.append({'target':target,'sha256':hashlib.sha256(data).hexdigest()})
                path=root/target.replace('apps/publisher/','apps/lecturer-app/');path.parent.mkdir(parents=True,exist_ok=True)
                if target in delete:continue
                path.write_bytes(data+b' changed' if target in change else data)
            (root/'docs/migration').mkdir(parents=True)
            (root/'docs/migration/import-manifest.json').write_text(json.dumps({'files':rows}))
            changes={'changedAfterImport':{},'removedAfterImport':[],'renamedPrefixes':{'apps/publisher/':'apps/lecturer-app/'},**(declared or {})}
            (root/'docs/migration/destination-changes.json').write_text(json.dumps(changes))
            m.check(root)
    def test_deleted_log_below_a_removed_prefix_passes(self):
        self.scenario(delete=[LOG],declared={'removedPrefixes':['apps/publisher/docs/migration/evidence/']})
    def test_deleted_log_without_the_prefix_fails(self):
        with self.assertRaisesRegex(ValueError,'Undeclared'):self.scenario(delete=[LOG])
    def test_changed_kept_file_below_the_prefix_fails(self):
        with self.assertRaisesRegex(ValueError,'Undeclared'):
            self.scenario(delete=[LOG],change=[BASELINE],declared={'removedPrefixes':['apps/publisher/docs/migration/evidence/']})
    def test_deleted_file_outside_the_prefix_fails(self):
        with self.assertRaisesRegex(ValueError,'Undeclared'):
            self.scenario(delete=[SOURCE],declared={'removedPrefixes':['apps/publisher/docs/migration/evidence/']})

if __name__=='__main__':unittest.main()
