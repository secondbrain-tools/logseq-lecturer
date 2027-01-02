"""Owned detached manifest servers, isolated by artifact root."""
from pathlib import Path
from urllib.request import Request,build_opener,ProxyHandler
import fcntl,json,os,signal,subprocess,sys,time
from app.artifacts.publisher import atomic_json,sha
from app.logseq.native import NativeDataError,plain

_last=None

def registry_path(root, output_directory=None):
    root=Path(root).absolute()
    scope = str(root) if output_directory is None else str(root) + '\n' + str(Path(output_directory).absolute())
    state=root.parent/'.lecturer-preview'/sha(scope.encode())
    if state.is_symlink() or any(p.is_symlink() for p in state.parents):raise NativeDataError('PREVIEW_STATE_SYMLINK')
    state.mkdir(parents=True,exist_ok=True,mode=0o700);state.chmod(0o700)
    return state/'server.json'

def _read(path):
    if path.is_symlink():raise NativeDataError('PREVIEW_REGISTRY_SYMLINK')
    try:return json.loads(path.read_bytes())
    except (OSError,ValueError):return None

def _birth(pid):
    try:return Path('/proc/'+str(pid)+'/stat').read_text().rsplit(')',1)[1].split()[19]
    except (OSError,IndexError):return None

def _owned(server):
    return isinstance(server,dict) and isinstance(server.get('pid'),int) and server.get('birth') is not None and _birth(server['pid'])==server['birth']

def _request(server,path,data=None):
    request=Request(server['url']+path,data=json.dumps(data).encode() if data is not None else None,headers={'Authorization':'Bearer '+server.get('controlToken',''),'Content-Type':'application/json'})
    with build_opener(ProxyHandler({})).open(request,timeout=2) as response:return json.loads(response.read(1048576))

def _healthy(server,root=None):
    if not _owned(server) or root is not None and server.get('root')!=str(Path(root).absolute()):return False
    try:
        data=_request(server,'/health');return data['serverId']==server['serverId'] and data['root']==server['root']
    except (OSError,ValueError,KeyError):return False

def ensure_detached_server(root,config,*,stderr_log_path=None,output_directory=None):
    global _last
    root=Path(root).absolute();path=registry_path(root, output_directory)
    with (path.parent/'startup.lock').open('a+b') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        current=_read(path)
        if current and _healthy(current,root):_last=path;return current
        # A stale or foreign PID is never signalled. Only this spawn is owned.
        launch=path.parent/'launch.json';atomic_json(launch,{'root':str(root),'config':config,'outputDirectory':str(Path(output_directory).absolute()) if output_directory else None})
        log_path=Path(stderr_log_path or path.parent/'server.log')
        with log_path.open('ab') as log:
            process=subprocess.Popen([sys.executable,'-m','app.presentation.server_process','--launch',str(launch),'--registry',str(path)],cwd=Path(__file__).resolve().parents[2],stdin=subprocess.DEVNULL,stdout=log,stderr=log,start_new_session=True)
        birth=_birth(process.pid);deadline=time.monotonic()+10
        while time.monotonic()<deadline:
            server=_read(path)
            if server and server.get('pid')==process.pid and _healthy(server,root):_last=path;return server
            if process.poll() is not None:break
            time.sleep(.05)
        if birth is not None and _birth(process.pid)==birth:
            try:os.killpg(process.pid,signal.SIGTERM);process.wait(timeout=2)
            except (ProcessLookupError,subprocess.TimeoutExpired):pass
        raise NativeDataError('PREVIEW_START_FAILED',str(log_path))

def open_publication(server,identity,*,enabled_runtimes=(),generation_id=None,profiles=None,selection=None,workspace=None):
    if not _healthy(server):raise NativeDataError('PREVIEW_SERVER_UNAVAILABLE')
    return _request(server,'/control/open',{'graphUuid':identity.graph_uuid,'publicationUuid':identity.publication_uuid,'enabledRuntimes':list(enabled_runtimes),'generationId':generation_id,'profiles':profiles,'selection':selection,'workspace':workspace})['url']

def get_registered_server(root=None, *, output_directory=None):
    path=registry_path(root, output_directory) if root is not None else _last
    current=_read(path) if path else None
    return current if current and _healthy(current,root) else None

def stop_registered_server(root=None, *, output_directory=None):
    server=get_registered_server(root, output_directory=output_directory)
    if server is None:return False
    _request(server,'/control/stop',{});return True

def trigger_reload(server):
    # Availability is derived from committed pointers; a UI request never
    # invents a generation replacement event.
    return _healthy(server)

def trigger_registered_reload():
    server=get_registered_server();return bool(server and _healthy(server))
