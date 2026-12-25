"""Actual Snapshot → Canonical Model → Basic Target Plan preflight boundary."""
from dataclasses import dataclass
from app.contracts import load_contracts,ContractError,immutable
from app.logseq.native import NativeDataError
from .models import Target,FieldValue,InvalidField,Presence
from .native_adapter import NativeAdapter
from .structure import build_publication
from .planner import TargetPlanner,PlanErrors
from .diagnostics import Diagnostic,DiagnosticReport
from .source_location import SourceLocator
from app.logseq.native_identity import local_name

@dataclass(frozen=True)
class ModelBoundary:
    publication:object
    plans:object
    report:DiagnosticReport

def condition_matches(condition,values):
    if condition.get('always'):return True
    if 'all' in condition:return all(condition_matches(c,values) for c in condition['all'])
    if 'any' in condition:return any(condition_matches(c,values) for c in condition['any'])
    present=condition['property'] in values and values[condition['property']] is not None
    if 'exists' in condition:return present==condition['exists']
    if not present:return False
    value=values[condition['property']]
    def equal(a,b):return a==b and (type(a) is type(b) or type(a) in (int,float) and type(b) in (int,float))
    if 'oneOf' in condition:return any(equal(value,v) for v in condition['oneOf'])
    if 'notOneOf' in condition:return not any(equal(value,v) for v in condition['notOneOf'])
    return equal(value,condition.get('equals'))

def source_locator(snapshot):
    """Composition of the pure locator with Publishing's canonical kind resolution."""
    adapter=NativeAdapter(snapshot)
    return SourceLocator(snapshot,lambda row:adapter.kind(row)[0])

def locate_all(snapshot,diagnostics):
    """Attach Source locations; a location never blocks reporting."""
    diagnostics=tuple(diagnostics)
    if snapshot is None or not any(d.node_uuid and d.location is None for d in diagnostics):return diagnostics
    try:locator=source_locator(snapshot)
    except Exception:return diagnostics
    return tuple(locator.attach(d) for d in diagnostics)

FIELD_KEY_CODES=frozenset({'RETIRED_INPUT','RETIRED_CHOICE','RETIRED_VALUE','DERIVED_INPUT_IGNORED'})

def native_diagnostic(snapshot,item,target,fields):
    """Translate a normalization notice; name the field it concerns.

    UNKNOWN_PUBLISHER_FIELD carries the native attribute ident, retired inputs
    carry a contract field key, RETIRED_TYPE carries a type key.
    """
    identity=snapshot.identity;message=item.message if isinstance(item.message,str) else ''
    field=message if item.code in FIELD_KEY_CODES and message in fields else None;params={}
    if item.code=='UNKNOWN_PUBLISHER_FIELD' and message:
        params={'field':native_property_title(snapshot,message),'attribute':message}
    elif item.code=='RETIRED_TYPE' and message:params={'type':message}
    elif message and field is None:params={'detail':message}
    return Diagnostic(item.code,identity.graph_uuid,identity.publication_uuid,item.source_uuid,field,target,item.severity,item.message,params=params)

def native_property_title(snapshot,ident):
    """Display title of a native property by ident, else the ident's local name."""
    wanted={ident,ident.lstrip(':'),':'+ident.lstrip(':')}
    for row in snapshot.entities.values():
        if hasattr(row,'get') and (row.get('ident') in wanted or row.get('db/ident') in wanted):
            title=row.get('title') or row.get('name')
            if title:return str(title)
    local=ident.rsplit('/',1)[-1]
    return local_name(local) or ident

def validate_model(snapshot,targets=('presentation','document'),*,settings_for=None,strict=True,metadata_only=False,structure=None):
    identity=snapshot.identity;diagnostics=[];resolutions=[];plans={};publication=None
    def diagnostic(error,target=None,field=None):
        code=getattr(error,'code',str(error));field=field or getattr(error,'field',None)
        if ':' in code:
            candidate,remaining=code.split(':',1)
            if candidate in fields:field=candidate;code=remaining.strip()
        diagnostics.append(Diagnostic(code,identity.graph_uuid,identity.publication_uuid,getattr(error,'source_uuid',None),field,target))
    fields={}
    try:
        fields={f['key']:f for f in load_contracts()['authoring-contract.json']['fields']}
        if structure is None:
            structure = build_publication(snapshot, NativeAdapter(snapshot).normalize())
        publication = structure.publication
    except (NativeDataError,ContractError) as error:diagnostic(error);structure=None
    if structure:
        for target in dict.fromkeys(Target(t).value for t in targets):
            try:plan=TargetPlanner(snapshot,settings_for=settings_for,metadata_only=metadata_only).plan(structure,target)
            except PlanErrors as error:
                for item in error.errors:diagnostic(item,target)
                if error.omitted:diagnostics.append(Diagnostic('DIAGNOSTICS_TRUNCATED',identity.graph_uuid,identity.publication_uuid,None,None,target,'info',params={'omitted':str(error.omitted)}))
                continue
            except (NativeDataError,ContractError) as error:diagnostic(error,target);continue
            plans[target]=plan
            for item in plan.diagnostics:diagnostics.append(native_diagnostic(snapshot,item,target,fields))
            def inspect(node):
                invalid = [] if node.settings.get('__validated__') else [
                    (key, value) for key, value in node.source.fields.items() if isinstance(value, InvalidField)
                ]
                if invalid:
                    values={}
                    for key,spec in fields.items():
                        fallback=spec['semantics']['defaults']['effective']
                        if fallback['kind']=='value':values[key]=fallback['value']
                        elif fallback['kind']=='by-node-kind':values[key]=fallback['values'].get(node.source.kind,fallback['otherwise'])
                    for key,value in node.source.fields.items():
                        if isinstance(value,FieldValue) and value.state==Presence.VALUE:values[key]=value.value
                    for key,spec in fields.items():
                        if spec['path'] in node.settings and target in spec['semantics']['targets']:values[key]=node.settings[spec['path']]
                    kinds={part.kind.value for part in node.source.parts}
                    for key, value in invalid:
                        spec=fields[key];semantics=spec['semantics']
                        if target not in semantics['targets'] or node.source.kind not in spec['allowedTypes'] or semantics['contentKinds'] and not set(semantics['contentKinds'])&kinds or not condition_matches(semantics['activation'],values):continue
                        higher=[f for f in fields.values() if f['path']==spec['path'] and f['target']==target and spec['target']=='shared']
                        if any(isinstance(node.source.fields.get(f['key']),FieldValue) and node.source.fields[f['key']].state==Presence.VALUE for f in higher):continue
                        diagnostic(NativeDataError(value.code,node.source.source_uuid),target,key)
                for path,provenance in node.settings.get('__provenance__',{}).items():resolutions.append(immutable(dict(nodeUuid=node.source.source_uuid,target=target,path=path,**provenance)))
                for child in (*node.children,*node.notes):inspect(child)
            for root in plan.roots:inspect(root)
    report=DiagnosticReport(locate_all(snapshot,diagnostics),tuple(resolutions))
    if strict:report.raise_if_errors()
    return ModelBoundary(publication,immutable(plans),report)
