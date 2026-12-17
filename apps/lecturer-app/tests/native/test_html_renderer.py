from dataclasses import replace
from html.parser import HTMLParser
from datetime import datetime,timezone
import re
import pytest
from app.renderer.block_renderer import BlockRenderer,render_markdown
from app.renderer.presentation import PresentationRenderer,chapter_number
from app.renderer.layouts import html_layout,tracks
from app.authoring.models import ContentPart
from app.authoring.serialization import model_bytes
from app.authoring.styling import ExportClock
from app.logseq.native import NativeDataError
from html_fixture import node,plan,uuid

CLOCK=ExportClock(datetime(2026,11,4,tzinfo=timezone.utc),'UTC')


def test_recursive_mixed_content_references_and_notes_keep_one_owning_block_and_ids():
    reference=node('reference',parts=(ContentPart('markdown','Before '),ContentPart('reference',target_uuid=uuid('target')),ContentPart('code','x < 2'),ContentPart('math','x^2')))
    inner=node('inner','group',children=[node('target'),reference],fields={'layout_common':'columns','shared_column_tracks':'1fr 2fr'})
    card=node('card','group',children=[inner],fields={'view':'card','layout_common':'stack'})
    slide=node('slide','slide',children=[card,node('note','output-note')],fields={'slide_layout':'columns'})
    p=plan([slide]);before=model_bytes(p)
    from app.media.math import math_identity
    html=PresentationRenderer(media={math_identity('x^2',False):{'url':'owned-math.svg'}}).render(p,clock=CLOCK).html
    assert html.count('data-layout="columns"')==2 and 'pub-view-card' in html and 'data-layout="stack"' in html
    assert 'href="#'+p.canonical_occurrences[uuid('target')]+'"' in html
    assert html.count('id="'+p.canonical_occurrences[uuid('reference')]+'"')==1
    assert 'Before ' in html and 'x &lt; 2' in html and 'x^2' in html
    assert '<li>' not in html and 'fragment' not in html
    assert '<aside class="pub-note notes"' in html and model_bytes(p)==before


def test_ordinary_reference_does_not_expand_target_into_an_extra_cell():
    p=plan([node('slide','slide',children=[node('target'),node('ref',parts=[ContentPart('reference',target_uuid=uuid('target'))])])])
    result=PresentationRenderer().render(p,clock=CLOCK)
    assert result.html.count('class="pub-cell"')==2
    ids=re.findall(r' id="([^"]+)"',result.html)
    assert len(ids)==len(set(ids))


def test_typed_special_content_needs_explicit_handler_and_quote_attribution_is_content():
    p=plan([node('slide','slide',children=[node('quote','quote','Quoted words',{'quote_author':'Ada'}),node('browser','browser-pane')])])
    with pytest.raises(NativeDataError,match='BROWSER_RENDERER_REQUIRED'):PresentationRenderer().render(p,clock=CLOCK)
    seen=[]
    def browser(n,r):seen.append(n.source.kind);return '<div id="'+n.occurrence.anchor+'">Browser typed</div>'
    result=PresentationRenderer(browser_renderer=browser).render(p,clock=CLOCK)
    assert seen==['browser-pane'] and '<blockquote' in result.html and 'pub-attribution">Ada' in result.html


def test_view_changes_preserve_tone_children_order_references_and_content():
    results=[]
    for view in ['plain','card','callout','statement','hero']:
        p=plan([node('slide','slide',children=[node('surface','group','Owner',{'view':view,'tone':'warning','layout_common':'columns'},[node('one'),node('two')])])])
        html=PresentationRenderer().render(p,clock=CLOCK).html
        assert 'pub-view-'+view in html and 'pub-tone-warning' in html and 'aria-label="Warning"' in html
        assert html.index('>one<')<html.index('>two<')
        results.append(re.findall(r' id="([^"]+)"',html))
    assert all(value==results[0] for value in results)
    for tone in ['neutral','info','success','warning','danger','important','tip','question','exercise','solution','definition','example','summary']:
        p=plan([node('slide','slide',children=[node('body',fields={'tone':tone})])])
        html=PresentationRenderer().render(p,clock=CLOCK).html
        assert 'pub-tone-'+tone in html
        if tone=='neutral':assert 'pub-status' not in html


def test_layout_tracks_count_and_rows_boundedness_are_explicit():
    assert tracks('1:2')==('1fr','2fr')
    assert tracks('minmax(0, 1fr) 2fr')==('minmax(0, 1fr)','2fr')
    layout=html_layout({'layout.mode':'split-x','layout.columns':'1fr 2fr','layout.ratio':'two-one'},2)
    assert layout.mode=='columns' and 'minmax(0,1fr) minmax(0,2fr)' in layout.css
    bad=html_layout({'layout.mode':'columns','layout.columns':'2fr 1fr'},3)
    assert bad.diagnostics==('LAYOUT_TRACK_COUNT_MISMATCH',) and bad.css.count('minmax(0,1fr)')==3
    natural=html_layout({'layout.mode':'rows','layout.ratio':'one-two'},2)
    assert 'grid-template-rows:auto auto' in natural.css and 'height:100%' not in natural.css
    assert 'height:100%' in html_layout({'layout.mode':'rows'},2,bounded=True).css
    with pytest.raises(NativeDataError):tracks('1fr;display:none')


def test_first_authored_slide_metadata_chapter_chrome_and_independent_visibility():
    first=node('first','slide','First authored slide',{'slide_type':'title','hide_footer':True},[node('body')])
    second=node('second','slide','Second authored slide',{'hide_title':True,'hide_chrome':True},[node('hidden',fields={'visibility':'hidden'}),node('visible')])
    chapter=node('chapter','chapter','Chapter A',{'numbering':'roman','repeat_chapter_heading':'first'},[first,second])
    p=plan([chapter],root_fields={'author':'Ada','date_mode':'custom','date_label':'Winter 2026','subtitle':'Native subtitle'})
    html=PresentationRenderer().render(p,clock=CLOCK).html
    assert html.count('<section ')==2
    assert 'First authored slide' in html and 'Second authored slide' not in html
    assert 'Native subtitle' in html and 'Winter 2026' in html and 'Ada' in html
    assert 'I Chapter A' in html and html.count('pub-slide-header')==1
    assert '>hidden<' not in html and '>visible<' in html and 'class="pub-slide-footer"' not in html
    assert chapter_number(27,'alpha')=='AA' and chapter_number(14,'roman')=='XIV'


def test_authored_html_is_text_and_unsafe_links_fail():
    html=render_markdown('<script>alert(1)</script> **Bold**')
    assert '<script>' not in html and '&lt;script&gt;' in html and '<strong>Bold</strong>' in html
    with pytest.raises(NativeDataError):render_markdown('[link](javascript:alert)')


def test_explicit_alignment_position_and_flat_chapters_are_independent_of_layout_order():
    for place in ['start','center','end','stretch']:
        layout=html_layout({'layout.mode':'columns','layout.place':place,'layout.halign':'right','layout.valign':'bottom'},2)
        assert 'align-items:'+place in layout.css and 'justify-items:end' in layout.css and 'align-content:end' in layout.css
    p=plan([node('chapter','chapter','No chapter chrome',children=[node('slide','slide',children=[node('positioned',fields={'position':'left:10px;top:20px'})])])],root_fields={'structure':'flat'})
    html=PresentationRenderer().render(p,clock=CLOCK).html
    # Custom block position is a retired input (refine-content-ribbons): it never reaches the output.
    assert 'class="pub-slide-header"' not in html and 'left:10px;top:20px' not in html and 'position:absolute' not in html
    assert html.count('<section ')==1


@pytest.mark.parametrize('view',['plain','card','callout','statement','hero'])
def test_question_keeps_view_while_solution_overrides_only_the_document(view):
    from app.renderer.typst_renderer import DocumentRenderer
    from app.authoring.styling import theme_values
    block=node('ask',text='Would you change your bet?',fields={
        'view':view,'tone':'question','document_tone':'solution'})
    slides=[node('lesson','slide',children=[block])]
    theme=theme_values({'theme.tones.question':'#007577','theme.tones.solution':'#006633'})
    html=PresentationRenderer().render(plan(slides),clock=CLOCK,theme=theme).html
    assert f'pub-view-{view} pub-tone-question' in html
    assert '--pub-tone-question:#007577' in html
    assert html.count('role="img" aria-label="Question"')==1
    doc=DocumentRenderer().render(plan(slides,target='document'),clock=CLOCK,theme=theme,template_id='suite-default')
    assert f'#pub-surface(view:"{view}",tone:"solution")' in doc.source
    assert '"tones.solution":rgb("#006633")' in doc.source
