"""Validation of the fixed vendored artifact JSON schemas without runtime Node."""
from collections.abc import Mapping
from datetime import datetime
from functools import lru_cache
import re
from app.contracts import load_contracts
from app.logseq.native import NativeDataError


def _record_check(schema):
    # Only successful checks of exact, flat manifest records are reusable.
    # Include the scalar types so a bool can never match an integer.
    @lru_cache(maxsize=4096)
    def checked(fields):
        validate({key: value for key, _, value in fields}, schema)

    def check(record, path):
        if isinstance(record, Mapping) and len(record) <= 5 and all(
            type(key) is str and len(key) <= 32 and
            (value is None or type(value) is int or (type(value) is str and len(value) <= 512))
            for key, value in record.items()
        ):
            try:
                checked(tuple((key, type(value), value) for key, value in record.items()))
                return
            except NativeDataError:
                pass  # Recompute the precise error path for a rejected record.
        validate(record, schema, path)
    return check


@lru_cache(maxsize=1)
def _manifest_checks():
    # Key by the exact immutable vendored item schema, separately per target.
    targets = load_contracts()['artifact-manifest.schema.json']['properties']['targets']['properties']
    checks = {}
    for target in targets.values():
        for variant in target['oneOf']:
            for name in ('inputs', 'dependencies'):
                items = variant['properties'].get(name, {}).get('items')
                if items is not None:
                    checks[id(items)] = _record_check(items)
    return checks


def validate(value,schema,path='$'):
    def fail():raise NativeDataError('ARTIFACT_SCHEMA_INVALID',path)
    if 'const' in schema and (value!=schema['const'] or type(value) is not type(schema['const'])):fail()
    if 'enum' in schema and not any(value==v and type(value) is type(v) for v in schema['enum']):fail()
    kind=schema.get('type')
    valid={'object':lambda:isinstance(value,Mapping),'array':lambda:isinstance(value,(tuple,list)),
           'string':lambda:isinstance(value,str),'boolean':lambda:type(value) is bool,
           'integer':lambda:type(value) is int,'null':lambda:value is None}
    if kind is not None and (kind not in valid or not valid[kind]()):fail()
    if isinstance(value,Mapping):
        if any(key not in value for key in schema.get('required',())):fail()
        properties=schema.get('properties',{})
        if schema.get('additionalProperties') is False and set(value)-set(properties):fail()
        for key,sub in properties.items():
            if key in value:validate(value[key],sub,path+'.'+key)
    if isinstance(value,(tuple,list)):
        if len(value)<schema.get('minItems',0) or len(value)>schema.get('maxItems',float('inf')):fail()
        if schema.get('uniqueItems') and any(v in value[:i] for i,v in enumerate(value)):fail()
        if 'items' in schema:
            items = schema['items']
            check = _manifest_checks().get(id(items)) if len(value) > 8 else None
            for i, v in enumerate(value):
                if check:
                    check(v, f'{path}[{i}]')
                else:
                    validate(v, items, f'{path}[{i}]')
        if 'contains' in schema and not any(matches(v,schema['contains']) for v in value):fail()
    if isinstance(value,str):
        if len(value)<schema.get('minLength',0) or 'pattern' in schema and not re.search(schema['pattern'],value):fail()
        if schema.get('format')=='date-time':
            try:
                timestamp=datetime.fromisoformat(value)
                if timestamp.tzinfo is None:fail()
            except ValueError:fail()
    if type(value) is int and (value<schema.get('minimum',-float('inf')) or value>schema.get('maximum',float('inf'))):fail()
    if 'oneOf' in schema and sum(matches(value,sub) for sub in schema['oneOf'])!=1:fail()
    if 'anyOf' in schema and not any(matches(value,sub) for sub in schema['anyOf']):fail()
    for sub in schema.get('allOf',()):validate(value,sub,path)
    if 'if' in schema:
        branch='then' if matches(value,schema['if']) else 'else'
        if branch in schema:validate(value,schema[branch],path)
    return value


def matches(value,schema):
    try:validate(value,schema);return True
    except NativeDataError:return False


def validate_contract(value,name):return validate(value,load_contracts()[name])
