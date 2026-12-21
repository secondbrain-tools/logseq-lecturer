"""Both designs share resolved content and one captured template interface."""
import json
import re
from pathlib import Path
import pytest
from html_fixture import node, plan
from app.logseq.native import NativeDataError
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import TemplateCatalog, TemplateCompositionResolver, PageHeaderSelection
from app.template_architecture.materializer import TemplateMaterializer
from catalog_roots import PUBLIC_CATALOG

ROOT = Path(__file__).parents[2]


def capture(tmp_path, name):
    catalog = TemplateCatalog.discover_native(PUBLIC_CATALOG)
    composition = TemplateCompositionResolver(catalog).resolve(PageHeaderSelection(template=name), requested_output='presentation')
    snapshot = TemplateMaterializer(cache_dir=tmp_path/'cache').capture(composition)
    return composition, snapshot_bundle(snapshot)


def render(tmp_path, name, p=None, mutate=None):
    composition, bundle = capture(tmp_path, name)
    entry = composition.template.entrypoints['presentation']
    if mutate:
        bundle = {**bundle, **mutate}
    return PresentationRenderer(resource_bundle=bundle).render(
        p or plan([node('slide','slide',children=[node('body',text='CONTENT')])]),
        template_source=bundle[entry], template_name=entry, template_id=name, interactive=True)


def test_shared_template_preserves_content_and_reveal_runtime(tmp_path):
    result = render(tmp_path, 'suite-default')
    assert result.html.count('CONTENT') == 1
    assert result.html.count('data-lecturer-deck') == 1
    assert result.html.count('src="resources/runtime/reveal.js"') == 1
    assert '"width": 1600' in result.html
    assert 'href="template/layout-combined.css"' in result.html
    assert 'href="resources/tables-combined.css"' in result.html
    assert b'@import' not in result.resources['template/layout-combined.css']
    assert b'url("tabler-icons/info-circle.svg")' in result.resources['template/layout-combined.css']
    assert b'table.pub-table.topic-band-table' in result.resources['resources/tables-combined.css']


def test_template_stylesheet_with_conditional_import_keeps_original_entrypoint(tmp_path):
    result = render(tmp_path, 'suite-default', mutate={
        'template/layout.css': b'@import "tables.css" print;\nbody { color: black; }',
    })
    assert 'href="template/layout.css"' in result.html
    assert 'template/layout-combined.css' not in result.resources


def test_template_can_rearrange_footer_and_title_using_captured_inheritance(tmp_path):
    custom = b'''{% extends "lecturer/base.html" %}
{% block slide %}<aside data-lecturer-chrome>{{ slide.footer }}{{ slide.title }}</aside>
<div class="pub-content">{{ slide.content }}</div>{{ slide.notes }}{{ slide.sources }}{% endblock %}'''
    result = render(tmp_path,'suite-default',mutate={'presentation.html':custom})
    assert result.html.index('pub-slide-footer') < result.html.index('pub-slide-title') < result.html.index('CONTENT')


def test_all_design_dependencies_are_captured(tmp_path):
    _, bundle = capture(tmp_path, 'suite-default')
    for path in ['resources/presentation-base.html','template/layout.css','template/semantic-blocks.css',
                 'template/headings_lists.css','template/theme.css','template/layout.js']:
        assert path in bundle
    assert b'Reveal.initialize' not in bundle['template/layout.js']


def test_invalid_options_and_missing_includes_identify_template(tmp_path):
    invalid=b'{% extends "lecturer/base.html" %}{% block configuration %}{"version":2}{% endblock %}'
    with pytest.raises(NativeDataError, match='suite-default / presentation.html'):
        render(tmp_path,'suite-default',mutate={'presentation.html':invalid})
    invalid=b'{% extends "lecturer/base.html" %}{% block styles %}{% include "missing.html" %}{% endblock %}'
    with pytest.raises(NativeDataError, match='suite-default / .*missing.html'):
        render(tmp_path,'suite-default',mutate={'presentation.html':invalid})


def test_title_background_and_author_overrides_are_preserved(tmp_path):
    p=plan([node('title','slide',fields={'slide_type':'title'},children=[node('content',text='INTRO')]),
            node('bare','slide',fields={'bare':True},children=[node('plain',text='BARE')])])
    result=render(tmp_path,'suite-default',p)
    assert 'title-banner' in result.html and 'INTRO' in result.html
    assert 'data-hide-chrome="true"' in result.html
    assert 'brand-chrome' not in result.html


def test_snapshot_template_loading_never_reads_mutable_files(tmp_path,monkeypatch):
    composition,bundle=capture(tmp_path,'suite-default')
    import importlib.resources
    def forbidden(*args,**kwargs):raise AssertionError('uncaptured resource read')
    monkeypatch.setattr(importlib.resources,'files',forbidden)
    entry=composition.template.entrypoints['presentation']
    r=PresentationRenderer(resource_bundle=bundle).render(plan([node('slide','slide',children=[node('body')])]),
        template_source=bundle[entry],template_name=entry,template_id='suite-default',interactive=True)
    assert 'suite-default' in r.html


def test_template_cannot_silently_drop_or_duplicate_content(tmp_path):
    invalid=b'{% extends "lecturer/base.html" %}{% block content %}<div class="pub-content">Missing</div>{% endblock %}'
    with pytest.raises(NativeDataError,match='exactly one .pub-content'):
        render(tmp_path,'suite-default',mutate={'presentation.html':invalid})


def test_empty_slide_and_speaker_note_can_have_identical_empty_layout_wrappers(tmp_path):
    p=plan([node('note-only-slide','slide','Title with speaker notes',children=[
        node('speaker-note','output-note',text='SPEAKER NOTE WITH NO VISIBLE BODY')])])
    result=render(tmp_path,'suite-default',p)
    assert result.html.count('SPEAKER NOTE WITH NO VISIBLE BODY') == 1
    assert 'pub-note notes' in result.html


def test_title_slide_keeps_subtitle_content_inside_banner(tmp_path):
    from html.parser import HTMLParser
    p=plan([node('series-title','slide','Lecture series',{'slide_type':'title'},[
        node('subtitle',text='SUBTITLE ONLY IN BANNER')])])
    result=render(tmp_path,'suite-default',p)
    class BannerText(HTMLParser):
        def __init__(self):super().__init__();self.depth=0;self.values=[]
        def handle_starttag(self,tag,attrs):
            if tag=='div' and (self.depth or 'title-banner' in dict(attrs).get('class','').split()):self.depth+=1
        def handle_endtag(self,tag):
            if tag=='div' and self.depth:self.depth-=1
        def handle_data(self,text):
            if self.depth:self.values.append(text)
    parser=BannerText();parser.feed(result.html)
    assert 'Lecture series' in ''.join(parser.values)
    assert 'SUBTITLE ONLY IN BANNER' in ''.join(parser.values)
    assert result.html.count('SUBTITLE ONLY IN BANNER')==1


def test_presentation_chapter_defaults_repeat_but_explicit_first_wins(tmp_path):
    composition,_=capture(tmp_path,'suite-default')
    def chapter(fields=None):return node('chapter','chapter','CHAPTER LABEL',fields,[
        node('first','slide',children=[node('a')]),node('second','slide',children=[node('b')])])
    p=plan([chapter()],template_defaults=composition.authoring_defaults)
    assert p.roots[0].children[0].settings['chapter.repeatHeading']=='every'
    assert render(tmp_path,'suite-default',p).html.count('class="pub-slide-header"')==2
    p=plan([chapter({'repeat_chapter_heading':'first'})],template_defaults=composition.authoring_defaults)
    assert render(tmp_path,'suite-default',p).html.count('class="pub-slide-header"')==1
    document=plan([chapter()],target='document',template_defaults=composition.authoring_defaults)
    assert 'chapter.repeatHeading' not in document.roots[0].children[0].settings


@pytest.mark.parametrize('mode,expected',[('fixed','27.10.2026'),('custom','2026-10-27')])
def test_standard_title_metadata_uses_legacy_order_and_preserves_custom_dates(tmp_path,mode,expected):
    fields={'author':'Dr. Ada Lovelace','date_mode':mode,('publication_date' if mode=='fixed' else 'date_label'):'2026-10-27'}
    # add-date-format-setting: the numeric form comes from the Template's default date format.
    composition,_=capture(tmp_path,'suite-default')
    p=plan([node('title','slide','Lecture series',{'slide_type':'title'},[node('subtitle',text='Subtitle')])],root_fields=fields,template_defaults=composition.authoring_defaults)
    html=render(tmp_path,'suite-default',p).html
    date='class="pub-meta-date">'+expected+'</h3>'
    author='class="pub-meta-author">Dr. Ada Lovelace</h3>'
    assert date in html and author in html
    assert html.index(date)<html.index(author)


@pytest.mark.parametrize('explicit,expected',[(None,'slide'),('none','none'),('fade','fade')])
def test_standard_defaults_to_sliding_but_authored_transition_wins(tmp_path,explicit,expected):
    composition,_=capture(tmp_path,'suite-default')
    fields={} if explicit is None else {'transition':explicit}
    p=plan([node('slide','slide','Slide',fields,[node('body',text='Content')])],template_defaults=composition.authoring_defaults)
    assert f'data-transition="{expected}"' in render(tmp_path,'suite-default',p).html


def test_only_the_lecturer_base_template_name_is_known(tmp_path):
    composition, bundle = capture(tmp_path, 'suite-default')
    entry = composition.template.entrypoints['presentation']
    old = bundle[entry].replace(b'"lecturer/base.html"', b'"publisher/base.html"')
    assert old != bundle[entry]
    with pytest.raises(NativeDataError, match='PRESENTATION_TEMPLATE_ERROR: suite-default / .*base.html'):
        render(tmp_path, 'suite-default', mutate={entry: old})
    html = render(tmp_path, 'suite-default').html
    assert html.count('data-lecturer-deck') == 1
    staged = re.findall(r'src="resources/runtime/([^"]+)"', html)
    assert staged == ['reveal.js', 'notes.js', 'native-session.js', 'content-fit.js', 'native-runtime.js']
