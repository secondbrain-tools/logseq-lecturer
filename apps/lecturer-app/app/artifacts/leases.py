"""Persistent, expiring generation leases outside immutable artifacts."""
from dataclasses import dataclass,field
from pathlib import Path
from uuid import uuid4
import hashlib,hmac,json,math,secrets,time
from app.logseq.native import PublicationIdentity,native_uuid,NativeDataError
from .publisher import atomic_json

@dataclass(frozen=True)
class Lease:
    id:str
    identity:PublicationIdentity
    generation_id:str
    expires_at:float
    token:str=field(repr=False)

class LeaseStore:
    def __init__(self,root,*,clock=time.time):
        self.root=Path(root).absolute();self.clock=clock
        if self.root.is_symlink() or any(p.is_symlink() for p in self.root.parents):raise NativeDataError('LEASE_ROOT_SYMLINK')
        self.root.mkdir(parents=True,exist_ok=True,mode=0o700);self.root.chmod(0o700)
    @staticmethod
    def _ttl(ttl):
        if type(ttl)not in (int,float) or not math.isfinite(ttl) or not 0<ttl<=86400:raise ValueError('LEASE_TTL_INVALID')
        return ttl
    def acquire(self,identity,generation_id,*,kind='preview',ttl=300,owner=''):
        if kind not in ('preview','pinned','runtime','staging'):raise ValueError('LEASE_KIND_INVALID')
        ttl=self._ttl(ttl);id=str(uuid4());generation_id=native_uuid(generation_id);token=secrets.token_hex(32);expires=self.clock()+ttl
        value={'schemaVersion':1,'id':id,'graphUuid':identity.graph_uuid,'publicationUuid':identity.publication_uuid,'generationId':generation_id,'expiresAt':expires,'kind':kind,'owner':str(owner)[:512],'tokenSha256':hashlib.sha256(token.encode()).hexdigest()}
        atomic_json(self.root/(id+'.json'),value);return Lease(id,identity,generation_id,expires,token)
    def _read(self,id):
        if native_uuid(id)!=id:raise NativeDataError('LEASE_ID_INVALID')
        path=self.root/(id+'.json')
        if path.is_symlink():raise NativeDataError('LEASE_STORE_CORRUPT')
        try:value=json.loads(path.read_bytes())
        except FileNotFoundError:raise NativeDataError('LEASE_UNAVAILABLE') from None
        except (OSError,ValueError):raise NativeDataError('LEASE_STORE_CORRUPT') from None
        try:
            assert value['schemaVersion']==1 and value['id']==id and native_uuid(value['generationId'])==value['generationId']
            PublicationIdentity(value['graphUuid'],value['publicationUuid'])
            assert type(value['expiresAt'])in(int,float) and math.isfinite(value['expiresAt']) and value['kind'] in ('preview','pinned','runtime','staging')
            assert len(value['tokenSha256'])==64 and all(v in '0123456789abcdef' for v in value['tokenSha256'])
        except (KeyError,TypeError,ValueError,AssertionError):raise NativeDataError('LEASE_STORE_CORRUPT') from None
        return value
    def renew(self,id,token,*,ttl=300):
        value=self._read(id);ttl=self._ttl(ttl)
        if value['expiresAt']<=self.clock() or not hmac.compare_digest(value['tokenSha256'],hashlib.sha256(str(token).encode()).hexdigest()):raise NativeDataError('LEASE_UNAVAILABLE')
        value['expiresAt']=self.clock()+ttl;atomic_json(self.root/(id+'.json'),value)
        return Lease(id,PublicationIdentity(value['graphUuid'],value['publicationUuid']),value['generationId'],value['expiresAt'],token)
    def release(self,id,token):
        try:value=self._read(id)
        except NativeDataError as error:
            if error.code=='LEASE_UNAVAILABLE':return False
            raise
        if not hmac.compare_digest(value['tokenSha256'],hashlib.sha256(str(token).encode()).hexdigest()):raise NativeDataError('LEASE_UNAVAILABLE')
        (self.root/(id+'.json')).unlink();return True
    def active(self):
        result=[]
        for path in sorted(self.root.glob('*.json')):
            try:
                if native_uuid(path.stem)!=path.stem:continue
            except ValueError:continue
            try:value=self._read(path.stem)
            except NativeDataError as error:
                if error.code=='LEASE_UNAVAILABLE':continue
                raise
            if value['expiresAt']>self.clock():result.append(value)
        return tuple(result)
