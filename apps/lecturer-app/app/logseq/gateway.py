"""Single read-only transport for compatible Logseq native DB graphs.

Every accepted read is scoped to an explicit connection epoch and durable graph
UUID. No text-property, REST /block or file-graph compatibility path exists.
"""
from __future__ import annotations
from dataclasses import dataclass, field
from concurrent.futures import Future
from contextlib import contextmanager
from time import monotonic
import json
import re
import socket
from threading import Event, RLock, local
from typing import Callable
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
from uuid import UUID, uuid4
from app.contracts import immutable

GRAPH_QUERY='[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.kv/local-graph-uuid]]'
READ_METHODS=frozenset('logseq.'+name for name in (
    'App.getAppInfo','App.checkCurrentIsDbGraph','App.getCurrentGraph',
    'DB.datascriptQuery','Editor.getBlock','Editor.getPage','Editor.getPageBlocksTree',
    'Editor.getTag','Editor.getProperty','Editor.getAllTags','Editor.getAllProperties','Assets.makeUrl',
    # Read-only plugin metadata; `version` reports the installed Lecturer plugin with it.
    'App.getExternalPlugin'))
PROBED_CAPABILITIES=tuple(sorted('logseq.'+name for name in ('App.getAppInfo','App.checkCurrentIsDbGraph','App.getCurrentGraph','DB.datascriptQuery','Editor.getAllTags','Editor.getAllProperties')))

class GatewayError(RuntimeError):
    def __init__(self,code,*,method=None,epoch=None):
        self.code,self.method,self.epoch=code,method,epoch
        super().__init__(code+(' ('+method+')' if method else ''))

@dataclass(frozen=True)
class Endpoint:
    url:str
    token:str=field(repr=False)
    timeout:float=8.0
    def __post_init__(self):
        parsed=urlsplit(self.url)
        if parsed.scheme not in ('http','https') or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path!='/api':raise ValueError('NATIVE_API_ENDPOINT_REQUIRED')
        if not isinstance(self.token,str) or not 0<self.timeout<=60:raise ValueError('NATIVE_API_CREDENTIALS_OR_TIMEOUT')

@dataclass(frozen=True)
class HostSession:
    epoch:str
    graph_uuid:str
    graph_path:str
    version:str
    capabilities:tuple[str,...]

@dataclass(frozen=True)
class NativeRead:
    value:object
    session:HostSession
    method:str
    request_id:str

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

_transport_state=local()

def transport_opener():
    # urllib creates a certificate store even for an HTTP-only request. Rebuilding
    # its cyclic handler graph per native read is costly during concurrent polls.
    # A thread owns its opener; credentials and endpoints remain request-local.
    if not hasattr(_transport_state,'opener'):
        _transport_state.opener=build_opener(NoRedirect())
    return _transport_state.opener

def http_transport(endpoint:Endpoint,method:str,args:list):
    request=Request(endpoint.url,data=json.dumps({'method':method,'args':args},ensure_ascii=False).encode(),headers={'Authorization':'Bearer '+endpoint.token,'Content-Type':'application/json'},method='POST')
    try:
        with transport_opener().open(request,timeout=endpoint.timeout) as response:
            data=response.read(64*1024*1024+1)
            if len(data)>64*1024*1024:raise GatewayError('NATIVE_RESPONSE_TOO_LARGE',method=method)
    except HTTPError as error:raise GatewayError('NATIVE_AUTH_FAILED' if error.code in (401,403) else 'NATIVE_HTTP_ERROR',method=method) from None
    except (TimeoutError,socket.timeout):raise GatewayError('NATIVE_TIMEOUT',method=method) from None
    except (URLError,ConnectionError,OSError):raise GatewayError('NATIVE_DISCONNECTED',method=method) from None
    try:return json.loads(data)
    except (ValueError,UnicodeError):raise GatewayError('NATIVE_RESPONSE_INVALID',method=method) from None

class NativeGateway:
    def __init__(self,endpoint:Endpoint,*,transport:Callable=http_transport):
        self.endpoint=endpoint;self._transport=transport;self._lock=RLock();self._epoch=str(uuid4());self._session=None;self.request_count=0
        self._inflight={};self._metrics={}
        self._batches=local()
    @contextmanager
    def read_batch(self,session:HostSession,*,cancel:Event|None=None):
        """Fence a complete read pass; individual reads still check epoch/cancel.

        Results must stay local to the pass until the closing host check succeeds.
        The scope is thread-local so concurrent callers keep their own fences.
        """
        previous=getattr(self._batches,'session',None)
        self.assert_current(session,cancel=cancel)
        self._batches.session=session
        try:
            yield
        finally:
            self._batches.session=previous
        self.assert_current(session,cancel=cancel)
    def metrics(self):
        """Aggregate timings only: never retain arguments, credentials or content."""
        with self._lock:return {key:dict(value) for key,value in self._metrics.items()}
    def reconfigure(self,endpoint:Endpoint):
        with self._lock:
            if endpoint!=self.endpoint:
                self.invalidate();self.endpoint=endpoint
    @property
    def session(self):
        with self._lock:
            if self._session is None:raise GatewayError('NATIVE_NOT_CONNECTED',epoch=self._epoch)
            return self._session
    def invalidate(self,reason='NATIVE_SESSION_INVALIDATED'):
        with self._lock:self._epoch=str(uuid4());self._session=None
    def _call(self,method,args):
        if method not in READ_METHODS:raise GatewayError('NATIVE_WRITE_OR_METHOD_FORBIDDEN',method=method)
        with self._lock:
            dispatch_epoch=self._epoch;endpoint=self.endpoint
            key=(dispatch_epoch,method,json.dumps(args,sort_keys=True))
            future=self._inflight.get(key);owner=future is None
            if owner:
                future=Future();self._inflight[key]=future;self.request_count+=1
        if not owner:return future.result()
        started=monotonic()
        try:
            value=self._transport(endpoint,method,args)
            if isinstance(value,dict) and ('error' in value or value.get('statusCode',200)>=400):
                raise GatewayError('NATIVE_HOST_ERROR',method=method)
            future.set_result(value)
            return value
        except BaseException as error:
            with self._lock:
                if isinstance(error,GatewayError) and self._epoch==dispatch_epoch:self.invalidate()
            future.set_exception(error)
            raise
        finally:
            category='identity' if method=='logseq.App.checkCurrentIsDbGraph' or method=='logseq.DB.datascriptQuery' and args==[GRAPH_QUERY] else method
            with self._lock:
                self._inflight.pop(key,None)
                metric=self._metrics.setdefault(category,{'count':0,'seconds':0.0})
                metric['count']+=1;metric['seconds']+=monotonic()-started
    def _identity(self):
        if self._call('logseq.App.checkCurrentIsDbGraph',[]) is not True:raise GatewayError('NATIVE_DB_GRAPH_REQUIRED')
        rows=self._call('logseq.DB.datascriptQuery',[GRAPH_QUERY])
        try:
            assert isinstance(rows,list) and len(rows)==1 and len(rows[0])==1
            return str(UUID(rows[0][0][':kv/value']))
        except (ValueError,KeyError,IndexError,TypeError,AssertionError):raise GatewayError('NATIVE_GRAPH_IDENTITY_UNAVAILABLE') from None
    def connect(self,*,expected_graph_uuid:str|None=None,cancel:Event|None=None):
        self.invalidate()
        if not self.endpoint.token:raise GatewayError('NATIVE_AUTH_REQUIRED')
        with self._lock:epoch=self._epoch
        self._cancel(cancel)
        try:
            info=self._call('logseq.App.getAppInfo',[])
            version=info.get('version','') if isinstance(info,dict) else ''
            if not (
                isinstance(version, str)
                and re.fullmatch(r'2\.[0-9]+\.[0-9]+', version)
                and info.get('supportDb') is True
            ):
                raise GatewayError('NATIVE_HOST_INCOMPATIBLE')
            graph=self._identity();details=self._call('logseq.App.getCurrentGraph',[])
            if expected_graph_uuid is not None and graph!=str(UUID(expected_graph_uuid)):raise GatewayError('NATIVE_GRAPH_MISMATCH')
            if not isinstance(details,dict) or not isinstance(details.get('path'),str) or not details['path']:raise GatewayError('NATIVE_GRAPH_PATH_UNAVAILABLE')
            for method in ['logseq.Editor.getAllTags','logseq.Editor.getAllProperties']:
                if not isinstance(self._call(method,[]),list):raise GatewayError('NATIVE_CAPABILITY_UNAVAILABLE',method=method)
            if self._identity()!=graph:raise GatewayError('NATIVE_GRAPH_CHANGED')
            self._cancel(cancel)
            session=HostSession(epoch,graph,details['path'],version,PROBED_CAPABILITIES)
            with self._lock:
                if self._epoch!=epoch:raise GatewayError('NATIVE_SESSION_STALE',epoch=epoch)
                self._session=session
            return session
        except Exception:
            with self._lock:
                if self._epoch==epoch:self._session=None
            raise
    @staticmethod
    def _cancel(cancel):
        if cancel is not None and cancel.is_set():raise GatewayError('NATIVE_CANCELLED')
    def assert_current(self,session:HostSession,*,cancel:Event|None=None,validate_host=True):
        self._cancel(cancel)
        with self._lock:
            if self._session!=session or self._epoch!=session.epoch:raise GatewayError('NATIVE_SESSION_STALE',epoch=session.epoch)
        if validate_host and getattr(self._batches,'session',None)!=session:
            try:graph=self._identity()
            except GatewayError:
                self.invalidate();raise
            if graph!=session.graph_uuid:
                self.invalidate();raise GatewayError('NATIVE_GRAPH_CHANGED',epoch=session.epoch)
        self._cancel(cancel)
        with self._lock:
            if self._session!=session or self._epoch!=session.epoch:raise GatewayError('NATIVE_SESSION_STALE',epoch=session.epoch)
    def read(self,method:str,args=None,*,session:HostSession|None=None,cancel:Event|None=None):
        # Validate before dispatch as well as after response, including cache users.
        if method not in READ_METHODS:raise GatewayError('NATIVE_WRITE_OR_METHOD_FORBIDDEN',method=method)
        active=session or self.session
        self.assert_current(active,cancel=cancel)
        value=self._call(method,list(args or []))
        self.assert_current(active,cancel=cancel)
        return NativeRead(immutable(value),active,method,str(uuid4()))
    def query(self,query:str,*,session:HostSession|None=None,cancel:Event|None=None):
        return self.read('logseq.DB.datascriptQuery',[query],session=session,cancel=cancel)
