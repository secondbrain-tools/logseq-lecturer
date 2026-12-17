#!/usr/bin/env python3
"""Explicit development synchronization of frozen, source-verified runtime contracts."""
import argparse,hashlib,json,sys,tarfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sha=lambda data:hashlib.sha256(data).hexdigest()
NAMES=['authoring-contract.json','source-record-contract.json','reference-occurrence-contract.json','artifact-manifest.schema.json','generation-job.schema.json','current-pointer.schema.json','artifact-lifecycle-vectors.json','capability-materialization-contract.json','integration-matrix.json']
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--sync',action='store_true');args=parser.parse_args()
    selector=json.loads((ROOT/'tests/e2e/input-baseline.json').read_text());fp=selector['inputFingerprint'];inputs=json.loads((ROOT/selector['manifest']).read_text())
    # The selector may name a later freeze gate. LR-01 re-freezes the M1-07 wire
    # contract after the one-time Logseq Lecturer identity rewrite; its drafts are
    # archived from this checkout instead of the producer's docs.
    # The gate and the baseline below are the frozen contract baseline: tracked
    # check inputs, not proof logs (ADR-suite-012).
    gate=json.loads((ROOT/selector['gate']).read_text());assert gate['status']=='DONE'
    rewrite=gate.get('identityRewrite')
    # The inheritance audit for a gate of an older fingerprint read retired task
    # logs and was removed; a new freeze must name a gate of the selected inputs.
    assert gate['inputFingerprint']==fp,'The freeze gate does not match the selected input fingerprint'
    baseline=json.loads((ROOT/'tests/verification-inputs/M0-01'/fp[:16]/'baseline.json').read_text())
    data={name:(ROOT/'contracts/drafts'/name).read_bytes() for name in NAMES}
    archive=ROOT/'tests/verification-inputs/M0-01'/fp[:16]/'input-snapshot.tar.gz'
    assert inputs["inputFingerprint"] == baseline["inputFingerprint"] == fp
    assert sha(archive.read_bytes())==baseline['snapshot']['sha256'], 'Frozen input archive drift'
    with tarfile.open(archive) as saved:
        for name in ['authoring-contract.json','source-record-contract.json']:
            frozen='publisher/contracts/drafts/'+name if rewrite else 'extension/docs/'+name
            assert saved.extractfile(frozen).read()==data[name],name
        build=json.load(saved.extractfile('extension/dist/BUILD.json'))
        assert sha(saved.extractfile('extension/dist/index.js').read())==build['sha256']
    for name in ['authoring-contract.json','source-record-contract.json','reference-occurrence-contract.json','capability-materialization-contract.json']:assert json.loads(data[name])['status']=='frozen',name
    qualification={'version':1,'status':'frozen','inputFingerprint':fp,'host':json.loads((ROOT/'tests/e2e/logseq-release.json').read_text()),'decisions':gate['decisions'],'implementationCoverage':'See integration-matrix.json and its executed consumer/producer cases; conditional/reduced support and target exclusions remain explicit. Fresh installed/native acceptance is recorded separately at M10-09.' if rewrite else 'See integration-matrix.json; pending fields/choices are not renderer support.','proofSourceSnapshot':gate['proofSourceSnapshot']}
    if rewrite:qualification.update(inheritedContractFreeze=gate['inheritedContractFreeze'],identityRewrite=rewrite)
    data['qualification.json']=(json.dumps(qualification,indent=2)+'\n').encode()
    manifest={'version':1,'status':'frozen','inputFingerprint':fp,'extensionBuild':build['fingerprint'],'extensionBundleSha256':build['sha256'],'sourceSnapshot':baseline['snapshot'],'files':{name:sha(content) for name,content in sorted(data.items())}}
    dest=ROOT/'app/contracts'
    # Additive feature revisions have their own producer build and hashes. The
    # original archived baseline remains independently reproducible above.
    current=json.loads((dest/'manifest.json').read_bytes())
    if current.get('authoringExtensions'):
        manifest['authoringExtensions']=current['authoringExtensions']
        for name in manifest['authoringExtensions']:
            content=(dest/name).read_bytes()
            assert sha(content)==current['files'][name],name
            extension=json.loads(content)
            assert extension['baseAuthoringSha256']==manifest['files']['authoring-contract.json']
            manifest['files'][name]=sha(content)
    data['manifest.json']=(json.dumps(manifest,indent=2)+'\n').encode()
    for name,content in data.items():
        path=dest/name
        if args.sync:path.write_bytes(content)
        else:assert path.read_bytes()==content,'Runtime contract drift: '+name
    sys.path.insert(0,str(ROOT));from app.contracts.semantics import verify
    count=verify(json.loads(data['authoring-contract.json']))
    print(f'Frozen runtime contracts verified: {len(data)} files, {count} shared Python vectors, build {build["fingerprint"]}, input {fp}.')
if __name__=='__main__':main()
