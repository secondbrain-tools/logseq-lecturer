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
        self.last_disconnect = None
        self._last_observation = None
        self._batches=local()
    @property
    def in_export(self):
        return getattr(self._batches, 'export_session', None) is not None

    @contextmanager
    def export_reads(self, *, cancel=None):
        """Pin the export worker to one session. Watcher reads remain independent."""
        session = self.session
        previous = getattr(self._batches, 'export_session', None)
        self.assert_current(session, cancel=cancel, validate_host=False)
        self._batches.export_session = session
        try:
            yield lambda: self.assert_current(session, cancel=cancel, force_host=True)
        finally:
            self._batches.export_session = previous

    @contextmanager
    def read_batch(self,session:HostSession,*,cancel:Event|None=None):
        """Fence a complete read pass; individual reads still check epoch/cancel.

        Outside exports the pass checks the host on entry and exit. During an
        export the enclosing worker owns the live verification policy.
        """
        previous=getattr(self._batches,'session',None)
        self.assert_current(session,cancel=cancel)
        self._batches.session=session
        try:
            yield
        finally:
            self._batches.session=previous
        self.assert_current(session,cancel=cancel)
    @contextmanager
    def measure_identity(self):
        """Measure one live check, including waits for shared requests."""
        previous = getattr(self._batches, 'identity_timing', None)
        timing = {'shared': 0, 'own': 0}
        self._batches.identity_timing = timing
        with self._lock:
            active = len(self._inflight)
            started = self.request_count
        try:
            yield timing
        finally:
            self._batches.identity_timing = previous
            with self._lock:
                # A shared call is already included in active or newly started.
                timing['other'] = active + self.request_count - started - timing['own']

    def metrics(self):
        """Aggregate timings only: never retain arguments, credentials or content."""
        with self._lock:return {key:dict(value) for key,value in self._metrics.items()}
    def reconfigure(self,endpoint:Endpoint):
        with self._lock:
            if endpoint!=self.endpoint:
                self.invalidate('endpoint changed');self.endpoint=endpoint
    @property
    def session(self):
        with self._lock:
            if self._session is None:raise GatewayError('NATIVE_NOT_CONNECTED',epoch=self._epoch)
            if getattr(self._batches, 'export_session', None) not in (None, self._session):
                raise GatewayError('NATIVE_SESSION_STALE', epoch=self._epoch)
            return self._session
    def invalidate(self,reason='NATIVE_SESSION_INVALIDATED'):
        with self._lock:
            if self._session is not None:
                self.last_disconnect = reason
            self._epoch=str(uuid4());self._session=None
            self._last_observation = None
    def _call(self,method,args,*,fresh=False):
        if method not in READ_METHODS:raise GatewayError('NATIVE_WRITE_OR_METHOD_FORBIDDEN',method=method)
        with self._lock:
            dispatch_epoch=self._epoch;endpoint=self.endpoint
            # A live check must observe the host after its own boundary. An
            # older request may already have read the previous graph.
            key = object() if fresh else (dispatch_epoch, method, json.dumps(args, sort_keys=True))
            future=self._inflight.get(key);owner=future is None
            if owner:
                future=Future();self._inflight[key]=future;self.request_count+=1
        timing = getattr(self._batches, 'identity_timing', None)
        if timing is not None:
            timing['own' if owner else 'shared'] += 1
        if not owner:
            return future.result()
        started=monotonic()
        try:
            value=self._transport(endpoint,method,args)
            if isinstance(value,dict) and ('error' in value or value.get('statusCode',200)>=400):
                raise GatewayError('NATIVE_HOST_ERROR',method=method)
            future.set_result(value)
            return value
        except BaseException as error:
            with self._lock:
                if isinstance(error,GatewayError) and self._epoch==dispatch_epoch:
                    self.invalidate(f'{error.code} during {method}')
            future.set_exception(error)
            raise
        finally:
            category='identity' if method=='logseq.App.checkCurrentIsDbGraph' or method=='logseq.DB.datascriptQuery' and args==[GRAPH_QUERY] else method
            with self._lock:
                self._inflight.pop(key,None)
                metric=self._metrics.setdefault(category,{'count':0,'seconds':0.0})
                metric['count']+=1;metric['seconds']+=monotonic()-started
    def _identity(self):
        timing = getattr(self._batches, 'identity_timing', None)
        started = monotonic()
        if self._call('logseq.App.checkCurrentIsDbGraph',[],fresh=True) is not True:raise GatewayError('NATIVE_DB_GRAPH_REQUIRED')
        queried = monotonic()
        rows=self._call('logseq.DB.datascriptQuery',[GRAPH_QUERY],fresh=True)
        if timing is not None:
            timing['db'] = queried - started
            timing['uuid'] = monotonic() - queried
        try:
            assert isinstance(rows,list) and len(rows)==1 and len(rows[0])==1
            return str(UUID(rows[0][0][':kv/value']))
        except (ValueError,KeyError,IndexError,TypeError,AssertionError):raise GatewayError('NATIVE_GRAPH_IDENTITY_UNAVAILABLE') from None
    def connect(self,*,expected_graph_uuid:str|None=None,cancel:Event|None=None):
        self.invalidate('reconnect requested')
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
    def assert_current(self,session:HostSession,*,cancel:Event|None=None,validate_host=True,force_host=False):
        self._cancel(cancel)
        with self._lock:
            if self._session!=session or self._epoch!=session.epoch:raise GatewayError('NATIVE_SESSION_STALE',epoch=session.epoch)
        if force_host or (validate_host and not self.in_export and getattr(self._batches,'session',None)!=session):
            try:graph=self._identity()
            except GatewayError as error:
                with self._lock:
                    if self._session == session:
                        self.invalidate(error.code)
                raise
            if graph!=session.graph_uuid:
                with self._lock:
                    if self._session == session:
                        self.invalidate('NATIVE_GRAPH_CHANGED')
                raise GatewayError('NATIVE_GRAPH_CHANGED',epoch=session.epoch)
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
    def confirm_blocks(self, uuids, *, session, cancel=None):
        """One notice probe only. The graph marker and rows share a DB snapshot."""
        self.assert_current(session, cancel=cancel, validate_host=False)
        keys = {str(UUID(value)) for value in uuids}
        if not 1 <= len(keys) <= 100:
            raise ValueError('Invalid notice batch size')
        terms = ' '.join(f'[?e :block/uuid #uuid "{key}"]' for key in sorted(keys))
        rows = {}
        for row in self.observe_rows(terms, session=session, cancel=cancel):
            key = row.get('uuid')
            if key not in keys or key in rows or type(row.get('id')) is not int:
                raise GatewayError('NATIVE_RESPONSE_INVALID')
            rows[key] = row
        return immutable(rows)

    def observe_rows(self, terms, *, session, cancel=None):
        """Read watcher rows and the graph marker from one fresh DB snapshot."""
        self.assert_current(session, cancel=cancel, validate_host=False)
        # Only the connection indicator joins this observation. Each watcher
        # and each manual check still dispatches its own fresh query.
        observation = Future()
        with self._lock:
            if self._session == session:
                self._last_observation = observation
        try:
            rows = self._graph_rows(terms, session, cancel)
            observation.set_result(monotonic())
            return rows
        finally:
            if not observation.done():
                observation.set_result(None)

    def _graph_rows(self, terms, session, cancel):
        query = ('[:find (pull ?e [*]) :where (or '
                 '[?e :db/ident :logseq.kv/local-graph-uuid] ' + terms + ')]')
        result = self._call('logseq.DB.datascriptQuery', [query], fresh=True)
        self.assert_current(session, cancel=cancel, validate_host=False)
        if not isinstance(result, list) or not all(
                isinstance(row, list) and len(row) == 1 and isinstance(row[0], dict) for row in result):
            raise GatewayError('NATIVE_RESPONSE_INVALID')
        markers = [row[':kv/value'] for row, in result if ':kv/value' in row]
        if markers != [session.graph_uuid]:
            reason = 'NATIVE_GRAPH_CHANGED' if len(markers) == 1 else 'NATIVE_GRAPH_IDENTITY_UNAVAILABLE'
            with self._lock:
                if self._session == session:
                    self.invalidate(reason)
            raise GatewayError(reason)
        return tuple(immutable(row) for row, in result if ':kv/value' not in row)

    def recently_observed(self, session, interval):
        """The background connection indicator waits outside the gateway lock."""
        with self._lock:
            observation = self._last_observation
            if observation is None or self._session != session:
                return False
        try:
            finished = observation.result(timeout=self.endpoint.timeout)
        except TimeoutError:
            return False
        with self._lock:
            return (self._session == session and finished is not None
                    and monotonic() - finished < interval)

    def query(self,query:str,*,session:HostSession|None=None,cancel:Event|None=None):
        return self.read('logseq.DB.datascriptQuery',[query],session=session,cancel=cancel)
