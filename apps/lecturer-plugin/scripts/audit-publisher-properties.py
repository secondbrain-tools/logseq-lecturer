"""Verify native consumer coverage against the exported frozen schema.

This checks the executed per-target integration matrix and exact consumer bytes;
it never infers renderer support by finding text-property names in source code.
"""
import argparse,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser();parser.add_argument('--publisher-root',type=Path,default=ROOT.parent/'Logseq-Publisher');parser.add_argument('--write',action='store_true');args=parser.parse_args()
contract=json.loads((ROOT/'docs/authoring-contract.json').read_bytes());publisher=args.publisher_root
path=publisher/'contracts/drafts/integration-matrix.json';matrix=json.loads(path.read_bytes());assert matrix['status']=='qualified'
fields={f['key']:f for f in contract['fields']};expected={(f['key'],target,None) for f in fields.values() for target in ('presentation','document')}
expected|={(f['key'],target,c['key']) for f in fields.values() for target in ('presentation','document') for c in f.get('choices',[])}
actual={(r['field'],r['target'],r.get('choice')) for r in matrix['entries']};assert actual==expected
sources={}
for row in matrix['entries']:
 assert row['status']!='pending'
 assert row['apiKey']==fields[row['field']]['apiKey']
 for name,digest in row.get('consumerHashes',{}).items():
  assert hashlib.sha256((publisher/name).read_bytes()).hexdigest()==digest,name
  sources[name]=digest
# This digest excludes run IDs/input fingerprints and stays a source/contract
# input. Exact run evidence is independently sealed in Publisher's task reports.
stable=[{k:r[k] for k in ('entry','field','target','status','choice','support','consumerHashes','conditions','diagnostics') if k in r} for r in matrix['entries']]
digest=hashlib.sha256(json.dumps(stable,sort_keys=True,separators=(',',':')).encode()).hexdigest()
report={'schemaVersion':contract['schemaVersion'],'exportIntegration':'qualified','scope':'Executed native field/choice boundaries joined to typed consumers and qualified target families; conditional/reduced support remains explicit.','fields':len(fields),'choices':sum(len(f.get('choices',[])) for f in fields.values()),'perTargetEntries':len(actual),'statuses':matrix['counts']['statuses'],'semanticMatrixSha256':digest,'sources':sources,'nativeAcceptanceGate':'M10-09','noPendingEntries':True}
if args.write:(ROOT/'docs/publisher-property-audit.json').write_text(json.dumps(report,indent=2)+'\n')
print(f"Verified {len(fields)} fields and {len(actual)} native target entries with exact consumer hashes.")
