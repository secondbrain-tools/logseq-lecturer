"""Deterministic IPC driver for public preview/lifecycle acceptance."""
from pathlib import Path
from uuid import uuid4
import argparse,json,sys
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT))
from app.artifacts.publisher import GenerationPublisher,sha
from app.artifacts.lifecycle import OutputLifecycle
from app.logseq.native import PublicationIdentity,plain
from app.presentation.native_preview import NativePreviewService
IDENTITY=PublicationIdentity('55f1ea00-6820-49e7-9b5c-5f912441c548','77f1ea00-6820-49e7-9b5c-5f912441c548');EPOCH=str(uuid4())
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path,required=True);args=parser.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    p=GenerationPublisher(args.output/'artifacts',session_validator=lambda *_:True);lifecycle=OutputLifecycle(p);service=NativePreviewService(p,state_root=args.output/'preview-state').start();version=['A'];errors=[]
    def render(stage,target):
        prefix=target+'/';entry=prefix+('index.html' if target=='presentation' else 'main.pdf')
        if target=='presentation':
            data=('<html><head><link rel="stylesheet" href="style.css"></head><body><h1>'+version[0]+'</h1><script src="asset.js"></script></body></html>').encode();deps=[stage.write(entry,data),stage.write(prefix+'asset.js',('window.assetMarker='+json.dumps(version[0])+';').encode())]
            deps.append(stage.write(prefix+'style.css', ('h1{--revision:'+version[0]+'}').encode()))
        else:deps=[stage.write(entry,b'%PDF-1.7\nfixture\n%%EOF')]
        return stage.built_target(target,entry,deps,[{'kind':'node','identity':IDENTITY.key,'sha256':sha(version[0].encode())}],sha(version[0].encode()))
    def publish(command):
        version[0]=command.get('version',version[0]);mode=command.get('mode','both');enabled=() if mode=='withdraw' else ('presentation','document');requested=('document',) if mode=='carry' else ('presentation','document');fp=sha(version[0].encode())
        j=p.begin(IDENTITY,session_epoch=EPOCH,snapshot_id=str(uuid4()),snapshot_fingerprint=fp,config_fingerprint=fp,enabled=enabled,requested=requested);renderers={t:render for t in requested}
        if mode=='failed':renderers['document']=lambda *_:(_ for _ in ()).throw(RuntimeError('intentional failure'))
        if mode=='cancelled':p.cancel(j)
        try:generation=lifecycle.publish(j,desired_fingerprints={t:fp for t in ('presentation','document')},display_title='Preview '+version[0],renderers=renderers)
        except Exception as error:errors.append(type(error).__name__);generation=p.current(IDENTITY)
        return {'generationId':generation.manifest['generationId'],'revision':generation.pointer['revision'],'targets':plain(generation.manifest['targets'])}
    initial=publish({'version':'A'})
    def answer(value):print(json.dumps(value),flush=True)
    answer({'url':service.open_publication(IDENTITY),'server':service.url,'identity':IDENTITY.key,'generationId':initial['generationId']})
    try:
        for line in sys.stdin:
            command=json.loads(line);op=command['op']
            if op=='close':answer({'ok':True});break
            if op=='publish':answer(publish(command))
            elif op=='pin':answer({'url':service.open_pinned(IDENTITY,command['generationId'])})
            elif op=='snapshot':
                current=p.current(IDENTITY);answer({'generations':{d.name:{f.relative_to(d).as_posix():sha(f.read_bytes()) for f in d.rglob('*') if f.is_file()} for d in current.directory.parent.iterdir() if d.is_dir()},'errors':errors,'leases':len(service.leases.active())})
            else:raise ValueError(op)
    finally:service.close()
if __name__=='__main__':main()
