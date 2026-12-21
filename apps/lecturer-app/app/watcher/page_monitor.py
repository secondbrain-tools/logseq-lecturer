"""Content-addressed native dependency polling, including same-address assets."""
from app.application.settings import watcher_ms
from threading import Event,Thread
from app.logseq.selection import NativeSelection
from app.logseq.native import fingerprint
from app.logseq.native_identity import is_property_ident
from collections.abc import Mapping
from dataclasses import dataclass

# ignore-irrelevant-watch-changes: when Logseq recorded a row says nothing about its
# content, and no export reads these fields. Every other field still counts.
VOLATILE_FIELDS=frozenset({'updated-at','created-at'})

def _volatile(field):
    return str(field).rsplit('/',1)[-1].lstrip(':') in VOLATILE_FIELDS

def stable(value):
    """The value without volatile fields, at every depth."""
    if isinstance(value,Mapping):
        return {key:stable(item) for key,item in value.items() if not _volatile(key)}
    if isinstance(value,(list,tuple)):
        return [stable(item) for item in value]
    return value

@dataclass(frozen=True)
class DependencyState:
    """One Lecture's dependency digest, with one hash per row to count what changed."""
    digest:str
    rows:dict
    assets:dict

class DependencyProbe:
    """Conservative raw dependency digest. Never plan, compile or render a target."""
    def __init__(self,processor):self.processor=processor
    def capture(self,identity,*,cancel=None):
        return self.capture_rows(identity,cancel=cancel).digest
    def capture_rows(self,identity,*,cancel=None):
        repo=self.processor.repository
        with repo.read_pass(repo.gateway.session,cancel=cancel):return self._capture(identity,cancel=cancel)
    def _capture(self,identity,*,cancel=None):
        from app.logseq.native import entity_id,NativeDataError
        from app.logseq.assets import NativeAssetReader
        from collections.abc import Mapping
        from time import monotonic
        repo=self.processor.repository;session=repo.gateway.session;deadline=monotonic()+90
        if identity.graph_uuid!=session.graph_uuid:raise NativeDataError('SNAPSHOT_GRAPH_MISMATCH')
        def budget():
            if monotonic()>deadline:raise NativeDataError('SNAPSHOT_TIMEOUT')
            repo.gateway.assert_current(session,cancel=cancel,validate_host=False)
        schema=repo.schema(session=session,cancel=cancel);budget()
        roots=repo.pull_uuids([identity.publication_uuid],session=session,cancel=cancel)
        root=roots.get(identity.publication_uuid)
        if root is None:
            repo.gateway.assert_current(session,cancel=cancel)
            return DependencyState(fingerprint({'schema':stable(schema.entities),'missing':identity.key}),{},{})
        rows={root['id']:root};owned={root['id']};pending=[root['id']];queried=set();source_parents=set();missing=set()
        def children(parents):
            found=[]
            for start in range(0,len(parents),100):
                budget();values=' '.join(map(str,parents[start:start+100]))
                found.extend(repo._rows('[:find (pull ?e [*]) :where [?e :block/parent ?parent] [(contains? #{'+values+'} ?parent)]]',session,cancel))
            return found
        # Raw descendants include invalid/hidden nodes, so fixing them is visible.
        while pending:
            budget();parents=[v for v in pending if v not in queried];queried.update(parents)
            found=children(parents);pending=[]
            for row in found:
                if row['id'] not in rows:pending.append(row['id'])
                rows[row['id']]=row;owned.add(row['id'])
            if len(rows)>10000:raise NativeDataError('SNAPSHOT_NODE_LIMIT')
        support={**schema.entities,**rows};expanded=set();rich=set(owned)
        for _ in range(128):
            budget();wanted=set()
            for key,row in tuple(support.items()):
                state=(key,key in rich)
                if key in schema.entities or state in expanded:continue
                expanded.add(state)
                parent=entity_id(row.get('parent'))
                if type(parent) is int:wanted.add(parent)
                if key in rich:
                    wanted.update(entity_id(v) for v in row.get('refs',()) if type(entity_id(v)) is int)
                for field,value in row.items():
                    if not is_property_ident(field):continue
                    for ref in value if isinstance(value,(tuple,list)) else (value,):
                        if isinstance(ref,Mapping) and type(ref.get('id')) is int:
                            wanted.add(ref['id']);rich.add(ref['id'])
                if 'source' in repo.kinds(row,schema) and key not in source_parents:source_parents.add(key)
            parents=sorted(source_parents-queried);queried.update(parents)
            for row in children(parents):
                support[row['id']]=row;rich.add(row['id']);owned.add(row['id'])
            wanted-=set(support)|missing
            found=repo.pull_ids(sorted(wanted),session=session,cancel=cancel);missing.update(wanted-set(found));support.update(found)
            if len(support)>10000:raise NativeDataError('SNAPSHOT_NODE_LIMIT')
            if not found and not parents and all((key,key in rich) in expanded for key in support if key not in schema.entities):break
        else:raise NativeDataError('REFERENCE_ANCESTRY_DEPTH')
        reader=NativeAssetReader();assets={};errors={}
        for key in sorted(owned):
            budget();row=support[key]
            try:
                for asset in reader(session,support,{row['uuid']:()}):assets[asset.identity]=asset.sha256
            except NativeDataError as error:errors[row['uuid']]=error.code
        repo.gateway.assert_current(session,cancel=cancel)
        entities=stable(support)
        rows={str(row.get('uuid',key)) if isinstance(row,Mapping) else str(key):fingerprint(row) for key,row in entities.items()}
        return DependencyState(fingerprint({'identity':identity.key,'entities':entities,'assets':assets,'errors':errors,'missing':sorted(missing)}),rows,assets)

class PageMonitor:
    def __init__(self,ui_calls,config=None):
        self.ui_calls=ui_calls;self.config=config or {};self.change_callback=None;self.error_callback=None;self.is_running=False;self.stop=Event();self.monitor_thread=None;self.tracked_pages={};self.keys=[]
        self.changes={}
    def start_monitoring(self,keys):
        self.stop_monitoring();self.keys=list(keys);self.tracked_pages={};self.stop=Event();self.is_running=True;self.monitor_thread=Thread(target=self._run,args=(self.stop,),daemon=True);self.monitor_thread.start()
    def stop_monitoring(self):
        self.stop.set();self.is_running=False
        if self.monitor_thread:self.monitor_thread.join(timeout=2)
    def update_monitored_pages(self,keys):self.start_monitoring(keys)
    def check_for_changes(self,stop=None):
        stop=stop or self.stop
        if stop.is_set():return []
        keys=list(self.ui_calls.selected_keys());changed=list(dict.fromkeys([*self.keys,*keys])) if keys!=self.keys else []
        self.keys=keys
        self.tracked_pages={key:value for key,value in self.tracked_pages.items() if key in keys}
        # Per changed key: (rows added, removed or changed; whether its files changed).
        self.changes={}
        probe=DependencyProbe(self.ui_calls.processor())
        for key in keys:
            if stop.is_set():
                break
            state=probe.capture_rows(NativeSelection.identity(key),cancel=stop)
            if stop.is_set():
                break
            old=self.tracked_pages.get(key)
            self.tracked_pages[key]=state
            # The first check of a key only records its comparison value.
            if old is None or old.digest==state.digest:
                continue
            rows=sum(1 for row in old.rows.keys()|state.rows.keys() if old.rows.get(row)!=state.rows.get(row))
            self.changes[key]=(rows,old.assets!=state.assets)
            if key not in changed:
                changed.append(key)
        return changed
    def _run(self,stop):
        interval=max(.1,watcher_ms(self.config, 'poll-interval-ms')/1000)
        try:
            while not stop.is_set():
                try:
                    changed=self.check_for_changes(stop)
                    if not stop.is_set() and changed and self.change_callback:self.change_callback(changed)
                except Exception as error:
                    if not stop.is_set() and self.error_callback:self.error_callback(error)
                stop.wait(interval)
        finally:
            if self.stop is stop:self.is_running=False
