#!/usr/bin/env python3
"""Run the public native Processor entrypoint against an SDK-seeded test graph."""
from pathlib import Path
import sys,json,hashlib,os
# The specs run this script with PYTHONSAFEPATH=1, which leaves its own folder off sys.path.
sys.path.insert(0,str(Path(__file__).resolve().parent))
from proof_logs import proof_log_dir
ROOT=Path(__file__).resolve().parents[2]
if os.environ.get('LECTURER_ACCEPTANCE_INSTALLED')!='1':sys.path.insert(0,str(ROOT))
from app.native_processor import NativeProcessor
from app.logseq.gateway import NativeGateway,Endpoint
from app.logseq.repository import NativeRepository
from app.logseq.native import PublicationIdentity,plain
from app.authoring.diagnostics import PreflightError
from app.authoring.styling import ExportClock
from app.template_architecture.builtin import builtin_directory
from app.contracts import load_contracts
from datetime import datetime,timezone
config=json.load(sys.stdin);gateway=NativeGateway(Endpoint(config['api']['url'],config['api']['token']));session=gateway.connect(expected_graph_uuid=config['graphUuid']);identity=PublicationIdentity(session.graph_uuid,config['publicationUuid'])
processor=NativeProcessor(NativeRepository(gateway),ROOT/'output/migration-proofs/m1004-native/artifacts',template_roots=[builtin_directory()] if os.environ.get('LECTURER_ACCEPTANCE_INSTALLED')=='1' else [ROOT.parent.parent/'template-modules'], config={'export': {'keep-generations': True}})
def state():
    current=processor.publisher.current(identity)
    return None if current is None else {'generationId':current.manifest['generationId'],'manifest':plain(current.manifest),'hashes':{p.relative_to(current.directory).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in current.directory.rglob('*') if p.is_file()}}
before=state()
try:
    result=processor.export(identity,requested=config.get('requested',['presentation','document']),changed_only=config.get('changedOnly',False),clock=ExportClock(datetime(2026,11,5,tzinfo=timezone.utc),'UTC'))
    if config.get('expectError'):raise AssertionError('Expected '+config['expectError'])
    report={'status':'passed','before':before,'after':state(),'report':result.report.to_dict(),'hostVersion':session.version}
except PreflightError as error:
    codes=[d.code for d in error.report.errors]
    if config.get('expectError') not in codes:raise
    after=state();assert before==after;report={'status':'expected-error','codes':codes,'before':before,'after':after,'committedUnchanged':True}
report.update(inputFingerprint=load_contracts()['manifest']['inputFingerprint'],implementation=__import__('app.native_processor',fromlist=['x']).__file__)
dest=proof_log_dir('M10-04');dest.mkdir(parents=True,exist_ok=True);name=config.get('step','both');(dest/('pipeline-'+name+'.json')).write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
