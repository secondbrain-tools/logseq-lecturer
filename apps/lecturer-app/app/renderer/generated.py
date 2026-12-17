"""Shared planned contents and source lists; never invoke CSL while rendering."""
from html import escape
import hashlib
from app.authoring.citations import rich_html,rich_typst
from app.logseq.native import NativeDataError

def source_anchor(plan,uuid):return 'source-'+hashlib.sha256((plan.roots[0].occurrence.anchor+'/'+uuid).encode()).hexdigest()

class GeneratedContent:
    def __init__(self,plan):
        self.plan=plan;self.registry=plan.generated.get('citations',{});self.nodes={};self.placed_publication=[]
        def visit(node):
            self.nodes[node.source.source_uuid]=node
            if node.source.kind=='bibliography' and node.settings.get('sources.scope','publication')=='publication':self.placed_publication.append(node.source.source_uuid)
            for child in (*node.children,*node.notes):visit(child)
        for node in plan.roots:visit(node)
    def resources(self):
        if not self.registry.get('order'):return {}
        from app.authoring.serialization import model_bytes
        return {'resources/sources.json':model_bytes({'version':1,'graphUuid':self.plan.publication.identity.graph_uuid,'publicationUuid':self.plan.publication.identity.publication_uuid,'target':self.plan.target.value,'records':self.plan.generated['source_records'],'canonical':self.registry})}
    def markers(self,target):
        result={}
        for uuid,marker in self.registry.get('markers',{}).items():
            anchor=source_anchor(self.plan,uuid)
            if target=='presentation':result[uuid]='<a class="pub-citation" href="#'+anchor+'">'+rich_html(marker)+'</a>'
            else:
                from .typst_renderer import string
                result[uuid]='#link(label('+string(anchor)+'))['+rich_typst(marker)+']'
        return result
    def scope(self,node,scope):
        parents=self.registry.get('parents',{}).get(node.source.source_uuid,{})
        if scope not in ('publication','chapter','slide'):raise NativeDataError('BIBLIOGRAPHY_SCOPE_INVALID',node.source.source_uuid)
        identity=parents.get(scope)
        if identity is None:raise NativeDataError('BIBLIOGRAPHY_SCOPE_UNAVAILABLE',node.source.source_uuid)
        return self.registry.get('scopes',{}).get(identity,())
    def bibliography(self,node,renderer,*,scope=None,automatic=False,slide_style='default'):
        if not self.registry:return ''
        scope=scope or node.settings.get('sources.scope','publication');members=self.scope(node,scope)
        canonical=scope=='publication' and (node.source.source_uuid==self.placed_publication[0] if self.placed_publication else automatic)
        target=self.plan.target.value;items=[]
        for uuid in members:
            marker=self.registry['markers'][uuid];entry=self.registry['entries'][uuid]
            anchor=source_anchor(self.plan,uuid) if canonical else 'list-'+hashlib.sha256((node.occurrence.anchor+'/'+scope+'/'+uuid).encode()).hexdigest()
            if target=='presentation':
                body=rich_html(entry)
                if slide_style!='default':
                    if slide_style not in ('minimal','title-first','title-first-minimal'):raise NativeDataError('SLIDE_BIBLIOGRAPHY_STYLE_INVALID',node.source.source_uuid)
                    record=self.plan.generated['source_records'][uuid]
                    people=', '.join(p.get('organization') or ' '.join(v for v in (p.get('given'),p.get('family')) if v) for p in record['authors'])
                    year=str(record.get('issued',{}).get('year',''))
                    author_year=' '.join(v for v in (people,year) if v)
                    title='<em>'+escape(record['title'])+'</em>'
                    body=(title+' — '+escape(author_year)) if slide_style.startswith('title-first') else escape(author_year)+' — '+title
                    if slide_style=='title-first':body+='; '+escape('; '.join(record[k] for k in ('container','publisher','volume','issue','pages','doi','url') if record.get(k)))
                items.append('<li id="'+anchor+'"><span class="pub-source-marker">'+rich_html(marker)+'</span> '+body+'</li>')
            else:
                from .typst_renderer import string
                items.append('#block(breakable:true)['+'#metadata('+string(uuid)+') <'+anchor+'>'+rich_typst(marker)+' '+rich_typst(entry)+']\n')
        if not items:return ''
        if target=='presentation':return '<aside class="pub-sources" aria-label="Sources"><h2>Sources</h2><ul>'+''.join(items)+'</ul></aside>'
        return '#heading(level:3,outlined:false)[Sources]\n'+''.join(items)
    def heading_prefix(self, anchor):
        number = self.plan.generated.get('heading_numbers', {}).get(anchor)
        return f'{number} ' if number else ''

    @staticmethod
    def presentation_lists(sections, layout):
        lists = []
        for section in sections:
            heading = escape(section['heading'])
            items = []
            for entry in section['entries']:
                current = ' aria-current="location"' if entry['highlight'] else ''
                items.append(f'<li><a href="#{escape(entry["anchor"], quote=True)}"{current}>'
                             f'{escape(entry["title"])}</a></li>')
            lists.append(f'<nav class="pub-toc-list" aria-label="{heading}">'
                         f'<h2>{heading}</h2><ol>{"".join(items)}</ol></nav>')
        arrangement = layout if len(lists) > 1 else 'stacked'
        return f'<div class="pub-toc-lists" data-layout="{escape(arrangement, quote=True)}">{"".join(lists)}</div>'

    def contents(self,value,renderer):
        target=self.plan.target.value;items=[]
        from .typst_renderer import string,text
        sections = value.get('sections')
        for entry in value.get('entries', ()):
            if target=='presentation':items.append('<li class="pub-toc-level-'+str(entry['level'])+(' pub-toc-current' if entry['highlight'] else '')+'"><a href="#'+escape(entry['anchor'],quote=True)+'">'+escape(entry['title'])+'</a></li>')
            else:
                title = text(self.heading_prefix(entry['anchor']) + entry['title'])
                items.append('#block(inset:(left:'+str((entry['level']-1)*10)+'pt))[#link(label('+string(entry['anchor'])+'))['+('#strong['+title+']' if entry['highlight'] else title)+']]\n')
        body='<nav class="pub-toc" aria-label="Contents"><ul>'+''.join(items)+'</ul></nav>' if target=='presentation' else ''.join(items)
        if sections is not None:
            if not sections:
                return '<div id="'+escape(value['anchor'], quote=True)+'"></div>'
            body = self.presentation_lists(sections, value['layout'])
        if target=='presentation':
            title = '<h1>'+escape(value['title'])+'</h1>' if sections is None or value['title'] else ''
            composition = ' pub-presentation-contents' if sections is not None else ''
            return '<div id="'+escape(value['anchor'], quote=True)+'" class="pub-generated-contents'+composition+'">'+title+body+'</div>'
        return ('#metadata("contents") <'+value['anchor']+'>\n' if value.get('anchor') else '')+'#heading(level:2,outlined:false)['+text(value['title'])+']\n'+body
    def __call__(self,node,renderer):
        if node.source.kind=='bibliography':
            body=self.bibliography(node,renderer)
            if self.plan.target.value=='presentation':body='<div id="'+node.occurrence.anchor+'">'+body+'</div>'
        else:
            value=self.plan.generated.get('contents',{}).get(node.source.source_uuid) or self._missing(node)
            body=self.contents({**value,**({'anchor':None} if self.plan.target.value=='document' else {})},renderer)
        body=renderer.figure_content(node,body)
        # Manual generated blocks may contain authored children and routed notes.
        return body+renderer.children(node)+renderer.notes(node) if self.plan.target.value=='presentation' else body+renderer.children(node)+renderer.notes(node,0,1)
    @staticmethod
    def _missing(node):raise NativeDataError('CONTENTS_PLAN_REQUIRED',node.source.source_uuid)
    def empty_placement(self, node):
        value = self.plan.generated.get('contents', {}).get(node.source.source_uuid)
        return (value is not None and 'sections' in value and not value['sections']
                and not (node.children or node.notes or node.settings.get('__figure__')))
    def before_children(self,node,renderer):
        value=self.plan.generated.get('automatic_contents',{}).get(node.source.source_uuid)
        if value is None:return ''
        body=self.contents(value,renderer)
        if self.plan.target.value=='presentation':
            return renderer.generated_slide(body, contents_node=node if 'sections' in value else None,
                                            chapter=node if node.source.kind=='chapter' else None)
        return body
    def after(self,node,renderer):
        if not self.registry:return ''
        uuid=node.source.source_uuid
        if node.source.kind=='publication' and not self.placed_publication:
            body=self.bibliography(node,renderer,scope='publication',automatic=True)
            return renderer.generated_slide(body) if body and self.plan.target.value=='presentation' else body
        if node.source.kind=='slide' and node.settings.get('sources.slideList'):
            return self.bibliography(node,renderer,scope='slide',automatic=True,slide_style=node.settings.get('sources.slideStyle','default'))
        return ''

def prepare_renderer(renderer,plan):
    """Accept only already planned/qualified data; rendering does no host reads."""
    renderer.generated_content=GeneratedContent(plan)
    if not renderer.citations and 'citations' in plan.generated:renderer.citations=renderer.generated_content.markers(plan.target.value)
    if renderer.generated_renderer is None:renderer.generated_renderer=renderer.generated_content
