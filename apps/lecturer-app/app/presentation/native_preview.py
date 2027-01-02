"""Manifest-aware live shells, pinned resources and external runtime sessions."""
from app.application.presentation_services import Opening
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from http.cookies import SimpleCookie
from pathlib import Path
from threading import Thread,RLock,Event
from urllib.parse import urlsplit,parse_qs,unquote
import hashlib,hmac,json,mimetypes,re,secrets,time
import base64,os,stat
from uuid import UUID,uuid4
from app.artifacts.published import DirectOutput
from app.artifacts.filesystem import file_version
from app.artifacts.publisher import graph_key,presentation_delivery_id,relative,stream_digest
from app.artifacts.leases import LeaseStore
from app.logseq.native import PublicationIdentity,native_uuid,NativeDataError,plain

SHELL=r'''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lecture preview</title><style>html,body{margin:0;height:100%;font:14px system-ui}body{display:flex;flex-direction:column}#state{position:fixed;inset:0 0 auto;z-index:1000;padding:.45rem .8rem;background:#f2f4f7}#state[hidden]{display:none}iframe{display:block;width:100%;flex:1;min-height:0;border:0}iframe[hidden]{display:none}#empty{padding:2rem}</style></head><body><div id="state" role="status" aria-live="polite" hidden></div><div id="empty" hidden>Presentation unavailable.</div><iframe title="Lecture" hidden></iframe><script>
const context=CONTEXT,client=context.clientId||crypto.randomUUID(),frame=document.querySelector('iframe'),state=document.getElementById('state'),empty=document.getElementById('empty');
const api='/api/publication/'+context.graphKey+'/'+context.publicationUuid+'?client='+client+(context.generationId?'&generation='+context.generationId:'');
history.replaceState(null,'',location.pathname+location.hash);
let signature=null,revision=null,mode=null,stopped=false,reconciling=false,pending=false;
// Problem messages (availability, freshness, connection) take precedence over the
// slide-content-fitting notice for the displayed Slide.
const FIT_NOTICE_BELOW=0.95;let problem=null,fitNotice=null;
function renderStatus(){const message=problem??fitNotice;state.textContent=message??'';state.hidden=message===null;}
function showStatus(message,visible=true){problem=visible?message:null;renderStatus();}
function updateFitNotice(deck){
  const scale=frame.hidden?NaN:Number(deck?.getCurrentSlide?.()?.dataset.pubContentScale);
  fitNotice=Number.isFinite(scale)&&scale<FIT_NOTICE_BELOW?'Slide content reduced to '+Math.round(scale*100)+' %':null;
  renderStatus();
}
function previewPosition(hash){
  const match=/^#\/([1-9][0-9]*)(?:\/([0-9]+))?$/.exec(hash);
  if(!match)return null;
  return {
    index:Math.min(Number(match[1])-1,Number.MAX_SAFE_INTEGER),
    fragment:match[2]===undefined?undefined:Math.min(Number(match[2]),Number.MAX_SAFE_INTEGER)
  };
}
function previewHash(deck){
  const {h,f}=deck.getIndices();
  return '#/'+(h+1)+(f>=0?'/'+f:'');
}
function presentationHash(){
  const deck=frame.contentWindow?.LecturerDeck;
  const hash=deck?.isReady()?previewHash(deck):location.hash;
  const position=previewPosition(hash);
  if(!position)return hash;
  // The generated deck is flat. Reveal reads zero-based horizontal and
  // vertical indices and clamps the horizontal index to the deck length.
  return '#/'+position.index+(position.fragment===undefined?'':'/0/'+position.fragment);
}
function syncSlideHash(deck){
  if(frame.hidden||frame.contentWindow.LecturerDeck!==deck||!deck.isReady())return;
  const hash=previewHash(deck);
  if(location.hash!==hash)history.replaceState(history.state,'',location.pathname+hash);
}
window.addEventListener('hashchange',()=>{
  const deck=frame.contentWindow?.LecturerDeck,position=previewPosition(location.hash);
  if(frame.hidden||!deck?.isReady()||!position)return;
  deck.slide(position.index,0,position.fragment??-1);
  syncSlideHash(deck);
});
// Keep one inert source document. The live DOM has already been changed by Reveal.
let source=null;
function compatible(doc){
  if(!doc.querySelector('slide-deck')||doc.querySelector(
      '.pub-app-component,[data-browser-node],[data-sequence],iframe,base,template'))return false;
  const scripts=['template/layout.js','resources/runtime/reveal.js','resources/runtime/notes.js',
                 'resources/runtime/native-session.js','resources/runtime/content-fit.js','resources/runtime/browser-layout.js','resources/runtime/browser-controller.js','resources/runtime/browser-view.js','resources/runtime/native-runtime.js'];
  return [...doc.scripts].every(s=>s.type==='application/json'||scripts.includes(s.getAttribute('src')));
}
function endsWithRuntime(doc){
  const last=doc.body?.lastElementChild;
  return last?.matches('script[src="resources/runtime/native-runtime.js"]')&&
    (!last.nextSibling||(!last.nextSibling.nextSibling&&last.nextSibling.nodeType===3&&!last.nextSibling.data.trim()));
}
frame.addEventListener('lecturer-before-reveal',()=>{
  const doc=frame.contentDocument;
  source=null;
  if(context.generationId||!doc||!endsWithRuntime(doc)||!compatible(doc))return;
  source=doc.cloneNode(true);
  // A fast session response can arrive while the parser loads the runtime.
  delete source.documentElement.dataset.lecturerSession;
});
async function readSource(url){
  const response=await fetch(url,{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)return null;
  const doc=new DOMParser().parseFromString(await response.text(),'text/html');
  if(!endsWithRuntime(doc)||!compatible(doc))return null;
  // The parser had not yet consumed the final whitespace at snapshot time.
  doc.body.lastElementChild.nextSibling?.remove();
  return doc;
}

// Collect text replacements only after checking every attribute and inline element.
// Existing links, media and interactive nodes must be identical.
function collectText(target,after,changes){
  if(!target.cloneNode(false).isEqualNode(after.cloneNode(false)))return false;
  let current=target.firstChild;
  for(const node of after.childNodes){
    if(node.nodeType===3){
      const anchor=current;
      if(anchor?.nodeType===3){
        if(anchor.data!==node.data)changes.push(()=>{anchor.data=node.data;});
        current=anchor.nextSibling;
      }else{
        changes.push(()=>target.insertBefore(target.ownerDocument.createTextNode(node.data),anchor));
      }
      continue;
    }
    if(current?.nodeType===3){
      const removed=current;
      changes.push(()=>removed.remove());
      current=current.nextSibling;
    }
    if(node.nodeType!==1||current?.nodeType!==1)return false;
    if(!current.isEqualNode(node)&&
       (!node.matches('strong,em,del,s,p')||!collectText(current,node,changes)))return false;
    current=current.nextSibling;
  }
  if(current){
    if(current.nodeType!==3||current.nextSibling)return false;
    changes.push(()=>current.remove());
  }
  return true;
}

function textChanges(previous,next,live){
  const changes=[];
  for(const body of next.querySelectorAll('.pub-node[data-kind="block"][id] > .pub-body')){
    const id=body.parentElement.id;
    const find=doc=>doc.getElementById(id)?.querySelector(':scope > .pub-body');
    const before=find(previous);
    if(!before)return null;
    if(before.isEqualNode(body))continue;
    const target=find(live);
    if(!target?.isEqualNode(before)||!target.closest('section.pub-slide'))return null;
    if(!collectText(target,body,changes))return null;
    before.replaceWith(body.cloneNode(true));
  }
  if(!changes.length)return null;
  // All other content must match, with the sole exception of the delivery ID.
  previous.documentElement.dataset.lecturerContext=next.documentElement.dataset.lecturerContext;
  return previous.isEqualNode(next)?changes:null;
}

async function patchText(url){
  const win=frame.contentWindow,deck=win.LecturerDeck;
  if(!source||!deck?.isReady()||!win.LecturerSession?.rebind||
     new URL(url,location.href).pathname!==win.location.pathname)return false;
  const previous=source;
  const next=await readSource(url);
  if(!next||win.LecturerDeck!==deck||stopped)return false;
  const live=win.document;
  if(previous.documentElement.dataset.lecturerContext!==live.documentElement.dataset.lecturerContext)return false;
  const raw=next.documentElement.dataset.lecturerContext,delivery=JSON.parse(raw);
  if(delivery.graphKey!==context.graphKey||delivery.publicationUuid!==context.publicationUuid)return false;
  const changes=textChanges(previous,next,live);
  if(!changes)return false;
  win.history.replaceState(win.history.state,'',url+win.location.hash);
  live.documentElement.dataset.lecturerContext=raw;
  win.LecturerSession.rebind(delivery);
  for(const change of changes)change();
  source=next;
  deck.layout();
  win.dispatchEvent(new win.CustomEvent('lecturer-preview-updated'));
  return true;
}

frame.addEventListener('load',()=>{
  const win=frame.contentWindow;
  // Later parser output or a different runtime invalidates the early snapshot.
  if(!win.LecturerSession?.rebind||!endsWithRuntime(win.document))source=null;
  const deck=frame.contentWindow?.LecturerDeck;
  if(!deck)return;
  for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden'])deck.on(event,()=>syncSlideHash(deck));
  for(const event of ['ready','slidechanged'])deck.on(event,()=>updateFitNotice(deck));
  frame.contentWindow.addEventListener('lecturer-content-fit',()=>updateFitNotice(deck));
  syncSlideHash(deck);updateFitNotice(deck);
});
async function showFrame(data){
  empty.hidden=true;frame.hidden=false;showStatus('Presentation is out of date',data.freshness==='stale');
  if(signature===data.signature)return;
  signature=data.signature;
  if(source){
    try{if(await patchText(data.url))return;}catch{/* Navigate to the committed revision below. */}
  }
  source=null;
  frame.src=data.url+presentationHash();
}
async function apply(data){
  // Direct publication sequences and History revisions advance independently.
  if(data.mode===mode&&typeof data.revision==='number'&&revision!==null&&data.revision<revision)return;
  mode=data.mode;
  document.title=data.title||'Lecture preview';
  revision=typeof data.revision==='number'?data.revision:revision;
  if(!data.available){source=null;frame.hidden=true;frame.src='about:blank';empty.hidden=false;signature=null;fitNotice=null;showStatus('Presentation unavailable');return;}
  await showFrame(data);
  window.dispatchEvent(new CustomEvent('lecturer-availability',{detail:data}));
}
async function reconcile(){if(stopped)return;
  // One active status request per tab; intervening notifications set the pending flag.
  if(reconciling){pending=true;return;}
  reconciling=true;
  try{const response=await fetch(api,{credentials:'same-origin',cache:'no-store'});if(!response.ok)throw Error('unavailable');await apply(await response.json());}
  catch{showStatus('Reconnecting…');}
  finally{reconciling=false;if(pending){pending=false;reconcile();}}
}
const initial=context.initial;
mode=initial?.mode;
if(initial&&initial.available){revision=initial.revision;document.title=initial.title||'Lecture preview';showFrame(initial);}
else if(initial&&!initial.available){empty.hidden=false;showStatus('Presentation unavailable');revision=initial.revision;}
else{showStatus('Loading…');}
const events=new EventSource('/events/'+context.graphKey+'/'+context.publicationUuid,{withCredentials:true});events.onmessage=reconcile;events.onerror=reconcile;const timer=setInterval(reconcile,5000);reconcile();window.addEventListener('pagehide',()=>{stopped=true;events.close();clearInterval(timer);},{once:true});
</script></body></html>'''

def compact_identity(identity):
    """Canonical unpadded base64url of the graph UUID bytes then the publication UUID bytes."""
    def encode(value):return base64.urlsafe_b64encode(UUID(value).bytes).decode().rstrip('=')
    return encode(identity.graph_uuid)+encode(identity.publication_uuid)

def compact_uuid(value):
    return base64.urlsafe_b64encode(UUID(value).bytes).decode().rstrip('=')

def decode_compact_uuid(token):
    if not re.fullmatch('[A-Za-z0-9_-]{22}',token):raise NativeDataError('PREVIEW_IDENTITY_INVALID')
    return str(UUID(bytes=base64.urlsafe_b64decode(token+'==')))

def decode_compact_identity(token):
    if not re.fullmatch('[A-Za-z0-9_-]{44}',token):raise NativeDataError('PREVIEW_IDENTITY_INVALID')
    def decode(part):return str(UUID(bytes=base64.urlsafe_b64decode(part+'==')))
    graph,publication=decode(token[:22]),decode(token[22:])
    return graph_key(graph),publication

class NativePreviewService:
    def __init__(self,publisher,*,sessions=None,state_root=None,host='127.0.0.1',port=0):
        if host not in ('127.0.0.1','localhost'):raise NativeDataError('PREVIEW_LOOPBACK_REQUIRED')
        self.publisher=publisher;self.sessions=sessions;self.state_root=Path(state_root or publisher.root.parent/'.lecturer-preview').absolute();self.leases=LeaseStore(self.state_root/'leases')
        self.control_token=secrets.token_hex(32)
        self.operations={}
        self.service_failures={}
        self.host=host;self.port=port;self.lock=RLock();self.close_lock=RLock();self.clients={};self.openings={};self.view_leases={};self.runtime_sessions={};self.stop_event=Event();self.server=None;self.thread=None;self.server_id=secrets.token_hex(16)
        # Bounded process-local reuse: validated manifest views and retained
        # generation registrations for Lecture-scoped resource addresses.
        self.manifest_capacity=128;self.manifest_cache={};self._parse_waiters={}
        self.resource_capacity=512;self.resource_sets={};self.direct_resources={};self.runtime_outputs={}
        # Verified file versions: signature of the opened file -> digest proof.
        self.verified_files={};self.verified_capacity=4096
        # Commit wakeups: composition publishes identity+revision after a
        # successful pointer replacement; active publication listeners check
        # the authoritative pointer immediately instead of at their next tick.
        self.commit_wake=Event()
    def notify_commit(self,identity,revision=None):
        self.commit_wake.set()
    def start(self):
        if self.server is not None:return self
        owner=self
        class Handler(BaseHTTPRequestHandler):
            protocol_version='HTTP/1.1'
            def log_message(self,*args):pass
            def do_GET(self):owner._request(self,'GET')
            def do_POST(self):owner._request(self,'POST')
        self.server=ThreadingHTTPServer((self.host,self.port),Handler);self.server.daemon_threads=True;self.port=self.server.server_port
        self.thread=Thread(target=self.server.serve_forever,kwargs={'poll_interval':.1},daemon=True);self.thread.start();self.expirer=Thread(target=self._expire,daemon=True);self.expirer.start();return self
    @property
    def url(self):return 'http://'+self.host+':'+str(self.port)
    def _expire(self):
        while not self.stop_event.wait(1):
            if self.sessions is not None:self.sessions.expire()
    def close(self):
        with self.close_lock:
            self.stop_event.set()
            server=self.server
            if server is not None:
                server.shutdown();server.server_close();self.thread.join(timeout=2);self.server=None
            if self.sessions is not None:self.sessions.close()
            if hasattr(self,'expirer') and self.expirer is not __import__('threading').current_thread():self.expirer.join(timeout=2)
    def _opening(self,target,enabled,profiles,selection,workspace=None):
        # A later live build can only narrow the services this opening granted.
        permitted = tuple(enabled)
        if self.sessions and permitted:
            digest = next((v['sha256'] for v in target.get('inputs',())
                           if v['identity']=='native-runtime-spec'),None)
            runtimes = self.sessions.specs.get(digest)['runtimes'] if digest else ()
            permitted = tuple(Opening(permitted,profiles or {},selection).effective(runtimes))
        return Opening(permitted,{k:v for k,v in (profiles or {}).items() if k in permitted},selection,workspace)

    def open_publication(self,identity,*,enabled_runtimes=(),profiles=None,selection=None,workspace=None):
        self.start()
        grant, _ = self.prepare_opening(identity, enabled_runtimes=enabled_runtimes,
                                        profiles=profiles, selection=selection, workspace=workspace)
        return self.issue_opening(identity, grant)

    def prepare_opening(self, identity, *, enabled_runtimes=(), profiles=None, selection=None, workspace=None):
        """Check the current entrypoint without issuing a new launch ticket."""
        with self.publisher.lock(identity):
            current = self.publisher.published(identity, verify_files=False)
            if current is None or current.manifest['targets']['presentation']['status'] not in ('fresh', 'stale'):
                raise NativeDataError('PRESENTATION_UNAVAILABLE')
            try:
                target = current.manifest['targets']['presentation']
                dependency = next(dep for dep in target['dependencies'] if dep['path'] == target['entrypoint'])
                with os.fdopen(self._open_resource(current, dependency), 'rb') as source:
                    self._verify_resource(source, current, dependency)
            except (OSError, ValueError, StopIteration) as error:
                raise NativeDataError('PRESENTATION_UNAVAILABLE') from error
        return self._opening(target,enabled_runtimes,profiles,selection,workspace), presentation_delivery_id(target)

    def _live_openings(self, identity, grant):
        # Caller holds self.lock. Compare by ticket identity even for identical settings.
        for client, record in self.clients.items():
            for (key, generation, scope), value in record['authorizations'].items():
                if key == identity.key and generation is None and value is grant:
                    yield client, scope

    def opening_received(self, identity, grant):
        with self.lock:
            return any(self._live_openings(identity, grant))

    def opening_active(self, identity, grant, delivery):
        """Observe only this live delivery. Older revisions and pins have separate leases."""
        with self.lock:
            for client, scope in self._live_openings(identity, grant):
                key = client, identity.key, delivery, scope
                failure = self.service_failures.get(key)
                if failure and failure[0] is grant:
                    return False
                session = self.runtime_sessions.get(key)
                # The deck can still be loading, or have no runtime at all.
                return session is None or (session.opening == grant and session.state == 'active'
                                           and session.expires_at > time.time())
            return False

    def issue_opening(self, identity, grant):
        ticket=secrets.token_hex(32)
        with self.lock:self.openings[ticket]={'identity':identity.key,'enabled':grant,'expiresAt':time.time()+60}
        return self.url+'/preview/'+compact_identity(identity)+'/?open='+ticket
    def _authoritative_pointer(self, identity, generation_id=None):
        if generation_id is None:
            return self.publisher.current_pointer(identity)
        return self.publisher.generation_pointer(identity, generation_id)

    def _resolved(self,identity,generation_id=None):
        """Committed generation view with bounded validated-manifest reuse.

        The authoritative pointer is read on every call; the manifest bytes and
        contract validation are reused while the pointer still expects the
        cached manifest digest, revision and file version. Concurrent parses of
        the same manifest version coalesce on one wait event.
        """
        if generation_id is None and self.publisher.build_writer is not None:
            current = self.publisher.direct_current(identity)
            if current is not None:
                return current
        if generation_id is not None:generation_id=native_uuid(generation_id)
        pointer=self._authoritative_pointer(identity,generation_id)
        if pointer is None:return None
        directory = self.publisher.generation_directory(identity, pointer['generationId'])
        try:
            info = (directory / 'manifest.json').lstat()
            if not stat.S_ISREG(info.st_mode) or directory.stat().st_mode & 0o222:
                raise NativeDataError('ARTIFACT_CURRENT_INTEGRITY_ERROR')
        except OSError as error:
            raise NativeDataError('ARTIFACT_CURRENT_INTEGRITY_ERROR') from error
        version = file_version(info)
        cache_key=(identity.key,generation_id)
        with self.lock:
            entry=self.manifest_cache.get(cache_key)
            if (entry is not None and entry['version'] == version
                    and entry['view'].directory == directory and entry['view'].pointer == pointer):
                self.manifest_cache[cache_key]=self.manifest_cache.pop(cache_key)
                return entry['view']
            waiter=self._parse_waiters.get((cache_key,pointer['manifestSha256']))
            if not waiter:self._parse_waiters[(cache_key,pointer['manifestSha256'])]=Event()
        if waiter:
            waiter.wait(10)
            return self._resolved(identity,generation_id)
        try:
            view=self.publisher.generation(identity,generation_id,verify_files=False) if generation_id is not None else self.publisher.current(identity,verify_files=False)
            if view is None:return None
            # Never associate a raced read with the earlier pointer or file version.
            if (view.pointer != pointer or view.directory != directory
                    or info.st_ino <= 0 or info.st_ctime_ns <= 0):
                return view
            if file_version((directory / 'manifest.json').lstat()) != version:
                raise NativeDataError('ARTIFACT_CURRENT_INTEGRITY_ERROR')
            with self.lock:
                self.manifest_cache[cache_key] = {'view': view, 'version': version}
                self.manifest_cache[cache_key]=self.manifest_cache.pop(cache_key)  # most recently used
                while len(self.manifest_cache)>self.manifest_capacity:
                    self.manifest_cache.pop(next(iter(self.manifest_cache)))
            return view
        finally:
            with self.lock:
                event=self._parse_waiters.pop((cache_key,pointer['manifestSha256']),None)
                if event is not None:event.set()

    def _invalidate(self,identity,generation_id):
        with self.lock:
            self.manifest_cache.pop((identity.key,native_uuid(generation_id) if generation_id else None),None)

    @staticmethod
    def _resource_set_digest(record):
        items=sorted((d['path'],d['sha256'],d['bytes']) for d in record['dependencies'] if d['path']!=record['entrypoint'])
        from app.artifacts.publisher import sha
        return sha(json.dumps(items,separators=(',',':')).encode())

    def _register_resource_set(self,client,identity,generation_id,set_digest):
        with self.lock:
            key = (client, compact_uuid(identity.publication_uuid), set_digest)
            self.resource_sets.pop(key, None)
            self.resource_sets[key] = (identity, generation_id)
            while len(self.resource_sets)>self.resource_capacity:
                self.resource_sets.pop(next(iter(self.resource_sets)))

    def _register_direct_resources(self, client, identity, token, resource_set, record):
        publication = compact_uuid(identity.publication_uuid)
        dependencies = {dep['path']: dep for dep in record['dependencies']}
        entrypoint = record['entrypoint']
        with self.lock:
            self.direct_resources[client, publication, resource_set, token] = (identity, dependencies)
            self.direct_resources[client, publication, resource_set, None] = (
                identity, {name: dep for name, dep in dependencies.items() if name != entrypoint}
            )
            while len(self.direct_resources) > self.resource_capacity:
                self.direct_resources.pop(next(iter(self.direct_resources)))

    def _direct_resource(self, handler, registration, name):
        identity, declared = registration
        with self.publisher.lock(identity):
            output = self._resolved(identity)
            if output is None:
                raise FileNotFoundError()
            target = output.manifest['targets']['presentation']
            old = declared.get(name)
            current = next((dep for dep in target.get('dependencies', ()) if dep['path'] == name), None)
            if old is None or current is None or (current['sha256'], current['bytes']) != (old['sha256'], old['bytes']):
                raise FileNotFoundError()
            fd = self._open_resource(output, current)
        return self._send_resource(handler, output, name, current, cacheable=name != target['entrypoint'], fd=fd)

    def open_pinned(self,identity,generation_id,*,enabled_runtimes=(),profiles=None,selection=None,workspace=None):
        self.start()
        with self.publisher.lock(identity):
            generation=self.publisher.generation(identity,native_uuid(generation_id))
            if generation is None or generation.manifest['targets']['presentation']['status'] not in ('fresh','stale'):raise NativeDataError('PRESENTATION_UNAVAILABLE')
            self.leases.acquire(identity,generation_id,kind='pinned',ttl=300,owner='opening')
        ticket=secrets.token_hex(32)
        grant=self._opening(generation.manifest['targets']['presentation'],enabled_runtimes,profiles,selection,workspace)
        with self.lock:
            self.openings[ticket]={'identity':identity.key,'generation':generation_id,
                                   'enabled':grant,
                                   'expiresAt':time.time()+60}
        return self.url+'/pin/'+graph_key(identity.graph_uuid)+'/'+identity.publication_uuid+'/'+generation_id+'/?open='+ticket
    def _identity(self, key, uuid):
        return self.publisher.resolve_identity(key, uuid)

    def _client(self,handler,*,create=False):
        # Browsers share host cookies across ports. Parked servers must keep their own clients.
        name = f'lecturer-preview-{self.port}'
        cookie = SimpleCookie(handler.headers.get('Cookie', ''))
        token = cookie[name].value if name in cookie else ''
        with self.lock:
            if token in self.clients:return token,None
            if not create:raise PermissionError()
            token=secrets.token_hex(32);self.clients[token]={'authorizations':{}};return token,name+'='+token+'; HttpOnly; SameSite=Strict; Path=/'
    def _view(self,identity,client,client_id,generation_id=None):
        with self.publisher.lock(identity):return self._view_locked(identity,client,client_id,generation_id)
    def _view_locked(self,identity,client,client_id,generation_id=None):
        native_uuid(client_id);current=self._resolved(identity,generation_id)
        if current is None:raise FileNotFoundError()
        record=current.manifest['targets']['presentation'];available=record['status'] in ('fresh','stale')
        data={'title':current.manifest['displayTitle'],'available':available,'revision':current.pointer['revision'],'generationId':current.manifest['generationId']}
        direct = isinstance(current, DirectOutput)
        data['mode'] = 'direct' if direct else 'history'
        if not available:return data
        key=(client,client_id,identity.key,current.manifest['generationId'])
        if not direct:
            self._keep_view_lease(key, client, client_id, identity, current, generation_id)
        dependency=next(v for v in record['dependencies'] if v['path']==record['entrypoint'])
        set_digest=self._resource_set_digest(record)
        token = current.manifest['generationId']
        if direct:
            self._register_direct_resources(client, identity, token, set_digest, record)
        else:
            self._register_resource_set(client,identity,token,set_digest)
        path = '/direct/' if direct else '/r/'
        suffix = '/' + record['entrypoint'] + ('?d=' if direct else '?g=') + token
        delivery_id = presentation_delivery_id(record)
        # A pin and the live shell may have the same cookie and delivery.
        # Only the desktop ticket creates a grant. Polls bind that grant to
        # the matching shell, never to another opening of the same version.
        with self.lock:
            grants = self.clients[client]['authorizations']
            # The existing pin query parameter scopes requests to a shell. Only
            # generation_id fixes a revision. Workspace previews still follow edits.
            pin = client_id if generation_id or (identity.key, None, client_id) in grants else None
            if pin and self.sessions:
                suffix += '&pin=' + pin
            grant = grants.get((identity.key, generation_id, pin))
            if grant is not None:
                grants[identity.key,delivery_id,pin] = grant
                grants[identity.key,token,pin] = grant
        if not direct and delivery_id != token:
            with self.lock:
                self.runtime_outputs[client, identity.key, delivery_id, pin] = token
                while len(self.runtime_outputs) > self.resource_capacity:
                    self.runtime_outputs.pop(next(iter(self.runtime_outputs)))
        data.update(freshness=record['status'], builtGeneration=record['builtGeneration'],
                    signature=path+record['builtGeneration']+':'+dependency['sha256'],
                    url=path+compact_uuid(identity.publication_uuid)+'/'+set_digest+suffix)
        return data

    def _keep_view_lease(self, key, client, client_id, identity, current, generation_id):
        with self.lock:
            lease=self.view_leases.get(key);ttl=86400 if generation_id else 300
            if lease is not None:
                try:lease=self.leases.renew(lease.id,lease.token,ttl=ttl)
                except NativeDataError:lease=None
            if lease is None:lease=self.leases.acquire(identity,current.manifest['generationId'],kind='pinned' if generation_id else 'preview',ttl=ttl,owner=hashlib.sha256((client+client_id).encode()).hexdigest())
            self.view_leases[key]=lease
    def control_services(self,identity,body):
        from . import session_projects
        if not self.sessions:raise ValueError('No service controller')
        if body.get('operation'):
            operation=self.operations.get(body['operation'])
            if not operation or operation['identity']!=identity.key:
                raise ValueError('Unknown operation')
            return operation['result']
        sessions={s.id:s for s in list(self.sessions.sessions.values())
                  if s.identity==identity and s.state=='active' and s.expires_at>time.time() and s.enabled}
        if 'action' not in body:
            with self.lock:
                errors = [message for key,(_,message) in self.service_failures.items() if key[1]==identity.key]
            errors.extend(self.sessions.pending_cleanup(identity))
            return {'failure': ' · '.join(dict.fromkeys(errors)) or None, 'sessions':{key:{'delivery':s.generation_id,'services':self.sessions.status(s), **session_projects.step_status(s)}
                                for key,s in sessions.items()}}
        s=sessions.get(body.get('session'))
        if not s or s.generation_id!=body.get('delivery'):
            raise ValueError('Refresh the active services')
        token=secrets.token_hex(16)
        operation=dict(identity=identity.key,result={'operation':token},expires=time.time()+180)
        self.operations={k:v for k,v in self.operations.items() if v['expires']>time.time()}
        self.operations[token]=operation
        def run():
            try:
                if body['action'] in ('review-step','apply-step'):
                    operation['result']=session_projects.control(self.sessions,s,body)
                    return
                result=self.sessions.operate(s.id,body['key'],body['action'],confirmed=body.get('confirmed') is True)
                operation['result']=result if 'confirm' in result else {'done':True}
            except (ValueError,OSError,KeyError) as error:
                operation['result']={'error':str(error)[:500]}
        Thread(target=run,daemon=True).start()
        return {'operation':token}

    def _runtime(self,identity,generation_id,client,*,renew=False,pin=None):
        with self.publisher.lock(identity):
            return self._runtime_locked(identity,generation_id,client,renew=renew,pin=pin)
    def _runtime_locked(self,identity,generation_id,client,*,renew=False,pin=None):
        if self.sessions is None:raise NativeDataError('RUNTIME_SERVICE_UNAVAILABLE')
        key=(client,identity.key,generation_id,pin)
        with self.lock:
            session=self.runtime_sessions.get(key)
            grants = self.clients[client]['authorizations']
            grant = grants.get((identity.key, generation_id, pin))
            live = pin is None or (identity.key, None, pin) in grants
            failure=self.service_failures.get(key)
            # Each redeemed ticket creates a distinct Opening, even if its
            # settings compare equal. Only a fresh opening retries a failure.
            if failure and failure[0] is grant:
                raise NativeDataError('RUNTIME_START_FAILED')
            enabled=grant or Opening((),{})
            if renew and (not session or session.state!='active' or session.expires_at<=time.time()
                          or session.opening != enabled):
                raise NativeDataError('RUNTIME_SESSION_UNAVAILABLE')
            if session and session.state=='active' and session.opening != enabled:
                self.sessions.stop(session.id)
            if session is None or session.state!='active' or session.expires_at<=time.time():
                bound = self.runtime_outputs.get(key)
                generation = self.publisher.generation(identity, bound or generation_id)
                if generation is None:
                    current = self.publisher.published(identity, verify_files=False)
                    if isinstance(current, DirectOutput) and presentation_delivery_id(current.manifest['targets']['presentation']) == generation_id:
                        generation = current
                if generation is None:
                    raise FileNotFoundError()
                try:
                    session=self.sessions.open(generation,enabled=enabled,delivery_id=generation_id)
                    try:
                        self.sessions.run_auto_tools(session.id,identity=identity,generation_id=generation_id,token=session.token)
                    except BaseException:
                        self.sessions.stop(session.id)
                        raise
                except (OSError,ValueError) as error:
                    description='Live preview' if live else 'Pin '+pin[:8]
                    self.service_failures[key]=(grant,description+' · '+str(error)[:350])
                    raise
                self.service_failures.pop(key,None)
                session.live_delivery=live
                session.opening=enabled
                self.runtime_sessions[key]=session
            parameters={'identity':identity,'generation_id':generation_id,'token':session.token}
            if renew:self.sessions.renew(session.id,**parameters)
            return self.sessions.config(session.id,**parameters)
    def _send(self,handler,status,data,content_type='application/json',cookie=None,headers=None):
        if not isinstance(data,bytes):data=json.dumps(data,separators=(',',':')).encode()
        self._headers(handler,status,len(data),content_type,cookie,headers)
        handler.wfile.write(data)

    @staticmethod
    def _headers(handler,status,length,content_type,cookie,headers,cache_control='no-store'):
        handler.send_response(status);handler.send_header('Content-Type',content_type);handler.send_header('Content-Length',str(length));handler.send_header('Cache-Control',cache_control);handler.send_header('X-Content-Type-Options','nosniff')
        if cookie:handler.send_header('Set-Cookie',cookie)
        for key,value in (headers or {}).items():
            if key=='Cache-Control':continue
            handler.send_header(key,value)
        handler.end_headers()

    def _open_resource(self, generation, dependency):
        path = self.publisher.dependency_path(generation.directory, dependency)
        return os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)

    def _verify_resource(self, source, generation, dependency):
        info = os.fstat(source.fileno())
        expected = dependency['sha256'], dependency['bytes']
        if (not stat.S_ISREG(info.st_mode) or info.st_size != expected[1]
                or (dependency['storage'] == 'immutable-cache-link' and info.st_mode & 0o222)):
            raise NativeDataError('ARTIFACT_DEPENDENCY_CHANGED')
        version = file_version(info)
        key = generation.directory, dependency['path']
        reusable = info.st_ino > 0 and info.st_ctime_ns > 0
        with self.lock:
            proof = self.verified_files.get(key) if reusable else None
        if proof == (version, expected):
            return None
        body = source.read() if info.st_size <= 8 * 1024 * 1024 else None
        digest = (hashlib.sha256(body).hexdigest(), len(body)) if body is not None else stream_digest(source)
        if digest != expected or version != file_version(os.fstat(source.fileno())):
            raise NativeDataError('ARTIFACT_DEPENDENCY_CHANGED')
        if reusable:
            with self.lock:
                self.verified_files[key] = (version, expected)
                if len(self.verified_files) > self.verified_capacity:
                    self.verified_files.pop(next(iter(self.verified_files)))
        return body

    def _send_resource(self, handler, generation, name, dependency, *, cacheable=False, fd=None):
        if fd is None:
            fd = self._open_resource(generation, dependency)
        with os.fdopen(fd, 'rb') as source:
            body = self._verify_resource(source, generation, dependency)
            sha, size = dependency['sha256'], dependency['bytes']
            cookie = None
            if name == generation.manifest['targets']['presentation'].get('entrypoint'):
                _, cookie = self._client(handler, create=True)
            content_type = mimetypes.guess_type(name)[0] or 'application/octet-stream'
            headers = {'ETag': '"' + sha + '"', 'Accept-Ranges': 'bytes'}
            # Reusable resource addresses carry a finite private cache lifetime;
            # shells, availability, HTML revision selection and session routes
            # keep their fresh no-store lookup.
            cache_control = 'private, max-age=86400' if cacheable else 'no-store'
            if body is not None and not handler.headers.get('Range'):
                self._headers(handler, 200, len(body), content_type, cookie, headers, cache_control)
                handler.wfile.write(body)
                return
            status = 200
            start, end = 0, size - 1
            requested_range = handler.headers.get('Range')
            if requested_range:
                match = re.fullmatch(r'bytes=(\d*)-(\d*)', requested_range)
                if not match or not any(match.groups()):
                    return self._send(handler,416,b'',headers={'Content-Range':f'bytes */{size}'})
                first, last = match.groups()
                start = int(first) if first else max(0, size - int(last))
                if first and last:
                    end = min(end, int(last))
                if start > end or start >= size:
                    return self._send(handler,416,b'',headers={'Content-Range':f'bytes */{size}'})
                headers['Content-Range'] = f'bytes {start}-{end}/{size}'
                status = 206
            source.seek(start)
            remaining = end - start + 1
            self._headers(handler,status,remaining,content_type,cookie,headers,cache_control)
            while remaining and (block := source.read(min(1024 * 1024, remaining))):
                handler.wfile.write(block)
                remaining -= len(block)
    def _request(self,handler,method):
        try:
            if handler.headers.get('Host') not in (self.host+':'+str(self.port),'localhost:'+str(self.port)):raise PermissionError()
            if handler.headers.get('Origin') not in (None,self.url):raise PermissionError()
            parsed=urlsplit(handler.path);path=unquote(parsed.path,errors='strict');query=parse_qs(parsed.query)
            if any(v in ('.','..') for v in path.split('/')) or '%' in path or '\\' in path or any(ord(c)<32 for c in path):raise NativeDataError('PREVIEW_PATH_INVALID')
            if path in ('/control/open','/control/stop','/control/services') and method=='POST':
                if not hmac.compare_digest(handler.headers.get('Authorization',''),'Bearer '+self.control_token):raise PermissionError()
                length=int(handler.headers.get('Content-Length','0'))
                if not 0<length<=262144:raise ValueError('CONTROL_BODY_INVALID')
                body=json.loads(handler.rfile.read(length))
                if path=='/control/stop':
                    self._send(handler,200,{'ok':True});Thread(target=self.close,daemon=True).start();return
                identity=PublicationIdentity(body['graphUuid'],body['publicationUuid'])
                if path=='/control/services':
                    return self._send(handler,200,self.control_services(identity,body))
                options=dict(enabled_runtimes=body.get('enabledRuntimes',()),profiles=body.get('profiles'),selection=body.get('selection'),workspace=body.get('workspace'))
                url=self.open_pinned(identity,native_uuid(body['generationId']),**options) if body.get('generationId') else self.open_publication(identity,**options)
                return self._send(handler,200,{'url':url})
            if path == '/preview-window' and method == 'GET':
                # A blank, same-origin Chromium app page with no opening credentials.
                return self._send(handler, 200, b'<!doctype html><title>Preview</title>', 'text/html')
            if path=='/health'  and method=='GET':return self._send(handler,200,{'ok':True,'serverId':self.server_id,'root':str(self.publisher.root)})
            match=re.fullmatch(r'/preview/([A-Za-z0-9_-]{44})/',path)
            if match and method=='GET':
                key,uuid=decode_compact_identity(match.group(1));mode='preview';generation_id=None
                identity=self._identity(key,uuid)
                client,cookie=self._client(handler,create=True);ticket=query.get('open',[''])[0]
                client_id=str(uuid4())
                with self.lock:
                    opening=self.openings.pop(ticket,None)
                    if (opening and opening['identity']==identity.key and opening['expiresAt']>time.time()
                            and opening.get('generation')==generation_id):
                        pin = client_id if generation_id or opening['enabled'].workspace is not None else None
                        self.clients[client]['authorizations'][identity.key,generation_id,pin]=opening['enabled']
                try:initial=self._view(identity,client,client_id,generation_id)
                except (FileNotFoundError,NativeDataError):initial=None
                data={'graphKey':key,'publicationUuid':uuid,'generationId':generation_id,'clientId':client_id,'initial':initial}
                return self._send(handler,200,SHELL.replace('CONTEXT',json.dumps(data)).encode(),'text/html; charset=utf-8',cookie)
            match=re.fullmatch(r'/(p|pin)/([a-f0-9]{64})/([a-f0-9-]{36})(?:/([a-f0-9-]{36}))?/',path)
            if match and method=='GET':
                mode,key,uuid,generation_id=match.groups();identity=self._identity(key,uuid)
                if (mode=='pin')!=(generation_id is not None):raise FileNotFoundError()
                client,cookie=self._client(handler,create=True);ticket=query.get('open',[''])[0]
                client_id=str(uuid4())
                with self.lock:
                    opening=self.openings.pop(ticket,None)
                    if (opening and opening['identity']==identity.key and opening['expiresAt']>time.time()
                            and opening.get('generation')==generation_id):
                        pin = client_id if generation_id or opening['enabled'].workspace is not None else None
                        self.clients[client]['authorizations'][identity.key,generation_id,pin]=opening['enabled']
                try:initial=self._view(identity,client,client_id,generation_id)
                except (FileNotFoundError,NativeDataError):initial=None
                data={'graphKey':key,'publicationUuid':uuid,'generationId':generation_id,'clientId':client_id,'initial':initial}
                return self._send(handler,200,SHELL.replace('CONTEXT',json.dumps(data)).encode(),'text/html; charset=utf-8',cookie)
            match=re.fullmatch(r'/api/publication/([a-f0-9]{64})/([a-f0-9-]{36})',path)
            if match and method=='GET':
                identity=self._identity(*match.groups());client,cookie=self._client(handler,create=True);data=self._view(identity,client,query.get('client',[''])[0],query.get('generation',[None])[0]);return self._send(handler,200,data,cookie=cookie)
            match=re.fullmatch(r'/api/session/([a-f0-9]{64})/([a-f0-9-]{36})/([a-f0-9-]{36})(/renew)?',path)
            if match and method==('POST' if match[4] else 'GET'):
                key,uuid,generation_id,renew=match.groups()
                identity=self._identity(key,uuid)
                client,_=self._client(handler)
                pin=query.get('pin',[None])[0]
                # Previously generated decks predate the explicit pin parameter.
                # A same-origin resource referrer can identify their shell.
                # This never grants access without the browser's own ticket.
                referrer=handler.headers.get('Referer','')
                if pin is None and referrer.startswith(self.url+'/r/'):
                    pin=parse_qs(urlsplit(referrer).query).get('pin',[None])[0]
                if pin is not None:
                    pin=native_uuid(pin)
                return self._send(handler,200,self._runtime(identity,native_uuid(generation_id),client,renew=bool(renew),pin=pin))
            match=re.fullmatch(r'/events/([a-f0-9]{64})/([a-f0-9-]{36})',path)
            if match and method=='GET':
                identity=self._identity(*match.groups());self._client(handler);handler.send_response(200);handler.send_header('Content-Type','text/event-stream');handler.send_header('Cache-Control','no-store');handler.send_header('Connection','close');handler.end_headers();last=None;deadline=time.monotonic()+20
                while not self.stop_event.is_set() and time.monotonic()<deadline:
                    # Cheap shared check per active Lecture: the authoritative
                    # pointer is read every tick, manifest bytes come from the
                    # bounded cache; a commit wakeup skips the remaining wait.
                    current=self._resolved(identity)
                    signature=None if current is None else (current.pointer['revision'],current.pointer['manifestSha256'])
                    if signature!=last:handler.wfile.write(b'data: '+json.dumps({'type':'snapshot' if last is None else 'committed','revision':signature[0] if signature else None}).encode()+b'\n\n');last=signature
                    else:handler.wfile.write(b': heartbeat\n\n')
                    handler.wfile.flush();self.commit_wake.wait(.5);self.commit_wake.clear()
                return
            match = re.fullmatch(r'/direct/([A-Za-z0-9_-]{22})/([a-f0-9]{64})/(.+)', path)
            if match and method == 'GET':
                publication, resource_set, name = match.groups()
                token = query.get('d', [None])[0]
                client, _ = self._client(handler)
                with self.lock:
                    registration = self.direct_resources.get((client, publication, resource_set, native_uuid(token) if token is not None else None))
                if registration is None:
                    raise FileNotFoundError()
                relative(name)
                return self._direct_resource(handler, registration, name)
            match=re.fullmatch(r'/r/([A-Za-z0-9_-]{22})/([a-f0-9]{64})/(.+)',path)
            if match and method=='GET':
                publication_compact,set_digest,name=match.groups()
                client,_=self._client(handler)  # retained registrations are per browser session
                with self.lock:registration=self.resource_sets.get((client, publication_compact, set_digest))
                if registration is None:raise FileNotFoundError()
                identity,registered_generation=registration
                requested_generation=query.get('g',[None])[0]
                if requested_generation is not None:
                    native_uuid(requested_generation)
                    view=self._resolved(identity,requested_generation)
                    if view is None:raise FileNotFoundError()
                    record=view.manifest['targets']['presentation']
                    if record['status'] not in ('fresh','stale'):raise FileNotFoundError()
                    if self._resource_set_digest(record)!=set_digest:raise FileNotFoundError()
                    self._register_resource_set(client,identity,view.manifest['generationId'],set_digest)
                    generation=view
                else:
                    view=self._resolved(identity,registered_generation)
                    if view is None or view.manifest['generationId']!=registered_generation:raise FileNotFoundError()
                    record=view.manifest['targets']['presentation']
                    generation=view
                relative(name);declared={d['path']:d for d in record.get('dependencies',())};dependency=declared.get(name)
                if dependency is None:raise FileNotFoundError()
                try:
                    return self._send_resource(handler, generation, name, dependency, cacheable=name != record['entrypoint'])
                except NativeDataError:
                    self._invalidate(identity,generation.manifest['generationId']);raise
            match=re.fullmatch(r'/g/([a-f0-9]{64})/([a-f0-9-]{36})/([a-f0-9-]{36})/(.+)',path)
            if match and method=='GET':
                key,uuid,generation_id,name=match.groups();identity=self._identity(key,uuid);generation=self._resolved(identity,native_uuid(generation_id))
                if generation is None or generation.manifest['generationId']!=native_uuid(generation_id):raise FileNotFoundError()
                relative(name);declared={d['path']:d for record in generation.manifest['targets'].values() for d in record.get('dependencies',())};dependency=declared.get(name)
                if dependency is None:raise FileNotFoundError()
                try:
                    return self._send_resource(handler,generation,name,dependency)
                except NativeDataError:
                    self._invalidate(identity,generation.manifest['generationId']);raise
            raise FileNotFoundError()
        except (BrokenPipeError,ConnectionResetError):return
        except PermissionError:return self._send(handler,403,{'error':'PREVIEW_AUTH_REQUIRED'})
        except FileNotFoundError:return self._send(handler,404,{'error':'PREVIEW_NOT_FOUND'})
        except (NativeDataError,ValueError,KeyError,TypeError,OSError) as error:return self._send(handler,409,{'error':getattr(error,'code','PREVIEW_INTEGRITY_ERROR')})
