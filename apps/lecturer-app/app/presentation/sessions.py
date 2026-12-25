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
from app.logseq.native import NativeDataError,PublicationIdentity,native_uuid,plain
from .session_specs import RuntimeSpecStore
from app.artifacts.leases import LeaseStore

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

@dataclass
class RuntimeLaunch:
    id:str
    process:subprocess.Popen=field(repr=False)
    port:int
    base_url:str
    log:list=field(default_factory=list,repr=False)
    reader:Thread|None=field(default=None,repr=False)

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
        self._recover_abandoned()
        self.instances.add(self)
    def _save(self,s):
        atomic_json(s.directory/'session.json',{'schemaVersion':1,'sessionId':s.id,'graphUuid':s.identity.graph_uuid,'publicationUuid':s.identity.publication_uuid,'generationId':s.generation_id,'specSha256':getattr(s,'spec_sha',None),'expiresAt':s.expires_at,'state':s.state,'controller':self.controller,'processes':{key:{'pid':value.process.pid,'birth':getattr(value.process,'_runtime_birth',None),'port':value.port} for key,value in s.launches.items()}})
        atomic_json(s.directory/'client-config.json',self._config_data(s))
        for id,launch in s.launches.items():(s.directory/('runtime-'+id+'.log')).write_text(''.join(launch.log))
    @staticmethod
    def _config_data(s):
        return {'sessionId':s.id,'graphKey':graph_key(s.identity.graph_uuid),'publicationUuid':s.identity.publication_uuid,'generationId':s.generation_id,'expiresAt':s.expires_at,'state':s.state,'runtimes':{id:{'url':v.base_url,'healthy':v.process.poll() is None} for id,v in s.launches.items()},'browsers':s.browsers}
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
    def _recover_abandoned(self):
        # Session ownership is independent of any GUI/server instance. A live
        # controller belonging to another window is left untouched.
        for path in self.root.glob('sessions/*/*/*/*/session.json'):
            try:
                if any(p.is_symlink() for p in (path,*path.parents)):raise ValueError()
                value=json.loads(path.read_bytes());owner=value.get('controller',{})
                if value['state'] not in ('starting','active'):continue
                if owner.get('birth') is None or self._birth(owner.get('pid'))==owner['birth']:continue
                id=native_uuid(value['sessionId']);directory=path.parent
                if directory.name!=id:raise ValueError()
                for process in value.get('processes',{}).values():
                    pid=process['pid']
                    if type(pid)is not int or process.get('birth') is None or self._birth(pid)!=process['birth']:continue
                    environment=Path('/proc/'+str(pid)+'/environ').read_bytes().split(b'\0')
                    if ('LECTURER_RUNTIME_OWNER='+id).encode() not in environment:continue
                    if os.getpgid(pid)!=pid:continue
                    try:os.killpg(pid,signal.SIGTERM)
                    except ProcessLookupError:pass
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
        if set(enabled)-set(allowed):raise NativeDataError('RUNTIME_NOT_IN_COMPOSITION')
        id=str(uuid4());directory=self.root/'sessions'/graph_key(identity.graph_uuid)/identity.publication_uuid/delivery_id/id
        directory.mkdir(parents=True,mode=0o700)
        for name in ('home','config','cache','tmp'):(directory/name).mkdir(mode=0o700)
        s=RuntimeSession(id,identity,delivery_id,directory,committed,secrets.token_urlsafe(32),time.time()+self.ttl,spec)
        s.spec_sha=spec_sha
        with self.lock:self.sessions[id]=s
        try:
            self._save(s)
            presentation,entry,prefix=self._copy_presentation(s)
            s.presentation=presentation;s.entrypoint=entry
            for runtime in spec['runtimes']:
                if runtime['id'] not in enabled:continue
                if not runtime['start'] and not runtime.get('tools'):raise NativeDataError('RUNTIME_LAUNCH_DECLARATION_REQUIRED',runtime['id'])
                runtime_dir=directory/'work/runtimes'/runtime['id'];runtime_dir.mkdir(parents=True)
                for resource in runtime['resources']:
                    source=presentation/relative(resource['path'])
                    output=runtime_dir/relative(resource['runtimePath']);output.parent.mkdir(parents=True,exist_ok=True)
                    with source.open('rb') as input_stream, output.open('xb') as stream:
                        actual,_=stream_digest(input_stream,stream)
                    if actual!=resource['sha256']:raise NativeDataError('RUNTIME_RESOURCE_INTEGRITY_ERROR')
                if s.state!='starting':raise NativeDataError('RUNTIME_SESSION_STOPPED')
                if runtime['start']:
                    launch=self._start(s,runtime,runtime_dir)
                    with self.lock:
                        if s.state!='starting':self._stop_launch(launch);raise NativeDataError('RUNTIME_SESSION_STOPPED')
                        s.launches[runtime['id']]=launch;self._save(s)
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
    def _start(self,s,runtime,runtime_dir):
        with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
        command,env=self._command(s,runtime,runtime['start'],runtime_dir,port);process=self._process(command,env,runtime_dir)
        launch=RuntimeLaunch(runtime['id'],process,port,'http://127.0.0.1:'+str(port));redactions=self._redactions(env)
        def read():
            for raw in iter(lambda:process.stdout.readline(4096),b''):
                if len(launch.log)>=256:continue
                value=raw.decode(errors='replace')[:4096]
                for secret in redactions:value=value.replace(secret,'[redacted]')
                launch.log.append(value)
        launch.reader=Thread(target=read,daemon=True);launch.reader.start();deadline=time.monotonic()+self.start_timeout
        health=runtime.get('healthUrl');url=urljoin(launch.base_url+'/',health.lstrip('/')) if health else None
        if url and urlsplit(url).netloc!=urlsplit(launch.base_url).netloc:self._stop_launch(launch);raise NativeDataError('RUNTIME_HEALTH_ORIGIN_INVALID')
        while time.monotonic()<deadline:
            if s.state!='starting':self._stop_launch(launch);raise NativeDataError('RUNTIME_SESSION_STOPPED')
            if process.poll() is not None:break
            if url is None:return launch
            try:
                with build_opener(NoRedirect).open(url,timeout=min(.5,self.start_timeout)) as response:
                    if 200<=response.status<300:return launch
            except OSError:pass
            time.sleep(.05)
        self._stop_launch(launch);(s.directory/('runtime-'+runtime['id']+'.log')).write_text(''.join(launch.log));raise NativeDataError('RUNTIME_HEALTH_FAILED',runtime['id'])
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
        process=launch.process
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
            if not url and domain.get('runtime') in s.launches:url=s.launches[domain['runtime']].base_url+str(domain.get('suffix',''))
            if not url and item.get('port'):url='http://127.0.0.1:'+str(int(item['port']))
            if url and (urlsplit(url).scheme not in ('http','https') or not urlsplit(url).hostname or urlsplit(url).username is not None or urlsplit(url).password is not None or any(ord(c)<32 for c in url)):raise NativeDataError('BROWSER_URL_INVALID',id)
            result[id]={'url':url,'project':str(item.get('project','')),'icon':str(item.get('icon',''))}
        return result
    def config(self,id,*,identity,generation_id,token):
        with self.lock:s=self.sessions.get(id)
        if s is None or s.state!='active' or s.expires_at<=time.time() or s.identity!=identity or s.generation_id!=generation_id or not hmac.compare_digest(s.token,token):raise NativeDataError('RUNTIME_SESSION_UNAVAILABLE')
        self._verify(s)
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
        for launch in s.launches.values():self._stop_launch(launch)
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
