"""Recursive document emission from immutable target plans and typed values."""
from __future__ import annotations
from dataclasses import dataclass,replace
from html.parser import HTMLParser
from importlib import resources
from collections.abc import Mapping
import re
from app.contracts import immutable
from app.logseq.native import NativeDataError
from app.authoring.models import Target
from app.authoring.styling import ExportClock,convert_length
from .block_renderer import render_markdown,render_parts,safe_href,VIEWS,TONES


def string(value):
    """Typst string literal from data; JSON's \\uXXXX is not Typst syntax."""
    result='"'
    for char in str(value):
        result+= {'\\':'\\\\','"':'\\"','\n':'\\n','\r':'\\r','\t':'\\t'}.get(char, '\\u{'+format(ord(char),'x')+'}' if ord(char)<32 else char)
    return result+'"'


def text(value):return '#text('+string(value)+')'


class MarkdownTree(HTMLParser):
    def __init__(self):super().__init__();self.root=['root',{},[]];self.stack=[self.root]
    def handle_starttag(self,tag,attrs):
        node=[tag,dict(attrs),[]];self.stack[-1][2].append(node)
        if tag not in ('br','hr'):self.stack.append(node)
    def handle_endtag(self,tag):
        if len(self.stack)>1 and self.stack[-1][0]==tag:self.stack.pop()
    def handle_data(self,value):self.stack[-1][2].append(value)


def markdown_document(value,*,inline=False,replacements=None):
    parser=MarkdownTree();parser.feed(render_markdown(value,inline=inline))
    single_paragraph=inline and len(parser.root[2])==1 and isinstance(parser.root[2][0],list) and parser.root[2][0][0]=='p'
    def emit(node):
        if isinstance(node,str):
            if not replacements:return text(node)
            pattern='('+'|'.join(re.escape(marker) for marker in replacements)+')'
            return ''.join(replacements[v] if v in replacements else text(v) for v in re.split(pattern,node) if v)
        tag,attrs,children=node;body=''.join(emit(c) for c in children)
        if tag in ('root','tbody','thead'):return body
        if tag=='p':return body if single_paragraph else body+'#parbreak()\n'
        if tag in ('strong','em','del','s'):return '#'+{'strong':'strong','em':'emph','del':'strike','s':'strike'}[tag]+'['+body+']'
        if tag=='a':
            href=safe_href(attrs.get('href',''))
            return '#link('+string(href)+')['+body+']'
        if tag=='code':return '#text(font:"DejaVu Sans Mono")['+body+']'
        if tag=='br':return '#linebreak()'
        if tag=='hr':return '#line(length:100%)'
        if tag=='blockquote':return '#quote(block:true)['+body+']'
        if re.fullmatch('h[1-6]',tag):return '#heading(level:'+tag[1]+')['+body+']\n'
        if tag in ('ul','ol'):
            return '#'+('list' if tag=='ul' else 'enum')+'('+','.join('['+''.join(emit(v) for v in c[2])+']' for c in children if isinstance(c,list) and c[0]=='li')+',)\n'
        if tag=='li':return body
        if tag=='pre':return '#block(breakable:true)['+body+']\n'
        if tag=='table':raise NativeDataError('MARKDOWN_TABLE_MODEL_REQUIRED')
        raise NativeDataError('MARKDOWN_DOCUMENT_ELEMENT_UNSUPPORTED',tag)
    return emit(parser.root)


def fractional_tracks(value,count):
    if value is None:return ('1fr',)*count
    tokens=str(value).split()
    if re.fullmatch(r'(?:\d+(?:\.\d+)?)(?::\d+(?:\.\d+)?)+',str(value)):
        tokens=[t+'fr' for t in str(value).split(':')]
    if not tokens or any(not re.fullmatch(r'(?:\d+(?:\.\d+)?|\.\d+)fr',t) or float(t[:-2])<=0 for t in tokens):
        return None
    return tuple(tokens)


@dataclass(frozen=True)
class DocumentRenderResult:
    source: str
    resources: Mapping
    diagnostics: tuple
    def __post_init__(self):object.__setattr__(self,'resources',immutable(dict(self.resources)))


class DocumentRenderer:
    def __init__(self,*,media=None,citations=None,table_renderer=None,generated_renderer=None,resource_bundle=None):
        self.media=immutable(dict(media or {}));self.citations=immutable(dict(citations or {}))
        self.table_renderer=table_renderer;self.generated_renderer=generated_renderer;self.diagnostics=[]
        self.regions=False
        self.column_parts=0
        from .resource_bundle import freeze_bundle
        self.resource_bundle=freeze_bundle(resource_bundle)

    # Boundaries of a two-column part (openspec document-text-columns). An element
    # across the text columns ends the column container around its ancestors, which
    # nested Typst calls cannot express. Markers carry the boundaries up to
    # columns_region. string() never emits NUL, so no content can hold a marker.
    MARK='\x00'
    SPAN_START='\x00S\x00'
    SPAN_END='\x00E\x00'
    PAGE_BREAK='\x00P\x00'

    @staticmethod
    def gap_marker(gap):
        """The spacing between two children of a flow, where one of them holds a marker."""
        return '\x00G'+gap+'\x00'

    def region_control(self,node):
        """Whether `node` or a descendant runs across the text columns or sets their number."""
        return bool(node.settings.get('document.allColumns') or (node.source.kind!='publication' and self.local_columns(node) is not None)
                    or any(self.region_control(c) for c in (*node.children,*node.notes)))

    def columns_region(self,content,*,balance_last=False):
        """Resolves the markers of one two-column part. Each run of flow content
        becomes a column container; spans, page breaks and the gaps beside them
        stand between the containers. The run above a span is divided between both
        columns; `balance_last` says that full-width content follows the part."""
        out=[]
        run=[]
        gaps=[]
        span=None

        def flush(balance):
            text=''.join(run)
            run.clear()
            if not text.strip():
                return
            # A part with a column break keeps the author's division.
            if balance and '#colbreak(' not in text:
                self.column_parts+=1
                out.append('#pub-columns(balance:true,id:'+str(self.column_parts)+')['+text+']\n')
            else:
                out.append('#pub-columns()['+text+']\n')

        def spacing():
            result=''.join('#v('+gap+')\n' for gap in gaps)
            gaps.clear()
            return result

        for token in re.split('(\x00[^\x00]*\x00)',content):
            if span is not None:
                if token==self.SPAN_END:
                    out.append(''.join(span)+'\n')
                    span=None
                else:
                    span.append(token)
            elif token==self.SPAN_START:
                flush(True)
                out.append(spacing())
                span=[]
            elif token==self.PAGE_BREAK:
                flush(False)
                out.append(spacing()+'#pagebreak(weak:true)\n')
            elif token.startswith('\x00G'):
                gaps.append(token[2:-1])
            elif token==self.SPAN_END:
                continue
            elif not token.strip():
                run.append(token)
            elif ''.join(run).strip():
                # A gap inside a run stays inside its column container.
                run.append(spacing()+token)
            else:
                # A gap before a run stands above the column container.
                out.append(spacing())
                run.append(token)
        if span is not None:
            out.append(''.join(span)+'\n')
        flush(balance_last)
        out.append(spacing())
        return ''.join(out)

    def diagnostic(self,node,code,field=None,params=None):
        self.diagnostics.append({'code':code,'nodeUuid':node.source.source_uuid,'target':'document','field':field,**({'params':dict(params)} if params else {})})

    def length(self,node,value,*,fallback='auto',field=None,relative=False):
        if relative and re.fullmatch(r'(?:\d+(?:\.\d*)?|\.\d+)%',str(value).strip()):return str(value).strip()
        converted=convert_length(value,fallback=fallback)
        for code in converted.diagnostics:self.diagnostic(node,code,field)
        return converted.typst

    # Document Media size (media-sizing): Suite Default limits Text width media to
    # half of the page body height.
    DEFAULT_MAX_HEIGHT='50%'

    def media_size(self,node,path,alt):
        settings,uuid=node.settings,node.source.source_uuid
        size=settings.get('media.size','text')
        if size not in ('text','original','fixed'):raise NativeDataError('MEDIA_SIZE_INVALID',uuid)
        source,alt=string(path),string(alt)
        if size=='fixed':
            def dimension(key,code,relative):
                if key not in settings:return 'auto'
                value=str(settings[key]).strip()
                if relative and re.fullmatch(r'(?:\d+(?:\.\d*)?|\.\d+)%',value):return value
                try:return convert_length(value).typst
                except NativeDataError:raise NativeDataError(code,uuid) from None
            width,height=dimension('media.width','MEDIA_WIDTH_INVALID',True),dimension('media.height','MEDIA_HEIGHT_INVALID',False)
            # Cropping only matters for a complete frame; the resolver deactivates it otherwise.
            crop=settings.get('media.fit','contain') if width!='auto' and height!='auto' else 'contain'
            if crop not in ('contain','cover'):raise NativeDataError('MEDIA_FIT_INVALID',uuid)
            return '#image('+source+',width:'+width+',height:'+height+',fit:'+string(crop)+',alt:'+alt+')'
        # Measure the picture so its frame keeps its proportions within the column.
        natural='let natural=measure(image('+source+'))'
        if size=='original':
            return '#layout(size=>{'+natural+';image('+source+',width:calc.min(natural.width,size.width),alt:'+alt+')})'
        limit=str(settings.get('media.maxHeight',self.DEFAULT_MAX_HEIGHT)).strip()
        percent=re.fullmatch(r'((?:\d+(?:\.\d*)?|\.\d+))%',limit)
        if percent:
            # A percentage refers to the page body height; unbounded containers have no limit.
            # Inside a column container the region is only the rest of the page, and it has
            # no end while a part is measured. The page itself gives the body height there.
            basis='pub-body-height()' if self.regions else 'size.height'
            maximum='if '+basis+' < 100000pt {'+basis+' * '+str(float(percent.group(1))/100)+'} else {none}'
        else:
            try:maximum=convert_length(limit).typst
            except NativeDataError:raise NativeDataError('MEDIA_MAX_HEIGHT_INVALID',uuid) from None
        return ('#layout(size=>'+('context' if self.regions else '')+'{'+natural+';let maximum='+maximum+';let ratio=natural.width/natural.height;'
                'image('+source+',width:if maximum==none{size.width}else{calc.min(size.width,maximum*ratio)},alt:'+alt+')})')

    def part(self,part,node):
        kind=part.kind.value
        if kind=='markdown':return markdown_document(part.text,inline=not part.block)
        if kind=='code':
            from app.authoring.media import highlight_steps,code_boundaries
            highlight_steps(node.settings.get('code.highlights'),len(part.text.splitlines()))
            if node.settings.get('code.highlights'):self.diagnostic(node,'DOCUMENT_CODE_HIGHLIGHTS_STATIC','code.highlights')
            if not part.block:return '#raw('+string(part.text)+')'
            boundaries=code_boundaries(node.settings.get('code.breakLines'),node.settings.get('code.highlights'))
            width=self.length(node,node.settings.get('code.width','100%'),fallback='100%',field='code.width',relative=True)
            if 'code.max_height' in node.settings:self.diagnostic(node,'DOCUMENT_CODE_NATURAL_HEIGHT','code.max_height')
            arguments=string(part.text)+(',lang:'+string(part.language) if part.language else '')+',width:'+width+',numbers:'+str(bool(node.settings.get('code.lineNumbers',False))).lower()+',boundaries:'+('none' if boundaries is None else '('+','.join(map(str,boundaries))+(',' if boundaries else '')+')')
            return '#pub-code('+arguments+')\n'
        if kind=='math':
            from app.media.math import math_identity
            asset=self.media.get(math_identity(part.text,part.block))
            if asset is None:raise NativeDataError('MATH_MATERIALIZATION_REQUIRED',node.source.source_uuid)
            # One em of the formula is one em of its text; the descent lies below the baseline.
            em=asset.get('em') or {}
            height=(',height:'+format(em['height'],'g')+'em') if 'height' in em else ''
            image='#image('+string(asset.get('documentPath') or asset['path'])+',alt:'+string(part.text)+height+')'
            if part.block:return '#align(center)['+image+']\n'
            return '#box(baseline:'+(format(em['depth'],'g')+'em' if 'depth' in em else '20%')+')['+image+']'
        if kind=='reference':
            label=text(part.text)
            if part.href and part.href.startswith('#'):return '#link(label('+string(part.href[1:])+'))['+label+']'
            return label
        if kind=='citation':
            citation=self.citations.get(part.target_uuid)
            if citation is None:raise NativeDataError('CITATION_REGISTRY_REQUIRED',node.source.source_uuid)
            return citation
        if kind in ('image','video','diagram'):
            asset=self.media.get(part.asset_identity)
            if asset is None:raise NativeDataError('MEDIA_MATERIALIZATION_REQUIRED',node.source.source_uuid)
            path=asset.get('documentPath') or asset.get('path')
            if not path:raise NativeDataError('DOCUMENT_MEDIA_DERIVATIVE_REQUIRED',node.source.source_uuid)
            if kind=='video':self.diagnostic(node,'DOCUMENT_VIDEO_STATIC')
            if kind=='diagram':self.diagnostic(node,'DOCUMENT_DIAGRAM_STATIC')
            from app.authoring.media import media_css,border
            projected=dict(node.settings)
            if projected.get('media.border')=='custom':
                self.diagnostic(node,'DOCUMENT_MEDIA_BORDER_STANDARD','media.border');projected['media.border']='standard'
            if projected.get('media.shadow','none')!='none':projected['media.shadow']='none'
            media_css(projected)
            image=self.media_size(node,path,part.text)
            border_kind=projected.get('media.border','none')
            if border_kind!='none':
                w,style,paint=border(node.settings.get('media.borderCustom') if border_kind=='custom' else '1px solid #aeb7c2')
                image='#block(inset:2pt,stroke:(paint:rgb('+string(paint)+'),thickness:'+w.typst+',dash:'+string(style)+'))['+image+']'
            if node.settings.get('media.shadow','none')!='none':self.diagnostic(node,'DOCUMENT_MEDIA_SHADOW_OMITTED','media.shadow')
            if node.settings.get('media.blend','normal')!='normal':self.diagnostic(node,'DOCUMENT_MEDIA_BLEND_NORMAL','media.blend')
            align=node.settings.get('media.align','center')
            caption=node.settings.get('figure.caption') if '__figure__' not in node.settings else None
            if caption is not None:image='#{show figure: set align('+align+')\nfigure(['+image+'],caption:['+markdown_document(str(caption))+'])}'
            else:image='#align('+align+')['+image+']'
            return image+'\n'
        if kind=='macro':raise NativeDataError('MACRO_RENDERER_REQUIRED',node.source.source_uuid)
        raise NativeDataError('CONTENT_KIND_UNSUPPORTED',node.source.source_uuid)

    def body(self,node):
        body=render_parts(node.source.parts,lambda part,i:self.part(part,node),markdown_document)
        return self.figure_content(node,body)

    def figure_content(self,node,body):
        figure=node.settings.get('__figure__')
        if figure:
            caption=render_parts(node.settings['__caption_parts__'],lambda part,i:self.part(part,node),markdown_document) if '__caption_parts__' in node.settings else markdown_document(str(figure['caption']),inline=True)
            body='#metadata('+string(node.source.source_uuid)+') <'+figure['anchor']+'>'+body+'#parbreak()#align(center)['+text('Figure '+str(figure['number'])+': ')+caption+']'
            # A page break or an element across the text columns cannot stand inside a block.
            # The figure keeps its anchor and caption; only the block around them is left out.
            body=body+'\n' if any(self.pagination_control(child) for child in node.children) else '#block(breakable:true,width:100%)['+body+']\n'
        return body

    def children(self,node,*,grid_depth=0,region_columns=1):
        s=node.settings;mode=s.get('layout.mode') or 'flow';mode={'split-x':'columns','split-y':'rows'}.get(mode,mode)
        children=node.children
        if not children:return ''
        unit=getattr(self,'theme_spacing','8pt')
        gap={'none':'0pt','small':'('+unit+') * 0.5','medium':unit,'large':'('+unit+') * 2'}.get(s.get('layout.gap') or 'medium',unit)
        if s.get('layout.gap')=='custom':gap=self.length(node,s['layout.gapCustom'],fallback='8pt',field='layout.gapCustom')
        tracks=None;fallback=False
        if mode=='columns':
            raw=s.get('layout.columns')
            tracks=fractional_tracks(raw,len(children)) if raw else {'one-two':('1fr','2fr'),'two-one':('2fr','1fr')}.get(s.get('layout.ratio'),('1fr',)*len(children))
            if tracks is None or grid_depth or any(self.pagination_control(c) for c in children):
                self.diagnostic(node,'DOCUMENT_LAYOUT_LINEARIZED');fallback=True
            elif len(tracks)!=len(children):
                self.diagnostic(node,'LAYOUT_TRACK_COUNT_MISMATCH');tracks=('1fr',)*len(children)
        elif mode=='rows':
            self.diagnostic(node,'DOCUMENT_ROWS_NATURAL_FLOW')
            if s.get('layout.rows') is not None:self.diagnostic(node,'DOCUMENT_ROW_TRACKS_NATURAL_FLOW','layout.rows')
        elif mode=='centered-stack':self.diagnostic(node,'DOCUMENT_CENTERED_STACK_NATURAL_FLOW');mode='stack'
        elif mode not in ('flow','stack'):raise NativeDataError('DOCUMENT_LAYOUT_UNSUPPORTED',node.source.source_uuid)
        if s.get('layout.place') not in (None,'stretch'):self.diagnostic(node,'DOCUMENT_PLACEMENT_NATURAL_FLOW','layout.place')
        if s.get('layout.ratio')=='custom' and not s.get('layout.columns' if mode=='columns' else 'layout.rows'):self.diagnostic(node,'LAYOUT_CUSTOM_TRACKS_REQUIRED','layout.ratio')
        next_depth=grid_depth+1 if mode=='columns' and not fallback else grid_depth
        emitted=[]
        contents=[]
        for index,child in enumerate(children):
            content=self.node(child,grid_depth=next_depth,region_columns=region_columns)
            if mode=='columns' and not fallback:
                # Metadata supports width and reading-order qualification without
                # adding visible debug output to the publication.
                content='#layout(size => metadata((node:'+string(child.source.source_uuid)+',width:size.width.pt())) + ['+content+'])'
            emitted.append('['+content+']')
            contents.append(content)
        tuple_source='('+','.join(emitted)+',)'
        if mode=='columns' and not fallback:
            return '#pub-independent-cells('+tuple_source+',tracks:('+','.join(tracks)+',),gap:'+gap+')\n'
        # A list item is a container: it cannot hold a page break, a column break or an
        # element across the text columns. Such a list is printed without its bullets.
        bullets=bool(s.get('text.bullets'))
        if bullets and any(self.pagination_control(c) for c in children):
            self.diagnostic(node,'DOCUMENT_LAYOUT_LINEARIZED')
            bullets=False
        if any(self.MARK in content for content in contents):
            # A child ends or leaves the column container, so the children cannot be
            # the arguments of one call. pub-flow without bullets is this sequence.
            return self.gap_marker(gap).join(contents)+'\n'
        return '#pub-flow('+tuple_source+',gap:'+gap+',bullets:'+('true' if bullets else 'false')+')\n'

    @staticmethod
    def local_columns(node):
        value=node.source.fields.get('document_columns')
        return value.value if value is not None and getattr(value,'state',None)=='value' else None

    def pagination_control(self,node):
        return bool(node.settings.get('document.pageBreak') or node.settings.get('document.columnBreak') or node.settings.get('document.allColumns') or self.local_columns(node) is not None or any(self.pagination_control(c) for c in (*node.children,*node.notes)))

    def finish(self,node,content,region_columns):
        # An element across the text columns stands at page level, between two column containers.
        if node.settings.get('document.allColumns') and region_columns>1:
            return self.SPAN_START+content+self.SPAN_END
        return content

    def node(self,node,*,grid_depth=0,region_columns=1,region_applied=False):
        s=node.settings;kind=node.source.kind
        local=self.local_columns(node)
        if kind!='publication' and local is not None and local!=region_columns and not region_applied:
            if local not in (1,2):raise NativeDataError('DOCUMENT_COLUMNS_INVALID',node.source.source_uuid)
            if grid_depth:
                self.diagnostic(node,'DOCUMENT_REGION_LINEARIZED')
            else:
                inner=self.node(node,grid_depth=0,region_columns=local,region_applied=True)
                # One column inside two runs across the page; two inside one are a column container in place.
                return self.SPAN_START+inner+self.SPAN_END if local==1 else self.columns_region(inner,balance_last=True)
        # The content of an element across the text columns is set in one column.
        span=bool(s.get('document.allColumns')) and region_columns>1
        outer_columns,region_columns=region_columns,1 if span else region_columns
        prefix=''
        # A page break cannot stand inside a column container; columns_region puts it between two.
        if s.get('document.pageBreak'):prefix+=self.PAGE_BREAK if region_columns>1 and self.regions else '#pagebreak(weak:true)\n'
        elif s.get('document.columnBreak'):
            if not span:
                prefix+='#colbreak(weak:true)\n'
            if region_columns==1:self.diagnostic(node,'DOCUMENT_COLUMN_BREAK_SINGLE_COLUMN')
        prefix+='#metadata('+string(node.source.source_uuid)+') <'+node.occurrence.anchor+'>\n'
        if kind=='publication':return prefix+self.generated_content.before_children(node,self)+self.children(node,grid_depth=grid_depth,region_columns=region_columns)+self.generated_content.after(node,self)
        if kind in ('chapter','slide'):
            level=1 if kind=='chapter' else 2
            title_node=replace(node,settings={k:v for k,v in s.items() if k not in ('__figure__','figure.caption')}) if '__figure__' in s else node
            body=self.children(node,grid_depth=grid_depth,region_columns=region_columns)
            number = self.generated_content.heading_prefix(node.occurrence.anchor)
            title = (text(number) if number else '') + self.body(title_node)
            content=prefix+'#heading(level:'+str(level)+')['+title+']\n'+self.generated_content.before_children(node,self)+self.figure_content(node,body)+self.generated_content.after(node,self)+self.notes(node,grid_depth,region_columns)
            return self.finish(node,content,outer_columns)
        from app.authoring.tables import markdown_model
        if kind=='table' or markdown_model(node) is not None:
            from .typst_tables import DocumentTableRenderer
            table=(self.table_renderer or DocumentTableRenderer())(node,self)
            return self.finish(node,prefix+table,outer_columns)
        if kind in ('contents','bibliography'):
            if self.generated_renderer is None:raise NativeDataError('GENERATED_CONTENT_RENDERER_REQUIRED',node.source.source_uuid)
            return self.finish(node,prefix+self.generated_renderer(node,self),outer_columns)
        if kind=='browser-pane':
            self.diagnostic(node,'DOCUMENT_BROWSER_STATIC')
            url=s.get('browser.url')
            body=self.body(node)+(('#parbreak()#link('+string(safe_href(url))+')['+text(url)+']') if url else '')
        else:body=self.body(node)
        view=s.get('appearance.view') or 'plain';tone=s.get('appearance.tone') or 'neutral'
        if view not in VIEWS:raise NativeDataError('DOCUMENT_VIEW_UNSUPPORTED',node.source.source_uuid)
        if tone not in TONES:raise NativeDataError('DOCUMENT_TONE_UNSUPPORTED',node.source.source_uuid)
        if 'quote.attribution' in s:body+='#parbreak()#emph['+text(s['quote.attribution'])+']'
        # The own text of a block, such as a Group title, stays on the page of its first child
        # (content-typesetting). A child with a page setting places its own break.
        if body.strip() and node.children and not any(self.pagination_control(child) for child in node.children):
            body='#block(sticky:true,width:100%)['+body+']'
        descendants=self.children(node,grid_depth=grid_depth,region_columns=region_columns)+self.notes(node,grid_depth,region_columns)
        if any(self.pagination_control(child) for child in (*node.children,*node.notes)):
            # Page-level controls cannot live in a block container. Keep all
            # content and status meaning, and explicitly reduce its surface.
            self.diagnostic(node,'DOCUMENT_PAGINATION_SURFACE_LINEARIZED')
            label=TONES[tone][1]
            if label and self.tone_icons:
                body='#pub-surface(view:"plain",tone:'+string(tone)+')['+body+']'
            elif label:
                body=text(label)+'#parbreak()'+body
            result=prefix+body+descendants+'#parbreak()\n'
        else:result=prefix+'#pub-surface(view:'+string(view)+',tone:'+string(tone)+')['+body+descendants+']\n'
        return self.finish(node,result,outer_columns)

    def notes(self,node,grid_depth,region_columns):
        result=[]
        for note in node.notes:
            content=self.node(note,grid_depth=grid_depth,region_columns=region_columns)
            if self.pagination_control(note):
                self.diagnostic(note,'DOCUMENT_NOTE_PAGINATION_LINEARIZED');result.append(content)
            else:result.append('#block(breakable:true,inset:6pt,stroke:0.5pt+gray)['+content+']\n')
        return ''.join(result)

    def render(self,plan,*,clock=None,metadata=None,theme=None,template_source=None,theme_resources=None,logo=None,template_id=None):
        self.tone_icons = template_id == "suite-default"
        if plan.target!=Target.DOCUMENT:raise NativeDataError('DOCUMENT_TARGET_REQUIRED')
        self.diagnostics=[]
        root=plan.roots[0] if plan.roots else None
        # Only a Lecture with an element across the text columns, or with a column
        # count of its own, is set with column containers. Every other keeps page columns.
        self.regions=any(self.region_control(n) for n in plan.roots)
        self.column_parts=0
        from .generated import prepare_renderer
        prepare_renderer(self,plan)
        metadata=metadata or (clock or ExportClock.start()).metadata(plan.publication.root,root.settings if root else {})
        if root and root.settings.get('publication.structure')=='outline':self.diagnostic(root,'DOCUMENT_NATIVE_OUTLINE_PRESERVED','publication.structure')
        language=root.settings.get('document.language','en') if root else 'en'
        if not re.fullmatch(r'[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*',language):raise NativeDataError('DOCUMENT_LANGUAGE_INVALID')
        source='#import "resources/native.typ": pub-surface as native-surface,pub-table-data as native-table-data,pub-flow,pub-independent-cells,pub-code'+(',pub-columns,pub-body-height' if self.regions else '')+'\n'
        self.theme_spacing='8pt'
        theme_source='(:)'
        if theme is not None:
            self.theme_spacing=theme.typst.get('spacing','8pt')
            members=[]
            for key,value in theme.typst.items():
                if key=='font':continue
                members.append(string(key)+':'+(value if key in ('spacing','radius') else 'rgb('+string(value)+')'))
            # declare-theme-tokens: resolved Theme tokens as typed Typst values.
            if theme.tokens:members.append('tokens:('+','.join(string(k)+':'+v.typst for k,v in theme.tokens.items())+',)')
            theme_source='('+','.join(members)+',)' if members else '(:)'
        source+='#let lecturer-theme=json("resources/theme.json")\n#let pub-theme='+theme_source+'\n#let pub-surface(..args)=native-surface(..args,theme:pub-theme'+(',icons:true' if self.tone_icons else '')+')\n#let pub-table-data(..args)=native-table-data(..args,theme:pub-theme)\n'
        source+='#set document(title:'+string(metadata['title'])+',author:'+string(metadata.get('author',''))+',keywords:('+string(metadata.get('description',''))+',))\n'
        source+='#set page(paper:"a4",margin:18mm,numbering:"1")\n#set text(font:"DejaVu Sans",size:10pt,lang:'+string(language.split('-')[0])+')\n'
        if theme is not None:
            # ship-fonts-with-themes: an available family with DejaVu Sans for the characters it lacks.
            # improve-pdf-readability: without a Theme font the Template's Document tokens apply.
            from app.authoring.styling import document_font,font_notice,font_stack
            if family:=document_font(theme):source+='#set text(font:'+font_stack(family)[1]+')\n'
            for name,rule in (('document-text-size','text(size:'),('document-page-margin','page(margin:')):
                if name in theme.tokens:source+='#set '+rule+theme.tokens[name].typst+')\n'
            if root:
                for field,family in theme.font_fallbacks:
                    if field in ('theme.font','token.document-font'):self.diagnostic(root,'DOCUMENT_THEME_FONT_FALLBACK',field,font_notice(family,theme.families))
            if root:
                for diagnostic in theme.diagnostics:self.diagnostic(root,*diagnostic.split(':',1))
            if 'text' in theme.typst:source+='#set text(fill:rgb('+string(theme.typst['text'])+'))\n'
            if 'background' in theme.typst:source+='#set page(fill:rgb('+string(theme.typst['background'])+'))\n'
            if 'accent' in theme.typst:source+='#show heading: set text(fill:rgb('+string(theme.typst['accent'])+'))\n'
        theme_resources = theme_resources or {}
        if module := theme_resources.get("module"):
            source += '#import '+string(module)+': theme-decoration\n'
        # Preserve the legacy Typst title block's centered hierarchy and inset.
        title='#block(width:100%,breakable:false)[#pad(x:36pt)[#align(center)[\n'
        if theme_resources.get("module"):
            title += '#theme-decoration(pub-theme)\n'
        for asset, width in ((logo or theme_resources.get("logo"), "20%"), (theme_resources.get("cover"), "100%")):
            if asset:
                title += '#image('+string(asset)+', width:'+width+')#parbreak()\n'
        for key,size in (('title','20pt'),('subtitle','17pt'),('author','15pt'),('date','11pt')):
            if metadata.get(key):
                accent=',fill:rgb('+string(theme.typst['accent'])+')' if key=='title' and theme is not None and 'accent' in theme.typst else ''
                title+='#text(size:'+size+accent+')['+text(metadata[key])+']#parbreak()\n'
        title+=']]]#v(5%)\n'
        columns=root.settings.get('document.columns',1) if root else 1
        if columns not in (1,2):raise NativeDataError('DOCUMENT_COLUMNS_INVALID')
        source+='#set page(columns:'+str(1 if self.regions else columns)+')\n'
        if page_module := theme_resources.get("page-module"):
            title_value = string(metadata['title'])
            subtitle_value = string(metadata.get('subtitle', ''))
            source += '#import '+string(page_module)+': theme-page\n'
            source += f'#set page(..theme-page({title_value}, {subtitle_value}))\n'
        if heading_module := theme_resources.get("heading-module"):
            source += '#import '+string(heading_module)+': theme-chapter-heading, theme-section-heading\n'
            source += '#show heading.where(level: 1, outlined: true): theme-chapter-heading\n'
            source += '#show heading.where(level: 2, outlined: true): theme-section-heading\n'
        content=''.join(self.node(n,region_columns=columns) for n in plan.roots)
        if self.regions:
            source+=title+(self.columns_region(content) if columns>1 else content)
            if self.MARK in source:
                raise NativeDataError('RENDERER_DOCUMENT_REGION_UNRESOLVED')
        else:
            source+=(('#place(top,float:true,scope:"parent")['+title+']\n') if columns>1 else title)+content
        if template_source is not None:
            from .template_shell import render_document_shell
            source=render_document_shell(template_source,source,metadata=metadata,language=language)
        from .resource_bundle import resource
        owned={'resources/native.typ':resource(self.resource_bundle,'resources/native.typ',lambda:resources.files('app.renderer').joinpath('resources/native.typ').read_bytes())}
        from app.compiler import font_resources
        for name,data in font_resources(self.resource_bundle).items():owned['resources/fonts/'+name]=data
        from app.logseq.native import plain
        import json
        owned['resources/theme.json']=json.dumps({'values':plain(theme.typst) if theme else {},'extensions':plain(theme.extensions) if theme else {},'tokens':{k:v.css for k,v in theme.tokens.items()} if theme else {}},sort_keys=True,ensure_ascii=False,allow_nan=False).encode()
        return DocumentRenderResult(source,{**owned,**self.generated_content.resources()},tuple(self.diagnostics))
