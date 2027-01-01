"""Private, content-addressed runtime requirements from accepted composition bytes."""
from pathlib import Path
from dataclasses import asdict
import json,os,re,math
from app.artifacts.publisher import canonical,sha
from app.template_architecture.materializer import ImmutableResourceCache,safe_relative
from app.logseq.native import NativeDataError
from app.application.presentation_services import declaration

def capture_runtime_spec(composition,snapshot,*,browsers=()):
    runtimes=[]
    for m in composition.runtimes:
        resources=[]
        for r in snapshot.resources:
            if r.artifact_id!=m.id or r.artifact_type!='runtime':continue
            name=r.relative_path
            if m.output_root:name=name.relative_to(m.output_root)
            resources.append({'path':r.relative_path.as_posix(),'runtimePath':name.as_posix(),'sha256':r.sha256})
        runtimes.append({'id':m.id,'service':dict(m.service),'manifest':m.manifest_sha256,'start':list(m.start),'healthUrl':m.health_url,'sameOriginPath':m.same_origin_path,'stopMode':m.stop_mode or 'terminate','env':dict(m.env),'resources':resources,'tools':{name:asdict(tool) for name,tool in m.tools.items()}})
    return {'schemaVersion':1,'compositionFingerprint':snapshot.fingerprint,'runtimes':runtimes,'browsers':list(browsers)}

class RuntimeSpecStore:
    def __init__(self,root):
        self.root=Path(root).absolute()
        if self.root.is_symlink() or any(p.is_symlink() for p in self.root.parents):raise NativeDataError('SESSION_ROOT_SYMLINK')
        self.root.mkdir(parents=True,exist_ok=True,mode=0o700);self.root.chmod(0o700)
        self.cache=ImmutableResourceCache(self.root/'specs')
    def put(self,spec):
        data=canonical(spec);self._validate(json.loads(data));return self.cache.put(data).name
    def get(self,digest):
        if len(digest)!=64 or any(c not in '0123456789abcdef' for c in digest):raise NativeDataError('RUNTIME_SPEC_ID_INVALID')
        path=self.cache.objects/digest
        if path.is_symlink() or not path.is_file() or path.stat().st_mode&0o222:raise NativeDataError('RUNTIME_SPEC_INTEGRITY_ERROR')
        data=path.read_bytes()
        if sha(data)!=digest:raise NativeDataError('RUNTIME_SPEC_INTEGRITY_ERROR')
        value=json.loads(data);self._validate(value);return value
    @staticmethod
    def _validate(value):
        if value.get('schemaVersion')!=1 or not isinstance(value.get('runtimes'),list):raise NativeDataError('RUNTIME_SPEC_INVALID')
        seen=set()
        for runtime in value['runtimes']:
            id=runtime.get('id')
            if not isinstance(id,str) or not id or any(c not in 'abcdefghijklmnopqrstuvwxyz0123456789_-' for c in id) or id in seen:raise NativeDataError('RUNTIME_SPEC_INVALID')
            seen.add(id)
            try:
                declaration(runtime.get('service', {}))
            except ValueError as error:
                raise NativeDataError('RUNTIME_SPEC_INVALID',id) from error
            if 'manifest' in runtime and not re.fullmatch(r'[0-9a-f]{64}',runtime['manifest'] or ''):
                raise NativeDataError('RUNTIME_SPEC_INVALID',id)
            if not isinstance(runtime.get('start'),list) or any(not isinstance(v,str) or '\x00' in v for v in runtime['start']):raise NativeDataError('RUNTIME_SPEC_INVALID')
            for resource in runtime.get('resources',[]):
                safe_relative(resource['path']);safe_relative(resource['runtimePath'])
                if not re.fullmatch(r'[0-9a-f]{64}',resource['sha256']):raise NativeDataError('RUNTIME_SPEC_INVALID')
            for name,tool in runtime.get('tools',{}).items():
                if not re.fullmatch(r'[A-Za-z0-9_-]+',name) or not isinstance(tool.get('binary'),str) or any(not isinstance(arg,str) or '\x00' in arg for arg in tool.get('args',())):raise NativeDataError('RUNTIME_SPEC_INVALID')
                timeout=tool.get('timeout',120)
                if type(timeout)not in (int,float) or not math.isfinite(timeout) or not 0<timeout<=120:raise NativeDataError('RUNTIME_SPEC_INVALID')
