"""Detached native preview process; no GUI or Node runtime required."""
import argparse,json,os,signal,time
from pathlib import Path
from app.artifacts.publisher import atomic_json
from app.artifacts.published import reader
from app.presentation.native_preview import NativePreviewService
from app.presentation.sessions import RuntimeSessionService
from app.presentation.server_registry import _birth

def main(argv=None):
    parser=argparse.ArgumentParser();parser.add_argument('--launch',required=True);parser.add_argument('--registry',required=True);args=parser.parse_args(argv)
    path=Path(args.registry);launch=Path(args.launch);data=json.loads(launch.read_bytes());launch.unlink()
    root=Path(data['root']);config=data['config'];publisher=reader(root, data.get('outputDirectory'))
    sessions=RuntimeSessionService(root.parent/'.lecturer-sessions',publisher,environment=config.get('env',{}),domains=config.get('presentation-frontend',{}).get('domains',{}))
    settings=config.get('presentation-frontend',{}).get('server',{})
    service=NativePreviewService(publisher,sessions=sessions,state_root=path.parent,host=settings.get('host','127.0.0.1'),port=int(settings.get('port',0) or 0)).start()
    record={'schemaVersion':1,'root':str(root),'url':service.url,'pid':os.getpid(),'birth':_birth(os.getpid()),'serverId':service.server_id,'controlToken':service.control_token};atomic_json(path,record)
    def stop(*_):service.stop_event.set()
    signal.signal(signal.SIGTERM,stop);signal.signal(signal.SIGINT,stop)
    try:
        while not service.stop_event.wait(.25):pass
    finally:
        service.close()
        try:
            if json.loads(path.read_bytes()).get('serverId')==service.server_id:path.unlink()
        except (OSError,ValueError):pass
    return 0

if __name__=='__main__':raise SystemExit(main())
