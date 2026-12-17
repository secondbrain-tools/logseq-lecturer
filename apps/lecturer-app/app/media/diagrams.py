"""Native Draw.io layer projection from accepted bytes, independent of Logseq text."""
import base64,zlib,re,math
from urllib.parse import unquote,unquote_to_bytes
import xml.etree.ElementTree as ET
from app.logseq.native import NativeDataError

def drawio_projection(data,*,all_layers=False):
    try:
        if len(data)>16*1024*1024:raise ValueError()
        root=ET.fromstring(data)
        if root.tag=='mxGraphModel':model=root
        else:
            pages=list(root.findall('diagram'))
            if len(pages)!=1:raise NativeDataError('DRAWIO_SINGLE_PAGE_REQUIRED')
            page=pages[0];model=page.find('mxGraphModel')
            if model is None:
                decoder=zlib.decompressobj(-15);raw=decoder.decompress(base64.b64decode(page.text or '',validate=True),16*1024*1024+1)
                if len(raw)>16*1024*1024 or decoder.unconsumed_tail:raise ValueError()
                model=ET.fromstring(unquote(raw.decode()));page.text=None;page.append(model)
        layers=[]
        for cell in model.iter('mxCell'):
            if any(re.search(r'(?:https?:|file:|javascript:|data:text|image\s*=)',str(v),re.I) for v in cell.attrib.values()):raise NativeDataError('DRAWIO_EXTERNAL_RESOURCE_UNSUPPORTED')
            if cell.get('parent')=='0':layers.append(cell.get('id'))
            if all_layers and cell.get('visible')=='0':cell.set('visible','1')
        return ET.tostring(root,encoding='utf-8'),tuple(layers)
    except (ET.ParseError,ValueError,zlib.error,UnicodeError) as error:raise NativeDataError('DRAWIO_SOURCE_INVALID') from error

_SVG_MAX_BYTES=16*1024*1024
_SVG_MAX_DEPTH=4
_SVG_IMAGE_URI=re.compile(r'data:image/svg\+xml(?:;charset=utf-8)?(;base64)?,(.*)',re.I|re.S)
_SVG_CSS_PROPERTIES=frozenset(('fill','fill-opacity','fill-rule','stroke','stroke-width','stroke-opacity','stroke-linecap','stroke-linejoin','stroke-miterlimit','stroke-dasharray','stroke-dashoffset','opacity','font-family','font-size','font-weight','font-style','text-anchor','dominant-baseline'))

def _inline_svg_classes(root):
    """Resolve static type/class rules without accepting arbitrary stylesheets."""
    rules=[]
    parents={child:parent for parent in root.iter() for child in parent}
    for child in list(root.iter()):
        if child.tag.split('}')[-1]!='style':continue
        remaining=child.text or ''
        while remaining.strip():
            match=re.match(r'\s*(\.?[A-Za-z_][\w-]*(?:\s*,\s*\.?[A-Za-z_][\w-]*)*)\s*\{([^{}]*)\}',remaining)
            if not match:raise NativeDataError('SVG_STYLESHEET_UNSUPPORTED')
            declarations=[]
            for declaration in match[2].split(';'):
                if not declaration.strip():continue
                key,separator,value=declaration.partition(':');key=key.strip().lower();value=value.strip()
                if not separator or key not in _SVG_CSS_PROPERTIES or not value or not re.fullmatch(r'[A-Za-z0-9#.,% +\-\'"]+',value):raise NativeDataError('SVG_STYLESHEET_UNSUPPORTED')
                declarations.append(key+':'+value)
            rules.append(([v.strip() for v in match[1].split(',')],';'.join(declarations)))
            remaining=remaining[match.end():]
        parents[child].remove(child)
    for element in root.iter():
        classes=set(element.get('class','').split())
        tag=element.tag.split('}')[-1]
        matched=[]
        for selectors,style in rules:
            specificity=max((int(selector.startswith('.')) for selector in selectors if (selector[1:] in classes if selector.startswith('.') else selector==tag)),default=-1)
            if specificity>=0:matched.append((specificity,style))
        # Stable sorting preserves source order among equally specific rules.
        styles=[style for _,style in sorted(matched,key=lambda rule:rule[0])]
        if styles:element.set('style',';'.join(v for v in [*styles,element.get('style','')] if v))

def safe_svg(data,*,prefix='',_depth=0,_budget=None):
    """Reject active/external SVG content and namespace every local identifier."""
    budget=[_SVG_MAX_BYTES] if _budget is None else _budget
    size=len(data.encode('utf-8') if isinstance(data,str) else data)
    budget[0]-=size
    if budget[0]<0 or _depth>_SVG_MAX_DEPTH:raise NativeDataError('SVG_RESOURCE_LIMIT_EXCEEDED')
    if re.search(br'<!\s*(?:DOCTYPE|ENTITY)',data.encode('utf-8') if isinstance(data,str) else data,re.I):raise NativeDataError('SVG_INVALID')
    try:root=ET.fromstring(data)
    except ET.ParseError as error:raise NativeDataError('SVG_INVALID') from error
    if root.tag.split('}')[-1]!='svg':raise NativeDataError('SVG_INVALID')
    _inline_svg_classes(root)
    for e in root.iter():
        tag=e.tag.split('}')[-1]
        if tag in ('script','style','iframe','object','embed','audio','video','animate','animateTransform','set'):raise NativeDataError('SVG_ACTIVE_CONTENT_UNSUPPORTED')
        for key,value in list(e.attrib.items()):
            local=key.split('}')[-1].lower()
            if local.startswith('on'):raise NativeDataError('SVG_ACTIVE_CONTENT_UNSUPPORTED')
            if tag=='a' and local=='href' and value.startswith(('https://','http://')):
                del e.attrib[key];continue
            embedded=_SVG_IMAGE_URI.fullmatch(value) if tag=='image' and local=='href' else None
            if embedded:
                if _depth>=_SVG_MAX_DEPTH:raise NativeDataError('SVG_RESOURCE_LIMIT_EXCEEDED')
                try:payload=base64.b64decode(embedded[2],validate=True) if embedded[1] else unquote_to_bytes(embedded[2])
                except ValueError as error:raise NativeDataError('SVG_INVALID') from error
                nested=safe_svg(payload,_depth=_depth+1,_budget=budget)
                # Plain href also survives inline HTML parsing without XML namespace prefixes.
                del e.attrib[key]
                e.set('href','data:image/svg+xml;base64,'+base64.b64encode(ET.tostring(nested,encoding='utf-8')).decode('ascii'))
                continue
            if local in ('href','src') and not value.startswith('#'):raise NativeDataError('SVG_EXTERNAL_RESOURCE_UNSUPPORTED')
            if local=='style':
                # CSS declarations may reference gradients and clip paths in the
                # same SVG. External or malformed URLs remain disallowed.
                local_url=re.compile(r'''url\(\s*(['"]?)#([A-Za-z0-9_.:-]+)\1\s*\)''',re.I)
                remainder=local_url.sub('',value)
                if re.search(r'url\s*\(|expression|@|[\\{}<>]',remainder,re.I):raise NativeDataError('SVG_ACTIVE_STYLE_UNSUPPORTED')
                if prefix:e.set(key,local_url.sub(lambda m:'url(#'+prefix+m[2]+')',value))
                continue
            reference=re.fullmatch(r'''url\(\s*(['"]?)#([A-Za-z0-9_.:-]+)\1\s*\)''',value,re.I)
            if re.search(r'url\s*\(',value,re.I) and not reference:raise NativeDataError('SVG_EXTERNAL_RESOURCE_UNSUPPORTED')
            if prefix:
                if local=='id':e.set(key,prefix+value)
                elif local in ('href','src') and value.startswith('#'):e.set(key,'#'+prefix+value[1:])
                elif reference:e.set(key,'url(#'+prefix+reference[2]+')')
    return root

def normalize_drawio_svg(data):
    """Freeze Draw.io's adaptive-color export to its authored light palette.

    The compiler cannot evaluate CSS light-dark()/custom properties. The random
    root ID is used solely by that adaptive stylesheet and is removed with it.
    """
    root=ET.fromstring(data)
    for parent in root.iter():
        for child in list(parent):
            if child.tag.split('}')[-1]=='style':
                if '@supports (color: light-dark(' not in (child.text or ''):raise NativeDataError('DRAWIO_STYLESHEET_UNQUALIFIED')
                parent.remove(child)
    if root.get('id','').startswith('ge-svg-'):root.attrib.pop('id')
    palette=r'(?:rgba?\([^)]*\)|#[0-9a-fA-F]+|[A-Za-z]+)'
    for e in root.iter():
        for key,value in list(e.attrib.items()):
            value=re.sub(r'light-dark\(\s*('+palette+r')\s*,\s*'+palette+r'\s*\)',lambda m:m[1],value)
            value=re.sub(r'var\(--ge-adaptive-fg,\s*('+palette+r')\s*\)',lambda m:m[1],value)
            if key=='style':value=re.sub(r'color-scheme\s*:[^;]+;?','',value)
            e.set(key,value)
    return ET.tostring(safe_svg(ET.tostring(root)),encoding='utf-8')

def animated_svg(data,node,*,part_index=0):
    from html import escape
    identity=node.occurrence.anchor+':diagram:'+str(part_index);root=safe_svg(data,prefix=identity+'-')
    namespace='{http://www.w3.org/2000/svg}'
    parent=next((e for e in root.iter(namespace+'g') if e.get('data-cell-id')=='0'),root)
    layers=[e for e in parent if e.tag==namespace+'g' and e.get('data-cell-id')]
    if not layers:layers=[e for e in root if e.tag==namespace+'g']
    for i,layer in enumerate(layers):
        layer.set('data-id',identity+':layer:'+str(layer.get('data-cell-id',i)))
        layer.set('class','pub-diagram-layer'+(' fragment fade-in' if i and node.settings.get('diagram.steps') else ''))
    s=node.settings;minimum=float(s.get('diagram.min_scale',.01));maximum=float(s.get('diagram.max_scale',3))
    if minimum>maximum:raise NativeDataError('DIAGRAM_SCALE_RANGE_INVALID',node.source.source_uuid)
    padding=float(s.get('diagram.padding',.06));duration=float(s.get('diagram.duration',500));easing=s.get('diagram.easing','ease')
    if not all(math.isfinite(v) for v in (padding,duration,minimum,maximum)) or not 0<=padding<=1 or duration<0 or minimum<=0 or easing not in ('ease','linear','ease-in','ease-out','ease-in-out'):raise NativeDataError('DIAGRAM_VIEWPORT_INVALID',node.source.source_uuid)
    viewport=s.get('diagram.viewport','none')
    if viewport not in ('none','fit-visible'):raise NativeDataError('DIAGRAM_VIEWPORT_INVALID',node.source.source_uuid)
    attrs={'data-diagram-viewport':viewport,'data-padding':padding,'data-min-scale':minimum,'data-max-scale':maximum,'data-duration-ms':duration,'data-easing':easing}
    # The renderer sizes the wrapper by Media size; the diagram fills it.
    attrs['style']='--pub-diagram-height:100%'
    # Inline HTML's SVG/foreignObject parser assigns namespaces itself. Prefixes
    # produced by ElementTree would become unknown HTML custom elements.
    for e in root.iter():e.tag=e.tag.split('}')[-1]
    return '<div class="pub-diagram" '+ ' '.join(k+'="'+escape(str(v),quote=True)+'"' for k,v in attrs.items())+'>'+ET.tostring(root,encoding='unicode')+'</div>'
