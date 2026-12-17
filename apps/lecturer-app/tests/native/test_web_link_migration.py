"""Web-link bibliography compatibility and mixed-inline formatting regressions."""
from datetime import date
from types import SimpleNamespace

import pytest

from app.authoring.content import ContentParser
from app.authoring.citations import scoped_registry
from app.authoring.models import ContentPart
from app.renderer.block_renderer import BlockRenderer
from app.renderer.presentation import PresentationRenderer
from app.renderer.typst_renderer import DocumentRenderer
from html_fixture import node,plan,uuid

URL='https://pi.dev/packages/pi-web-search?name=pi-web-search'
LINK='[pi-web-search]('+URL+')'


def parsed(text):
    row={'id':1,'uuid':uuid('link'),'title':text}
    return ContentParser(SimpleNamespace(entities={1:row},assets=(),sources={})).parts(row)


def publication(text,*,enabled=True,target='presentation',extra=()):
    return plan([node('slide','slide',children=[node('link',text=text,parts=parsed(text)),*extra])],
                root_fields={'bibliography_enabled':enabled,'citation_style':'numeric'},target=target)


@pytest.mark.parametrize('target',['presentation','document'])
def test_web_links_become_deduplicated_sources_in_first_citation_order(target):
    p=publication('**'+LINK+'** and [Again]('+URL+') and [Other](https://example.org "Author")',target=target)
    order=p.generated['citation_order'];records=p.generated['source_records']
    assert len(order)==len(records)==2
    first,second=(records[key] for key in order)
    assert first['title']=='pi-web-search' and first['url']==URL
    assert first['authors'][0]['organization']=='pi.dev'
    assert first['issued']['year']==date.today().year
    assert second['authors'][0]['organization']=='Author'
    assert publication(LINK,target=target).generated['citation_order'][0]==order[0]
    assert [v.kind.value for v in p.roots[0].children[0].children[0].source.parts][:3]==['markdown','citation','markdown']


@pytest.mark.parametrize('target',['presentation','document'])
def test_disabled_bibliography_keeps_bold_clickable_link(target):
    p=publication('**'+LINK+'**',enabled=False,target=target)
    assert not p.generated['source_records'] and not p.generated['citation_order']
    n=p.roots[0].children[0].children[0]
    if target=='presentation':
        body=BlockRenderer().body(n)
        assert body=='<strong><a href="'+URL+'">pi-web-search</a></strong>'
    else:
        body=DocumentRenderer().body(n)
        assert body=='#strong[#link("'+URL+'")[#text("pi-web-search")]]'
    assert '**' not in body


@pytest.mark.parametrize('target',['presentation','document'])
def test_citation_formatting_and_bibliography_are_rendered_together(target):
    p=scoped_registry(publication('**'+LINK+'**',target=target))
    source=p.generated['citation_order'][0]
    assert source in p.generated['citations']['scopes'][p.publication.identity.publication_uuid]
    if target=='presentation':
        output=PresentationRenderer().render(p).html
        assert '<strong><a class="pub-citation"' in output
        assert 'pi-web-search' in output and URL in output
    else:
        output=DocumentRenderer().render(p).source
        assert '#strong[#link(label("source-' in output
        assert 'pi-web-search' in output and URL in output
    assert '**' not in output


def test_hidden_links_images_code_and_local_links_do_not_become_web_sources():
    hidden=node('hidden',text='[Hidden](https://hidden.example)',fields={'visibility':'hidden'},parts=parsed('[Hidden](https://hidden.example)'))
    p=publication('`'+LINK+'` and [Local](local.html)',extra=[hidden])
    assert not p.generated['source_records']
    # A canonical Markdown image is also distinct from an ordinary web link.
    p=plan([node('slide','slide',children=[node('image',parts=[ContentPart('markdown','![Image](https://example.org/picture.png)')])])],root_fields={'bibliography_enabled':True})
    assert not p.generated['source_records']


def test_emphasis_also_surrounds_typed_inline_code_without_interpreting_its_contents():
    p=publication('**before `'+LINK+'` after**',enabled=False)
    body=BlockRenderer().body(p.roots[0].children[0].children[0])
    assert body=='<strong>before <code>'+LINK+'</code> after</strong>'


def test_document_web_citation_compiles_to_pdf_with_source_entry(tmp_path):
    from test_document_renderer import compile_plan
    p=scoped_registry(publication('**'+LINK+'**',target='document'))
    result,extracted=compile_plan(p,tmp_path)
    assert 'pi-web-search' in extracted and 'pi.dev' in extracted
    assert '**' not in extracted
