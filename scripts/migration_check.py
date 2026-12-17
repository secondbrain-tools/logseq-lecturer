"""Check immutable historical evidence and declared snapshot differences.

Import targets keep their original paths. destination-changes.json may declare
renamedPrefixes (old prefix -> current prefix); a target is checked at its
renamed location, while changes and removals stay keyed by the original target.
removedPrefixes lists original target prefixes whose files may be deleted, such as
imported proof logs (ADR-suite-012). A file below such a prefix that still exists
must match its recorded hash or be declared in changedAfterImport."""
import hashlib,json,pathlib,sys
R=pathlib.Path(__file__).resolve().parents[1]
def current(target,renamed):
 for old,new in renamed.items():
  if target.startswith(old):return new+target[len(old):]
 return target
def check(root=R):
 m=json.loads((root/'docs/migration/import-manifest.json').read_text());actual={};missing=[]
 expected=json.loads((root/'docs/migration/destination-changes.json').read_text())
 renamed=expected.get('renamedPrefixes',{})
 removable=tuple(expected.get('removedPrefixes',[]))
 for row in m['files']:
  p=root/current(row['target'],renamed)
  if not p.is_file():
   if not row['target'].startswith(removable):missing.append(row['target'])
  elif hashlib.sha256(p.read_bytes()).hexdigest()!=row['sha256']:actual[row['target']]=hashlib.sha256(p.read_bytes()).hexdigest()
 if actual!=expected['changedAfterImport'] or sorted(missing)!=sorted(expected['removedAfterImport']):raise ValueError('Undeclared destination change; review and update destination-changes.json')
 print(f'Import: {len(m["files"])} files verified, {len(actual)} reviewed changes, {len(renamed)} renamed prefixes, {len(removable)} removed prefixes')
if __name__=='__main__':check()
