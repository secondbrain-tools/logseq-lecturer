"""One authoritative CSL pass per target, independent of source-list placement."""
from dataclasses import dataclass,field,replace
from html import escape
from html.parser import HTMLParser
from pathlib import Path
import hashlib,json,tempfile
import yaml
from app.compiler import compile_document,CompilerError
from app.contracts import immutable
from app.logseq.native import NativeDataError,plain
from app.logseq.native import fingerprint
from app.performance import ContentCache,implementation_digest

_html_cache=ContentCache()
_registry_cache=ContentCache(max_bytes=8*1024*1024)

STYLES={'ieee':'ieee','apa':'apa','mla':'modern-language-association','harvard':'harvard-cite-them-right','chicago-author-date':'chicago-author-date'}

@dataclass
class Element:
    tag:str
    attrs:dict=field(default_factory=dict)
    children:list=field(default_factory=list)
    def find(self,tag=None,role=None):
        result=[self] if (tag is None or self.tag==tag) and (role is None or self.attrs.get('role')==role) else []
        for child in self.children:
            if isinstance(child,Element):result.extend(child.find(tag,role))
        return result

class CSLDocument(HTMLParser):
    def __init__(self):super().__init__();self.root=Element('root');self.stack=[self.root]
    def handle_starttag(self,tag,attrs):
        node=Element(tag,dict(attrs));self.stack[-1].children.append(node)
        if tag not in ('meta','link','br','hr','img','input'):self.stack.append(node)
    def handle_endtag(self,tag):
        if self.stack[-1].tag==tag:self.stack.pop()
    def handle_data(self,data):self.stack[-1].children.append(data)

def rich(node):
    if isinstance(node,str):return {'text':node}
    if node.tag not in ('a','li','span','div','p','em','i','strong','b','sup','sub'):raise NativeDataError('CSL_ELEMENT_UNQUALIFIED')
    children=[rich(v) for v in node.children]
    kind={'em':'emphasis','i':'emphasis','strong':'strong','b':'strong','sup':'sup','sub':'sub'}.get(node.tag)
    if kind:return {kind:children}
    if node.tag=='a' and node.attrs.get('href','').startswith(('https://','http://','mailto:')):return {'link':node.attrs['href'],'children':children}
    return {'children':children}

def rich_children(node):return node.get('children',next((node[k] for k in ('emphasis','strong','sup','sub') if k in node),()))
def rich_text(node):return node['text'] if 'text' in node else ''.join(rich_text(v) for v in rich_children(node))
def rich_html(node):
    if 'text' in node:return escape(node['text'])
    body=''.join(rich_html(v) for v in rich_children(node))
    tag=next((v for k,v in [('emphasis','em'),('strong','strong'),('sup','sup'),('sub','sub')] if k in node),None)
    if 'link' in node:
        from app.renderer.block_renderer import safe_href
        return '<a href="'+escape(safe_href(node['link']),quote=True)+'">'+body+'</a>'
    return '<'+tag+'>'+body+'</'+tag+'>' if tag else body
def rich_typst(node):
    from app.renderer.typst_renderer import string,text
    if 'text' in node:return text(node['text'])
    body=''.join(rich_typst(v) for v in rich_children(node))
    tag=next((v for k,v in [('emphasis','emph'),('strong','strong'),('sup','super'),('sub','sub')] if k in node),None)
    if 'link' in node:return '#link('+string(node['link'])+')['+body+']'
    return '#'+tag+'['+body+']' if tag else body

def bibliography_record(record):
    """Map the six frozen native item types; text metadata never becomes code."""
    def literal(value):
        # Hayagriva formattable strings interpret math and case-protection.
        value=str(value).replace('\\','\\\\').replace('$','\\$').replace('{','\\{').replace('}','\\}')
        return {'value':value,'verbatim':True}
    def person(value):return {'name':value.get('organization',value.get('family')),**({'given-name':value['given']} if value.get('given') else {})}
    kind=record['type'];value={'type':{'article':'Article','book':'Book','chapter':'Chapter','proceedings':'Article','webpage':'Web','misc':'Misc'}[kind],'title':literal(record['title'])}
    for key in ('author','editor'):
        people=record['authors' if key=='author' else 'editors']
        if people:value[key]=[person(p) for p in people]
    if record.get('issued'):value['date']='-'.join(str(record['issued'][k]).zfill(4 if k=='year' else 2) for k in ('year','month','day') if k in record['issued'])
    for key in ('publisher','volume','issue','edition'):
        if record.get(key):value[key]={'name':literal(record[key])} if key=='publisher' else record[key]
    if record.get('pages'):value['page-range']=record['pages']
    if record.get('url'):value['url']={'value':record['url'],**({'date':record['accessed']} if record.get('accessed') else {})}
    serial={k:record[k] for k in ('doi','isbn') if record.get(k)}
    if serial:value['serial-number']=serial
    if kind in ('article','chapter','proceedings'):
        parent={'type':{'article':'Periodical','chapter':'Book','proceedings':'Proceedings'}[kind],'title':literal(record['container'])}
        for key in ('publisher','volume','issue'):
            if key in value:parent[key]=value.pop(key)
        if kind=='chapter' and 'editor' in value:parent['editor']=value.pop('editor')
        value['parent']=parent
    return value

def format_registry(records,order,*,style='ieee',citation_style='author-year',custom_csl=None,workspace=None,cancel=None,timeout=120,implementation=None):
    """CSL owns entries and author-year disambiguation; numeric IDs use first cite."""
    order=list(dict.fromkeys(order))
    if set(order)!=set(records):raise NativeDataError('CITATION_REGISTRY_MEMBERSHIP')
    if citation_style not in ('numeric','author-year','bibliography'):raise NativeDataError('CITATION_STYLE_UNSUPPORTED')
    if style!='custom' and style not in STYLES:raise NativeDataError('BIBLIOGRAPHY_STYLE_UNSUPPORTED')
    if not order:return immutable({'order':[],'markers':{},'entries':{},'bibliographyOrder':[],'style':style,'citationStyle':citation_style})
    with tempfile.TemporaryDirectory(prefix='lecturer-csl-') as temporary:
        work=Path(temporary)
        values={records[u]['citationKey']:bibliography_record(records[u]) for u in order}
        (work/'works.yml').write_text(yaml.safe_dump(values,allow_unicode=True,sort_keys=False))
        if style=='custom':
            if not isinstance(custom_csl,bytes) or not custom_csl or len(custom_csl)>2*1024*1024:raise NativeDataError('CAPTURED_CSL_REQUIRED')
            import xml.etree.ElementTree as ET
            if b'<!DOCTYPE' in custom_csl.upper() or b'<!ENTITY' in custom_csl.upper():raise NativeDataError('CSL_UNSAFE_XML')
            try:root=ET.fromstring(custom_csl)
            except ET.ParseError as e:raise NativeDataError('CSL_INVALID') from e
            if root.tag!='{http://purl.org/net/xbiblio/csl}style' or root.find('{http://purl.org/net/xbiblio/csl}bibliography') is None:raise NativeDataError('CSL_INDEPENDENT_STYLE_REQUIRED')
            (work/'custom.csl').write_bytes(custom_csl);compiler_style='custom.csl'
        else:compiler_style=STYLES[style]
        from app.renderer.typst_renderer import string
        marker_style=compiler_style if citation_style=='bibliography' else 'apa'
        source='\n\n'.join('#cite(label('+string(records[u]['citationKey'])+'),style:'+string(marker_style)+')' for u in order)+'\n#bibliography("works.yml",style:'+string(compiler_style)+',title:none)'
        (work/'canonical.typ').write_text(source)
        from app.compiler_process import compile_bounded,CompilationError
        from datetime import datetime,timezone
        from app.compiler import compiler_version
        cache_key=fingerprint({'implementation':implementation if implementation is not None else implementation_digest(),'compiler':compiler_version(),
            'inputs':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in work.iterdir()}})
        if cancel is not None and cancel.is_set():raise NativeDataError('GENERATION_CANCELLED')
        # UUIDs and marker policy can differ for identical compiler inputs.
        registry_key = (cache_key, tuple(order), style, citation_style, hashlib.sha256(custom_csl or b'').digest())
        if workspace is None:
            registry = _registry_cache.get(registry_key)
            if registry is not None:
                return registry
        cached=_html_cache.get(cache_key)
        html=cached[1] if isinstance(cached,tuple) and len(cached)==2 and isinstance(cached[1],bytes) and hashlib.sha256(cached[1]).hexdigest()==cached[0] else None
        try:
            if html is None:
                html=compile_bounded(work/'canonical.typ',root=work,format='html',fonts='packaged',timestamp=datetime.fromtimestamp(0,timezone.utc),cancel=cancel,timeout=timeout)
                _html_cache.put(cache_key,(hashlib.sha256(html).hexdigest(),html),size=len(html))
        except CompilationError as error:raise NativeDataError('CSL_FORMAT_FAILED') from error
        if cancel is not None and cancel.is_set():raise NativeDataError('GENERATION_CANCELLED')
        parser=CSLDocument();parser.feed(html.decode())
        anchors=parser.root.find('a','doc-biblioref');sections=parser.root.find(role='doc-bibliography')
        if len(anchors)!=len(order) or len(sections)!=1:raise NativeDataError('CSL_OUTPUT_UNQUALIFIED')
        paragraphs=[p for p in parser.root.find('p') if p.find('a','doc-biblioref')]
        if len(paragraphs)!=len(order):raise NativeDataError('CSL_CITATION_BOUNDARY_UNQUALIFIED')
        locations={anchor.attrs['href'].removeprefix('#'):u for u,anchor in zip(order,anchors)}
        numeric=citation_style=='numeric' or citation_style=='bibliography' and style=='ieee'
        markers={u:({'text':'['+str(i+1)+']'} if numeric else rich(paragraph)) for i,(u,paragraph) in enumerate(zip(order,paragraphs))}
        entries={};sorted_order=[]
        for li in sections[0].find('li'):
            u=locations.get(li.attrs.get('id'))
            if u is None:raise NativeDataError('CSL_ENTRY_IDENTITY')
            entries[u]=rich(Element('li',children=[v for v in li.children if not isinstance(v,Element) or v.attrs.get('class')!='prefix']));sorted_order.append(u)
        if set(entries)!=set(order):raise NativeDataError('CSL_ENTRY_MEMBERSHIP')
        result={'order':order,'markers':markers,'entries':entries,'bibliographyOrder':order if numeric else sorted_order,'style':style,'citationStyle':citation_style,'engine':'Typst 0.15.0 single target CSL pass','passSha256':hashlib.sha256(html).hexdigest()}
        if custom_csl:result['customCslSha256']=hashlib.sha256(custom_csl).hexdigest()
        if workspace is not None:
            workspace=Path(workspace);workspace.mkdir(parents=True,exist_ok=True)
            for name in ('works.yml','canonical.typ','custom.csl'):
                if (work/name).exists():(workspace/name).write_bytes((work/name).read_bytes())
            (workspace/'canonical.html').write_bytes(html);(workspace/'canonical.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
        registry = immutable(result)
        if workspace is None:
            _registry_cache.put(registry_key, registry, size=len(html))
        return registry

def scoped_registry(plan,*,workspace=None,custom_csl=None,cancel=None,timeout=120,implementation=None):
    root=plan.roots[0] if plan.roots else None;settings=root.settings if root else {}
    order=plan.generated.get('citation_order',());records=plan.generated.get('source_records',{})
    if order and not settings.get('sources.enabled',False):raise NativeDataError('SOURCES_DISABLED',plan.publication.identity.publication_uuid)
    # The frozen contract exposes presentation marker choice and document CSL.
    # Document markers follow CSL's family; HTML always uses the explicit choice.
    citation_style=settings.get('sources.citationStyle','author-year') if plan.target.value=='presentation' else 'bibliography'
    style=settings.get('sources.style','ieee') if plan.target.value=='document' else ('ieee' if citation_style=='numeric' else 'apa')
    try:registry=plain(format_registry(records,order,style=style,citation_style=citation_style,custom_csl=custom_csl,workspace=workspace,cancel=cancel,timeout=timeout,implementation=implementation))
    except NativeDataError as error:
        if error.source_uuid is not None:raise
        raise NativeDataError(error.code,plan.publication.identity.publication_uuid,field='bibliography_style_custom' if style=='custom' else 'citation_style' if plan.target.value=='presentation' else 'bibliography_style',target=plan.target.value) from error
    scopes={};members={};parents={}
    def visit(node,chapter=None,slide=None):
        uuid=node.source.source_uuid
        if node.source.kind=='chapter':chapter=uuid
        if node.source.kind=='slide':slide=uuid
        parents[uuid]={'publication':plan.publication.identity.publication_uuid,'chapter':chapter,'slide':slide}
        values=[p.target_uuid for p in (*node.source.parts,*node.settings.get('__caption_parts__',())) if p.kind.value=='citation']
        for scope in (plan.publication.identity.publication_uuid,chapter,slide):
            if scope is not None:
                members.setdefault(scope,set()).update(values)
        for child in (*node.children,*node.notes):visit(child,chapter,slide)
    for node in plan.roots:visit(node)
    for uuid,values in members.items():scopes[uuid]=[u for u in registry['bibliographyOrder'] if u in values]
    registry.update(scopes=scopes,parents=parents)
    return replace(plan,generated={**plan.generated,'citations':registry})
