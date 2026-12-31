"""One immutable recursive composition boundary for native HTML content."""
from __future__ import annotations
from dataclasses import dataclass
from html import escape
from html.parser import HTMLParser
from importlib import resources
from collections.abc import Mapping
from urllib.parse import urlsplit
import json
import re
import markdown
from app.logseq.native import NativeDataError
from app.contracts import immutable
from app.authoring.models import Target
from app.authoring.styling import convert_length, color, ExportClock
from .layouts import html_layout

VIEWS=('plain','card','callout','statement','hero')
TONES={'neutral':('',''),'info':('i','Information'),'success':('✓','Success'),
       'warning':('!','Warning'),'danger':('!','Danger'),'important':('★','Important'),
       'tip':('i','Tip'),'question':('?','Question'),'exercise':('✎','Exercise'),
       'solution':('✓','Solution'),'definition':('≡','Definition'),'example':('•','Example'),
       'summary':('≡','Summary')}


def attr(value):return escape(str(value),quote=True)


def safe_href(value):
    parsed=urlsplit(value)
    if parsed.scheme.lower() not in ('','http','https','mailto') or parsed.netloc and not parsed.scheme:
        raise NativeDataError('CONTENT_URL_UNSUPPORTED')
    if any(ord(c)<32 for c in value):raise NativeDataError('CONTENT_URL_INVALID')
    return value


class SafeMarkdown(HTMLParser):
    TAGS={'p','strong','em','del','s','ul','ol','li','blockquote','pre','code','a','br','hr',
          'h1','h2','h3','h4','h5','h6','table','thead','tbody','tr','td','th'}
    def __init__(self):super().__init__(convert_charrefs=True);self.output=[]
    def handle_starttag(self,tag,attrs):
        if tag not in self.TAGS:return
        valid=[]
        for key,value in attrs:
            if tag=='a' and key=='href':valid.append(('href',safe_href(value or '')))
            if key=='title':valid.append((key,value or ''))
            if tag=='code' and key=='class' and re.fullmatch(r'language-[\w+-]+',value or ''):valid.append((key,value))
        self.output.append('<'+tag+''.join(' '+k+'="'+attr(v)+'"' for k,v in valid)+'>')
    def handle_endtag(self,tag):
        if tag in self.TAGS and tag not in ('br','hr'):self.output.append('</'+tag+'>')
    def handle_data(self,data):self.output.append(escape(data))


def render_markdown(text,*,inline=False,replacements=None):
    prefix=suffix=''
    if inline:
        if not text.strip():return escape(text)
        prefix=re.match(r'^\s*',text)[0];suffix=re.search(r'\s*$',text)[0];text=text.strip()
    # Raw HTML is authored text, never an executable browser instruction.
    parser=SafeMarkdown();parser.feed(markdown.markdown(escape(text),extensions=['tables','sane_lists']))
    result=''.join(parser.output)
    if inline and result.startswith('<p>') and result.endswith('</p>') and result.count('<p>')==1:result=result[3:-4]
    result=escape(prefix)+result+escape(suffix)
    for marker,value in (replacements or {}).items():result=result.replace(marker,value)
    return result


def render_parts(parts,render_part,render_text,render_block=None):
    """Parse each inline run once so emphasis can surround typed content."""
    parts=tuple(parts);authored=''.join(p.text for p in parts);prefix='PUBINLINETOKEN'
    while prefix in authored:prefix+='X'
    output=[];chunks=[];replacements={}
    def flush():
        if chunks:output.append(render_text(''.join(chunks),inline=True,replacements=replacements))
        chunks.clear();replacements.clear()
    for index,part in enumerate(parts):
        if part.block:
            flush();value=render_part(part,index)
            output.append(render_block(value) if render_block else value)
        elif part.kind.value=='markdown':chunks.append(part.text)
        else:
            marker=prefix+str(index)+'END';chunks.append(marker);replacements[marker]=render_part(part,index)
    flush()
    return ''.join(output)


@dataclass(frozen=True)
class HtmlRenderResult:
    html: str
    diagnostics: tuple
    resources: Mapping
    def __post_init__(self):object.__setattr__(self,'resources',immutable(dict(self.resources)))


class BlockRenderer:
    def __init__(self, *, media=None, citations=None, table_renderer=None,
                 browser_renderer=None, generated_renderer=None,resource_bundle=None):
        self.media=immutable(dict(media or {}));self.citations=immutable(dict(citations or {}))
        self.table_renderer=table_renderer;self.browser_renderer=browser_renderer;self.generated_renderer=generated_renderer
        self.diagnostics=[]
        from .resource_bundle import freeze_bundle
        self.resource_bundle=freeze_bundle(resource_bundle)

    sequence_slides=0

    def diagnostic(self,node,code,field=None,params=None):
        self.diagnostics.append({'code':code,'nodeUuid':node.source.source_uuid,'target':'presentation',**({'field':field} if field else {}),**({'params':dict(params)} if params else {})})

    def part(self,part,node,part_index=0):
        kind=part.kind.value
        if kind=='markdown':return render_markdown(part.text,inline=not part.block)
        if kind=='code':
            from app.authoring.media import highlight_steps
            steps=highlight_steps(node.settings.get('code.highlights'),len(part.text.splitlines()))
            language=' class="language-'+attr(part.language)+'"' if part.language else ''
            if not part.block:return '<code>'+escape(part.text)+'</code>'
            ranges='|'.join(','.join(str(a) if a==b else str(a)+'-'+str(b) for a,b in step) for step in steps)
            numbers=node.settings.get('code.lineNumbers',False)
            attrs=' data-id="'+attr(node.occurrence.anchor+':code:'+str(part_index))+'"'
            if numbers or steps:attrs+=' data-line-numbers="'+attr(ranges)+'"'
            style=[]
            for key,name in [('code.width','width'),('code.max_height','max-height')]:
                if key in node.settings:style.append(name+':'+convert_length(node.settings[key]).css)
            return '<pre class="pub-code'+(' pub-code-no-numbers' if not numbers else '')+'" style="'+attr(';'.join(style))+'"><code'+language+attrs+'>'+escape(part.text)+'</code></pre>'
        if kind=='math':
            from app.media.math import math_identity
            asset=self.media.get(math_identity(part.text,part.block))
            if asset is None:raise NativeDataError('MATH_MATERIALIZATION_REQUIRED',node.source.source_uuid)
            # One em of the formula is one em of its text; the descent lies below the baseline.
            em=asset.get('em') or {}
            size=(' style="height:'+format(em['height'],'g')+'em'+(';vertical-align:-'+format(em['depth'],'g')+'em' if not part.block else '')+'"') if 'height' in em else ''
            return '<img class="pub-math'+(' pub-math-block' if part.block else '')+'" src="'+attr(safe_href(asset['url']))+'" alt="'+attr(part.text)+'"'+size+'>'
        if kind=='reference':return '<a href="'+attr(safe_href(part.href))+'">'+escape(part.text)+'</a>' if part.href else '<span class="pub-reference">'+escape(part.text)+'</span>'
        if kind=='citation':
            citation=self.citations.get(part.target_uuid)
            if citation is None:raise NativeDataError('CITATION_REGISTRY_REQUIRED',node.source.source_uuid)
            return str(citation)
        if kind in ('image','video','diagram'):
            value=self.media.get(part.asset_identity)
            if value is None:raise NativeDataError('MEDIA_MATERIALIZATION_REQUIRED',node.source.source_uuid)
            src=safe_href(value['url'])
            from app.authoring.media import media_css
            style=media_css(node.settings)
            size_style,fit=self.media_size(node)
            style.extend(size_style)
            if kind=='diagram' and (node.settings.get('diagram.steps') or node.settings.get('diagram.viewport','none')!='none'):
                from app.media.diagrams import animated_svg
                data=value.get('svgBytes')
                if data is None:raise NativeDataError('DIAGRAM_LAYERS_MATERIALIZATION_REQUIRED',node.source.source_uuid)
                # The layered diagram has no intrinsic ratio: its wrapper spans the
                # column and the diagram fills the wrapper's height.
                style=[d for d in style if not d.startswith('width:')]+['width:100%']
                if 'height:auto' in style:style[style.index('height:auto')]='height:var(--pub-media-preferred-height,500px)'
                image='<div'+fit+' style="'+attr(';'.join(style))+'">'+animated_svg(data,node,part_index=part_index)+'</div>'
            elif kind=='video':image='<video controls src="'+attr(src)+'" style="'+attr(';'.join(style))+'"'+fit+(' loop' if node.settings.get('media.loop') else '')+' aria-label="'+attr(part.text)+'"></video>'
            else:
                image='<img class="pub-media" src="'+attr(src)+'" alt="'+attr(part.text)+'" style="'+attr(';'.join(style))+'"'+fit+' />'
                if node.settings.get('media.lightbox'):image='<button class="pub-lightbox" type="button" aria-label="Open '+attr(part.text)+'">'+image+'</button>'
            caption=node.settings.get('figure.caption') if '__figure__' not in node.settings else None
            return '<figure class="pub-image">'+image+'<figcaption>'+render_markdown(str(caption))+'</figcaption></figure>' if caption is not None else image
        if kind=='macro':raise NativeDataError('MACRO_RENDERER_REQUIRED',node.source.source_uuid)
        raise NativeDataError('CONTENT_KIND_UNSUPPORTED',node.source.source_uuid)

    @staticmethod
    def media_size(node):
        """Presentation Media size (media-sizing): the frame style and the
        attributes that let Fit slide content adjust Fit to slide and Fill free
        space media. Returns (style declarations, attribute string)."""
        settings,uuid=node.settings,node.source.source_uuid
        size=settings.get('media.size','fit')
        if size not in ('fit','fill','fixed','original'):raise NativeDataError('MEDIA_SIZE_INVALID',uuid)
        def length(key,code):
            try:return convert_length(settings[key]).css if key in settings else None
            except NativeDataError:raise NativeDataError(code,uuid) from None
        if size=='fixed':
            width,height=length('media.width','MEDIA_WIDTH_INVALID'),length('media.height','MEDIA_HEIGHT_INVALID')
            # Cropping only matters for a complete frame; the resolver deactivates it otherwise.
            crop=settings.get('media.fit','contain') if width and height else 'contain'
            if crop not in ('contain','cover'):raise NativeDataError('MEDIA_FIT_INVALID',uuid)
            return ['object-fit:'+crop,'width:'+(width or 'auto'),'height:'+(height or 'auto'),'max-width:100%','max-height:none'],''
        if size=='original':
            return ['object-fit:contain','width:auto','height:auto','max-width:100%','max-height:none'],''
        preferred=length('media.preferredHeight','MEDIA_PREFERRED_HEIGHT_INVALID')
        minimum=length('media.minHeight','MEDIA_MIN_HEIGHT_INVALID')
        style=['object-fit:contain','width:auto','height:'+(preferred or 'var(--pub-media-preferred-height,500px)'),'max-width:100%','max-height:none']
        return style,' data-pub-media-size="'+size+'"'+(' data-pub-min-height="'+attr(minimum)+'"' if minimum else '')

    def body(self,node):
        body=render_parts(node.source.parts,lambda part,i:self.part(part,node,i),render_markdown,lambda value:'<div class="pub-part">'+value+'</div>')
        body=self.figure_content(node,body)
        from app.authoring.behavior import fragment
        behavior=fragment(node)
        return self.fragment_html(body,behavior) if behavior and behavior.own_content_only else body

    def figure_content(self,node,body):
        figure=node.settings.get('__figure__')
        if figure:
            caption=render_parts(node.settings['__caption_parts__'],lambda part,i:self.part(part,node,i),render_markdown) if '__caption_parts__' in node.settings else render_markdown(str(figure['caption']),inline=True)
            body='<figure id="'+attr(figure['anchor'])+'" class="pub-native-figure">'+body+'<figcaption>Figure '+str(figure['number'])+': '+caption+'</figcaption></figure>'
        return body

    @staticmethod
    def fragment_html(body,behavior):
        return '<div class="pub-fragment fragment '+' '.join(behavior.classes)+'" data-id="'+attr(behavior.identity)+'"'+(' data-fragment-index="'+str(behavior.index)+'"' if behavior.index is not None else '')+'>'+body+'</div>'

    @staticmethod
    def _text_alignment(node):
        horizontal=node.settings.get('layout.halign')
        return 'text-align:'+horizontal if horizontal in ('left','center','right') else ''

    def children(self,node,*,bounded=False):
        layout=html_layout(node.settings,len(node.children),bounded=bounded)
        css=layout.css
        # The slide section also contains the template's chapter heading and title.
        if node.source.kind=='slide' and (alignment:=self._text_alignment(node)):
            css+=';'+alignment
        for code in layout.diagnostics:self.diagnostic(node,code)
        cells=[]
        from app.authoring.behavior import sequence
        behavior=sequence(node)
        # The runtime turns every step after the first into a Slide of its own (native-runtime.js).
        if behavior and behavior.mode=='slides':self.sequence_slides+=max(0,len(node.children)-1)
        for index,child in enumerate(node.children):
            step=(' data-sequence-step="'+attr(behavior.steps[index].identity)+'"') if behavior else ''
            cells.append('<div class="pub-cell"'+step+(' role="listitem"' if node.settings.get('text.bullets') else '')+'>'+self.node(child,parent_layout=layout.mode)+'</div>')
        bullets=node.settings.get('text.bullets',False)
        seq=(' data-sequence="'+attr(json.dumps({'mode':behavior.mode,'automatic':behavior.automatic,'intervalMs':behavior.interval_ms,'durationMs':behavior.duration_ms},allow_nan=False,separators=(',',':'))) +'"') if behavior else ''
        return '<div class="pub-children'+(' pub-bullets' if bullets else '')+'"'+seq+(' role="list"' if bullets else '')+' data-layout="'+attr(layout.mode)+'" style="'+attr(css)+'">'+''.join(cells)+'</div>'

    def notes(self,node):
        return ''.join('<aside class="pub-note notes" role="note">'+self.node(note)+'</aside>' for note in node.notes)

    def appearance(self,node,*,parent_layout='flow'):
        view=node.settings.get('appearance.view') or 'plain';tone=node.settings.get('appearance.tone') or 'neutral'
        if view not in VIEWS:raise NativeDataError('HTML_VIEW_UNSUPPORTED',node.source.source_uuid)
        if tone not in TONES:raise NativeDataError('HTML_TONE_UNSUPPORTED',node.source.source_uuid)
        styles=[]
        for box in ('margin','padding'):
            for side in ('top','right','bottom','left'):
                key=f'box.{box}.{side}'
                if key in node.settings:styles.append(f'{box}-{side}:'+convert_length(node.settings[key],allow_negative=box=='margin').css)
        if 'box.background' in node.settings:styles.append('background:'+color(node.settings['box.background']))
        if (font:=self.text_size(node,1.35 if view=='hero' else 1)):styles.append(font)
        # Custom block position and Floating position are retired inputs
        # (refine-content-ribbons): a Block renders at its ordinary place.
        if node.settings.get('placeholder'):styles.append('min-height:1px')
        icon,label=TONES[tone]
        status=('<span class="pub-status" role="img" aria-label="'+attr(label)+'"><span aria-hidden="true">'+icon+'</span> <span class="pub-tone-name">'+label+'</span></span>') if label else ''
        return view,tone,styles,status

    @staticmethod
    def text_size(node,factor=1):
        """The font-size declaration of Font size and Font scale, or '' without either."""
        if 'text.fontSize' not in node.settings and 'text.fontScale' not in node.settings:return ''
        size=convert_length(node.settings['text.fontSize']).css if 'text.fontSize' in node.settings else 'var(--pub-base-font-size, 1rem)'
        scale=float(node.settings.get('text.fontScale',1))
        if scale<=0:raise NativeDataError('FONT_SCALE_INVALID',node.source.source_uuid)
        return f'font-size:calc({size} * {scale * factor:g})'

    def node(self,node,*,parent_layout='flow'):
        from app.authoring.behavior import fragment
        html=self.render_node(node,parent_layout=parent_layout)
        from app.authoring.tables import markdown_model
        if '__background__' in node.settings and (node.source.kind in ('table','browser','browser-pane','contents','bibliography') or markdown_model(node) is not None):
            from .backgrounds import background_layer
            html='<div class="pub-background-host">'+background_layer(self,node,'block')+'<div class="pub-background-content">'+html+'</div></div>'
        behavior=fragment(node)
        return self.fragment_html(html,behavior) if behavior and not behavior.own_content_only else html

    def render_node(self,node,*,parent_layout='flow'):
        kind=node.source.kind
        from app.authoring.tables import markdown_model
        if kind=='table' or markdown_model(node) is not None:
            from .tables import HtmlTableRenderer
            return (self.table_renderer or HtmlTableRenderer())(node,self)
        if kind in ('browser', 'browser-pane'):
            if self.browser_renderer is None:raise NativeDataError('BROWSER_RENDERER_REQUIRED',node.source.source_uuid)
            previous=getattr(self,'_browser_parent_layout','flow');self._browser_parent_layout=parent_layout
            try:return self.browser_renderer(node,self)
            finally:self._browser_parent_layout=previous
        if kind in ('contents','bibliography'):
            if self.generated_renderer is None:raise NativeDataError('GENERATED_CONTENT_RENDERER_REQUIRED',node.source.source_uuid)
            html=self.generated_renderer(node,self)
            # A generated list takes the text size of its block (content-typesetting).
            font=self.text_size(node)
            return '<div class="pub-node pub-generated-host" style="'+attr(font)+'">'+html+'</div>' if font else html
        view,tone,styles,status=self.appearance(node,parent_layout=parent_layout)
        if alignment:=self._text_alignment(node):styles.append(alignment)
        if kind=='app-component':
            return ('<div id="'+attr(node.occurrence.anchor)+'" class="pub-node pub-app-component pub-view-'+view+' pub-tone-'+tone+
                    '" style="'+attr(';'.join(styles))+'" data-app-id="'+attr(node.settings['appComponent.appId'])+
                    '" data-component-id="'+attr(node.settings['appComponent.id'])+'">'+status+
                    '<div class="pub-component-host"></div><div class="pub-component-fallback">'+self.children(node)+
                    '</div><p class="pub-component-status" role="status" hidden></p>'+self.notes(node)+'</div>')
        attribution=node.settings.get('quote.attribution')
        author='<footer class="pub-attribution">'+escape(str(attribution))+'</footer>' if attribution is not None else ''
        from .backgrounds import background_layer
        background=background_layer(self,node,'block')
        tag='blockquote' if kind=='quote' else 'div'
        return '<'+tag+' id="'+attr(node.occurrence.anchor)+'" class="pub-node pub-view-'+view+' pub-tone-'+tone+'" data-kind="'+attr(kind)+'" style="'+attr(';'.join(styles))+'">'+background+status+'<div class="pub-body">'+self.body(node)+'</div>'+author+self.children(node)+self.notes(node)+'</'+tag+'>'

    def render_fragment(self,plan):
        if plan.target!=Target.PRESENTATION:raise NativeDataError('HTML_TARGET_REQUIRED')
        self.diagnostics=[]
        return HtmlRenderResult(''.join(self.node(root) for root in plan.roots),tuple(self.diagnostics),{})
