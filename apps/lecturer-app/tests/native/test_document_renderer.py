from pathlib import Path
from datetime import datetime,timezone
from dataclasses import replace
from tempfile import TemporaryDirectory
import subprocess
import re
import pytest
from app.renderer.typst_renderer import DocumentRenderer,string,fractional_tracks
from app.compiler import compile_document
from app.authoring.models import ContentPart
from app.authoring.serialization import model_bytes
from app.authoring.styling import ExportClock
from app.logseq.native import NativeDataError
from html_fixture import node,plan,uuid

CLOCK=ExportClock(datetime(2026,11,5,tzinfo=timezone.utc),'UTC')


@pytest.mark.parametrize('subtitle',['','Ein langer Untertitel zur Einführung in die Algorithmen und Datenstrukturen'])
def test_running_header_starts_on_second_page_and_keeps_long_subtitle(tmp_path,subtitle):
    root=Path(__file__).parents[2]
    template=root.parent.parent/'template-modules/templates/suite-default/presentation.typ'
    assert not (root/'app/builtin_artifacts/templates/standard-vscode').exists()
    metadata={'title':'Grundlagen der Informatik','subtitle':subtitle,'author':'Ada Lovelace','date':'13.11.2026'}
    result=DocumentRenderer().render(plan([node('body',text='FIRST PAGE BODY')],target='document'),
        clock=CLOCK,metadata=metadata,template_source=template.read_bytes())
    for name,data in result.resources.items():
        file=tmp_path/name;file.parent.mkdir(parents=True,exist_ok=True);file.write_bytes(data)
    shell_root = template.parent
    (tmp_path/'theme.typ').write_bytes((shell_root/'theme.typ').read_bytes())
    source=tmp_path/'main.typ';source.write_text(result.source+'\n#pagebreak()\nSECOND PAGE BODY\n')
    pdf=tmp_path/'main.pdf';pdf.write_bytes(compile_document(source,font_paths=[tmp_path/'resources/fonts']))
    pages=subprocess.check_output(['/usr/bin/pdftotext','-layout',str(pdf),'-'],text=True).split('\f')
    first,second=(' '.join(page.split()) for page in pages[:2])
    assert first.count(metadata['title'])==1
    assert 'FIRST PAGE BODY' in first and 'SECOND PAGE BODY' in second
    second=second.replace('\u00ad ', '')
    expected=metadata['title']+(' – '+subtitle if subtitle else '')
    assert expected in second
    assert 'Ada Lovelace' not in second


@pytest.mark.parametrize('columns',[1,2])
def test_title_block_preserves_metadata_once_above_document_columns(tmp_path,columns):
    p=plan([node('body',text='DOCUMENT BODY')],root_fields={'document_columns':columns},target='document')
    metadata={'title':'Legacy title','subtitle':'Legacy subtitle','author':'Ada "Quoted" Lovelace','date':'13.11.2026'}
    result=DocumentRenderer().render(p,clock=CLOCK,metadata=metadata,
        template_source=(Path(__file__).parents[4]/'template-modules/templates/suite-default/presentation.typ').read_bytes())
    for name,data in result.resources.items():
        file=tmp_path/name;file.parent.mkdir(parents=True,exist_ok=True);file.write_bytes(data)
    (tmp_path/'theme.typ').write_bytes((Path(__file__).parents[4]/'template-modules/templates/suite-default/theme.typ').read_bytes())
    source=tmp_path/'main.typ';source.write_text(result.source)
    pdf=tmp_path/'main.pdf';pdf.write_bytes(compile_document(source,font_paths=[tmp_path/'resources/fonts']))
    visible=subprocess.check_output(['pdftotext','-layout',str(pdf),'-'],text=True)
    for value in (*metadata.values(),'DOCUMENT BODY'):
        assert visible.count(value)==1
    assert visible.index('Legacy title')<visible.index('Legacy subtitle')<visible.index('Ada')<visible.index('DOCUMENT BODY')
    # The publication title is display text, not an extra chapter in the outline.
    assert '#heading(level:1)[#text("Legacy title")]' not in result.source


def compile_plan(p,directory,template_id=None,**kwargs):
    before=model_bytes(p);result=DocumentRenderer(**kwargs).render(p,clock=CLOCK,template_id=template_id)
    assert before==model_bytes(p)
    directory=Path(directory);directory.mkdir(parents=True,exist_ok=True)
    source=directory/'main.typ';source.write_text(result.source)
    for path,data in result.resources.items():
        (directory/path).parent.mkdir(parents=True,exist_ok=True);(directory/path).write_bytes(data)
    pdf=compile_document(source,font_paths=[directory/'resources/fonts']);(directory/'main.pdf').write_bytes(pdf)
    extracted=subprocess.check_output(['pdftotext','-layout',str(directory/'main.pdf'),'-'],text=True)
    return result,extracted


@pytest.mark.parametrize(('mode','depth','prefixes','counts'),[
    ('none',2,('','','',''),(2,2,2,2)),
    ('chapters',2,('1 ','','2 ',''),(2,2,2,2)),
    ('sections',1,('1 ','1.1 ','2 ','2.1 '),(2,1,2,1)),
    ('sections',2,('1 ','1.1 ','2 ','2.1 '),(2,2,2,2)),
])
def test_document_heading_numbering_keeps_contents_depth(tmp_path,mode,depth,prefixes,counts):
    from app.authoring.generated import prepare_generated

    outline=[
        node('alpha','chapter','Alpha Chapter',children=[
            node('hidden','slide','Hidden section',fields={'visibility':'hide'}),
            node('one','slide','First Section')]),
        node('beta','chapter','Beta Chapter',children=[node('two','slide','Second Section')]),
    ]
    fields={'document_heading_numbering':mode,'numbering':'roman','document_contents_depth':depth}
    document=prepare_generated(plan(outline,root_fields=fields,target='document'))
    _,visible=compile_plan(document,tmp_path)
    lines=[line.strip() for line in visible.splitlines()]
    headings=tuple(prefix+title for prefix,title in zip(prefixes,('Alpha Chapter','First Section','Beta Chapter','Second Section')))
    assert tuple(lines.count(heading) for heading in headings)==counts
    assert 'Hidden section' not in visible
    presentation=prepare_generated(plan(outline,root_fields=fields,target='presentation'))
    assert presentation.roots[0].settings['chapter.numbering']=='roman'
    assert 'heading_numbers' not in presentation.generated


def test_native_document_export_numbers_headings_and_placed_contents(tmp_path):
    from app.native_processor import NativeProcessor
    from test_target_snapshot import TargetSnapshotTests

    case=TargetSnapshotTests()
    case.setUp()
    try:
        key='document_heading_numbering'
        field=case.fields[key]
        spec=next(choice for choice in field['choices'] if choice['key']=='sections')
        definition={'id':990040,'uuid':uuid(key),'ident':':plugin.property.logseq-lecturer/'+field['apiKey'],
                    'title':'Document heading numbering',':logseq.property/type':'default','cardinality':':db.cardinality/one'}
        choice={'id':990041,'uuid':spec['uuid'],'title':spec['label'],
                ':logseq.property/created-from-property':{'id':definition['id']}}
        for row in (definition,choice):
            case.host.rows[row['id']]=row
            case.host.by_uuid[row['uuid']]=row
        case.choice(case.host.by_uuid[case.roles['publication']],key,'sections')
        suite=Path(__file__).parents[4]
        processor=NativeProcessor(case.repo,tmp_path/'artifacts',template_roots=[suite/'template-modules'])
        generation=processor.export(case.identity,requested=('document',),clock=CLOCK).generation
        pdf=generation.directory/'document/main.pdf'
        visible=subprocess.check_output(['pdftotext','-layout',pdf,'-'],text=True)
        for heading in ('1 M9 First Chapter','1.1 M9 Text And Table','2 M9 Second Chapter'):
            assert visible.count(heading)>=2,heading
    finally:
        case.doCleanups()


def test_long_cards_and_every_print_tone_break_naturally_without_losing_text(tmp_path):
    paragraphs=[node('paragraph'+str(i),text=f'LONG-{i:03d} Complete native text survives page breaks. '*3) for i in range(80)]
    card=node('card','group','Card owner',{'document_view':'card','document_tone':'warning','document_layout':'stack'},paragraphs)
    tones=[node('tone'+tone,text='Tone '+tone,fields={'tone':tone}) for tone in ['neutral','info','success','warning','danger','important','tip','question','exercise','solution','definition','example','summary']]
    p=plan([node('slide','slide',children=[card,*tones])],target='document')
    result,visible=compile_plan(p,tmp_path,template_id='suite-default')
    for i in range(80):assert f'LONG-{i:03d}' in visible
    for label in ['Information','Success','Warning','Danger','Important','Tip','Question','Exercise','Solution','Definition','Example','Summary']:
        assert label not in visible
        assert 'Tone '+('info' if label=='Information' else label.lower()) in visible
    assert visible.count('\f')>=3 and 'reveal' not in result.source and '<div' not in result.source
    assert '#pub-surface(view:"card",tone:"warning")' in result.source


def test_independent_unequal_cells_preserve_cell_and_tagged_reading_order(tmp_path):
    left=node('left','group','LEFT-OWNER',{'view':'card','tone':'info'},[node('l'+str(i),text=f'LEFT-{i:03d} '+('own left content. '*6)) for i in range(45)])
    right=node('right','group','RIGHT-OWNER',children=[node('r'+str(i),text=f'RIGHT-{i:03d} '+('different right content. '*6)) for i in range(65)])
    container=node('columns','group','Independent cells',{'document_layout':'columns','document_column_tracks':'1fr 2fr'},[left,right])
    result,visible=compile_plan(plan([container],target='document'),tmp_path)
    assert '#pub-independent-cells' in result.source and 'tracks:(1fr,2fr,)' in result.source
    assert visible.count('\f')>=4
    for prefix,count in [('LEFT',45),('RIGHT',65)]:
        assert all(f'{prefix}-{i:03d}' in visible for i in range(count))


def test_unsupported_nested_or_css_tracks_linearize_with_named_node_diagnostic(tmp_path):
    inner=node('inner','group','Inner',{'document_layout':'columns'},[node('a'),node('b')])
    outer=node('outer','group','Outer',{'document_layout':'columns','document_column_tracks':'1fr 2fr'},[inner,node('c')])
    result,visible=compile_plan(plan([outer],target='document'),tmp_path)
    assert any(d['code']=='DOCUMENT_LAYOUT_LINEARIZED' and d['nodeUuid']==uuid('inner') for d in result.diagnostics)
    for token in ['Inner','a','b','c']:assert token in visible
    css=node('css','group','CSS tracks',{'document_layout':'columns','document_column_tracks':'minmax(0, 1fr) 2fr'},[node('left'),node('right')])
    result,visible=compile_plan(plan([css],target='document'),tmp_path/'css')
    assert 'minmax' not in result.source and any(d['code']=='DOCUMENT_LAYOUT_LINEARIZED' for d in result.diagnostics)
    assert 'left' in visible and 'right' in visible


def test_rows_are_natural_flow_and_nonportable_gaps_cannot_become_typst_code(tmp_path):
    rows=node('rows','group','Rows',{'document_layout':'rows','document_layout_gap':'custom','document_layout_gap_custom':'10vw'},[node('one'),node('two')])
    result,visible=compile_plan(plan([rows],target='document'),tmp_path)
    assert '10vw' not in result.source
    assert {d['code'] for d in result.diagnostics}>={'DOCUMENT_ROWS_NATURAL_FLOW','NONPORTABLE_DOCUMENT_LENGTH'}
    assert visible.index('one')<visible.index('two') and 'height:' not in result.source


def test_user_strings_links_and_code_are_serialized_as_data(tmp_path):
    malicious='A "] #include("unreadable") #text(" file'
    content=node('body',text=malicious,parts=[ContentPart('markdown',malicious),ContentPart('code','print("code <native>")',language='python',block=True)])
    result,visible=compile_plan(plan([content],target='document'),tmp_path)
    assert 'include' in visible and 'unreadable' in visible and 'code <native>' in visible
    assert string('\x01')=='"\\u{1}"'
    assert fractional_tracks('1:2',2)==('1fr','2fr')


def bbox(path):
    from xml.etree import ElementTree as ET
    xml=subprocess.check_output(['pdftotext','-bbox',str(path),'-'],text=True)
    return {word.text:(index,{k:float(word.attrib[k]) for k in ('xMin','xMax','yMin','yMax')}) for index,page in enumerate(ET.fromstring(xml).findall('.//{*}page')) for word in page.findall('.//{*}word')}


def test_page_level_document_columns_breaks_and_all_column_span_do_not_count_children(tmp_path):
    children=[node('a',text='COL-A First document column.'),node('b',text='COL-B Second document column.',fields={'column_break':True}),node('span',text='SPAN-WIDE '+'Full width spanning content. '*15,fields={'all_columns':True}),node('c',text='PAGE-C New page content.',fields={'page_break':True})]
    p=plan(children,root_fields={'document_columns':2,'document_language':'de'},target='document')
    result,visible=compile_plan(p,tmp_path)
    locations=bbox(tmp_path/'main.pdf')
    # An element across the text columns makes the two columns containers of a one-column page
    # (openspec document-text-columns; positions are proved in test_document_columns.py).
    assert '#set page(columns:1)' in result.source and '#pub-columns(' in result.source and '#pub-independent-cells(' not in result.source
    assert locations['COL-B'][1]['xMin']>locations['COL-A'][1]['xMin']+100
    assert locations['PAGE-C'][0]>locations['COL-A'][0]
    assert 'SPAN-WIDE' in visible and locations['SPAN-WIDE'][0]==locations['COL-A'][0] and locations['SPAN-WIDE'][1]['yMin']>locations['COL-B'][1]['yMax']
    assert '#place(' not in result.source and not [d for d in result.diagnostics if d['code']=='DOCUMENT_SPAN_PAGE_REGION']


@pytest.mark.parametrize('template_id',[None,'suite-default'])
def test_local_document_regions_and_nested_pagination_linearize_surface_without_losing_content(tmp_path,template_id):
    nested=node('card','group','Card before break',{'view':'card','tone':'warning'},[node('after',text='AFTER-PAGE Native child',fields={'page_break':True})])
    local=node('local','group','LOCAL-ONE Full page region',{'document_columns':1},[node('inside',text='LOCAL-CHILD')])
    p=plan([nested,local,node('final',text='FINAL-ROOT')],root_fields={'document_columns':2},target='document')
    result,visible=compile_plan(p,tmp_path,template_id=template_id)
    assert ('Warning' in visible) == (template_id is None)
    assert visible.count('Card before break') == 1
    assert any(d['code']=='DOCUMENT_PAGINATION_SURFACE_LINEARIZED' for d in result.diagnostics)
    # The element with one text column runs across the page in place instead of taking a page of its own.
    assert not any(d['code']=='DOCUMENT_REGION_PAGE_BOUNDARY' for d in result.diagnostics)
    assert all(token in visible for token in ['AFTER-PAGE','LOCAL-ONE','LOCAL-CHILD','FINAL-ROOT'])
    locations=bbox(tmp_path/'main.pdf')
    assert '#page(columns:' not in result.source and locations['LOCAL-ONE'][0]==locations['AFTER-PAGE'][0]==locations['FINAL-ROOT'][0]==1
    assert locations['AFTER-PAGE'][1]['yMax']<locations['LOCAL-ONE'][1]['yMin']<locations['LOCAL-CHILD'][1]['yMin']<locations['FINAL-ROOT'][1]['yMin']


def test_document_shell_uses_captured_bytes_and_serializes_native_metadata(tmp_path):
    template=b'#set page(paper:"a4",margin:25mm)\n#let author="{{ author }}"\n//<<content_placeholder_start>>\nOLD DEMO CONTENT\n//<<content_placeholder_end>>'
    p=plan([node('body',text='NATIVE-SHELL-BODY')],root_fields={'author':'Name "Quoted"'},target='document')
    renderer=DocumentRenderer();result=renderer.render(p,clock=CLOCK,template_source=template)
    assert 'OLD DEMO CONTENT' not in result.source and 'Name \\"Quoted\\"' in result.source and 'margin:25mm' in result.source and 'margin:18mm' not in result.source
    source=tmp_path/'shell.typ';source.write_text(result.source)
    for path,data in result.resources.items():
        (tmp_path/path).parent.mkdir(parents=True,exist_ok=True);(tmp_path/path).write_bytes(data)
    assert compile_document(source,font_paths=[tmp_path/'resources/fonts']).startswith(b'%PDF-')
    with pytest.raises(NativeDataError,match='NATIVE_TEMPLATE_CONTENT_BOUNDARY_INVALID'):renderer.render(p,template_source=b'No content boundary')

def test_line_numbers_are_printed_and_explicit_false_keeps_program_lines(tmp_path):
    body='FIRST_PROGRAM_LINE\nSECOND_PROGRAM_LINE\nTHIRD_PROGRAM_LINE'
    enabled=node('numbered',fields={'code_line_numbers':True,'code_break_lines':'2'},parts=[ContentPart('code',body,language='python',block=True)])
    result,visible=compile_plan(plan([enabled],target='document'),tmp_path/'numbered')
    assert 'numbers:true' in result.source
    for token in ('FIRST_PROGRAM_LINE','SECOND_PROGRAM_LINE','THIRD_PROGRAM_LINE'):assert visible.count(token)==1
    # The displayed numbers belong to code rows, not an invented source rewrite.
    assert re.search(r'1\s+FIRST_PROGRAM_LINE',visible) and re.search(r'3\s+THIRD_PROGRAM_LINE',visible)
    disabled=replace(enabled,fields={'code_line_numbers':__import__('app.authoring.models',fromlist=['FieldValue']).FieldValue('value',False)})
    result,visible=compile_plan(plan([disabled],target='document'),tmp_path/'plain')
    assert 'numbers:false' in result.source and not re.search(r'1\s+FIRST_PROGRAM_LINE',visible)


def test_theme_changes_pdf_colors_spacing_font_and_data_without_evaluating_extensions(tmp_path):
    from app.authoring.styling import theme_values
    theme=theme_values({'theme.font':'DejaVu Sans Mono','theme.accent':'#aa1122','theme.background':'#eef2f7','theme.text':'#123456','theme.spacing':'15pt','theme.radius':'9pt','theme.tones.warning':'#7733aa','theme.extensions':{'quoted':'</script>#panic("MUST NOT RUN")','zero':0}})
    p=plan([node('surface','group','THEMED SURFACE',{'view':'card','tone':'warning'},[node('a',text='THEME CHILD ONE'),node('b',text='THEME CHILD TWO')])],target='document')
    result=DocumentRenderer().render(p,clock=CLOCK,theme=theme)
    for path,data in result.resources.items():
        file=tmp_path/path;file.parent.mkdir(parents=True,exist_ok=True);file.write_bytes(data)
    source=tmp_path/'main.typ';source.write_text(result.source);pdf=compile_document(source,font_paths=[tmp_path/'resources/fonts']);(tmp_path/'main.pdf').write_bytes(pdf)
    text=subprocess.check_output(['/usr/bin/pdftotext',str(tmp_path/'main.pdf'),'-'],text=True)
    assert all(token in text for token in ('THEMED SURFACE','THEME CHILD ONE','THEME CHILD TWO'))
    svg=compile_document(source,font_paths=[tmp_path/'resources/fonts'],format='svg');svg=svg[0] if isinstance(svg,list) else svg
    for color in (b'#aa1122',b'#eef2f7',b'#123456',b'#7733aa'):assert color in svg.lower()
    assert 'gap:15pt' in result.source and '"radius":9pt' in result.source
    import json
    assert json.loads(result.resources['resources/theme.json'])['extensions']['zero']==0
