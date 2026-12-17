"""Immutable logical cells. View is decoration, never a table activation flag."""
from __future__ import annotations
from dataclasses import dataclass,replace
import re
from .models import ContentNode,ContentPart,OccurrenceIdentity,PlannedNode
from app.logseq.native import NativeDataError

VIEWS=('plain','band','panel','lane','card','showcase','step','tag','outline')

@dataclass(frozen=True)
class TableSegment:
    node: PlannedNode
    before: tuple[PlannedNode,...]=()
    after: tuple[PlannedNode,...]=()

@dataclass(frozen=True)
class TableCell:
    segments: tuple[TableSegment,...]=()
    @property
    def empty(self):return not self.segments

@dataclass(frozen=True)
class TableModel:
    owner: PlannedNode
    rows: tuple[tuple[TableCell,...],...]
    orientation: str
    header_row: bool
    row_labels: bool
    provenance: str
    operations: tuple[str,...]=()
    image_groups: tuple[tuple[PlannedNode,...],...]=()
    image_position: str='none'
    @property
    def columns(self):return max((len(r) for r in self.rows),default=0)
    def source_occurrences(self):
        result=[]
        def add(node):
            result.append(node.occurrence.anchor)
            for child in (*node.children,*node.notes):add(child)
        for row in self.rows:
            for cell in row:
                for segment in cell.segments:
                    for image in segment.before:add(image)
                    add(segment.node)
                    for image in segment.after:add(image)
        for group in self.image_groups:
            for image in group:add(image)
        return tuple(result)


def merge_cells(cells):return TableCell(tuple(segment for cell in cells for segment in cell.segments))
def cell(node,*,before=(),after=()):return TableCell((TableSegment(node,tuple(before),tuple(after)),))


def standalone_image(node):
    return not node.children and not node.notes and len(node.source.parts)==1 and node.source.parts[0].kind.value in ('image','diagram')


def markdown_rows(parts):
    """Pipe/newline parsing touches Markdown text only; typed refs/code stay opaque."""
    rows=[];cells=[];current=[];buffer=''
    def flush():
        nonlocal buffer
        if buffer:current.append(ContentPart('markdown',buffer));buffer=''
    def end_cell():
        flush();cells.append(tuple(current));current.clear()
    def blank(parts):return all(p.kind.value=='markdown' and not p.text.strip() for p in parts)
    def end_row():
        nonlocal cells
        end_cell()
        if len(cells)>1 and blank(cells[0]):cells=cells[1:]
        if len(cells)>1 and blank(cells[-1]):cells=cells[:-1]
        if any(not blank(c) for c in cells):rows.append(tuple(cells))
        cells=[]
    for part in parts:
        if part.kind.value!='markdown':
            if part.block:return None
            flush();current.append(part);continue
        index=0
        while index<len(part.text):
            char=part.text[index]
            if char=='\\' and index+1<len(part.text) and part.text[index+1]=='|':buffer+='|';index+=2;continue
            if char=='|':end_cell()
            elif char=='\n':end_row()
            else:buffer+=char
            index+=1
    end_row()
    if len(rows)<2:return None
    separator=rows[1]
    if not separator or any(any(p.kind.value!='markdown' for p in c) or not re.fullmatch(r'\s*:?-{3,}:?\s*',''.join(p.text for p in c)) for c in separator):return None
    if len(rows[0])!=len(separator):raise NativeDataError('MARKDOWN_TABLE_HEADER_MISMATCH')
    return (rows[0],*rows[2:])


def markdown_model(node):
    rows=markdown_rows(node.source.parts)
    if rows is None:return None
    columns=max(map(len,rows));result=[]
    for r,row in enumerate(rows):
        cells=[]
        for c in range(columns):
            if c>=len(row):cells.append(TableCell());continue
            parts=row[c]
            occurrence=replace(node.occurrence,generated_step_key=f'markdown-cell:{r}:{c}')
            source=replace(node.source,kind='block',title='',fields={},parts=parts,children=())
            settings={k:v for k,v in node.settings.items() if k.startswith(('media.','code.','text.'))}
            settings.update({'appearance.view':'plain','appearance.tone':'neutral','layout.mode':'flow'})
            cells.append(cell(PlannedNode(source,occurrence,settings)))
        result.append(tuple(cells))
    return TableModel(node,tuple(result),'columns',True,False,'markdown')


def native_model(node):
    if node.source.kind!='table':return None
    if not node.children:raise NativeDataError('TABLE_DATA_REQUIRED',node.source.source_uuid)
    s=node.settings;orientation='rows' if s.get('table.mergeColumns') else s.get('table.orientation','columns')
    if orientation not in ('columns','rows'):raise NativeDataError('TABLE_ORIENTATION_INVALID',node.source.source_uuid)
    position=s.get('table.imagePosition','none');groups=[];images=[];labels=[]
    if position not in ('none','before-title','after-title','bottom','right'):raise NativeDataError('TABLE_IMAGE_POSITION_INVALID',node.source.source_uuid)
    if position=='bottom' and orientation!='columns' or position=='right' and orientation!='rows':
        raise NativeDataError('TABLE_IMAGE_POSITION_ORIENTATION',node.source.source_uuid)
    for group in node.children:
        extracted=tuple(child for child in group.children if position!='none' and standalone_image(child))
        body=tuple(child for child in group.children if child not in extracted)
        label=replace(group,children=())
        labels.append(cell(label,before=extracted if position=='before-title' else (),after=extracted if position=='after-title' else ()))
        groups.append(tuple(cell(child) for child in body))
        images.append(extracted if position in ('bottom','right') else ())
    if orientation=='rows':
        count=max((len(g) for g in groups),default=0)
        rows=tuple((label,*group,*[TableCell()]*(count-len(group))) for label,group in zip(labels,groups))
    else:
        count=max((len(g) for g in groups),default=0)
        rows=(tuple(labels),*(tuple(group[r] if r<len(group) else TableCell() for group in groups) for r in range(count)))
    return TableModel(node,tuple(rows),orientation,orientation=='columns',orientation=='rows','native',
        ('orientation:'+orientation,),tuple(images),position)


def normalize_table(node):
    model=markdown_model(node)
    if model is None and node.source.kind=='table':model=native_model(node)
    if model is None:return None
    s=node.settings
    if model.provenance=='markdown' and (s.get('table.mergeColumns') or s.get('table.orientation')=='rows'):
        model=replace(model,orientation='rows',row_labels=True,operations=('orientation:rows',))
    rows=model.rows;operations=list(model.operations);images=model.image_groups
    if s.get('table.mergeRows'):
        operations.append('merge-rows')
        if len(rows)>2:
            rows=(rows[0],tuple(merge_cells(row[c] for row in rows[1:]) for c in range(model.columns)))
            if model.orientation=='rows' and images:images=(images[0],tuple(v for group in images[1:] for v in group))
    if s.get('table.mergeColumns'):
        operations.append('merge-columns')
        rows=tuple((row[0],merge_cells(row[1:])) if len(row)>2 else row for row in rows)
    result=replace(model,rows=tuple(rows),operations=tuple(operations),image_groups=tuple(images))
    occurrences=result.source_occurrences()
    if len(occurrences)!=len(set(occurrences)):raise NativeDataError('TABLE_DUPLICATE_OCCURRENCE',node.source.source_uuid)
    return result


def table_view(node):
    value=node.settings.get('appearance.view') or 'table-plain'
    if value=='plain':return 'plain'  # Actual Markdown tables need no native tag/View.
    if value.startswith('table-') and value[6:] in VIEWS:return value[6:]
    raise NativeDataError('TABLE_VIEW_UNSUPPORTED',node.source.source_uuid)
