"""Print table Views share one logical table and preserve every typed fragment."""
from dataclasses import replace
from app.authoring.tables import normalize_table,markdown_model,table_view
from .tables import project_cell
from .typst_renderer import string,text
from app.logseq.native import NativeDataError


class DocumentTableRenderer:
    def fragment(self,node,renderer):
        projected=project_cell(node,renderer)
        if projected.source.kind=='table':
            renderer.diagnostic(node,'NESTED_TABLE_OUTLINE_FALLBACK')
            return renderer.body(projected)+renderer.children(projected)
        return renderer.node(projected)

    def cell(self,cell,renderer,*,bullets=False):
        parts=[]
        for segment in cell.segments:
            parts.append(''.join(self.fragment(n,renderer) for n in segment.before)+self.fragment(segment.node,renderer)+''.join(self.fragment(n,renderer) for n in segment.after))
        if bullets and len(parts)>1:return '#list('+','.join('['+p+']' for p in parts)+',)'
        return '#parbreak()'.join(parts)

    def __call__(self,node,renderer,model=None):
        s=node.settings
        if s.get('table.convert') is False:
            model=markdown_model(node)
            if model is None:return renderer.body(node)+renderer.children(node)
        model=model or normalize_table(node)
        if model is None:raise NativeDataError('TABLE_MODEL_REQUIRED',node.source.source_uuid)
        view=table_view(node) if s.get('table.convert') is not False else 'plain'
        if view in ('showcase','step','tag','card'):
            renderer.diagnostic(node,'DOCUMENT_TABLE_PRINT_SURFACE')
        if s.get('layout.mode') not in (None,'flow'):renderer.diagnostic(node,'TABLE_LAYOUT_DATA_GRID')
        if model.provenance=='markdown' and s.get('table.imagePosition','none')!='none':renderer.diagnostic(node,'TABLE_MARKDOWN_IMAGE_INLINE')
        width={'auto':'100%','full':'100%','readable':'90%','medium':'75%','narrow':'60%','fit':'auto'}.get(s.get('table.width') or 'auto')
        if width is None:raise NativeDataError('TABLE_WIDTH_INVALID',node.source.source_uuid)
        gap={'normal':'4pt','large':'8pt','compact':'2pt'}.get(s.get('table.gap') or 'normal')
        label_width={'normal':'32%','wide':'42%','narrow':'22%'}.get(s.get('table.labelWidth') or 'normal')
        image_width='none'
        if model.image_position=='right':
            value=s.get('table.imageColumnWidth')
            image_width=renderer.length(node,value,fallback='auto',field='table.imageColumnWidth',relative=True) if value not in (None,'auto') else 'auto'
        cells=[]
        for row_index,row in enumerate(model.rows):
            for c in row:cells.append(self.cell(c,renderer,bullets=bool(s.get('table.defaultBullets'))))
            if model.image_position=='right':
                images=model.image_groups[row_index] if row_index<len(model.image_groups) else ()
                cells.append(''.join(self.fragment(n,renderer) for n in images))
        if model.image_position=='bottom':
            cells.extend(''.join(self.fragment(n,renderer) for n in group) for group in model.image_groups)
        columns=model.columns+(1 if model.image_position=='right' else 0)
        if not columns:raise NativeDataError('TABLE_DATA_REQUIRED',node.source.source_uuid)
        uncaptioned=replace(node,settings={k:v for k,v in node.settings.items() if k not in ('__figure__','figure.caption')})
        caption=renderer.body(uncaptioned) if model.provenance=='native' else ''
        body='#pub-table-data(('+','.join('['+c+']' for c in cells)+',),columns:'+str(columns)+',view:'+string(view)+',header-row:'+str(model.header_row).lower()+',row-labels:'+str(model.row_labels).lower()+',compact:'+str(s.get('table.density')=='compact').lower()+',gap:'+gap+',width:'+width+',equal:'+str(s.get('table.columns')=='equal').lower()+',label-width:'+label_width+',image-width:'+image_width+',soft-labels:'+str(bool(s.get('table.softLabels'))).lower()+')'
        return renderer.figure_content(node,('#strong['+caption+']#parbreak()' if caption else '')+body)+'\n'+renderer.notes(node,0,1)
