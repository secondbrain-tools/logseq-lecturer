"""Canonical native authoring normalization, independent of target rendering."""
from dataclasses import dataclass
from app.contracts import immutable,load_contracts
from app.logseq.decoding import NativeDecoder
from app.logseq.native import NativeDataError,NativeDiagnostic
from .styling import color
from .models import ContentNode,FieldValue,InvalidField,Provenance
from app.logseq.native_identity import is_property_ident

def is_color(value):
    try:return bool(color(value))
    except NativeDataError:return False

@dataclass(frozen=True)
class NormalizedNodes:
    nodes:object
    diagnostics:tuple[NativeDiagnostic,...]

class NativeAdapter:
    def __init__(self,snapshot):
        self.snapshot=snapshot;self.decoder=NativeDecoder(snapshot);self.contract=load_contracts()['authoring-contract.json'];self.types={t['key']:t for t in self.contract['types']};self.fields={f['key']:f for f in self.contract['fields']};self.by_api={f['apiKey']:f for f in self.contract['fields']}
    def _ancestors(self,key):
        result=set();pending=list(self.types[key]['parents'])
        while pending:
            parent=pending.pop()
            if parent in result:continue
            result.add(parent);pending.extend(self.types[parent]['parents'])
        return result
    def kind(self,row):
        kinds=self.decoder.kinds(row);legacy=[k for k in kinds if self.types[k]['legacy']]
        active=[k for k in kinds if not self.types[k]['abstract'] and not self.types[k]['legacy']]
        leaves=[k for k in active if not any(k in self._ancestors(other) for other in active if other!=k)]
        if len(leaves)>1:raise NativeDataError('NATIVE_TYPE_CONFLICT',row['uuid'])
        return leaves[0] if leaves else 'block',tuple(legacy)
    def node(self,row):
        kind,legacy=self.kind(row);fields={};diagnostics=[NativeDiagnostic('RETIRED_TYPE',row['uuid'],'warning',key) for key in legacy]
        for attribute in row:
            if not is_property_ident(attribute):continue
            api=attribute.split('/',1)[1];spec=self.by_api.get(api)
            if spec is None:
                diagnostics.append(NativeDiagnostic('UNKNOWN_PUBLISHER_FIELD',row['uuid'],'error',attribute));continue
            key=spec['key'];semantics=spec['semantics']
            if semantics['status'] in ('retired','derived'):
                diagnostics.append(NativeDiagnostic('RETIRED_INPUT' if semantics['status']=='retired' else 'DERIVED_INPUT_IGNORED',row['uuid'],'warning' if semantics['status']=='retired' else 'info',key));continue
            provenance=Provenance(row['uuid'],key,'local-shared' if spec['target']=='shared' else 'local-target')
            try:
                value=self.decoder.field(row,key)
                if value['state']=='value' and spec.get('choices'):
                    selected=value['value'] if spec['cardinality']=='many' else [value['value']]
                    if any(c['legacy'] and c['key'] in selected for c in spec['choices']):
                        diagnostics.append(NativeDiagnostic('RETIRED_CHOICE',row['uuid'],'warning',key));continue
                # An image belongs to a block that holds it (ADR-suite-019): any other value than a colour is retired.
                if key=='slide_background' and value['state']=='value' and not is_color(value['value']):
                    diagnostics.append(NativeDiagnostic('RETIRED_VALUE',row['uuid'],'warning',key));continue
                fields[key]=FieldValue(value['state'],value.get('value'),provenance)
            except NativeDataError as error:
                # Inactive/other-target invalid fields remain inspectable in the
                # snapshot. Resolution fails if an invalid field actually wins.
                fields[key]=InvalidField(error.code,provenance)
        return ContentNode(row['uuid'],kind,row.get('title',''),fields=fields),tuple(diagnostics)
    def normalize(self):
        by_uuid={v['uuid']:v for v in self.snapshot.entities.values()};nodes={};diagnostics=[]
        for uuid in self.snapshot.children:
            raw=by_uuid.get(uuid)
            if raw is None:raise NativeDataError('AUTHORING_NODE_MISSING',uuid)
            node,issues=self.node(raw);nodes[uuid]=node;diagnostics.extend(issues)
        return NormalizedNodes(immutable(nodes),tuple(diagnostics))
