"""Decode stored native values by contract identities, before effective defaults."""
from collections.abc import Mapping
from datetime import date
from app.contracts import immutable,load_contracts
from app.contracts.semantics import normalize
from .native import NativeDataError,entity_id
from app.logseq.native_identity import property_ident

class NativeDecoder:
    def __init__(self,snapshot):
        self.snapshot=snapshot;self.contract=load_contracts()['authoring-contract.json'];self.fields={f['key']:f for f in self.contract['fields']}
        self.type_ids={v['id']:k for k,v in snapshot.schema.types.items()}
    def kinds(self,row):
        kinds=set();pending=[entity_id(t) for t in row.get('tags',())];seen=set()
        while pending:
            key=pending.pop()
            if key in seen:continue
            seen.add(key)
            if key in self.type_ids:kinds.add(self.type_ids[key])
            pending.extend(entity_id(v) for v in self.snapshot.entities.get(key,{}).get(':logseq.property.class/extends',()))
        return kinds
    def field(self,row,key):
        field=self.fields[key];ident=property_ident(field['apiKey'])
        if ident not in row:return immutable({'state':'missing'})
        definition=self.snapshot.schema.properties.get(key)
        if definition is None:raise NativeDataError('NATIVE_PROPERTY_SCHEMA_MISSING',row['uuid'])
        if definition.get(':logseq.property/type')!=field['type'] or definition.get('cardinality')!=':db.cardinality/'+field['cardinality']:raise NativeDataError('NATIVE_PROPERTY_SCHEMA_MISMATCH',row['uuid'])
        def one(value):
            ref=entity_id(value) if isinstance(value,Mapping) else None
            target=self.snapshot.entities.get(ref) if ref is not None else None
            if ref is not None and target is None:raise NativeDataError('NATIVE_PROPERTY_VALUE_MISSING',row['uuid'])
            if field.get('choices'):
                if target is None:raise NativeDataError('NATIVE_CHOICE_REFERENCE_REQUIRED',row['uuid'])
                choice=next((c for c in field['choices'] if c['uuid']==target['uuid']),None)
                if choice is None:raise NativeDataError('NATIVE_CHOICE_UNKNOWN',row['uuid'])
                owners={entity_id(v) for v in target.get('closed-value-property',())}
                owners.add(entity_id(target.get(':logseq.property/created-from-property')))
                if definition['id'] not in owners:raise NativeDataError('NATIVE_CHOICE_OWNER_MISMATCH',row['uuid'])
                return choice['key']
            if field['type']=='node':
                if target is None:raise NativeDataError('NATIVE_NODE_REFERENCE_REQUIRED',row['uuid'])
                return {'uuid':target['uuid'],'tags':sorted(self.kinds(target))}
            if field['type']=='date':
                if target is None or type(target.get('journal-day')) is not int:raise NativeDataError('NATIVE_DATE_REFERENCE_REQUIRED',row['uuid'])
                text=str(target['journal-day'])
                try:return date(int(text[:4]),int(text[4:6]),int(text[6:8])).isoformat()
                except ValueError:raise NativeDataError('NATIVE_DATE_INVALID',row['uuid']) from None
            if target is not None:
                if ':logseq.property/value' in target:return target[':logseq.property/value']
                if 'title' in target:return target['title']
                raise NativeDataError('NATIVE_PROPERTY_VALUE_MISSING',row['uuid'])
            return value
        raw=row[ident]
        if field['cardinality']=='many':decoded=[one(v) for v in raw] if isinstance(raw,(list,tuple)) else [one(raw)]
        else:
            if isinstance(raw,(list,tuple)):raise NativeDataError('NATIVE_CARDINALITY_MISMATCH',row['uuid'])
            decoded=one(raw)
        try:return immutable(normalize(field,decoded))
        except ValueError as error:raise NativeDataError(str(error),row['uuid']) from error
    def declared(self,row):
        return immutable({key:self.field(row,key) for key,field in self.fields.items() if property_ident(field['apiKey']) in row})
