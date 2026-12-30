"""Native authored slide structure, separate from each slide's child cells."""
from dataclasses import replace
from html import escape
from importlib import resources
import re
from app.authoring.models import Target
from app.authoring.styling import ExportClock, color, convert_length
from app.logseq.native import NativeDataError
from .block_renderer import BlockRenderer,HtmlRenderResult,attr,TONES


EMPTY_DELIVERY = '00000000-0000-4000-8000-000000000000'


def context_attribute(context):
    return '<html data-lecturer-context="' + attr(json.dumps(context, separators=(',', ':'))) + '"'


def bind_delivery(html, identity, generation_id):
    """Replace only the renderer-owned context, never a UUID in authored text."""
    from app.artifacts.publisher import graph_key
    from app.logseq.native import native_uuid
    context = dict(graphKey=graph_key(identity.graph_uuid), publicationUuid=identity.publication_uuid,
                   generationId=EMPTY_DELIVERY)
    marker = context_attribute(context).encode()
    if html.count(marker) != 1:
        raise NativeDataError('PRESENTATION_CONTEXT_INVALID')
    context['generationId'] = native_uuid(generation_id)
    return html.replace(marker, context_attribute(context).encode())


def font_faces(families):
    """One @font-face rule per face of a shipped family; the source is the file's captured path."""
    rules=[]
    for family,faces in sorted(families.items()):
        for face in faces:
            rules.append('@font-face{font-family:'+json.dumps(family,ensure_ascii=False)+';src:url('+json.dumps(face.path)+');font-weight:'+str(int(face.weight))+';font-style:'+('italic' if face.style=='italic' else 'oblique' if face.style=='oblique' else 'normal')+';font-display:block}')
    return ''.join(rules)
import json
from app.logseq.native import plain


def chapter_number(value,mode):
    if mode=='none':return ''
    if mode=='decimal':return str(value)
    if mode=='alpha':
        result=''
        while value:
            value,remainder=divmod(value-1,26);result=chr(65+remainder)+result
        return result
    if mode=='roman':
        result=''
        for number,text in [(1000,'M'),(900,'CM'),(500,'D'),(400,'CD'),(100,'C'),(90,'XC'),(50,'L'),(40,'XL'),(10,'X'),(9,'IX'),(5,'V'),(4,'IV'),(1,'I')]:
            while value>=number:result+=text;value-=number
        return result
    raise NativeDataError('CHAPTER_NUMBERING_INVALID')


# A private-use marker for {slides}; replaced by the count after the last Slide.
SLIDES_MARKER='\ue000slides\ue000'


class PresentationRenderer(BlockRenderer):
    def render(self,plan,*,clock=None,metadata=None,theme=None,template_source=None,interactive=False,context=None,template_name=None,template_id=None,theme_resources=None,logo_for=None,title_slide_styles=(),title_slide_style_fallback=None,slide_variants=('standard',),presentation_edge=False):
        if plan.target!=Target.PRESENTATION:raise NativeDataError('HTML_TARGET_REQUIRED')
        self.diagnostics=[];self.slide_number=0;self.chapter_index=0;self.chapter=None;self.chapter_seen=set();self._inside_slide=False
        self._footer_reported=set();self.sequence_slides=0;self.interactive=interactive
        self.theme_resources = theme_resources or {}
        self.logo_for = logo_for or (lambda slot, scheme: self.theme_resources.get('logo') if slot == 'title' else None)
        self.title_slide_styles = title_slide_styles
        self.title_slide_style_fallback = title_slide_style_fallback
        self.slide_variants = slide_variants
        self.theme = theme
        self.template_id = template_id
        self._variants_reported = set()
        edge_stylesheet = self.theme_resources.get("edge-stylesheet")
        if edge_stylesheet and not presentation_edge:
            raise NativeDataError('TEMPLATE_EDGE_DECORATION_UNSUPPORTED', template_id)
        self.metadata=metadata or (clock or ExportClock.start()).metadata(plan.publication.root,plan.roots[0].settings if plan.roots else {})
        root=plan.roots[0] if plan.roots else None
        self.publication_settings=root.settings if root else {}
        self.root_node=root
        from .generated import prepare_renderer
        prepare_renderer(self,plan)
        from .resource_bundle import resource
        from .template_shell import PresentationShell
        from markupsafe import Markup
        self.shell = None
        self.presentation = {'version': 1, 'metadata': self.metadata, 'language': 'en', 'edge_decoration': bool(edge_stylesheet)}
        # Existing external body-only shells keep their original integration.
        if template_source is None or re.search(rb'{%[-+]?\s*extends\b', template_source) or b'{{ body }}' not in template_source and b'{{body}}' not in template_source:
            base = resource(self.resource_bundle, 'resources/presentation-base.html',
                lambda: resources.files('app.renderer').joinpath('resources/presentation-base.html').read_bytes())
            self.shell = PresentationShell(template_source or base, bundle=self.resource_bundle or {},
                template_name=template_name or 'presentation.html', template_id=template_id or 'native', base_bytes=base)
            options_text = self.shell.render(render_mode='configuration', presentation=self.presentation)
            from .template_shell import presentation_options
            self.options = presentation_options(options_text, template_id or 'native', template_name or 'presentation.html')
        body=self.node(root) if root else ''
        # fill-slide-footer-from-publication: {slides} is known once every Slide is rendered.
        body=body.replace(SLIDES_MARKER,str(self.slide_number))
        from .resource_bundle import resource
        css=resource(self.resource_bundle,'resources/native.css',lambda:resources.files('app.renderer').joinpath('resources/native.css').read_bytes()).decode('utf-8')
        theme_data=json.dumps({'values':plain(theme.css) if theme else {},'extensions':plain(theme.extensions) if theme else {},'tokens':{k:v.css for k,v in theme.tokens.items()} if theme else {}},sort_keys=True,ensure_ascii=False,allow_nan=False).encode()
        body+='<script type="application/json" id="lecturer-theme">'+theme_data.decode().replace('<','\\u003c')+'</script>'
        theme_css=''
        if theme is not None:
            if root:
                from app.authoring.styling import font_notice
                for field,family in theme.font_fallbacks:self.diagnostic(root,'HTML_THEME_FONT_FALLBACK',field,font_notice(family,theme.families))
            names={'font':'--pub-font','accent':'--pub-accent','background':'--pub-background','text':'--pub-text','spacing':'--pub-spacing','radius':'--pub-radius'}
            names.update({'tones.'+tone:'--pub-tone-'+tone for tone in TONES if tone!='neutral'})
            # All values are validated data. Escape < to prevent closing style.
            properties=[names[k]+':'+v for k,v in theme.css.items() if k in names]
            # declare-theme-tokens: one custom property per resolved Theme token.
            properties+=['--pub-token-'+k+':'+v.css for k,v in theme.tokens.items() if v.type!='image']
            theme_css=font_faces(theme.families)+':root {'+';'.join(properties)+'}'
            theme_css=theme_css.replace('<','\\3c ')
        html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(self.metadata['title'])+'</title><link rel="stylesheet" href="resources/native.css"><link rel="stylesheet" href="resources/tables.css"><style>'+theme_css+'</style></head><body>'+body+'</body></html>'
        if self.shell is not None:
            html = self.shell.render(render_mode='shell', presentation=self.presentation,
                body=Markup(body), title=self.metadata['title'], theme_css=Markup(theme_css),
                options_json=Markup(json.dumps(self.options).replace('<', '\\u003c')))
        elif template_source is not None:
            from .template_shell import render_presentation_shell
            html=render_presentation_shell(template_source,body=body,title=self.metadata['title'],theme_css=theme_css)
        html=html.replace('</head>','<meta name="description" content="'+escape(self.metadata.get('description',''),quote=True)+'">'+'</head>',1)
        for stylesheet in (self.theme_resources.get("stylesheet"), edge_stylesheet):
            if stylesheet:
                html = html.replace('</head>', f'<link rel="stylesheet" href="{attr(stylesheet)}"></head>', 1)
        runtime={}
        if interactive:
            from .runtime import runtime_resources,stage_runtime_html
            runtime=runtime_resources(self.resource_bundle);html=stage_runtime_html(html)
        if context is not None:
            from app.artifacts.publisher import graph_key
            from app.logseq.native import native_uuid
            if not interactive or set(context)!={'graphKey','publicationUuid','generationId'} or context['graphKey']!=graph_key(plan.publication.identity.graph_uuid) or context['publicationUuid']!=plan.publication.identity.publication_uuid:raise NativeDataError('PRESENTATION_CONTEXT_INVALID')
            data={**context,'generationId':native_uuid(context['generationId'])}
            html,count=re.subn(r'<html(?=[\s>])',lambda match:context_attribute(data),html,count=1,flags=re.I)
            if count!=1:raise NativeDataError('PRESENTATION_CONTEXT_INVALID')
        from .tables import bundle_presentation_table_styles, table_resources
        from app.compiler import font_resources
        tables = table_resources(self.resource_bundle)
        html, bundled_styles = bundle_presentation_table_styles(html, tables, self.resource_bundle, template_id)
        fonts={'resources/fonts/'+name:data for name,data in font_resources(self.resource_bundle).items()}
        return HtmlRenderResult(html,tuple(self.diagnostics),{'resources/theme.json':theme_data,'resources/native.css':css.encode(),**tables,**bundled_styles,**fonts,**runtime,**self.generated_content.resources()})

    def node(self,node,*,parent_layout='flow'):
        kind=node.source.kind
        if kind=='publication':
            return '<main id="'+attr(node.occurrence.anchor)+'" class="pub-publication">'+self.generated_content.before_children(node,self)+''.join(self.node(child) for child in node.children)+self.notes(node)+self.generated_content.after(node,self)+'</main>'
        if kind=='chapter':
            self.chapter_index+=1
            previous=self.chapter
            mode=node.settings.get('chapter.numbering') or self.publication_settings.get('chapter.numbering') or 'decimal'
            number=chapter_number(self.chapter_index,mode)
            self.chapter=(node,(number+' ' if number else '')+node.source.title) if self.publication_settings.get('publication.structure','chapters')=='chapters' else None
            content=self.generated_content.before_children(node,self)+''.join(self.node(child) for child in node.children)
            self.chapter=previous
            return '<div id="'+attr(node.occurrence.anchor)+'" class="pub-chapter">'+content+self.notes(node)+'</div>'
        if kind=='slide':
            previous=self._inside_slide;self._inside_slide=True
            try:return self.slide(node)
            finally:self._inside_slide=previous
        if kind in ('contents','bibliography') and not self._inside_slide:
            if kind != 'contents' or 'contents.presentation.mode' not in node.settings:
                return self.generated_slide(super().node(node,parent_layout=parent_layout))
            if node.settings.get('is_note'):
                return super().node(node,parent_layout=parent_layout)
            if self.generated_content.empty_placement(node):
                return ''
            self._inside_slide = True
            try:
                return self.generated_slide(super().node(node,parent_layout=parent_layout), contents_node=node)
            finally:
                self._inside_slide = False
        return super().node(node,parent_layout=parent_layout)

    @staticmethod
    def transition(settings, source_uuid):
        effect = settings.get('transition.effect', 'none')
        if effect not in ('none', 'fade', 'slide', 'convex', 'concave', 'zoom'):
            raise NativeDataError('SLIDE_TRANSITION_INVALID', source_uuid)
        return effect

    def variant(self, node=None):
        """The variant and the scheme of a Slide (change add-inverse-slide-variant).

        ``node`` is the Slide, or the Chapter of a generated Chapter-start Slide;
        other generated Slides follow the Lecture. A variant that the Template
        does not support is reported once for the element that asks for it.
        """
        from app.authoring.styling import is_dark, variant_colors
        default = self.publication_settings.get('appearance.slideVariant')
        field, path = 'slide_variant', 'appearance.slideVariant'
        if node is not None and node.source.kind == 'chapter':
            field, path = 'chapter_start_variant', 'contents.chapterStart.variant'
        variant = (node.settings.get(path) if node is not None else None) or default or 'standard'
        if variant not in self.slide_variants:
            own = node.source.fields.get(field) if node is not None else None
            owner = node if own is not None and own.state == 'value' else self.root_node
            if owner.source.source_uuid not in self._variants_reported:
                self._variants_reported.add(owner.source.source_uuid)
                self.diagnostic(owner, 'SLIDE_VARIANT_UNSUPPORTED', field, {'variant': variant, 'template': self.template_id or 'native'})
            variant = 'standard'
        return variant, 'dark' if is_dark(*variant_colors(self.theme, variant)) else 'light'

    @staticmethod
    def variant_attributes(variant, scheme):
        return f' data-slide-variant="{variant}" data-slide-scheme="{scheme}"'

    def footer_texts(self,number=None):
        """The three footer texts of the current Slide or of a step, placeholders replaced; {slides} as a marker."""
        from app.authoring.footer import footer_text
        settings=self.publication_settings
        values={'title':self.metadata.get('title',''),'subtitle':self.metadata.get('subtitle',''),'author':self.metadata.get('author',''),
                'date':self.metadata.get('date',''),'chapter':self.chapter[1] if self.chapter is not None else '',
                'slide':str(number or self.slide_number),'slides':SLIDES_MARKER}
        texts={}
        for side in ('left','center','right'):
            text,unknown=footer_text(str(settings.get('footer.'+side) or ''),values)
            texts[side]=text
            for name in unknown:
                if (side,name) in self._footer_reported:continue
                self._footer_reported.add((side,name))
                self.diagnostic(self.root_node,'FOOTER_PLACEHOLDER_UNKNOWN','footer_'+side,{'name':'{'+name+'}','side':side})
        return texts

    @staticmethod
    def footer_attributes(texts,hidden):
        return ''.join(f' data-footer-{side}="{attr(texts[side])}"' for side in ('left','center','right'))+(' data-hide-footer="true"' if hidden else '')

    def generated_slide(self, body, *, contents_node=None, chapter=None):
        """Generated contents and source slides use the same template surface."""
        from markupsafe import Markup
        self.slide_number += 1
        texts = self.footer_texts()
        variant, scheme = self.variant(chapter)
        inner = '<div class="pub-content">'+body+'</div>'
        if self.shell is not None:
            slide = {key: Markup('') for key in ('background','status','header','title','metadata','sources','footer','notes')}
            slide.update(id='pub-generated-'+str(self.slide_number), content=Markup(body), type='standard', number=self.slide_number,
                chrome=True, hide_footer=False, hide_header=True, hide_title=True, has_background=False, footer_texts=texts, variant=variant, scheme=scheme,
                logo=self.logo_for('corner', scheme))
            inner = self.shell.render(render_mode='slide', presentation=self.presentation, slide=slide)
            from .template_shell import validate_slide_composition
            validate_slide_composition(inner, body, template_id=self.shell.template_id, filename=self.shell.template_name)
        transition = self.transition(contents_node.settings, contents_node.source.source_uuid) if contents_node else 'none'
        classes = 'pub-slide pub-generated-slide'
        slide_type = ''
        if contents_node:
            classes += ' pub-slide-standard'
            slide_type = ' data-slide-type="standard"'
        footer = self.footer_attributes(texts, not any(texts.values()))
        return f'<section id="pub-generated-{self.slide_number}" class="{classes}"{slide_type}{self.variant_attributes(variant, scheme)}{footer} data-transition="{transition}">{inner}</section>'

    def slide(self,node):
        self.slide_number+=1;s=node.settings;sequence_slides=self.sequence_slides
        slide_type=s.get('slide.type','standard')
        if slide_type not in ('standard','title'):raise NativeDataError('SLIDE_TYPE_INVALID',node.source.source_uuid)
        classes=['pub-slide','pub-slide-'+('title-page' if slide_type=='title' else 'standard')]
        title_style = None
        if slide_type == 'title':
            title_style = s.get('appearance.titleSlideStyle', self.title_slide_style_fallback)
            if title_style is not None and title_style not in self.title_slide_styles:
                raise NativeDataError('TEMPLATE_TITLE_STYLE_UNSUPPORTED', node.source.source_uuid)
            if title_style is None and self.title_slide_styles:
                title_style = 'plain'
        variant,scheme=self.variant(node)
        if s.get('slide.bare'):classes.append('pub-bare')
        if s.get('slide.expand_height'):classes.append('pub-expand-height')
        view,tone,styles,status=self.appearance(node)
        classes.extend(['pub-view-'+view,'pub-tone-'+tone])
        background=s.get('slide.background')
        background_layer=''
        if background is not None:
            background_css='background-color:'+color(background)
            opacity=float(s.get('slide.backgroundOpacity',1))
            if not 0<=opacity<=1:raise NativeDataError('BACKGROUND_OPACITY_INVALID')
            background_css+=f';opacity:{opacity:g}'
            background_layer='<div class="pub-slide-background" aria-hidden="true" style="'+attr(background_css)+'"></div>'
        from .backgrounds import background_layer as media_background
        background_layer+=media_background(self,node,'slide')
        chrome=not s.get('slide.hide_chrome',False) and not s.get('slide.bare',False)
        header=''
        if self.chapter is not None:
            chapter,label=self.chapter
            visible=chapter.settings.get('chapter.heading','show')!='hide'
            repeat=chapter.settings.get('chapter.repeatHeading','every')
            if chrome and not s.get('slide.hide_header') and visible and (repeat!='first' or chapter.source.source_uuid not in self.chapter_seen):
                header='<header class="pub-slide-header">'+escape(label)+'</header>'
            self.chapter_seen.add(chapter.source.source_uuid)
        title_node=replace(node,settings={k:v for k,v in s.items() if k not in ('__figure__','figure.caption')}) if '__figure__' in s else node
        title='' if s.get('slide.hide_title') else '<h1 class="pub-slide-title">'+self.body(title_node)+'</h1>'
        metadata=''
        if slide_type=='title':
            logo = self.logo_for('title', scheme)
            cover = self.theme_resources.get("cover")
            if cover and not background_layer:
                background_layer = f'<div class="pub-slide-background" aria-hidden="true" style="{attr(f"background-image:url({json.dumps(cover)});background-size:cover")}"></div>'
            if logo:
                title = f'<img class="pub-theme-logo" src="{attr(logo)}" alt="" style="max-width:20%;max-height:5rem">{title}'
            metadata='<div class="pub-title-metadata">'+''.join('<p class="pub-meta-'+k+'">'+escape(str(self.metadata[k]))+'</p>' for k in ('subtitle','author','date') if self.metadata.get(k))+'</div>'
        footer=''
        texts=self.footer_texts()
        if chrome and not s.get('slide.hide_footer') and any(texts.values()):
            footer='<footer class="pub-slide-footer">'+''.join(f'<span class="pub-footer-{side}">'+escape(texts[side])+'</span>' for side in ('left','center','right'))+'</footer>'
        transition=self.transition(s,node.source.source_uuid)
        behavior=' data-transition="'+transition+'"'+(' data-auto-animate data-auto-animate-id="'+attr(node.occurrence.anchor)+'"' if s.get('transition.autoAnimate',self.publication_settings.get('transition.autoAnimate',False)) else '')
        content=self.figure_content(node,self.children(node,bounded=not s.get('slide.expand_height',False)))
        sources=self.generated_content.after(node,self);notes=self.notes(node)
        inner = background_layer+status+header+title+metadata+'<div class="pub-content">'+content+'</div>'+sources+footer+notes
        if self.shell is not None:
            from markupsafe import Markup
            pieces = dict(background=background_layer, status=status, header=header, title=title,
                metadata=metadata, content=content, sources=sources,
                footer=footer, notes=notes)
            slide = {key: Markup(value) for key, value in pieces.items()}
            slide.update(id=node.occurrence.anchor, type=slide_type, number=self.slide_number,
                chrome=chrome, has_background=background is not None or '__background__' in s,
                hide_footer=not bool(footer), hide_header=not bool(header), hide_title=not bool(title), footer_texts=texts, variant=variant, scheme=scheme,
                logo=self.logo_for('corner', scheme) if chrome and slide_type != 'title' else None)
            inner = self.shell.render(render_mode='slide', presentation=self.presentation, slide=slide)
            from .template_shell import validate_slide_composition
            validate_slide_composition(inner, content, template_id=self.shell.template_id, filename=self.shell.template_name)
        title_style_attr = f' data-title-style="{attr(title_style)}"' if title_style else ''
        # The steps of a sequence take the following numbers; the runtime puts these texts on them.
        steps=self.sequence_slides-sequence_slides if self.interactive else 0
        footer_attributes=self.footer_attributes(texts,False)
        if steps:
            following=[list(self.footer_texts(self.slide_number+step).values()) for step in range(1,steps+1)]
            footer_attributes+=' data-footer-steps="'+attr(json.dumps(following,ensure_ascii=False,separators=(',',':')))+'"'
            self.slide_number+=steps
        return '<section id="'+attr(node.occurrence.anchor)+'" class="'+' '.join(classes)+'" data-slide-type="'+slide_type+'"'+self.variant_attributes(variant,scheme)+' data-hide-chrome="'+str(not chrome).lower()+'" data-hide-footer="'+str(not bool(footer)).lower()+'"'+footer_attributes+title_style_attr+behavior+' style="'+attr(';'.join(styles))+'">'+inner+'</section>'
