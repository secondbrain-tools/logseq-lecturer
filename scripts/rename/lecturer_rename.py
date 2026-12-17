"""One-time rename helper for rename-to-logseq-lecturer.

Applies ordered text rules to current (non-historical) tracked files. Identity
rules (UUID mapping, tag prefix) apply only to native data files: contracts and
fixtures. Historical records and evidence are never touched. Run from the repo
root: python3 scripts/rename/lecturer_rename.py MAP.json [--apply]."""
import json,pathlib,re,subprocess,sys
R=pathlib.Path(__file__).resolve().parents[2]
EXCLUDE=re.compile(r'^(openspec/changes/|openspec/specs/|openspec/catalog\.json|apps/lecturer-app/tests/verification-inputs/|openspec/README\.md$|.*/dist/|.*/schema-manifest-\d[^/]*\.json$|.*/STARTUP-FIX-DE\.md$|.*/docs/design-authoring-[^/]*$|.*/docs/performance/|.*/docs/verification/|.*-history\.md$|.*/FIX-[^/]*$|.*/UPGRADE-[^/]*$|package-lock\.json$|scripts/rename/|apps/lecturer-plugin/tests/fixtures/publisher-identity-0\.9\.json$|apps/lecturer-app/app/qualifications/|.*/src/transition/|.*/app/transition/)')
GENERAL=[
 (r'logseq-publisher-suite','logseq-lecturer'),
 (r'Logseq Publisher Suite','Logseq Lecturer'),
 (r'Logseq Publisher','Logseq Lecturer'),
 (r'logseq-publisher','logseq-lecturer'),
 (r'logseq_publisher','logseq_lecturer'),
 (r'LOGSEQ_PUBLISHER','LOGSEQ_LECTURER'),
 (r'logseqPublisher','logseqLecturer'),
 (r'LogseqPublisher','LogseqLecturer'),
 (r'publisher-native','lecturer-native'),
]
NATIVE_DATA=re.compile(r'^(apps/lecturer-app/(app/contracts|contracts/drafts|tests/fixtures)/|apps/lecturer-plugin/(docs/[^/]*\.json$|tests/fixtures/))')
def identity_rules(uuids):
 rx=re.compile('|'.join(map(re.escape,uuids)))
 return [lambda t:rx.sub(lambda m:uuids[m.group(0)],t),
         lambda t:re.sub(r'(plugin\.class\.logseq-lecturer/)lp([A-Z])',r'\1ll\2',t),
         lambda t:re.sub(r'(?<![\w.])lp\.([A-Z][A-Za-z]*)',r'll.\1',t)]
def derive(text,ident):
 """Rewrite one historical capture into the Lecturer namespace."""
 for a,b in GENERAL:text=re.sub(a,b,text)
 for f in ident:text=f(text)
 return text
def main():
 uuids=json.loads(pathlib.Path(sys.argv[1]).read_text())['uuids'];apply='--apply' in sys.argv
 ident=identity_rules(uuids);changed={}
 if '--derive' in sys.argv:
  # --derive SOURCE DEST: a Lecturer test copy of immutable evidence; the source stays unchanged.
  i=sys.argv.index('--derive');source,dest=R/sys.argv[i+1],R/sys.argv[i+2]
  dest.parent.mkdir(parents=True,exist_ok=True);dest.write_text(derive(source.read_text(),ident));print(dest.relative_to(R));return
 for rel in subprocess.run(['git','ls-files'],cwd=R,capture_output=True,text=True,check=True).stdout.splitlines():
  if EXCLUDE.match(rel):continue
  p=R/rel
  try:text=p.read_text()
  except (UnicodeDecodeError,FileNotFoundError,IsADirectoryError):continue
  new=text
  for a,b in GENERAL:new=re.sub(a,b,new)
  if NATIVE_DATA.match(rel):
   for f in ident:new=f(new)
  if new!=text:
   changed[rel]=1
   if apply:p.write_text(new)
 print(json.dumps({'changed':len(changed),'files':sorted(changed)},indent=1))
if __name__=='__main__':main()
