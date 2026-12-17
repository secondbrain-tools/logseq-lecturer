"""Table projections consume immutable cells; styling never rewrites the data."""
from dataclasses import replace
from html import escape
from importlib import resources
from pathlib import PurePosixPath
import re
from app.authoring.tables import normalize_table,markdown_model,table_view,VIEWS
from app.authoring.styling import convert_length
from app.logseq.native import NativeDataError
from .block_renderer import attr


def project_cell(node,renderer):
    """Initial table scope: preserve nested content with a linear cell layout."""
    settings=dict(node.settings);fields=dict(node.source.fields)
    if settings.get('layout.mode') not in (None,'flow','stack'):
        renderer.diagnostic(node,'TABLE_CELL_LAYOUT_LINEARIZED');settings['layout.mode']='flow'
    if any(settings.get(k) for k in ['document.pageBreak','document.columnBreak','document.allColumns']) or 'document_columns' in fields:
        renderer.diagnostic(node,'TABLE_CELL_PAGINATION_LINEARIZED')
        for key in ['document.pageBreak','document.columnBreak','document.allColumns']:settings[key]=False
        fields.pop('document_columns',None)
    return replace(node,source=replace(node.source,fields=fields),settings=settings,
                   children=tuple(project_cell(c,renderer) for c in node.children),
                   notes=tuple(project_cell(c,renderer) for c in node.notes))


class HtmlTableRenderer:
    def outline(self,node,renderer):
        copy=replace(node,settings={**node.settings,'appearance.view':'plain'})
        _,tone,styles,status=renderer.appearance(copy)
        return '<div id="'+attr(node.occurrence.anchor)+'" class="pub-node pub-table-outline pub-tone-'+tone+'" style="'+attr(';'.join(styles))+'">'+status+renderer.body(node)+renderer.children(node)+renderer.notes(node)+'</div>'

    def fragment(self,node,renderer):
        projected=project_cell(node,renderer)
        if node.source.kind=='table':
            renderer.diagnostic(node,'NESTED_TABLE_OUTLINE_FALLBACK')
            return self.outline(projected,renderer)
        return renderer.node(projected)

    def images(self,nodes,renderer):
        if not nodes:return ''
        return '<div class="table-image-slot">'+''.join(self.fragment(n,renderer) for n in nodes)+'</div>'

    def cell(self,cell,renderer,*,bullets=False):
        segments=[]
        for segment in cell.segments:
            segments.append(self.images(segment.before,renderer)+self.fragment(segment.node,renderer)+self.images(segment.after,renderer))
        if bullets and len(segments)>1:return '<ul class="pub-table-fragments">'+''.join('<li>'+s+'</li>' for s in segments)+'</ul>'
        return ''.join('<div class="pub-table-fragment">'+s+'</div>' for s in segments)

    def __call__(self,node,renderer,model=None):
        if node.settings.get('table.convert') is False:
            model=markdown_model(node)
            if model is None:return self.outline(node,renderer)
        model=model or normalize_table(node)
        if model is None:raise NativeDataError('TABLE_MODEL_REQUIRED',node.source.source_uuid)
        s=node.settings;view=table_view(node)
        if s.get('table.convert') is False:view='plain'
        if s.get('layout.mode') not in (None,'flow'):
            renderer.diagnostic(node,'TABLE_LAYOUT_DATA_GRID')
        if model.provenance=='markdown' and s.get('table.imagePosition','none')!='none':renderer.diagnostic(node,'TABLE_MARKDOWN_IMAGE_INLINE')
        classes=['pub-table','is-row-table' if model.orientation=='rows' else 'is-column-table']
        if view!='plain':classes.append('topic-'+view+'-table')
        if s.get('table.density')=='compact':classes.append('compact')
        if s.get('table.columns')=='equal':classes.append('equal-columns')
        if s.get('table.defaultBullets'):classes.append('default-bullets')
        if s.get('table.softLabels'):classes.append('soft-labels')
        if any(model.image_groups):classes.append('has-table-images')
        width={'auto':'100%','full':'100%','readable':'90%','medium':'75%','narrow':'60%','fit':'max-content'}.get(s.get('table.width') or 'auto')
        if width is None:raise NativeDataError('TABLE_WIDTH_INVALID')
        gap={'normal':'.55rem','large':'1rem','compact':'.2rem'}.get(s.get('table.gap') or 'normal')
        label_width={'normal':'32%','wide':'42%','narrow':'22%'}.get(s.get('table.labelWidth') or 'normal')
        if gap is None or label_width is None:raise NativeDataError('TABLE_STYLE_OPTION_INVALID')
        style=f'--table-width:{width};width:{width};--row-gap:{gap};--topic-column-gap:{gap};--row-label-width:{label_width}'
        if s.get('table.columns')=='equal':style+=';table-layout:fixed'
        image_width=convert_length(s.get('table.imageColumnWidth','auto')).css
        rendered=[]
        for row_index,row in enumerate(model.rows):
            cells=[]
            for column,cell in enumerate(row):
                header=model.header_row and row_index==0 or model.row_labels and column==0
                tag='th' if header else 'td';scope=' scope="'+('col' if model.header_row and row_index==0 else 'row')+'"' if header else ''
                cells.append('<'+tag+scope+'>'+self.cell(cell,renderer,bullets=bool(s.get('table.defaultBullets')) )+'</'+tag+'>')
            if model.image_position=='right':
                group=model.image_groups[row_index] if row_index<len(model.image_groups) else ()
                cells.append('<td class="table-image-column" style="width:'+attr(image_width)+'">'+self.images(group,renderer)+'</td>')
            rendered.append('<tr>'+''.join(cells)+'</tr>')
        if model.image_position=='bottom':
            rendered.append('<tr class="pub-table-images">'+''.join('<td>'+self.images(group,renderer)+'</td>' for group in model.image_groups)+'</tr>')
        heading='<thead>'+rendered[0]+'</thead>' if model.header_row else ''
        body=rendered[1:] if model.header_row else rendered
        table='<table class="'+' '.join(classes)+'" data-view="'+view+'" data-orientation="'+model.orientation+'" data-operations="'+attr(' '.join(model.operations))+'" style="'+attr(style)+'">'+heading+'<tbody>'+''.join(body)+'</tbody></table>'
        uncaptioned=replace(node,settings={k:v for k,v in node.settings.items() if k not in ('__figure__','figure.caption')})
        caption=renderer.body(uncaptioned) if model.provenance=='native' else ''
        copy=replace(node,settings={**s,'appearance.view':'plain'});_,tone,styles,status=renderer.appearance(copy)
        result='<figure id="'+attr(node.occurrence.anchor)+'" class="pub-node pub-table-block pub-tone-'+tone+'" style="'+attr(';'.join(styles))+'">'+status+('<figcaption>'+caption+'</figcaption>' if caption else '')+table+renderer.notes(node)+'</figure>'
        return renderer.figure_content(node,result)


def table_resources(bundle=None):
    from .resource_bundle import resource
    names=['tables.css','table-designs/table-bullets.css',*['table-designs/topic-'+v+'-table.css' for v in VIEWS if v!='plain']]
    if bundle is not None:return {'resources/'+name:resource(bundle,'resources/'+name,None) for name in names}
    root=resources.files('app.renderer').joinpath('resources')
    result={'resources/tables.css':root.joinpath('tables.css').read_bytes()}
    for file in root.joinpath('table-designs').iterdir():
        if file.name.endswith('.css'):result['resources/table-designs/'+file.name]=file.read_bytes()
    return result


_LOCAL_IMPORT = re.compile(rb'\s*@import "([a-z0-9_./-]+[.]css)";')
_STYLESHEET_DIRECTIVES = re.compile(rb'@(?:import|charset|namespace)\b', re.IGNORECASE)
_RELATIVE_CSS_RESOURCE = re.compile(rb'\b(?:url|src|image|image-set)\s*\(', re.IGNORECASE)
_TABLE_STYLES = frozenset({
    'table-designs/table-bullets.css',
    *(f'table-designs/topic-{view}-table.css' for view in VIEWS if view != 'plain'),
})


def _bundled_stylesheet(stylesheets, entrypoint, imports):
    root = PurePosixPath(entrypoint).parent

    def expand(path, pending):
        source = stylesheets.get(path.as_posix())
        if not isinstance(source, bytes):
            return None
        parts = []
        while match := _LOCAL_IMPORT.match(source):
            child = match[1].decode('ascii')
            if child not in pending:
                return None
            expanded = expand(path.parent / child, pending - {child})
            if expanded is None:
                return None
            parts.append(expanded)
            source = source[match.end():]
        if _STYLESHEET_DIRECTIVES.search(source):
            return None
        if path.parent != root and _RELATIVE_CSS_RESOURCE.search(source):
            return None
        return b'\n'.join([*parts, source])

    return expand(PurePosixPath(entrypoint), imports)


def bundle_presentation_table_styles(html, table_files, captured, template_id):
    """Keep the original styles and remove import waterfalls on known entrypoints."""
    entries = [('resources/tables.css', table_files, _TABLE_STYLES)]
    if template_id == 'suite-default' and captured is not None:
        entries.append(('template/layout.css', captured, _TABLE_STYLES | {
            'semantic-blocks.css', 'tables.css', 'headings_lists.css', 'layout-spacing-system.css',
        }))
    generated = {}
    for path, stylesheets, imports in entries:
        href = f'<link rel="stylesheet" href="{path}">'
        bundled_path = path.removesuffix('.css') + '-combined.css'
        if href not in html or bundled_path in stylesheets:
            continue
        content = _bundled_stylesheet(stylesheets, path, imports)
        if content is not None and content != stylesheets[path]:
            generated[bundled_path] = content
            html = html.replace(href, f'<link rel="stylesheet" href="{bundled_path}">', 1)
    return html, generated
