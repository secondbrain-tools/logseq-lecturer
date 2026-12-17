import base64,zlib
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote
import xml.etree.ElementTree as ET
import pytest
from app.media.diagrams import drawio_projection,safe_svg,animated_svg
from app.logseq.native import NativeDataError
from html_fixture import node,plan
from app.authoring.models import ContentPart

MODEL='<mxGraphModel><root><mxCell id="0"/><mxCell id="one" parent="0"/><mxCell id="two" parent="0" visible="0"/></root></mxGraphModel>'

def test_top_level_static_styles_preserve_cascade_and_inline_overrides():
 svg=b'''<svg xmlns="http://www.w3.org/2000/svg"><defs><style>
 .white {fill:#ffffff} text {font-family:'Liberation Sans',Arial,sans-serif;fill:#173258}
 .strong,.white {font-weight:700} .tree {fill:none;stroke:#82a8da;stroke-width:1.4}
 </style></defs><style>text {fill:#54708f}</style>
 <text class="white strong" style="font-weight:400">Title</text>
 <text>Caption</text><path class="tree" d="M0 0h10"/></svg>'''
 result=safe_svg(svg)
 elements={}
 for e in result.iter():elements.setdefault(e.tag.split('}')[-1],[]).append(e)
 assert 'style' not in elements
 title,caption=elements['text']
 assert title.get('style')=="font-family:'Liberation Sans',Arial,sans-serif;fill:#173258;fill:#54708f;fill:#ffffff;font-weight:700;font-weight:400"
 assert caption.get('style')=="font-family:'Liberation Sans',Arial,sans-serif;fill:#173258;fill:#54708f"
 assert elements['path'][0].get('style')=='fill:none;stroke:#82a8da;stroke-width:1.4'
 assert ET.tostring(safe_svg(ET.tostring(result)))==ET.tostring(result)


@pytest.mark.parametrize('css',[
 '@import "https://external.invalid/style.css";',
 '.x{fill:url(https://external.invalid)}',
 '.x{behavior:evil}', 'path .x{fill:red}', '.x{fill:expression(alert(1))}',
])
def test_top_level_styles_reject_active_external_and_unsupported_css(css):
 root=ET.Element('svg');ET.SubElement(root,'style').text=css
 with pytest.raises(NativeDataError,match='SVG_STYLESHEET_UNSUPPORTED'):safe_svg(ET.tostring(root))


@pytest.mark.parametrize('reference', ['url(#clip)', "url('#clip')", 'url("#clip")', "url( '#clip' )"])
def test_local_svg_references_accept_quotes_and_remain_namespaced(reference):
 root=ET.Element('svg');ET.SubElement(root,'clipPath',id='clip');ET.SubElement(root,'rect',{'clip-path':reference})
 result=safe_svg(ET.tostring(root),prefix='slide-')
 assert result.find('clipPath').get('id')=='slide-clip'
 assert result.find('rect').get('clip-path')=='url(#slide-clip)'

@pytest.mark.parametrize('reference', ["url('https://external.invalid/x#clip')", "url('other.svg#clip')", "url('#clip\")", "url('#clip') url('#other')"])
def test_svg_references_still_reject_external_or_malformed_urls(reference):
 root=ET.Element('svg');ET.SubElement(root,'rect',{'clip-path':reference})
 with pytest.raises(NativeDataError,match='SVG_EXTERNAL_RESOURCE_UNSUPPORTED'):safe_svg(ET.tostring(root))

def test_decoded_and_compressed_native_layers_have_same_complete_static_projection():
 raw=('<mxfile><diagram>'+MODEL+'</diagram></mxfile>').encode()
 zip=zlib.compressobj(wbits=-15);compressed=zip.compress(quote(MODEL).encode())+zip.flush()
 encoded=('<mxfile><diagram>'+base64.b64encode(compressed).decode()+'</diagram></mxfile>').encode()
 for data in [raw,encoded]:
  projected,layers=drawio_projection(data,all_layers=True);assert layers==('one','two')
  assert ET.fromstring(projected).find('.//mxCell[@id="two"]').get('visible')=='1'
  assert data!=projected
 with pytest.raises(NativeDataError):drawio_projection(b'<mxfile><diagram/><diagram/></mxfile>')

def test_inline_layers_get_source_ids_without_duplicate_svg_ids_and_reject_active_data():
 svg=b'<svg xmlns="http://www.w3.org/2000/svg"><g data-cell-id="0"><g id="a" data-cell-id="one"><rect width="40" height="30"/></g><g id="b" data-cell-id="two"><rect width="20" height="10"/></g></g></svg>'
 n=plan([node('slide','slide',children=[node('diagram',fields={'drawio_steps':True,'drawio_viewport':'fit-visible','drawio_duration':0},parts=[ContentPart('diagram','Diagram',asset_identity='owned')])])]).roots[0].children[0].children[0]
 html=animated_svg(svg,n);assert '<svg' in html and html.count('fragment fade-in')==1
 assert 'data-duration-ms="0.0"' in html and ':layer:one' in html and ':layer:two' in html
 assert 'ns0:' not in html
 for data in [b'<svg><script>bad</script></svg>',b'<svg onload="bad()"/>',b'<svg><image href="https://external.invalid/x"/></svg>',b'<svg><rect style="fill:url(https://external.invalid)"/></svg>']:
  with pytest.raises(NativeDataError):safe_svg(data)


def embedded_svg(payload,*,encoded=True,attribute='href'):
 value='data:image/svg+xml;'+('base64,'+base64.b64encode(payload).decode() if encoded else 'charset=utf-8,'+quote(payload.decode()))
 root=ET.Element('svg',xmlns='http://www.w3.org/2000/svg')
 ET.SubElement(root,'image',{attribute:value,'x':'12','y':'15','width':'80','height':'60','transform':'rotate(5)'})
 return ET.tostring(root)


@pytest.mark.parametrize('encoded',[True,False])
@pytest.mark.parametrize('attribute',['href','{http://www.w3.org/1999/xlink}href'])
def test_embedded_svg_is_validated_and_preserves_vector_geometry_and_palette(encoded,attribute):
 payload=b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 10"><defs><style>.red {fill:#ed1234;opacity:0.5} .red,.outline {stroke:#000000}</style></defs><path id="shape" class="red" style="opacity:0.8" d="M0 0h20v10H0z"/></svg>'
 result=safe_svg(embedded_svg(payload,encoded=encoded,attribute=attribute),prefix='slide-')
 image=next(e for e in result.iter() if e.tag.endswith('image'))
 assert [image.get(v) for v in ('x','y','width','height','transform')]==['12','15','80','60','rotate(5)']
 nested=ET.fromstring(base64.b64decode(image.get('href').split(',',1)[1]))
 assert nested.get('viewBox')=='0 0 20 10'
 assert not any(e.tag.endswith('style') for e in nested.iter())
 path=next(e for e in nested.iter() if e.tag.endswith('path'))
 assert path.get('style')=='fill:#ed1234;opacity:0.5;stroke:#000000;opacity:0.8'
 assert path.get('d')=='M0 0h20v10H0z'
 # Repeated validation and namespacing keep image contents stable.
 assert ET.tostring(safe_svg(ET.tostring(result)))==ET.tostring(result)


@pytest.mark.parametrize('payload',[
 b'<svg><script>alert(1)</script></svg>',
 b'<svg onload="alert(1)"/>',
 b'<svg><image href="https://external.invalid/image.svg"/></svg>',
 b'<svg><style>@import "https://external.invalid/style.css";</style></svg>',
 b'<svg><style>.x{fill:url(https://external.invalid)}</style></svg>',
 b'<svg><style>.x{behavior:evil}</style></svg>',
 b'<svg><style>path .x{fill:red}</style></svg>',
 b'<!DOCTYPE svg [<!ENTITY x "expanded">]><svg>&x;</svg>',
])
def test_embedded_svg_does_not_bypass_active_or_external_content_checks(payload):
 with pytest.raises(NativeDataError):safe_svg(embedded_svg(payload))


def test_embedded_svg_limits_and_invalid_encoding(monkeypatch):
 import app.media.diagrams as diagrams
 payload=b'<svg/>'
 for _ in range(5):payload=embedded_svg(payload)
 with pytest.raises(NativeDataError,match='SVG_RESOURCE_LIMIT_EXCEEDED'):safe_svg(payload)
 monkeypatch.setattr(diagrams,'_SVG_MAX_BYTES',100)
 with pytest.raises(NativeDataError,match='SVG_RESOURCE_LIMIT_EXCEEDED'):safe_svg(embedded_svg(b'<svg/>'))
 with pytest.raises(NativeDataError,match='SVG_INVALID'):safe_svg(b'<svg><image href="data:image/svg+xml;base64,???"/></svg>')


def test_nested_images_are_checked_recursively_and_uri_is_only_allowed_for_images():
 safe_svg(embedded_svg(embedded_svg(b'<svg><rect width="10" height="10"/></svg>')))
 with pytest.raises(NativeDataError,match='SVG_ACTIVE_CONTENT_UNSUPPORTED'):
  safe_svg(embedded_svg(embedded_svg(b'<svg><script>bad()</script></svg>')))
 for element in ['use','a']:
  root=ET.Element('svg');ET.SubElement(root,element,href='data:image/svg+xml;base64,PHN2Zy8+')
  with pytest.raises(NativeDataError,match='SVG_EXTERNAL_RESOURCE_UNSUPPORTED'):safe_svg(ET.tostring(root))


def test_embedded_svg_survives_conversion_and_inline_slide_serialization(tmp_path):
 import hashlib
 from app.logseq.assets import SnapshotAsset
 from app.media.converters import NativeMediaProcessor
 payload=b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#ff0000"/></svg>'
 data=embedded_svg(payload,attribute='{http://www.w3.org/1999/xlink}href')
 asset=SnapshotAsset('owned','assets/diagram.svg','svg',hashlib.sha256(data).hexdigest(),data,('owner',))
 processor=NativeMediaProcessor(tmp_path/'media')
 converted=processor.convert(asset)
 n=plan([node('slide','slide',children=[node('diagram',parts=[ContentPart('diagram','Diagram',asset_identity='owned')])])]).roots[0].children[0].children[0]
 html=animated_svg(converted.path.read_bytes(),n)
 assert '<image ' in html and ' href="data:image/svg+xml;base64,' in html
 assert 'ns1:href' not in html
 assert processor.convert(asset)==converted
 from app.compiler import compile_document
 (tmp_path/'diagram.svg').write_bytes(converted.path.read_bytes())
 (tmp_path/'main.typ').write_text('#image("diagram.svg", width: 100pt)')
 assert compile_document(tmp_path/'main.typ',root=tmp_path).startswith(b'%PDF-')


@pytest.mark.parametrize('empty', [True, False])
def test_media_cache_handles_missing_metadata(tmp_path, empty):
    import hashlib
    from app.logseq.assets import SnapshotAsset
    from app.media.converters import NativeMediaProcessor

    data = b'<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h10"/></svg>'
    asset = SnapshotAsset('owned', 'assets/diagram.svg', 'svg', hashlib.sha256(data).hexdigest(), data, ('owner',))
    processor = NativeMediaProcessor(tmp_path / 'media')
    converted = processor.convert(asset)
    expected = converted.path.read_bytes()
    metadata = converted.path.parent / 'derivative.json'
    metadata.unlink()

    if empty:
        converted.path.unlink()
        with ThreadPoolExecutor(max_workers=2) as workers:
            first = workers.submit(processor.convert, asset)
            second = workers.submit(processor.convert, asset)
            assert first.result() == second.result() == converted
        assert converted.path.read_bytes() == expected
        assert metadata.is_file()
        assert processor.convert(asset) == converted
    else:
        with pytest.raises(NativeDataError, match='MEDIA_CACHE_INTEGRITY_ERROR'):
            processor.convert(asset)
        assert converted.path.read_bytes() == expected


def test_inline_style_local_gradient_references_are_namespaced_and_external_urls_rejected():
 root=ET.fromstring('<svg><defs><linearGradient id="paint"/></defs><rect style="fill:url(\'#paint\');stroke:url(#paint);opacity:0.5"/></svg>')
 result=safe_svg(ET.tostring(root),prefix='slide-')
 assert result.find('./defs/linearGradient').get('id')=='slide-paint'
 assert result.find('rect').get('style')=='fill:url(#slide-paint);stroke:url(#slide-paint);opacity:0.5'
 for style in ['fill:url(https://example.invalid/a)', 'fill:url(#paint);stroke:url(other.svg#x)', 'fill:expression(alert(1))']:
  rect=ET.Element('svg');ET.SubElement(rect,'rect',style=style)
  with pytest.raises(NativeDataError,match='SVG_ACTIVE_STYLE_UNSUPPORTED'):safe_svg(ET.tostring(rect))
