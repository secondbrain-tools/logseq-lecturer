import base64
import hashlib
from pathlib import Path
from types import SimpleNamespace
import pytest
from app.logseq.assets import SnapshotAsset
from app.logseq.native import NativeDataError
from app.media.converters import NativeMediaProcessor
from app.media.svg_pdf import has_html_labels,render_svg_pdf

SVG=b'''<svg xmlns="http://www.w3.org/2000/svg" width="200px" height="80px" viewBox="0 0 200 80"><rect width="200" height="80" fill="#d5e8d4"/><switch><foreignObject width="200" height="80" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml">System Requirements<br/>Complete label</div></foreignObject><text>System Requirem...</text></switch></svg>'''

def asset(data=SVG):
    return SnapshotAsset('diagram','assets/diagram.svg','svg',hashlib.sha256(data).hexdigest(),data,('owner',))

def test_document_conversion_uses_separate_immutable_pdf_without_changing_browser_svg(tmp_path,monkeypatch):
    import app.media.svg_pdf as module
    import app.media.converters as converters
    browser=tmp_path/'browser';browser.write_bytes(b'qualified browser')
    monkeypatch.setattr(module,'chromium_tool',lambda *a,**k:(browser,'Chrome test'))
    calls=[]
    def run(args,**options):
        calls.append(args)
        html=Path(args[-1].removeprefix('file://')).read_text()
        assert '@page{size:200.0px 80.0px;margin:0}' in html
        payload=html.split('base64,')[1].split('"')[0]
        assert b'Complete label' in base64.b64decode(payload)
        Path(next(a.split('=',1)[1] for a in args if a.startswith('--print-to-pdf='))).write_bytes(b'%PDF-1.7\nproof')
    monkeypatch.setattr(converters,'run_converter',run)
    processor=NativeMediaProcessor(tmp_path/'cache')
    svg=processor.convert(asset());pdf=processor.convert(asset(),document_svg=True)
    assert svg.path.suffix=='.svg' and pdf.path.suffix=='.pdf' and svg.key!=pdf.key
    assert b'foreignObject' in svg.path.read_bytes() and pdf.path.read_bytes().startswith(b'%PDF-')
    assert processor.convert(asset(),document_svg=True)==pdf and len(calls)==1
    assert not pdf.path.stat().st_mode & 0o222
    assert {p.name for p in pdf.path.parent.iterdir()}=={'diagram.pdf','derivative.json'}
    assert 'svgPdf' in processor.tool_descriptors([asset()],document_svg=True)
    assert processor.tool_descriptors([asset()])=={}


def test_plain_vector_svg_needs_no_browser(tmp_path,monkeypatch):
    import app.media.svg_pdf as module
    monkeypatch.setattr(module,'chromium_tool',lambda *a,**k:pytest.fail('plain SVG requires no Chromium'))
    assert NativeMediaProcessor(tmp_path).convert(asset(b'<svg><path d="M0 0h10"/></svg>'),document_svg=True).path.suffix=='.svg'


def test_nested_html_labels_and_active_content_are_checked_before_rendering():
    nested=b'<svg><image href="data:image/svg+xml;base64,'+base64.b64encode(SVG)+b'"/></svg>'
    assert has_html_labels(nested)
    with pytest.raises(NativeDataError,match='SVG_ACTIVE_CONTENT_UNSUPPORTED'):
        has_html_labels(SVG.replace(b'<div ',b'<div onload="bad()" '))


@pytest.mark.parametrize('dimensions',['width="0" height="10"','width="20000" height="10"','viewBox="0 0 nan 10"','width="100%" height="100%"'])
def test_bad_print_dimensions_fail_before_browser_start(tmp_path,dimensions):
    with pytest.raises(NativeDataError,match='SVG_PDF_DIMENSIONS_INVALID'):
        render_svg_pdf(('<svg '+dimensions+'/>').encode(),tmp_path/'out.pdf','browser',lambda *a,**k:pytest.fail('invalid dimensions'))


def test_native_document_media_selects_pdf_and_preserves_svg_for_presentation(tmp_path,monkeypatch):
    import app.native_processor as module
    from app.authoring.models import Target
    svg=tmp_path/'image.svg';svg.write_bytes(SVG)
    pdf=tmp_path/'diagram.pdf';pdf.write_bytes(b'%PDF-proof')
    calls=[]
    class Processor:
        def __init__(self,*a,**k):pass
        def convert(self,a,**options):
            calls.append(options)
            path=pdf if options.get('document_svg') else svg
            return SimpleNamespace(path=path,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    monkeypatch.setattr(module,'NativeMediaProcessor',Processor)
    processor=object.__new__(module.NativeProcessor)
    processor.root=tmp_path;processor.config={};processor.tool_cache=None
    for target in (Target.DOCUMENT,Target.PRESENTATION):
        prepared=SimpleNamespace(snapshot=SimpleNamespace(assets=[asset()]),plan=SimpleNamespace(target=target,roots=[]),aliases={})
        media,files=processor._media(prepared)
        assert media['diagram']['svgBytes']==SVG
        if target==Target.DOCUMENT:
            assert files[media['diagram']['documentPath']]==b'%PDF-proof'
        else:assert 'documentPath' not in media['diagram']
    assert sum(bool(c.get('document_svg')) for c in calls)==1


def test_drawio_document_export_writes_svg_before_the_pdf_rendering(tmp_path,monkeypatch):
    # Draw.io chooses the export format from the output file name, so it must
    # never receive the PDF target name of a document derivative.
    import app.media.svg_pdf as module
    import app.media.converters as converters
    drawio=tmp_path/'drawio/drawio';(drawio.parent/'resources').mkdir(parents=True);drawio.write_bytes(b'tool');(drawio.parent/'resources/app.asar').write_bytes(b'bundle')
    browser=tmp_path/'browser';browser.write_bytes(b'qualified browser')
    monkeypatch.setattr(module,'chromium_tool',lambda *a,**k:(browser,'Chrome test'))
    def run(args,**options):
        if args[0]==str(drawio):
            target=Path(args[args.index('--output')+1])
            target.write_bytes(b'%PDF-1.7\nwrong' if target.suffix=='.pdf' else SVG)
        else:
            Path(next(a.split('=',1)[1] for a in args if a.startswith('--print-to-pdf='))).write_bytes(b'%PDF-1.7\nproof')
    monkeypatch.setattr(converters,'run_converter',run)
    data=b'<mxfile><diagram name="Page"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel></diagram></mxfile>'
    drawing=SnapshotAsset('diagram','assets/diagram.drawio','drawio',hashlib.sha256(data).hexdigest(),data,('owner',))
    pdf=NativeMediaProcessor(tmp_path/'cache',drawio=drawio,drawio_version='32.6.1').convert(drawing,all_layers=True,document_svg=True)
    assert pdf.path.name=='diagram.pdf' and pdf.path.read_bytes()==b'%PDF-1.7\nproof'
