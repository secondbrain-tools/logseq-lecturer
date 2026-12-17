#!/usr/bin/env python3
"""Portable offline CI check: Python only; no extension checkout or Node executable."""
import hashlib,json,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT))
from app.contracts import load_contracts
from app.contracts.semantics import verify
contracts=load_contracts();root=ROOT/'app/contracts'
authoring=json.loads((root/'authoring-contract.json').read_text())
assert verify(authoring)==24
for name in ['authoring-contract.json','source-record-contract.json','reference-occurrence-contract.json','capability-materialization-contract.json']:
    assert contracts[name]['status']=='frozen',name
assert contracts['manifest']['inputFingerprint']==contracts['qualification.json']['inputFingerprint']
assert contracts['integration-matrix.json']['inputContractSha256']==hashlib.sha256((root/'authoring-contract.json').read_bytes()).hexdigest()
# The actual runtime loader runs in isolated Python with no PATH, SDK, Node or sibling lookup.
program='import sys;sys.path.insert(0,'+repr(str(ROOT))+');from app.contracts import load_contracts;print(load_contracts()["manifest"]["status"])'
assert subprocess.check_output([sys.executable,'-I','-c',program],cwd='/tmp',env={'PATH':''},text=True).strip()=='frozen'
print('PASS: frozen packaged contracts, 24 shared vectors, source/matrix hashes, isolated Python-only runtime loading.')
