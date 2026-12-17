"""Native selection keys are graph/publication UUID pairs; labels are display only."""
from dataclasses import dataclass,replace
from types import SimpleNamespace
from .native import PublicationIdentity,NativeDataError
from .decoding import NativeDecoder

@dataclass(frozen=True)
class SelectionOption:
    identity:PublicationIdentity
    label:str
    title:str
    breadcrumb:tuple[str,...]
    object_kind:str
    outputs:tuple[str,...]
    page_ancestry:tuple[tuple[str, str], ...]|None=None
    hierarchy_error:str|None=None

class NativeSelection:
    def __init__(self,repository):self.repository=repository;self.options={};self.groups={};self.diagnostics=();self.session=None;self.schema=None;self.members={}
    @staticmethod
    def identity(key):
        try:graph,uuid=key.split('/');return PublicationIdentity(graph,uuid)
        except (ValueError,AttributeError):raise NativeDataError('SELECTION_RESELECT_REQUIRED') from None
    def refresh(self, *, include_page_ancestry=False):
        with self.repository.read_pass(self.repository.gateway.session):
            return self._refresh(include_page_ancestry=include_page_ancestry)
    def _refresh(self, *, include_page_ancestry=False):
        repo=self.repository;session=repo.gateway.session;schema=repo.schema(session=session)
        decoder=NativeDecoder(SimpleNamespace(schema=schema,entities=schema.entities))
        def options(summaries,publication):
            result={}
            for summary in summaries:
                outputs=decoder.field(summary.raw,'outputs') if publication else {'state':'value','value':[]}
                enabled=tuple(outputs['value']) if outputs['state']=='value' else ('presentation','document')
                result[summary.identity.key]=SelectionOption(summary.identity,summary.title or '(untitled)',summary.title,summary.breadcrumb,summary.object_kind,enabled,summary.page_ancestry,summary.hierarchy_error)
            counts={}
            for option in result.values():counts[option.label]=counts.get(option.label,0)+1
            for key,option in list(result.items()):
                if counts[option.label]>1:
                    context=' / '.join(option.breadcrumb) or option.object_kind
                    result[key]=replace(option,label=option.label+' · '+context+' · '+option.identity.publication_uuid)
            if len({v.label for v in result.values()})!=len(result):
                result={k:replace(v,label=v.label+' · '+v.identity.key) for k,v in result.items()}
            return result
        ancestors={}
        publications=options(repo.discover(session=session,bindings=schema,ancestors=ancestors,include_page_ancestry=include_page_ancestry),True)
        groups=options(repo.discover('publication-group',session=session,bindings=schema,ancestors=ancestors),False)
        repo.gateway.assert_current(session)
        self.options,self.groups,self.schema,self.members,self.session=publications,groups,schema,{},session
        return self
    def publications(self,target=None,group_keys=None,*,validate=True):
        if validate:self.repository.gateway.assert_current(self.session)
        diagnostics=[]
        if group_keys:
            ordered=[];seen=set()
            for key in group_keys:
                identity=self.identity(key)
                if identity.graph_uuid!=self.session.graph_uuid or key not in self.groups:raise NativeDataError('SELECTION_GRAPH_OR_GROUP_MISMATCH',identity.publication_uuid)
                members=self.members.get(key)
                if members is None:
                    members=self.repository.group_members(identity.publication_uuid,session=self.session,bindings=self.schema)
                    self.members[key]=members
                diagnostics.extend(members.diagnostics)
                for summary in members.publications:
                    if summary.identity.key not in seen:ordered.append(summary.identity.key);seen.add(summary.identity.key)
            keys=ordered
        else:keys=list(self.options)
        self.diagnostics=tuple(diagnostics)
        return [key for key in keys if target not in ('presentation','document') or target in self.options[key].outputs]
    def option(self,key,*,group=False):
        identity=self.identity(key)
        if self.session is None or identity.graph_uuid!=self.session.graph_uuid:raise NativeDataError('SELECTION_GRAPH_MISMATCH',identity.publication_uuid)
        value=(self.groups if group else self.options).get(key)
        if value is None:raise NativeDataError('SELECTION_PUBLICATION_MISSING',identity.publication_uuid)
        return value
