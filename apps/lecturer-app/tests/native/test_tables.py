from dataclasses import replace
import pytest
from app.authoring.models import ContentPart,FieldValue
from app.authoring.tables import normalize_table,table_view,markdown_rows
from app.authoring.serialization import model_bytes
from app.authoring.resolver import SettingsResolver
from app.logseq.native import NativeDataError
from html_fixture import node,plan,uuid


def native(fields=None):
    rows=[node('row'+str(r),'group','LABEL-'+str(r),children=[node(f'cell-{r}-{c}',text=f'VALUE-{r}-{c}') for c in range(3)]) for r in range(4)]
    p=plan([node('slide','slide',children=[node('table','table','Native Table',fields,rows)])])
    return p.roots[0].children[0].children[0]


def tokens(model):
 result=[]
 def walk(n):
  result.extend(p.text for p in n.source.parts)
  for c in n.children:walk(c)
 for row in model.rows:
  for cell in row:
   for segment in cell.segments:walk(segment.node)
 return result


def test_view_cannot_activate_table_and_switching_views_cannot_change_logical_cells():
    normal=plan([node('slide','slide',children=[node('normal')])]).roots[0].children[0].children[0]
    assert normalize_table(normal) is None
    models=[normalize_table(native({'view':'table-'+view})) for view in ['plain','band','panel','lane','card','showcase','step','tag','outline']]
    assert all(tokens(m)==tokens(models[0]) for m in models)
    assert models[0].header_row and models[0].orientation=='columns' and len(models[0].rows)==4


@pytest.mark.parametrize('rows,columns',[(False,False),(True,False),(False,True),(True,True)])
def test_merge_rows_then_columns_preserves_every_source_and_enforces_row_orientation(rows,columns):
    n=native({'table_merge_rows':rows,'table_merge_columns':columns});before=model_bytes(n);model=normalize_table(n)
    assert len(tokens(model))==16 and len(set(tokens(model)))==16
    assert set(tokens(model))==set(tokens(normalize_table(native())))
    assert model.operations==('orientation:'+('rows' if columns else 'columns'),*(['merge-rows'] if rows else []),*(['merge-columns'] if columns else []))
    assert model.columns==(2 if columns else 4) and len(model.rows)==(2 if rows else 4)
    assert before==model_bytes(n)


def test_target_excluded_conversion_retains_visible_outline_and_does_not_validate_table_only_style():
    table=node('table','table','Table',{'table_outputs':'document'},[node('row',children=[node('cell')])])
    p=plan([node('slide','slide',children=[table])]);table=p.roots[0].children[0].children[0]
    assert table.settings['table.convert'] is False and table.source.source_uuid in p.canonical_occurrences
    assert len(table.children[0].children)==1


def test_only_standalone_images_are_extracted_and_dedicated_image_groups_survive_merges():
    image=node('image',parts=[ContentPart('image','ALT',asset_identity='owned:png')])
    mixed=node('mixed',parts=[ContentPart('markdown','Mixed '),ContentPart('image','MIXED',asset_identity='owned:mixed')])
    groups=[node('row'+str(i),'group','Label '+str(i),children=[node('cell'+str(i)),image if i==0 else node('image'+str(i),parts=[ContentPart('image','ALT'+str(i),asset_identity='owned:'+str(i))]),mixed if i==0 else node('extra'+str(i))]) for i in range(3)]
    p=plan([node('slide','slide',children=[node('table','table','Images',{'table_merge_rows':True,'table_merge_columns':True,'table_image_position':'right'},groups)])])
    n=p.roots[0].children[0].children[0];model=normalize_table(n)
    assert model.columns==2 and len(model.image_groups)==2 and sum(map(len,model.image_groups))==3
    assert 'Mixed ' in tokens(model) and len(model.source_occurrences())==len(set(model.source_occurrences()))


def test_real_markdown_table_keeps_typed_links_citations_and_code_pipes_opaque():
    parts=[ContentPart('markdown','| Label | Value |\n| --- | --- |\n| A | '),ContentPart('reference','Native link',target_uuid=uuid('target'),href='#anchor'),ContentPart('markdown',' |\n| B | '),ContentPart('code','a|b'),ContentPart('markdown',' |')]
    source=node('markdown',parts=parts)
    p=plan([node('slide','slide',children=[node('target'),source])]);n=p.roots[0].children[0].children[1]
    model=normalize_table(n);assert model.provenance=='markdown' and model.columns==2 and len(model.rows)==3
    references=[p for r in model.rows for c in r for seg in c.segments for p in seg.node.source.parts if p.kind.value=='reference']
    assert len(references)==1 and references[0].target_uuid==uuid('target')
    assert any(p.kind.value=='code' and p.text=='a|b' for r in model.rows for c in r for seg in c.segments for p in seg.node.source.parts)


def test_html_all_nine_views_keep_data_and_load_all_eight_real_design_resources():
    from app.renderer.presentation import PresentationRenderer
    from app.renderer.tables import table_resources
    resources=table_resources();css=resources['resources/tables.css'].decode()
    assert len([k for k in resources if '/topic-' in k])==8
    for view in ['band','panel','lane','card','showcase','step','tag','outline']:
        assert 'topic-'+view+'-table.css' in css
    for view in ['plain','band','panel','lane','card','showcase','step','tag','outline']:
        n=native({'view':'table-'+view,'table_merge_rows':True,'table_merge_columns':True})
        from app.renderer.block_renderer import BlockRenderer
        html=BlockRenderer().node(n)
        assert 'data-view="'+view+'"' in html and 'data-operations="orientation:rows merge-rows merge-columns"' in html
        for token in [f'VALUE-{r}-{c}' for r in range(4) for c in range(3)]:assert token in html
        assert len(__import__('re').findall(r' id="([^"]+)"',html))==len(set(__import__('re').findall(r' id="([^"]+)"',html)))


def test_html_excluded_table_conversion_retains_outline():
    # Additional table classes are retired (refine-content-ribbons); see test_retired_inputs.py.
    from app.renderer.block_renderer import BlockRenderer
    n=native({'table_outputs':'document'});html=BlockRenderer().node(n)
    assert '<table' not in html and 'VALUE-0-0' in html and 'pub-table-outline' in html


def test_excluded_conversion_leaves_invalid_table_style_stored_but_inactive():
    from app.authoring.models import InvalidField,Provenance
    table=node('table','table','Table',{'table_outputs':'document'},[node('row',children=[node('cell')])])
    table=replace(table,fields={**table.fields,'view':InvalidField('BAD_TABLE_VIEW',Provenance(table.source_uuid,'view'))})
    p=plan([node('slide','slide',children=[table])])
    effective=p.roots[0].children[0].children[0]
    assert effective.settings['table.convert'] is False and 'appearance.view' in effective.settings['__inactive__']
    with pytest.raises(NativeDataError,match='BAD_TABLE_VIEW'):plan([table],target='document')


@pytest.mark.parametrize('view',['plain','band','panel','lane','card','showcase','step','tag','outline'])
def test_all_nine_document_views_compile_the_same_transformed_values(tmp_path,view):
    from test_document_renderer import compile_plan
    source=native({'view':'table-'+view,'table_merge_rows':True,'table_merge_columns':True}).source
    p=plan([source],target='document')
    result,visible=compile_plan(p,tmp_path)
    for token in [f'VALUE-{r}-{c}' for r in range(4) for c in range(3)]:assert token in visible
    assert '<table' not in result.source and 'pub-table-data' in result.source


def test_markdown_logical_cells_preserve_typed_citation_identity_without_formatting_it():
    from app.authoring.tables import markdown_model
    base=native();citation=ContentPart('citation',target_uuid=uuid('book-source'))
    parts=(ContentPart('markdown','| A | B |\n| --- | --- |\n| Citation | '),citation,ContentPart('markdown',' |'))
    source=replace(base.source,kind='block',parts=parts,children=())
    canonical=replace(base,source=source,children=())
    model=markdown_model(canonical)
    found=[p for row in model.rows for c in row for segment in c.segments for p in segment.node.source.parts if p.kind.value=='citation']
    assert found==[citation] and found[0].target_uuid==uuid('book-source')
