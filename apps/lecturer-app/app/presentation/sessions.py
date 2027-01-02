"""Generation-scoped runtime processes and mutable tools live outside generations."""
from dataclasses import dataclass,field
from datetime import datetime,timezone
from pathlib import Path
from threading import RLock,Thread
from urllib.request import Request,build_opener,HTTPRedirectHandler
from urllib.parse import urljoin,urlsplit,urlencode
import hashlib,hmac,json,os,re,secrets,shutil,signal,socket,subprocess,time
from uuid import uuid4
from weakref import WeakSet
from app.artifacts.published import DirectOutput
from app.artifacts.publisher import graph_key,presentation_delivery_id,relative,sha,atomic_json,stream_digest
from app.authoring.browser_layout import validate_url, validate_project
from app.logseq.native import NativeDataError,PublicationIdentity,native_uuid,plain
from .session_specs import RuntimeSpecStore
from . import session_projects
from app.artifacts.leases import LeaseStore

from app.application.presentation_services import Opening, ordered, declaration, dependents, editor_directory, validate_profile
from .service_providers import Container, healthy, reserve_port, require_approval, command as service_command
from threading import Event

@dataclass
class RuntimeLaunch:
    id:str
    process:subprocess.Popen|None=field(repr=False)
    port:int
    base_url:str
    log:list=field(default_factory=list,repr=False)
    reader:Thread|None=field(default=None,repr=False)
    container:Container|None=None
    health:str|None=None
    reachable:bool=True

    @property
    def ready(self):
        return self.reachable and (self.process is None or self.process.poll() is None)

@dataclass
class RuntimeSession:
    id:str
    identity:PublicationIdentity
    generation_id:str
    directory:Path
    committed:object=field(repr=False)
    token:str=field(repr=False)
    expires_at:float
    spec:dict=field(repr=False)
    launches:dict=field(default_factory=dict,repr=False)
    browsers:dict=field(default_factory=dict)
    state:str='starting'
    profiles:dict=field(default_factory=dict,repr=False)
    enabled:tuple=()
    cancelled:Event=field(default_factory=Event,repr=False)
    projects:dict=field(default_factory=dict,repr=False)
    project_bindings:dict=field(default_factory=dict,repr=False)
    project_errors:dict=field(default_factory=dict,repr=False)
    project_files:object=None
    steps:object=field(default=None,repr=False)
    tools_running:dict=field(default_factory=dict,repr=False)

class RuntimeSessionService:
    instances=WeakSet()
    def __init__(self,root,publisher,*,environment=None,ttl=300,start_timeout=10,domains=None):
        self.root=Path(root).absolute();self.publisher=publisher
        if not 0<ttl<=86400 or not 0<start_timeout<=60:raise ValueError('SESSION_TIMEOUT_INVALID')
        if self.root.is_relative_to(publisher.root) or self.root.is_symlink() or any(p.is_symlink() for p in self.root.parents):raise NativeDataError('SESSION_STORAGE_MUST_BE_EXTERNAL')
        self.root.mkdir(parents=True,exist_ok=True,mode=0o700);self.root.chmod(0o700)
        self.specs=RuntimeSpecStore(self.root);self.environment=dict(environment or {});self.ttl=ttl;self.start_timeout=start_timeout;self.domains=domains or {};self.sessions={};self.lock=RLock()
        self.leases=LeaseStore(self.root/'leases');self.controller={'pid':os.getpid(),'birth':self._birth(os.getpid())};self.recovery_diagnostics=[]
        self.cleanup_pending={}
        self._recover_abandoned()
        self.instances.add(self)
    def _save(self,s):
        atomic_json(s.directory/'session.json',{'schemaVersion':1,'sessionId':s.id,'graphUuid':s.identity.graph_uuid,'publicationUuid':s.identity.publication_uuid,'generationId':s.generation_id,'specSha256':getattr(s,'spec_sha',None),'expiresAt':s.expires_at,'state':s.state,'controller':self.controller,'processes':{key:{'pid':value.process.pid,'birth':getattr(value.process,'_runtime_birth',None),'port':value.port} for key,value in s.launches.items() if value.process}})
        atomic_json(s.directory/'client-config.json',self._config_data(s))
        for id,launch in s.launches.items():(s.directory/('runtime-'+id+'.log')).write_text(''.join(launch.log))
    def _config_data(self,s):
        browsers = dict(s.browsers)
        if s.state=='stopped':
            return dict(sessionId=s.id, state='stopped', browsers={}, runtimes={})
        editor = s.launches.get('code-server')
        if editor and not editor.ready:
            for item in s.spec.get('browsers', []):
                if item.get('source') == 'code-server':
                    browsers[item['sourceUuid']] = {'url':None}
        for item in s.spec.get('browsers',[]):
            key = item.get('service') or self.domains.get(item.get('domainPreset'),{}).get('runtime')
            if key and not item.get('url') and (key not in s.launches or not s.launches[key].ready):
                browsers[item['sourceUuid']]={'url':None}
        return {'sessionId':s.id,**({'projectSteps':True} if s.steps and s.steps.instructions else {}),'graphKey':graph_key(s.identity.graph_uuid),'publicationUuid':s.identity.publication_uuid,'generationId':s.generation_id,'expiresAt':s.expires_at,'state':s.state,'runtimes':{id:{'url':v.base_url if v.ready else None,'healthy':v.ready} for id,v in s.launches.items()},'browsers':browsers}
    def _verify(self, session):
        if isinstance(session.committed, DirectOutput):
            current = self.publisher.published(session.identity, verify_files=False)
            if not isinstance(current, DirectOutput) or presentation_delivery_id(current.manifest['targets']['presentation']) != session.generation_id:
                raise NativeDataError('RUNTIME_SESSION_UNAVAILABLE')
            self.publisher.validate_target(current.directory, current.manifest, 'presentation')
        else:
            self.publisher.validate_files(session.committed.directory, session.committed.manifest)
    def _copy_presentation(self,s):
        target=s.committed.manifest['targets']['presentation'];entry=relative(target['entrypoint']);prefix=entry.parent
        destination=s.directory/'work/presentation';destination.mkdir(parents=True)
        for dependency in target['dependencies']:
            path=relative(dependency['path']);name=path.relative_to(prefix)
            output=destination/name;output.parent.mkdir(parents=True,exist_ok=True)
            with (s.committed.directory/path).open('rb') as source, output.open('xb') as stream:
                actual=stream_digest(source,stream)
            if actual!=(dependency['sha256'],dependency['bytes']):raise NativeDataError('SESSION_GENERATION_INPUT_CHANGED')
        return destination,entry.name,prefix
    @staticmethod
    def _copy_runtime(runtime, presentation, runtime_dir):
        runtime_dir.mkdir(parents=True)
        for resource in runtime['resources']:
            source = presentation / relative(resource['path'])
            output = runtime_dir / relative(resource['runtimePath'])
            output.parent.mkdir(parents=True,exist_ok=True)
            with source.open('rb') as input_stream, output.open('xb') as stream:
                actual,_ = stream_digest(input_stream,stream)
            if actual != resource['sha256']:
                raise NativeDataError('RUNTIME_RESOURCE_INTEGRITY_ERROR')

    def pending_cleanup(self, identity):
        with self.lock:
            return tuple(self.cleanup_pending.get(identity.key,{}).values())

    def _cleanup_failed(self, identity, sid, key):
        with self.lock:
            self.recovery_diagnostics.append('SERVICE_CLEANUP_PENDING')
            self.cleanup_pending.setdefault(identity.key,{})[sid,key] = (
                f'{key} · cleanup pending for session {sid[:8]}. Check Docker access and ownership before restarting the server.')

    def _recover_abandoned(self):
        # Session ownership is independent of any GUI/server instance. A live
        # controller belonging to another window is left untouched.
        for path in self.root.glob('sessions/*/*/*/*/session.json'):
            try:
                if any(p.is_symlink() for p in (path,*path.parents)):raise ValueError()
                value=json.loads(path.read_bytes());owner=value.get('controller',{})
                if value['state'] not in ('starting','active') and not any(path.parent.glob('container-*.json')):continue
                if owner.get('birth') is None or self._birth(owner.get('pid'))==owner['birth']:continue
                id=native_uuid(value['sessionId']);directory=path.parent
                if directory.name!=id:raise ValueError()
                for journal in directory.glob('container-*.json'):
                    if journal.is_symlink():raise ValueError()
                    try:
                        Container(journal,json.loads(journal.read_bytes())).release()
                    except (ValueError,OSError):
                        identity=PublicationIdentity(value['graphUuid'],value['publicationUuid'])
                        self._cleanup_failed(identity,id,journal.stem.removeprefix('container-'))
                        raise
                for process in value.get('processes',{}).values():
                    pid=process['pid']
                    if type(pid)is not int or process.get('birth') is None or self._birth(pid)!=process['birth']:continue
                    environment=Path('/proc/'+str(pid)+'/environ').read_bytes().split(b'\0')
                    if ('LECTURER_RUNTIME_OWNER='+id).encode() not in environment:continue
                    if os.getpgid(pid)!=pid:continue
                    try:os.killpg(pid,signal.SIGTERM)
                    except ProcessLookupError:pass
                if (directory/'projects').exists():
                    shutil.rmtree(directory/'projects')
                atomic_json(path,{**value,'state':'stopped','recovered':True})
                config=directory/'client-config.json'
                if config.exists():
                    data=json.loads(config.read_bytes());atomic_json(config,{**data,'state':'stopped','runtimes':{},'browsers':{}})
            except (OSError,ValueError,KeyError,TypeError):self.recovery_diagnostics.append('RUNTIME_RECOVERY_INTEGRITY_ERROR')

    def open(self,committed,*,spec_sha=None,enabled=(),browsers=None,delivery_id=None):
        identity=PublicationIdentity(committed.manifest['graphUuid'],committed.manifest['publicationUuid'])
        with self.publisher.lock(identity):
            target = committed.manifest['targets']['presentation']
            if delivery_id is not None and delivery_id not in (committed.manifest['generationId'], presentation_delivery_id(target)):
                raise NativeDataError('SESSION_GENERATION_INTEGRITY_ERROR')
            if isinstance(committed, DirectOutput):
                accepted = self.publisher.published(identity, verify_files=False)
                if not isinstance(accepted, DirectOutput) or accepted.pointer != committed.pointer:
                    raise NativeDataError('SESSION_GENERATION_INTEGRITY_ERROR')
                return self._open_locked(accepted, spec_sha=spec_sha, enabled=enabled, browsers=browsers)
            # This also excludes finalized-but-never-published or collected IDs.
            accepted=self.publisher.generation(identity,committed.manifest['generationId'])
            if accepted is None or accepted.pointer!=committed.pointer:raise NativeDataError('SESSION_GENERATION_INTEGRITY_ERROR')
            lease=self.leases.acquire(identity,committed.manifest['generationId'],kind='runtime',ttl=self.ttl,owner='runtime-controller')
            try:
                session=self._open_locked(committed,spec_sha=spec_sha,enabled=enabled,browsers=browsers,delivery_id=delivery_id);session.lease=lease;return session
            except BaseException:self.leases.release(lease.id,lease.token);raise

    def _open_locked(self,committed,*,spec_sha=None,enabled=(),browsers=None,delivery_id=None):
        manifest=committed.manifest;identity=PublicationIdentity(manifest['graphUuid'],manifest['publicationUuid'])
        target = manifest['targets']['presentation']
        if target['status'] in ('disabled', 'not-generated'):
            raise NativeDataError('PRESENTATION_UNAVAILABLE')
        if isinstance(committed, DirectOutput):
            delivery_id = presentation_delivery_id(target)
            self.publisher.validate_target(committed.directory, manifest, 'presentation')
        else:
            delivery_id = delivery_id or manifest['generationId']
            expected = self.publisher.generation_directory(identity, manifest['generationId'])
            if committed.directory != expected or committed.directory.is_symlink() or sha((expected/'manifest.json').read_bytes()) != committed.pointer['manifestSha256']:
                raise NativeDataError('SESSION_GENERATION_INTEGRITY_ERROR')
            self.publisher.validate_files(committed.directory, manifest)
        if spec_sha is None:
            recorded=next((v['sha256'] for v in manifest['targets']['presentation']['inputs'] if v['kind']=='composition' and v['identity']=='native-runtime-spec'),None);spec_sha=recorded
        else:
            if not any(v['kind']=='composition' and v['identity']=='native-runtime-spec' and v['sha256']==spec_sha for v in manifest['targets']['presentation']['inputs']):raise NativeDataError('RUNTIME_SPEC_NOT_BOUND_TO_GENERATION')
        spec=self.specs.get(spec_sha) if spec_sha else {'schemaVersion':1,'runtimes':[]}
        if browsers is not None and plain(browsers)!=spec.get('browsers',[]):raise NativeDataError('RUNTIME_BROWSER_SPEC_MISMATCH')
        browsers=spec.get('browsers',[])
        allowed={v['id']:v for v in spec['runtimes']}
        profiles = {}
        context = enabled.workspace if isinstance(enabled, Opening) else None
        if isinstance(enabled,Opening):
            profiles = enabled.profiles
            enabled = enabled.effective(spec['runtimes'])
        if set(enabled)-set(allowed):raise NativeDataError('RUNTIME_NOT_IN_COMPOSITION')
        id=str(uuid4());directory=self.root/'sessions'/graph_key(identity.graph_uuid)/identity.publication_uuid/delivery_id/id
        directory.mkdir(parents=True,mode=0o700)
        for name in ('home','config','cache','tmp'):(directory/name).mkdir(mode=0o700)
        s=RuntimeSession(id,identity,delivery_id,directory,committed,secrets.token_urlsafe(32),time.time()+self.ttl,spec)
        s.spec_sha=spec_sha
        s.profiles=profiles
        s.enabled=tuple(enabled)
        with self.lock:self.sessions[id]=s
        try:
            self._save(s)
            presentation,entry,prefix=self._copy_presentation(s)
            s.presentation=presentation;s.entrypoint=entry
            if 'code-server' in enabled:
                session_projects.prepare(self,s,context)
            for runtime in ordered(spec['runtimes']):
                if runtime['id'] not in enabled:continue
                if not runtime['start'] and not runtime.get('tools') and not profiles.get(runtime['id']):raise NativeDataError('RUNTIME_LAUNCH_DECLARATION_REQUIRED',runtime['id'])
                self._copy_runtime(runtime,presentation,directory/'work/runtimes'/runtime['id'])
                if s.state!='starting':raise NativeDataError('RUNTIME_SESSION_STOPPED')
                if not session_projects.ready(s,runtime):
                    continue
                if runtime['start'] or profiles.get(runtime['id'],{}).get('provider') in ('external','docker'):
                    self._activate(s,runtime)
            s.browsers=self._browser_config(s,browsers)
            with self.lock:
                if s.state!='starting':raise NativeDataError('RUNTIME_SESSION_STOPPED')
                s.state='active'
            self._save(s);self._verify(s);return s
        except BaseException:
            self.stop(s.id);raise
    def _environment(self,s,runtime):
        allowed={'PATH','LANG','LC_ALL','DISPLAY','WAYLAND_DISPLAY','XAUTHORITY','DBUS_SESSION_BUS_ADDRESS','LD_LIBRARY_PATH','HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','NO_PROXY'}
        env={key:value for key,value in os.environ.items() if key in allowed or key.startswith('LC_')}
        for key,value in {**runtime.get('env',{}),**self.environment}.items():env[key]=os.environ.get(key,str(value))
        env.pop('NODE_OPTIONS',None);env.pop('NODE_PATH',None)
        env.update(HOME=str(s.directory/'home'),XDG_CONFIG_HOME=str(s.directory/'config'),XDG_CACHE_HOME=str(s.directory/'cache'),XDG_DATA_HOME=str(s.directory/'home/data'),TMPDIR=str(s.directory/'tmp'))
        env['LECTURER_RUNTIME_OWNER']=s.id
        return env
    def _command(self,s,runtime,parts,runtime_dir,port):
        env=self._environment(s,runtime)
        values={'port':str(port),'host':'127.0.0.1','runtime_dir':str(runtime_dir),'source':str(runtime_dir),'session_dir':str(s.directory),'repo_root':str(s.directory/'work'),'presentation_dir':str(s.presentation),'presentation_index':'/'+s.entrypoint,'html_path':str(s.presentation/s.entrypoint),'presentation_name':Path(s.entrypoint).stem,'reveal_dir':str(s.presentation/'resources/runtime'),'plugin_dir':str(s.presentation/'plugin')}
        def substitute(match):
            name=match[1]
            if name=='project_dir':return str(self._project(s,runtime))
            if name.startswith('env.'):
                key,_,default=name[4:].partition(':');return env.get(key,default)
            if name.startswith('runtime:') and name.endswith('.port'):
                id=name[8:-5]
                if id in s.launches:return str(s.launches[id].port)
            if name in values:return values[name]
            raise NativeDataError('RUNTIME_PLACEHOLDER_UNKNOWN',runtime['id'])
        command=[re.sub(r'\{([A-Za-z][A-Za-z0-9_.:-]*)\}',substitute,str(part)) for part in parts]
        if not command:raise NativeDataError('RUNTIME_COMMAND_REQUIRED')
        if any(str(self.publisher.root) in arg for arg in command):raise NativeDataError('RUNTIME_COMMAND_REFERENCES_GENERATION')
        executable=Path(command[0])
        if not executable.is_absolute() and '/' in command[0]:
            executable=runtime_dir/relative(command[0].removeprefix('./'))
            if not executable.is_file():raise NativeDataError('RUNTIME_EXECUTABLE_UNAVAILABLE',runtime['id'])
            executable.chmod(0o700);command[0]=str(executable)
        return command,env
    def _redactions(self,env):return [v for k,v in env.items() if isinstance(v,str) and len(v)>2 and any(word in k.lower() for word in ('token','password','secret'))]
    def _process(self,command,env,cwd):
        try:
            process=subprocess.Popen(command,cwd=cwd,env=env,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,start_new_session=True)
            process._runtime_owner=env['LECTURER_RUNTIME_OWNER'];process._runtime_birth=self._birth(process.pid);process._runtime_stopped=False
            return process
        except OSError as error:raise NativeDataError('RUNTIME_EXECUTABLE_UNAVAILABLE') from error
    @staticmethod
    def _birth(pid):
        try:return Path('/proc/'+str(pid)+'/stat').read_text().rsplit(')',1)[1].split()[19]
        except (OSError,IndexError):return None
    @staticmethod
    def _project(s, runtime):
        project=session_projects.assigned(s,runtime)
        if project is not None:
            return project
        key = runtime['id']
        source = runtime.get('service', {}).get('project-from')
        root = s.directory/'work/runtimes'/(source or key)
        if source == 'code-server' or key == 'code-server':
            panes = s.spec.get('browsers', [])
            if source or any(p.get('source') == 'code-server' for p in panes):
                try:
                    relative_path = editor_directory(panes)
                except ValueError:
                    if source:
                        raise
                    return root
                folder = (root / validate_project(relative_path, key)).resolve()
                if not folder.is_relative_to(root) or not folder.is_dir():
                    raise NativeDataError('BROWSER_PROJECT_INVALID', key, field='project_directory')
                if source and (folder == root or not (folder/'index.html').is_file()
                               or any(p.is_symlink() or p.name.startswith('.env') or p.name=='serve.sh'
                                      for p in folder.rglob('*'))):
                    raise ValueError('Choose a dedicated web folder containing index.html')
                return folder
        return root

    def _start(self,s,runtime,runtime_dir):
        # The child binds after the reservation closes. Retry only an observed
        # collision on an automatic port, after cleaning up the previous child.
        profile = s.profiles.get(runtime['id'],{})
        for attempt in range(3):
            try:
                return self._launch_once(s,runtime,runtime_dir)
            except NativeDataError as error:
                if (error.code!='SERVICE_PORT_UNAVAILABLE' or attempt==2 or profile.get('port')
                        or profile.get('provider','local')!='local'):
                    raise

    def _launch_once(self,s,runtime,runtime_dir):
        key = runtime['id']
        profile = s.profiles.get(key,{})
        if s.cancelled.is_set() or s.expires_at <= time.time():
            raise NativeDataError('RUNTIME_SESSION_STOPPED')
        provider = validate_profile(profile)
        if profile:
            require_approval(runtime,profile,runtime_dir)
        project = self._project(s,runtime)
        timeout = profile.get('timeout', self.start_timeout)
        health = profile.get('health-path') or runtime.get('healthUrl')
        if any(p.get('service')==key for p in s.spec.get('browsers',[])):
            health = health or '/'
        if provider == 'external':
            if key=='code-server' and any(p.get('source')=='code-server' for p in s.spec.get('browsers',[])):
                raise ValueError('An external endpoint cannot open private editor files')
            base = profile['external']['url']
            launch = RuntimeLaunch(key,None,urlsplit(base).port or (443 if base.startswith('https:') else 80),base)
            health = profile.get('health-path') or urlsplit(base).path or '/'
        elif provider == 'docker':
            container = Container.start(s,key,profile,project)
            launch = RuntimeLaunch(key,None,container.port,f'http://127.0.0.1:{container.port}', container=container)
            health = health or '/'
        else:
            port = reserve_port(profile.get('port',0))
            parts = service_command(runtime,profile)
            cmd, env = self._command(s,runtime,parts,runtime_dir,port)
            process = self._process(cmd,env,runtime_dir)
            launch = RuntimeLaunch(key,process,port,f'http://127.0.0.1:{port}')
            redactions = self._redactions(env) + [str(s.directory),s.token]
            def read():
                for raw in iter(lambda:process.stdout.readline(4096),b''):
                    value = raw.decode(errors='replace')[:4096]
                    for secret in redactions:
                        value = value.replace(secret,'[redacted]')
                    launch.log.append(value)
                    del launch.log[:-128]
            launch.reader = Thread(target=read,daemon=True)
            launch.reader.start()
        launch.health = health
        deadline = time.monotonic() + timeout
        try:
            if health and (urlsplit(health).netloc or urlsplit(health).scheme):
                raise NativeDataError('RUNTIME_HEALTH_ORIGIN_INVALID')
            while time.monotonic() < deadline:
                if s.state not in ('starting','active') or s.cancelled.is_set() or s.expires_at <= time.time():
                    raise NativeDataError('RUNTIME_SESSION_STOPPED')
                if launch.process and launch.process.poll() is not None:
                    break
                if healthy(launch.base_url,health,min(.5,timeout)):
                    return launch
                time.sleep(.06)
            if launch.process and launch.process.poll() is not None:
                launch.reader.join(timeout=.2)
                if re.search(r'EADDRINUSE|address already in use|port \d+ is already in use',
                             ''.join(launch.log),re.IGNORECASE):
                    raise NativeDataError('SERVICE_PORT_UNAVAILABLE',key,detail=str(launch.port))
            raise NativeDataError('RUNTIME_HEALTH_FAILED',key,detail=health or 'process exited')
        except BaseException:
            self._stop_launch(launch)
            (s.directory/('runtime-'+key+'.log')).write_text(''.join(launch.log))
            raise

    def _activate(self,s,runtime):
        key = runtime['id']
        if not set(declaration(runtime.get('service',{}))) <= s.launches.keys():
            raise ValueError('Start the required services first')
        if key in s.launches:
            return
        launch = self._start(s,runtime,s.directory/'work/runtimes'/key)
        if s.state not in ('starting','active') or s.expires_at <= time.time():
            self._stop_launch(launch)
            raise NativeDataError('RUNTIME_SESSION_STOPPED')
        s.launches[key] = launch
        self._save(s)

    def operate(self, session_id, key, action, *, confirmed=False):
        """Desktop-only operations. Never accept commands through deck configuration."""
        s = self.sessions.get(session_id)
        if not s or key not in s.enabled:
            raise NativeDataError('RUNTIME_NOT_IN_COMPOSITION')
        with self.publisher.lock(s.identity):
            if s.state != 'active' or s.expires_at <= time.time():
                raise NativeDataError('RUNTIME_SESSION_UNAVAILABLE')
            self._verify(s)
            runtimes = {r['id']:r for r in ordered(s.spec['runtimes'])}
            if not runtimes[key]['start'] and s.profiles.get(key,{}).get('provider','local')=='local':
                raise ValueError('This runtime only provides tools')
            if action=='status':
                self.config(s.id,identity=s.identity,generation_id=s.generation_id,token=s.token)
            active = dependents(s.spec['runtimes'],key).intersection(s.launches)
            mode = s.profiles.get(key,{}).get('provider','local')
            if action == 'restart' and mode == 'external':
                raise ValueError('An external service can only be disconnected')
            if action not in ('stop','restart','start','status'):
                raise ValueError('Unknown service action')
            if action in ('stop','restart') and active-{key} and not confirmed:
                return {'confirm':sorted(active)}
            try:
                if action in ('stop','restart'):
                    for name in reversed(list(runtimes)):
                        if name in active:
                            self._stop_launch(s.launches[name])
                            del s.launches[name]
                if action in ('start','restart'):
                    for name,runtime in runtimes.items():
                        if name==key or (action=='restart' and name in active):
                            self._activate(s,runtime)
            finally:
                s.browsers = self._browser_config(s,s.spec.get('browsers',[]))
                self._save(s)
            return self.status(s)

    @staticmethod
    def status(s):
        return {key:dict(provider=s.profiles.get(key,{}).get('provider','local'),
                         state=('Ready' if v.ready else 'Unavailable') if v else 'Stopped',
                         url=v.base_url if v and v.ready else None,
                         log=''.join(v.log)[-2048:] if v else '')
                for r in s.spec['runtimes'] for key in (r['id'],) if key in s.enabled
                and (r['start'] or s.profiles.get(key,{}).get('provider') in ('external','docker'))
                for v in [s.launches.get(key)]}

    @staticmethod
    def _group_owned(process):
        owned=RuntimeSessionService._birth(process.pid)==getattr(process,'_runtime_birth',None) and getattr(process,'_runtime_birth',None) is not None
        if not owned and Path('/proc').is_dir():
            # A reaped converter normally leaves no process group. Signal zero
            # tests existence only. A surviving group still needs proof of ownership.
            try:
                os.killpg(process.pid, 0)
            except ProcessLookupError:
                return False
            except OSError:
                pass
            for path in Path('/proc').iterdir():
                if not path.name.isdigit():continue
                try:
                    fields=(path/'stat').read_text().rsplit(')',1)[1].split()
                    if int(fields[2])==process.pid and ('LECTURER_RUNTIME_OWNER='+str(getattr(process,'_runtime_owner',''))).encode() in (path/'environ').read_bytes().split(b'\x00'):owned=True;break
                except (OSError,ValueError,IndexError):pass
        return owned
    @staticmethod
    def _stop_launch(launch):
        if launch.container:
            launch.container.release()
        process=launch.process
        if process is None:return
        if getattr(process,'_runtime_stopped',False):return
        process._runtime_stopped=True
        # A completed parent may leave a child holding the output pipe open.
        # Birth/ownership checks also fence a reused process-group ID.
        owned=RuntimeSessionService._group_owned(process)
        if owned:
            try:os.killpg(launch.process.pid,signal.SIGTERM)
            except ProcessLookupError:pass
            try:launch.process.wait(timeout=2)
            except subprocess.TimeoutExpired:
                try:os.killpg(launch.process.pid,signal.SIGKILL)
                except ProcessLookupError:pass
                launch.process.wait(timeout=2)
            if RuntimeSessionService._group_owned(process):
                try:os.killpg(process.pid,signal.SIGKILL)
                except ProcessLookupError:pass
        if launch.reader:launch.reader.join(timeout=2)
    def _browser_config(self,s,browsers):
        result={}
        for item in browsers:
            id=native_uuid(item['sourceUuid']);url=item.get('url');domain=self.domains.get(item.get('domainPreset'),{})
            if item.get('source') == 'service':
                active=s.launches.get(item['service'])
                result[id]={'url':active.base_url if active and active.ready else None}
                continue
            if item.get('source') == 'code-server':
                url = None
                if item.get('projectKey'):
                    key=item['projectKey']
                    folder=s.projects.get(key)
                    editor=s.launches.get('code-server')
                    if folder and editor and editor.ready:
                        url=editor.base_url.rstrip('/')+'/?'+urlencode({'folder':str(folder)})
                    hint=('Review this Project in Workspaces and reopen Preview.' if key in s.project_errors else
                          'Open Services and apply Replace.' if key in s.project_bindings and not folder else
                          'Check the Workspace and enable Code Server in Services.')
                    result[id]={'url':url,'hint':hint}
                    continue
                project = validate_project(item.get('project'), id)
                launch = s.launches.get('code-server')
                if launch and launch.ready:
                    root = s.directory / 'work/runtimes/code-server'
                    folder = (root / project).resolve()
                    if not folder.is_relative_to(root) or not folder.is_dir():
                        raise NativeDataError('BROWSER_PROJECT_INVALID', id, field='project_directory')
                    if launch.container:
                        folder=Path(launch.container.target)/folder.relative_to(self._project(s,{'id':'code-server'}))
                    url = launch.base_url.rstrip('/') + '/?' + urlencode({'folder': str(folder)})
                result[id] = {'url':url}
                continue
            if not url and domain.get('runtime') in s.launches:url=s.launches[domain['runtime']].base_url+str(domain.get('suffix',''))
            if not url and item.get('port'):url='http://127.0.0.1:'+str(int(item['port']))
            if url:validate_url(url,id)
            result[id]={'url':url,'project':str(item.get('project','')),'icon':str(item.get('icon',''))}
        return result
    def config(self,id,*,identity,generation_id,token):
        with self.lock:s=self.sessions.get(id)
        if s is None or s.state!='active' or s.expires_at<=time.time() or s.identity!=identity or s.generation_id!=generation_id or not hmac.compare_digest(s.token,token):raise NativeDataError('RUNTIME_SESSION_UNAVAILABLE')
        self._verify(s)
        for launch in list(s.launches.values()):
            if launch.health:
                launch.reachable=healthy(launch.base_url,launch.health,.6)
        return self._config_data(s)
    def renew(self,id,*,identity,generation_id,token):
        with self.publisher.lock(identity):
            self.config(id,identity=identity,generation_id=generation_id,token=token);s=self.sessions[id]
            if hasattr(s,'lease'):s.lease=self.leases.renew(s.lease.id,s.lease.token,ttl=self.ttl)
            s.expires_at=time.time()+self.ttl;self._save(s)
    def tool(self,id,runtime_id,name,*,identity,generation_id,token):
        self.config(id,identity=identity,generation_id=generation_id,token=token);s=self.sessions[id]
        runtime=next((r for r in s.spec['runtimes'] if r['id']==runtime_id),None)
        if runtime is None or name not in runtime['tools']:raise NativeDataError('RUNTIME_TOOL_UNAVAILABLE')
        tool=runtime['tools'][name];timeout=float(tool.get('timeout',120))
        if not 0<timeout<=120:raise NativeDataError('RUNTIME_TOOL_TIMEOUT_INVALID')
        runtime_dir=s.directory/'work/runtimes'/runtime_id
        if not runtime_dir.is_dir():raise NativeDataError('RUNTIME_NOT_ACTIVE')
        command,env=self._command(s,runtime,[tool['binary'],*tool.get('args',())],runtime_dir,s.launches[runtime_id].port if runtime_id in s.launches else 0)
        process=self._process(command,env,runtime_dir);launch=RuntimeLaunch(runtime_id,process,0,'');s.tools_running[process.pid]=launch
        chunks=[];total=0;limit=[False]
        def read():
            nonlocal total
            while data:=process.stdout.read(4096):
                total+=len(data)
                if total<=1024*1024:chunks.append(data)
                else:
                    limit[0]=True
                    if process.poll() is None:process.terminate()
        reader=Thread(target=read,daemon=True);launch.reader=reader;reader.start()
        try:
            try:process.wait(timeout=timeout)
            except subprocess.TimeoutExpired:raise NativeDataError('RUNTIME_TOOL_TIMEOUT') from None
            self._stop_launch(launch)
            if limit[0]:raise NativeDataError('RUNTIME_TOOL_OUTPUT_LIMIT')
            if s.state!='active':raise NativeDataError('RUNTIME_SESSION_STOPPED')
            value=b''.join(chunks).decode(errors='replace')
            for secret in self._redactions(env):value=value.replace(secret,'[redacted]')
            result={'returncode':process.returncode,'output':value};(s.directory/('tool-'+runtime_id+'-'+name+'.log')).write_text(value);self._verify(s);return result
        finally:
            self._stop_launch(launch);s.tools_running.pop(process.pid,None)
            value=b''.join(chunks).decode(errors='replace')
            for secret in self._redactions(env):value=value.replace(secret,'[redacted]')
            (s.directory/('tool-'+runtime_id+'-'+name+'.log')).write_text(value)
    def stop(self,id):
        with self.lock:s=self.sessions.get(id)
        if s is None or s.state=='stopped':return
        with self.publisher.lock(s.identity):return self._stop_locked(s)
    def _stop_locked(self,s):
        if s.state=='stopped':return
        s.state='stopped'
        s.cancelled.set()
        for launch in reversed(list(s.launches.values())):
            try:self._stop_launch(launch)
            except (ValueError,OSError):self._cleanup_failed(s.identity,s.id,launch.id)
        try:
            session_projects.cleanup(s)
        except OSError:
            self.cleanup_pending.setdefault(s.identity.key,{})[s.id,'projects'] = (
                f'Project cleanup pending for session {s.id[:8]}. Check the private session folder.')
        s.browsers.clear()
        for launch in list(s.tools_running.values()):self._stop_launch(launch)
        self._save(s)
        if not isinstance(s.committed, DirectOutput):
            self._verify(s)
        if hasattr(s,'lease'):self.leases.release(s.lease.id,s.lease.token)
    def run_auto_tools(self,id,*,identity,generation_id,token):
        self.config(id,identity=identity,generation_id=generation_id,token=token);s=self.sessions[id];results=[]
        for runtime in s.spec['runtimes']:
            if not (s.directory/'work/runtimes'/runtime['id']).is_dir():continue
            for name,tool in runtime['tools'].items():
                if tool.get('auto_trigger')!='on-open':continue
                result=self.tool(id,runtime['id'],name,identity=identity,generation_id=generation_id,token=token)
                if result['returncode'] and tool.get('on_error','warn')=='fail':raise NativeDataError('RUNTIME_AUTO_TOOL_FAILED',runtime['id'])
                results.append({'runtime':runtime['id'],'tool':name,'returncode':result['returncode']})
        return results
    def expire(self):
        for id,s in list(self.sessions.items()):
            if s.state == 'active' and s.expires_at <= time.time():
                self.stop(id)
            elif s.state == 'active' and isinstance(s.committed, DirectOutput):
                with self.publisher.lock(s.identity):
                    try:
                        current = self.publisher.published(s.identity, verify_files=False)
                        if not isinstance(current, DirectOutput) or presentation_delivery_id(current.manifest['targets']['presentation']) != s.generation_id:
                            self.stop(id)
                    except (OSError, NativeDataError):
                        self.stop(id)
    def close(self):
        for id in list(self.sessions):self.stop(id)
    def active_leases(self):
        return [{'sessionId':s.id,'graphUuid':s.identity.graph_uuid,'publicationUuid':s.identity.publication_uuid,'generationId':s.generation_id,'expiresAt':s.expires_at,'specSha256':s.spec_sha} for s in self.sessions.values() if s.state in ('starting','active') and s.expires_at>time.time()]
