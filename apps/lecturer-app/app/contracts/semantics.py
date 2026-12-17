"""Python implementation of the shared contract vectors, independent of Node/SDK."""
from copy import deepcopy
from datetime import date
import json,math,re
from urllib.parse import urlsplit
from uuid import UUID

def _invalid_json_constant(value):raise ValueError('INVALID_JSON')

def normalize(field,value=None,*,present=True):
    if not present:return {'state':'missing'}
    def fail(code):raise ValueError(field['key']+': '+code)
    if value is None or value=='':fail('EMPTY_NATIVE_VALUE')
    constraints=field['constraints']
    if field.get('choices'):
        values=value if field['cardinality']=='many' else [value]
        if not isinstance(values,list) or not values:fail('AMBIGUOUS_EMPTY_SELECTION')
        if any(not isinstance(v,str) or v not in {c['key'] for c in field['choices']} for v in values):fail('UNKNOWN_CHOICE')
        if len(set(values))!=len(values):fail('DUPLICATE_CHOICE')
        if any(v in constraints.get('exclusiveChoices',[]) for v in values):
            if len(values)!=1:fail('EXCLUSIVE_CHOICE')
            return {'state':'value','value':[]}
        if field['cardinality']=='one' and value=='inherit':return {'state':'inherit'}
        return {'state':'value','value':[c['key'] for c in field['choices'] if c['key'] in values] if field['cardinality']=='many' else value}
    kind=field['type']
    if kind=='number':
        if type(value) not in (int,float) or not math.isfinite(value) or constraints['integer'] and int(value)!=value or constraints['min'] is not None and value<constraints['min'] or constraints['max'] is not None and value>constraints['max']:fail('NUMBER_CONSTRAINT')
    elif kind=='checkbox':
        if type(value) is not bool:fail('BOOLEAN_REQUIRED')
    elif kind=='node':
        try:
            assert isinstance(value,dict) and str(UUID(value['uuid'])).lower()==value['uuid'].lower() and isinstance(value['tags'],list)
            assert not constraints['nodeTags'] or set(constraints['nodeTags'])&set(value['tags'])
        except (KeyError,ValueError,TypeError,AssertionError):fail('NODE_TARGET')
    else:
        if not isinstance(value,str) or not value.strip():fail('TEXT_REQUIRED')
        if kind=='date':
            try:assert re.fullmatch(r'\d{4}-\d{2}-\d{2}',value) and date.fromisoformat(value).isoformat()==value
            except (ValueError,AssertionError):fail('CALENDAR_DATE')
        if kind=='url':
            try:assert urlsplit(value).scheme in ('http','https') and urlsplit(value).hostname
            except (ValueError,AssertionError):fail('HTTP_URL')
        validation=constraints.get('validation') or field.get('validation')
        if validation in ('json-artifact-list','json-object'):
            try:data=json.loads(value,parse_constant=_invalid_json_constant)
            except ValueError:fail('INVALID_JSON')
            if validation=='json-object' and not isinstance(data,dict):fail('JSON_OBJECT_REQUIRED')
            if validation=='json-artifact-list':
                if not isinstance(data,list) or any(not isinstance(v,str) or not re.fullmatch(r'[a-z0-9][a-z0-9._-]*',v) for v in data) or len(set(data))!=len(data):fail('ARTIFACT_LIST_REQUIRED')
                return {'state':'value','value':data}
        if validation=='line-ranges' and not re.fullmatch(r'\d+(?:\s*-\s*\d+)?(?:\s*[,|]\s*\d+(?:\s*-\s*\d+)?)*',value.strip()):fail('LINE_RANGES_REQUIRED')
        if validation=='length' and not re.fullmatch(r'(?:auto|none|fit-content|max-content|min-content|0|(?:\d+(?:\.\d*)?|\.\d+)(?:%|px|pt|pc|mm|cm|in|em|rem|vw|vh|vmin|vmax)|(?:calc|min|max|clamp|var)\([^;{}]+\))',value.strip(),re.I):fail('LENGTH_REQUIRED')
    return {'state':'value','value':deepcopy(value)}

def resolve(contract,key,candidates,kind='block'):
    field=next(f for f in contract['fields'] if f['key']==key);levels=contract['resolution']
    ranks=[levels.index(c['level']) for c in candidates]
    if len(set(ranks))!=len(ranks):raise ValueError('DUPLICATE_PRECEDENCE')
    for c in sorted(candidates,key=lambda c:levels.index(c['level'])):
        value=normalize(field,c.get('value'),present=c.get('present',True))
        if value['state']=='value':return {**value,'provenance':c['level']}
    default=field['semantics']['defaults']['effective']
    if default['kind']=='by-node-kind':return {'state':'value','value':deepcopy(default['values'].get(kind,default['otherwise'])),'provenance':'lecturer'}
    return {'state':'value','value':deepcopy(default['value']),'provenance':'lecturer'} if default['kind']=='value' else {'state':'missing','provenance':'unset'}

def spacing(shorthand=None,sides=None,box='margin'):
    parts=str(shorthand).strip().split() if shorthand is not None else []
    def valid(value):return bool(re.fullmatch(r'(?:0|-?(?:\d+(?:\.\d*)?|\.\d+)(?:px|pt|pc|mm|cm|in|em|rem|%))',value)) and not (box=='padding' and value.startswith('-'))
    if len(parts)>4 or any(not valid(v) for v in parts):raise ValueError('NONPORTABLE_SPACING')
    result={}
    if parts:
        top=parts[0];right=parts[1] if len(parts)>1 else top;bottom=parts[2] if len(parts)>2 else top;left=parts[3] if len(parts)>3 else right
        result=dict(top=top,right=right,bottom=bottom,left=left)
    for side,value in (sides or {}).items():
        if side not in ('top','right','bottom','left') or not valid(str(value)):raise ValueError('NONPORTABLE_SPACING')
        result[side]=str(value)
    return result

def verify(contract):
    fields={f['key']:f for f in contract['fields']};count=0
    for vector in contract['vectors']['normalization']:
        try:actual=normalize(fields[vector['field']],vector.get('value'),present=vector.get('present',True))
        except ValueError as error:
            assert vector.get('error') and vector['error'] in str(error),(vector,error)
        else:assert 'error' not in vector and actual==vector['expected'],(vector,actual)
        count+=1
    for v in contract['vectors']['precedence']:assert resolve(contract,v['field'],v['candidates'])==v['expected'];count+=1
    for v in contract['vectors']['spacing']:assert spacing(v['shorthand'],v['sides'])==v['expected'];count+=1
    return count
