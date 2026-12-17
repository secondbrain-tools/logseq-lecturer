"""Read-only graph assets captured as private immutable bytes before conversion."""
from __future__ import annotations
from collections.abc import Mapping
from dataclasses import dataclass,replace
import hashlib,os,re,stat
from pathlib import Path,PurePosixPath
from time import monotonic
from urllib.parse import unquote,urlsplit
from .native import NativeDataError,fingerprint,native_display_type
from app.authoring.lexing import media_addresses
from app.logseq.native_identity import property_ident

@dataclass(frozen=True)
class SnapshotAsset:
    identity:str
    logical_address:str
    kind:str
    sha256:str
    data:bytes
    owner_uuids:tuple[str,...]
    native_uuid:str|None=None
    def derivative_key(self,tool,version,settings):return fingerprint([self.sha256,tool,version,settings])

@dataclass(frozen=True)
class AssetRequest:
    identity:str
    logical_address:str
    kind:str
    owner_uuid:str
    native_uuid:str|None=None
    checksum:str|None=None
    size:int|None=None

def address_request(address,owner_uuid):
    """An acquisition descriptor derived from canonical content, never a graph write."""
    parsed=urlsplit(unquote(str(address)))
    if parsed.scheme or parsed.netloc:
        if parsed.scheme not in ('http','https') or not parsed.hostname or parsed.username or parsed.password:raise NativeDataError('ASSET_ADDRESS_UNSUPPORTED',owner_uuid)
        extension=PurePosixPath(parsed.path).suffix.lstrip('.').lower()
        if extension not in ('png','jpg','jpeg','webp','gif','svg','csl','mp4','webm','mov','drawio'):raise NativeDataError('ASSET_KIND_UNQUALIFIED',owner_uuid)
        return AssetRequest('url:'+str(address),str(address),extension,owner_uuid)
    normalized=parsed.path
    if normalized.startswith('../assets/'):normalized=normalized[3:]
    if not normalized.startswith('assets/') or '\\' in normalized or any(v in ('..','.') for v in PurePosixPath(normalized).parts):raise NativeDataError('ASSET_PATH_INVALID',owner_uuid)
    extension=PurePosixPath(normalized).suffix.lstrip('.').lower()
    return AssetRequest('graph-file:'+normalized,normalized,extension,owner_uuid)

def native_asset_request(row,owner_uuid):
    extension=row.get(':logseq.property.asset/type');uuid=row.get('uuid');checksum=row.get(':logseq.property.asset/checksum');size=row.get(':logseq.property.asset/size')
    if not isinstance(extension,str) or not re.fullmatch(r'[a-z0-9]+',extension):raise NativeDataError('NATIVE_ASSET_TYPE_INVALID',owner_uuid)
    if not isinstance(checksum,str) or not re.fullmatch(r'[a-f0-9]{64}',checksum) or type(size)is not int or size<0:raise NativeDataError('NATIVE_ASSET_METADATA_INVALID',owner_uuid)
    return AssetRequest(uuid,'assets/'+uuid+'.'+extension,extension,owner_uuid,uuid,checksum,size)

class NativeAssetReader:
    def __init__(self,*,max_bytes=256*1024*1024,max_seconds=30):
        if not 0<max_seconds<=60 or not 0<max_bytes<=1024*1024*1024:raise ValueError('ASSET_BOUNDS_INVALID')
        self.max_bytes=max_bytes;self.max_seconds=max_seconds
    def capture(self,session,requests):
        root=Path(session.graph_path).resolve()/'assets';deadline=monotonic()+self.max_seconds;assets={};descriptors={}
        if root.exists() and root.resolve()!=root:raise NativeDataError('ASSET_ROOT_OUTSIDE_GRAPH')
        for request in requests:
            if not isinstance(request,AssetRequest):raise TypeError('ASSET_REQUEST_REQUIRED')
            descriptor=(request.logical_address,request.kind,request.native_uuid,request.checksum,request.size)
            if request.identity in descriptors and descriptors[request.identity]!=descriptor:raise NativeDataError('ASSET_DESCRIPTOR_CONFLICT',request.owner_uuid)
            descriptors[request.identity]=descriptor
            if request.identity in assets:
                old=assets[request.identity]
                assets[request.identity]=replace(old,owner_uuids=tuple(sorted(set(old.owner_uuids)|{request.owner_uuid})));continue
            try:
                data=self._remote(request.logical_address,deadline=deadline) if request.logical_address.startswith(('http://','https://')) else self._read(root,request.logical_address.removeprefix('assets/'),deadline=deadline)
                digest=hashlib.sha256(data).hexdigest()
                if request.checksum is not None and (request.checksum!=digest or request.size!=len(data)):raise NativeDataError('NATIVE_ASSET_CHECKSUM_MISMATCH')
            except NativeDataError as error:raise NativeDataError(error.code,request.owner_uuid) from error
            assets[request.identity]=SnapshotAsset(request.identity,request.logical_address,request.kind,digest,data,(request.owner_uuid,),request.native_uuid)
        return tuple(assets[k] for k in sorted(assets))
    def _read(self,root,relative,*,deadline=None):
        path=PurePosixPath(relative)
        if path.is_absolute() or not path.parts or any(v in ('..','.') for v in path.parts) or '\\' in relative:raise NativeDataError('ASSET_PATH_INVALID')
        descriptors=[]
        try:
            descriptors.append(os.open(root,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW))
            for part in path.parts[:-1]:descriptors.append(os.open(part,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=descriptors[-1]))
            descriptor=os.open(path.parts[-1],os.O_RDONLY|os.O_NOFOLLOW,dir_fd=descriptors[-1]);descriptors.append(descriptor)
            before=os.fstat(descriptor)
            if not stat.S_ISREG(before.st_mode) or before.st_size>self.max_bytes:raise NativeDataError('ASSET_SIZE_OR_TYPE_INVALID')
            chunks=[];total=0
            while True:
                if deadline is not None and monotonic()>deadline:raise NativeDataError('ASSET_ACQUISITION_TIMEOUT')
                chunk=os.read(descriptor,min(1024*1024,self.max_bytes-total+1))
                if not chunk:break
                chunks.append(chunk);total+=len(chunk)
                if total>self.max_bytes:raise NativeDataError('ASSET_SIZE_OR_TYPE_INVALID')
            after=os.fstat(descriptor)
            if (before.st_ino,before.st_size,before.st_mtime_ns)!=(after.st_ino,after.st_size,after.st_mtime_ns):raise NativeDataError('ASSET_ACQUISITION_CHANGED')
            return b''.join(chunks)
        except OSError as error:raise NativeDataError('ASSET_BYTES_UNAVAILABLE') from error
        finally:
            for descriptor in reversed(descriptors):os.close(descriptor)
    def __call__(self,session,entities,children):
        deadline=monotonic()+self.max_seconds
        graph=Path(session.graph_path).resolve();root=graph/'assets';owned_uuids=set(children);assets={}
        if root.exists() and root.resolve()!=root:raise NativeDataError('ASSET_ROOT_OUTSIDE_GRAPH')
        def add(identity,address,kind,data,owner,native_uuid=None,checksum=None,size=None):
            digest=hashlib.sha256(data).hexdigest()
            if checksum is not None and (checksum!=digest or size!=len(data)):raise NativeDataError('NATIVE_ASSET_CHECKSUM_MISMATCH',native_uuid)
            if identity in assets:
                old=assets[identity]
                if old.sha256!=digest:raise NativeDataError('ASSET_ACQUISITION_CHANGED',native_uuid)
                assets[identity]=SnapshotAsset(old.identity,old.logical_address,old.kind,old.sha256,old.data,tuple(sorted(set(old.owner_uuids)|{owner})),old.native_uuid)
            else:assets[identity]=SnapshotAsset(identity,address,kind,digest,data,(owner,),native_uuid)
        # Native Asset records may be reference targets or owned outline nodes.
        by_id=dict(entities)
        from app.contracts import load_contracts
        definitions={v['key']:v for v in load_contracts()['authoring-contract.json']['fields']}
        def metadata(row,key):
            value=row.get(property_ident(definitions[key]['apiKey']))
            if isinstance(value,Mapping):
                value=by_id.get(value.get('id'),{})
                return value.get(':logseq.property/value',value.get('title')),value.get('refs',())
            return value,()
        for row in entities.values():
            if row.get('uuid') not in owned_uuids:continue
            if monotonic()>deadline:raise NativeDataError('ASSET_ACQUISITION_TIMEOUT')
            literal=native_display_type(row) in ('code','math')
            captions=[metadata(row,key) for key in ('figure_caption','presentation_figure_caption','document_figure_caption')]
            caption_refs=[ref for _,refs in captions for ref in refs]
            own_asset=({'id':row['id']},) if not literal and ':logseq.property.asset/type' in row else ()
            for ref in (*own_asset,*(() if literal else row.get('refs',())),*caption_refs):
                target=by_id.get(ref.get('id') if isinstance(ref,Mapping) else ref,{})
                if ':logseq.property.asset/type' not in target:continue
                extension=target[':logseq.property.asset/type'];uuid=target['uuid']
                if not isinstance(extension,str) or not re.fullmatch(r'[a-z0-9]+',extension):raise NativeDataError('NATIVE_ASSET_TYPE_INVALID',uuid)
                checksum=target.get(':logseq.property.asset/checksum');size=target.get(':logseq.property.asset/size')
                if not isinstance(checksum,str) or not re.fullmatch(r'[a-f0-9]{64}',checksum) or type(size) is not int or size<0:raise NativeDataError('NATIVE_ASSET_METADATA_INVALID',uuid)
                filename=uuid+'.'+extension;data=self._read(root,filename,deadline=deadline)
                add(uuid,'assets/'+filename,extension,data,row['uuid'],uuid,target.get(':logseq.property.asset/checksum'),target.get(':logseq.property.asset/size'))
            # Genuine graph-owned addresses may also be authored in Markdown.
            # This recognizes addresses, never text properties or node identities.
            destinations=list(media_addresses(row.get('title',''))) if not literal else []
            for caption,_ in captions:
                if isinstance(caption,str):destinations.extend(media_addresses(caption))
            # An image is never named by a field (ADR-suite-019); the custom style is a file without a block form.
            value,_=metadata(row,'bibliography_style_custom')
            if isinstance(value,str):destinations.append(value)
            for destination in destinations:
                address=unquote(destination);url=urlsplit(address)
                if url.scheme or url.netloc:
                    if url.scheme not in ('http','https') or not url.hostname or url.username or url.password:continue
                    extension=PurePosixPath(url.path).suffix.lstrip('.').lower()
                    if extension not in ('png','jpg','jpeg','webp','gif','svg','csl'):continue
                    data=self._remote(destination,deadline=deadline)
                    add('url:'+destination,destination,extension,data,row['uuid']);continue
                address=url.path
                normalized=address[3:] if address.startswith('../assets/') else address
                if not normalized.startswith('assets/'):continue
                relative=normalized[len('assets/'):];data=self._read(root,relative,deadline=deadline);extension=PurePosixPath(relative).suffix.lstrip('.').lower()
                add('graph-file:'+normalized,normalized,extension,data,row['uuid'])
        return tuple(assets[k] for k in sorted(assets))

    def _remote(self,address,*,deadline=None):
        """Capture explicit asset URLs once per read; no runtime network dependency."""
        from urllib.request import Request,build_opener,HTTPRedirectHandler,ProxyHandler
        class NoRedirect(HTTPRedirectHandler):
            def redirect_request(self,*args,**kwargs):return None
        try:
            deadline=deadline or monotonic()+self.max_seconds
            if monotonic()>=deadline:raise NativeDataError('ASSET_ACQUISITION_TIMEOUT')
            with build_opener(ProxyHandler({}),NoRedirect()).open(Request(address,headers={'User-Agent':'Logseq-Lecturer/NativeSnapshot'}),timeout=min(15,max(.05,deadline-monotonic()))) as response:
                chunks=[];total=0
                while True:
                    if monotonic()>=deadline:raise NativeDataError('ASSET_ACQUISITION_TIMEOUT')
                    chunk=response.read1(min(65536,self.max_bytes-total+1))
                    if not chunk:return b''.join(chunks)
                    chunks.append(chunk);total+=len(chunk)
                    if total>self.max_bytes:raise NativeDataError('ASSET_SIZE_OR_TYPE_INVALID')
        except OSError as error:raise NativeDataError('REMOTE_ASSET_BYTES_UNAVAILABLE') from error

class SnapshotAssetStore:
    def __init__(self,cache):self.cache=Path(cache)
    def materialize(self,asset:SnapshotAsset):
        self.cache.mkdir(parents=True,exist_ok=True);target=self.cache/asset.sha256
        if target.exists() or target.is_symlink():
            if target.is_symlink() or not target.is_file() or target.stat().st_mode&0o222 or hashlib.sha256(target.read_bytes()).hexdigest()!=asset.sha256:raise NativeDataError('ASSET_CACHE_INTEGRITY_ERROR')
        else:
            import tempfile
            descriptor,temporary=tempfile.mkstemp(prefix='.asset-',dir=self.cache)
            try:
                with os.fdopen(descriptor,'wb') as stream:stream.write(asset.data);stream.flush();os.fsync(stream.fileno())
                os.chmod(temporary,0o444)
                try:os.link(temporary,target)
                except FileExistsError:
                    if target.is_symlink() or target.stat().st_mode&0o222 or hashlib.sha256(target.read_bytes()).hexdigest()!=asset.sha256:raise NativeDataError('ASSET_CACHE_INTEGRITY_ERROR')
            finally:os.unlink(temporary)
        return target
