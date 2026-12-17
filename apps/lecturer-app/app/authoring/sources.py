"""Native source contract normalization; citation formatting is target planning."""
from datetime import date
import re
from urllib.parse import urlsplit
from uuid import UUID,uuid5
from app.contracts import load_contracts,immutable
from app.logseq.native import NativeDataError,native_uuid,plain,canonical
from app.logseq.decoding import NativeDecoder

def web_source(token,graph_uuid,*,year=None):
    """Legacy Markdown-link metadata, with a stable graph-scoped URL identity."""
    url=token.destination
    try:
        address=urlsplit(url)
        if address.scheme not in ('http','https') or not address.hostname:return None
    except ValueError:return None
    uuid=str(uuid5(UUID(graph_uuid),'publisher:web-source:'+url))
    title=re.search(r'\s+"([^"]*)"\s*\)$',token.raw)
    author=title[1] if title and title[1] else re.sub(r'^www\.', '', address.netloc)
    return normalize_source({'uuid':uuid,'graphUuid':graph_uuid,'type':'misc',
        'title':token.label or url,'url':url,'issued':{'year':date.today().year if year is None else year},
        'contributors':[{'uuid':str(uuid5(UUID(uuid),'author')),'role':'author','organization':author}]},graph_uuid)

def normalize_source(input,graph_uuid):
    def fail(code):raise NativeDataError(code,input.get('uuid'))
    try:graph_uuid=native_uuid(graph_uuid);uuid=native_uuid(input['uuid'])
    except (ValueError,KeyError,TypeError):fail('SOURCE_IDENTITY')
    if input.get('graphUuid')!=graph_uuid:fail('SOURCE_GRAPH_MISMATCH')
    contract=load_contracts()['source-record-contract.json'];allowed={'uuid','graphUuid','title','type','citation_key','issued','accessed','contributors','original_title','translated_title','container','publisher','volume','issue','pages','edition','doi','isbn','url'}
    if set(input)-allowed:fail('SOURCE_FIELD_UNKNOWN')
    value=plain(input);required=contract['requiredByType']
    if value.get('type') not in required:fail('SOURCE_TYPE_UNKNOWN')
    for key in ['title','citation_key','original_title','translated_title','container','publisher','volume','issue','pages','edition','doi','isbn','url']:
        if key in value:
            if not isinstance(value[key],str):fail('SOURCE_METADATA_REQUIRED')
            value[key]=value[key].strip()
    for path in required[value['type']]:
        current=value
        for part in path.split('.'):current=current.get(part) if isinstance(current,dict) else None
        if current is None or current=='':fail('SOURCE_METADATA_REQUIRED')
    def issued(parts):
        if not isinstance(parts,dict) or set(parts)-{'year','month','day'}:fail('SOURCE_DATE_INVALID')
        if not parts:return None
        year,month,day=parts.get('year'),parts.get('month'),parts.get('day')
        if type(year) is not int or not 1<=year<=9999 or month is not None and (type(month) is not int or not 1<=month<=12) or day is not None and (type(day) is not int or month is None or not 1<=day<=31):fail('SOURCE_DATE_INVALID')
        try:date(year,month or 1,day or 1)
        except ValueError:fail('SOURCE_DATE_INVALID')
        return {key:parts[key] for key in ['year','month','day'] if key in parts}
    if 'issued' in value:
        result=issued(value['issued'])
        if result:value['issued']=result
        else:del value['issued']
    if 'accessed' in value:
        try:assert isinstance(value['accessed'],str) and re.fullmatch(r'\d{4}-\d{2}-\d{2}',value['accessed']);date.fromisoformat(value['accessed'])
        except (ValueError,AssertionError):fail('SOURCE_DATE_INVALID')
    contributors=value.get('contributors',[])
    if not isinstance(contributors,list):fail('SOURCE_CONTRIBUTOR_INVALID')
    seen=set();normalized=[]
    for person in contributors:
        try:person_uuid=native_uuid(person['uuid'])
        except (ValueError,KeyError,TypeError):fail('SOURCE_CONTRIBUTOR_INVALID')
        if person_uuid in seen or person.get('role') not in ('author','editor') or set(person)-{'uuid','role','given','family','organization'}:fail('SOURCE_CONTRIBUTOR_INVALID')
        seen.add(person_uuid);out={'uuid':person_uuid,'role':person['role']}
        for key in ['given','family','organization']:
            if key in person:
                if not isinstance(person[key],str):fail('SOURCE_CONTRIBUTOR_INVALID')
                if person[key].strip():out[key]=person[key].strip()
        if (bool(out.get('given') or out.get('family')) if out.get('organization') else not out.get('family')):fail('SOURCE_CONTRIBUTOR_INVALID')
        normalized.append(out)
    value['contributors']=normalized;value['authors']=[p for p in normalized if p['role']=='author'];value['editors']=[p for p in normalized if p['role']=='editor']
    if value.get('url'):
        try:assert urlsplit(value['url']).scheme in ('http','https') and urlsplit(value['url']).hostname
        except (ValueError,AssertionError):fail('SOURCE_URL_INVALID')
    if value.get('doi') and not re.fullmatch(r'10\.\d{4,9}/\S+',value['doi'],re.I):fail('SOURCE_DOI_INVALID')
    if 'citation_key' in value and not re.fullmatch(r'[A-Za-z][A-Za-z0-9_-]*',value['citation_key']):fail('SOURCE_KEY_INVALID')
    value.update(citationKey=value.get('citation_key','src_'+uuid.replace('-','')),identity={'graphUuid':graph_uuid,'sourceUuid':uuid},warnings=[] if value['authors'] else ['SOURCE_ANONYMOUS'])
    return immutable(value)

def normalize_registry(records,graph_uuid):
    keys={};uuids={}
    for input in records:
        record=normalize_source(input,graph_uuid);key=record['citationKey'];uuid=record['identity']['sourceUuid']
        if key in keys and keys[key]!=uuid:raise NativeDataError('SOURCE_KEY_COLLISION',uuid)
        if uuid in uuids and canonical(uuids[uuid])!=canonical(record):raise NativeDataError('SOURCE_IDENTITY',uuid)
        keys[key]=uuid;uuids[uuid]=record
    return immutable(uuids)

def read_sources(snapshot,uuids=None):
    decoder=NativeDecoder(snapshot);contract=load_contracts()['source-record-contract.json'];records=[]
    def decode(row,contributor=False):
        result={'uuid':row['uuid']}
        if not contributor:result.update(title=row.get('title',''),graphUuid=snapshot.identity.graph_uuid)
        for spec in contract['fields']:
            is_contributor=spec['path'].startswith('contributor.')
            if contributor!=is_contributor:continue
            normalized=decoder.field(row,spec['key'])
            if normalized['state']=='missing':continue
            if normalized['state']!='value':raise NativeDataError('SOURCE_METADATA_REQUIRED',row['uuid'])
            path=spec['path'].removeprefix('contributor.').split('.');target=result
            for key in path[:-1]:target=target.setdefault(key,{})
            target[path[-1]]=plain(normalized['value'])
        return result
    selected=list(snapshot.sources) if uuids is None else list(dict.fromkeys(uuids))
    for uuid in selected:
        source=snapshot.sources.get(uuid)
        if source is None:raise NativeDataError('SOURCE_IDENTITY',uuid)
        raw=decode(source.raw);raw['contributors']=[decode(v,True) for v in source.contributors];records.append(raw)
    return normalize_registry(records,snapshot.identity.graph_uuid)
