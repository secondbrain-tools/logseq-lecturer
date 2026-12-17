#!/usr/bin/env python3
"""M0-05 isolated compiler/layout/canonical-CSL proof; not production rendering."""
from __future__ import annotations
from dataclasses import dataclass,field
from datetime import datetime,timezone
from html.parser import HTMLParser
import hashlib
import importlib.metadata
import json
from pathlib import Path
import re
import subprocess
import sys
import typst
import yaml
from pypdf import PdfReader
from proof_logs import proof_log_dir

ROOT=Path(__file__).resolve().parents[2]
WORK=ROOT/'output/migration-proofs/m005'
TIMESTAMP=datetime.fromtimestamp(0,timezone.utc)


def sha(data):return hashlib.sha256(data).hexdigest()
def quote(value):return json.dumps(value,ensure_ascii=False)

@dataclass
class Element:
    tag:str
    attrs:dict=field(default_factory=dict)
    children:list=field(default_factory=list)
    def text(self):return ''.join(c.text() if isinstance(c,Element) else c for c in self.children)
    def find(self,tag=None,role=None):
        result=[]
        if (tag is None or self.tag==tag) and (role is None or self.attrs.get('role')==role):result.append(self)
        for c in self.children:
            if isinstance(c,Element):result.extend(c.find(tag,role))
        return result

class Document(HTMLParser):
    def __init__(self):super().__init__();self.root=Element('root');self.stack=[self.root]
    def handle_starttag(self,tag,attrs):
        node=Element(tag,dict(attrs));self.stack[-1].children.append(node)
        if tag not in ('meta','link','br','hr','img','input'):self.stack.append(node)
    def handle_endtag(self,tag):
        if self.stack[-1].tag==tag:self.stack.pop()
    def handle_data(self,data):self.stack[-1].children.append(data)


def rich(node):
    if isinstance(node,str):return {'text':node}
    children=[rich(c) for c in node.children]
    if node.tag in ('em','i'):return {'emphasis':children}
    if node.tag in ('strong','b'):return {'strong':children}
    if node.tag=='a':
        href=node.attrs.get('href','')
        if href.startswith(('https://','http://','mailto:')):return {'link':href,'children':children}
    if node.tag not in ('a','li','span','em','i','strong','b','div','p','sup','sub'):raise ValueError('Unqualified CSL HTML element: '+node.tag)
    if node.tag in ('sup','sub'):return {node.tag:children}
    return {'children':children}


def text_of(node):
    if 'text' in node:return node['text']
    return ''.join(text_of(c) for c in node.get('children',node.get('emphasis',node.get('strong',node.get('sup',node.get('sub',[]))))))


def typst_rich(node):
    if 'text' in node:return '#text('+quote(node['text'])+')'
    children=node.get('children',node.get('emphasis',node.get('strong',node.get('sup',node.get('sub',[])))))
    body=''.join(typst_rich(c) for c in children)
    if 'emphasis' in node:return '#emph['+body+']'
    if 'strong' in node:return '#strong['+body+']'
    if 'sup' in node:return '#super['+body+']'
    if 'sub' in node:return '#sub['+body+']'
    if 'link' in node:return '#link('+quote(node['link'])+')['+body+']'
    return body


def bibliography_record(record):
    assert record['type']=='book','This minimal proof uses the qualified native book mapping; other item types remain M9 integration.'
    def name(c):return {'name':c.get('organization',c.get('family')) ,**({'given-name':c['given']} if c.get('given') else {})}
    value={'type':'Book','title':record['title'],'author':[name(c) for c in record['authors']], 'publisher':record['publisher']}
    if record.get('editors'):value['editor']=[name(c) for c in record['editors']]
    if record.get('issued'):
        date=record['issued'];value['date']='-'.join(str(date[k]).zfill(4 if k=='year' else 2) for k in ('year','month','day') if k in date)
    return value


def canonical_format(records,citations,style,work):
    work.mkdir(parents=True,exist_ok=True)
    sources={r['citationKey']:bibliography_record(r) for r in records}
    assert set(citations)==set(sources),'Use precisely the cited publication union, not unused sources.'
    (work/'works.yml').write_text(yaml.safe_dump(sources,allow_unicode=True,sort_keys=False))
    source='= Canonical citation pass\n'+ '\n\n'.join('#cite(label('+quote(key)+'))' for key in citations)+'\n#bibliography("works.yml",style:'+quote(style)+',title:none)\n'
    (work/'canonical.typ').write_text(source)
    content=typst.compile(str(work/'canonical.typ'),format='html',timestamp=TIMESTAMP)
    (work/'canonical.html').write_bytes(content)
    parser=Document();parser.feed(content.decode());doc=parser.root
    anchors=doc.find('a','doc-biblioref');assert len(anchors)==len(citations)
    markers={};locations={}
    for key,anchor in zip(citations,anchors):
        marker=rich(anchor);target=anchor.attrs['href'][1:]
        if key in markers:assert markers[key]==marker and locations[key]==target
        markers[key],locations[key]=marker,target
    sections=doc.find(role='doc-bibliography');assert len(sections)==1
    entries={}
    for li in sections[0].find('li'):
        key=next(k for k,v in locations.items() if v==li.attrs.get('id'))
        body=Element('li',children=[c for c in li.children if not isinstance(c,Element) or c.attrs.get('class')!='prefix'])
        entries[key]=rich(body)
    assert set(entries)==set(sources)
    result={'style':style,'engine':'Typst 0.15.0 single authoritative HTML CSL pass','citationOrder':citations,'markers':markers,'entries':entries}
    (work/'canonical.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    return result


def compile_pdf(path):
    typst.compile(str(path),output=str(path.with_suffix('.pdf')),timestamp=TIMESTAMP,font_paths=[str(ROOT/'app/fonts')])
    return path.with_suffix('.pdf')

def tagged_reading_order(reader):
    from collections import defaultdict
    maps={}
    for page in reader.pages:
        stack=[];values=defaultdict(str)
        def before(op,args,cm,tm):
            if op==b'BDC':stack.append(args[1].get('/MCID'))
            elif op==b'BMC':stack.append(None)
        def after(op,args,cm,tm):
            if op==b'EMC' and stack:stack.pop()
        def text(value,cm,tm,font,size):
            if value and stack:values[stack[-1]]+=value
        page.extract_text(visitor_operand_before=before,visitor_operand_after=after,visitor_text=text)
        maps[page.indirect_reference.idnum]=values
    root=reader.trailer['/Root'].get('/StructTreeRoot');assert root,'Tagged PDF structure missing'
    result=[]
    def walk(node,page=None):
        if isinstance(node,list):
            for child in node:walk(child,page)
        elif isinstance(node,int):result.append(maps.get(page,{}).get(node,''))
        else:
            value=node.get_object();pg=value.get('/Pg');page=pg.idnum if pg else page
            if '/MCID' in value:result.append(maps.get(page,{}).get(value['/MCID'],''))
            elif '/K' in value:walk(value['/K'],page)
    walk(root);return ''.join(result)


def make_layout(path,*,fallback=False):
    header='#set page(width: 180mm,height: 220mm,margin: 15mm)\n#set text(font:"DejaVu Sans",size:9pt)\n#set par(leading: .55em)\n#assert(sys.version >= version(0,15,0))\n'
    left='= Left independent cell\n'+''.join(f'LEFT-{n:03d} retains its own complete outline paragraph.\n\n' for n in range(1,66))
    left+='#block(breakable:true,fill:rgb("f3f5f8"),inset:5pt)[Nested Card #strong[inside the left cell].\n\n$ a^2 + b^2 = c^2 $]\n'
    left+='#figure(image("image.png",width:12mm),caption:[LEFT-FIGURE native asset caption.])\n'
    right='= Right independent cell\n'+''.join(f'RIGHT-{n:03d} contains a different ordered paragraph and remains in the right cell.\n\n' for n in range(1,91))
    right+='#raw('+quote('\n'.join(f'CODE-{n:03d}: value = {n}' for n in range(1,13)))+',block:true,lang:"python")\nRIGHT-END\n'
    body=('#heading[Qualified linear fallback]\n#text("DOCUMENT_LAYOUT_LINEARIZED")\n'+left+'\n#pagebreak()\n'+right) if fallback else '#heading[Independent cells - 1:2]\n#grid(columns:(1fr,2fr),gutter:5mm,rows:auto,\n grid.cell(breakable:true)[#layout(size => metadata((cell:"left",width:size.width.pt())) + ['+left+'])],\n grid.cell(breakable:true)[#layout(size => metadata((cell:"right",width:size.width.pt())) + ['+right+'])])\n'
    path.write_text(header+body);return compile_pdf(path)


def check_layout(pdf):
    reader=PdfReader(pdf);texts=[p.extract_text(extraction_mode='plain') for p in reader.pages];text='\n'.join(texts)
    for prefix,count in [('LEFT',65),('RIGHT',90),('CODE',12)]:
        positions=[text.find(f'{prefix}-{n:03d}') for n in range(1,count+1)]
        assert all(p>=0 for p in positions),(prefix,'missing content')
        assert positions==sorted(positions),(prefix,'cell order changed')
    assert 'LEFT-FIGURE' in text and 'RIGHT-END' in text and 'Nested Card' in text
    # PDF page geometry check via Poppler's actual glyph boxes, not source size.
    xml=pdf.with_suffix('.bbox.html');subprocess.run(['pdftotext','-bbox',str(pdf),str(xml)],check=True,timeout=20)
    import xml.etree.ElementTree as ET
    tree=ET.parse(xml);pages=tree.findall('.//{*}page');locations={}
    for page_index,page in enumerate(pages):
        width,height=float(page.attrib['width']),float(page.attrib['height'])
        for word in page.findall('.//{*}word'):
            box={k:float(word.attrib[k]) for k in ('xMin','yMin','xMax','yMax')}
            assert -1<=box['xMin']<=box['xMax']<=width+1 and -1<=box['yMin']<=box['yMax']<=height+1,('clipped glyph',word.text)
            if re.fullmatch(r'(LEFT|RIGHT)-\d{3}',word.text or ''):locations[word.text]={'page':page_index+1,**box}
    logical=tagged_reading_order(reader)
    expected=[f'LEFT-{n:03d}' for n in range(1,66)]+[f'RIGHT-{n:03d}' for n in range(1,91)]+[f'CODE-{n:03d}' for n in range(1,13)]
    positions=[logical.find(token) for token in expected]
    assert all(p>=0 for p in positions) and positions==sorted(positions),'Tagged PDF reading order does not follow source cell order'
    pdf.with_suffix('.reading-order.txt').write_text(logical)
    return {'path':str(pdf.relative_to(ROOT)),'sha256':sha(pdf.read_bytes()),'pages':len(reader.pages),'glyphBoundsInsidePages':True,'tokens':locations,'allContentAndPerCellOrderRetained':True,'taggedPdfLogicalCellOrderVerified':True,'taggedTextSha256':sha(logical.encode()),'textSha256':sha(text.encode())}


def make_sources_pdf(path,canonical,records,*,move_lists=False):
    first,second=canonical['citationOrder'][:2]
    marker=lambda key:typst_rich(canonical['markers'][key])
    entry=lambda key:marker(key)+' '+typst_rich(canonical['entries'][key])+'\n\n'
    first_list='== Chapter One sources\n'+entry(first)+entry(second)
    second_list='== Chapter Two sources\n'+entry(first)
    body='#set page(width:180mm,height:220mm,margin:15mm)\n#set text(font:"DejaVu Sans",size:10pt)\n'
    body+='= Canonical source lists - '+canonical['style']+'\n'
    if move_lists:body+=first_list+second_list
    body+='== Chapter One\nFirst source '+marker(first)+'. Second source '+marker(second)+'.\n\n'
    if not move_lists:body+=first_list
    body+='== Chapter Two\nRepeated source '+marker(first)+'.\n\n'
    if not move_lists:body+=second_list
    body+='== Publication union\n'+entry(first)+entry(second)
    path.write_text(body);return compile_pdf(path)


def main():
    if len(sys.argv)!=2:raise SystemExit('Usage: proof_typst.py <native-source-capture.json>')
    capture_path=Path(sys.argv[1]).resolve();capture=json.loads(capture_path.read_text());records=capture['normalized']
    WORK.mkdir(parents=True,exist_ok=True)
    (WORK/'compiler.typ').write_text('#assert(sys.version == version(0, 15, 0))\nCompiler proof')
    native_manifest=json.loads((ROOT/'tests/fixtures/logseq2/manifest.json').read_text());image=ROOT/native_manifest['capture']/'sample.png'
    (WORK/'image.png').write_bytes(image.read_bytes())
    result={'task':'M0-05','status':'IN_PROGRESS','inputFingerprint':capture['inputFingerprint'],'nativeSourceCapture':str(capture_path.relative_to(ROOT)),
            'nativeSourceSha256':sha(capture_path.read_bytes()),'binding':importlib.metadata.version('typst'),'compiler':typst.eval(str(ROOT/'output/migration-proofs/m005/compiler.typ'),'repr(sys.version)'),
            'layout':{},'sources':{},'commands':['.cache/migration-proof-venv/bin/python scripts/verification/proof_typst.py <capture>']}
    for name,fallback in [('independent-grid',False),('linear-fallback',True)]:
        pdf=make_layout(WORK/(name+'.typ'),fallback=fallback);result['layout'][name]=check_layout(pdf)
    grid=result['layout']['independent-grid'];assert grid['pages']>=3
    widths=json.loads(typst.eval(str(WORK/'independent-grid.typ'),'query(metadata).map(it => it.value)'))
    actual={v['cell']:v['width'] for v in widths};assert abs(actual['right']/actual['left']-2)<1e-6,actual
    grid['measuredCellWidthsPt']=actual
    assert grid['tokens']['LEFT-001']['xMin']<grid['tokens']['RIGHT-001']['xMin']
    assert grid['tokens']['LEFT-065']['page']>grid['tokens']['LEFT-001']['page']
    assert grid['tokens']['RIGHT-090']['page']>grid['tokens']['RIGHT-001']['page']
    citations=[records[1]['citationKey'],records[0]['citationKey'],records[1]['citationKey']]
    for style in ('ieee','apa'):
        canonical=canonical_format(records,citations,style,WORK/style)
        labels=[text_of(canonical['markers'][key]) for key in citations]
        if style=='ieee':assert labels==['[1]','[2]','[1]'],labels
        else:assert labels[0]==labels[2] and labels[0]!=labels[1] and re.search(r'2024[a-z]',labels[0]) and re.search(r'2024[a-z]',labels[1]),labels
        samples=[]
        for moved in (False,True):
            pdf=make_sources_pdf(WORK/(style+('-moved' if moved else '')+'.typ'),canonical,records,move_lists=moved)
            text=' '.join(('\n'.join(p.extract_text() for p in PdfReader(pdf).pages)).split())
            for record in records:assert record['title'] in text
            assert text.count(labels[0])>=5 and text.count(labels[1])>=3,(style,labels,text)
            samples.append({'path':str(pdf.relative_to(ROOT)),'sha256':sha(pdf.read_bytes()),'markers':labels})
        result['sources'][style]={'markers':labels,'canonicalSha256':sha((WORK/style/'canonical.json').read_bytes()),'samples':samples,'movingListsDoesNotRenumber':True}
    result['layoutLimits']={'qualified':'two independent 1:2 auto-sized breakable cells; natural unbounded document height; per-cell order and all glyph/page bounds checked',
       'fallback':'explicit nonbreakable content or unsupported nested constraints must linearize the container in outline order with DOCUMENT_LAYOUT_LINEARIZED; do not shrink/clip',
       'readingOrder':'native outline registration precedes layout; PDF StructTreeRoot/MCID traversal verifies all left-cell tokens precede all right-cell tokens across pages'}
    result['bibliographyStrategy']='One Typst HTML CSL pass for the target publication registry; canonical rich entry/marker results reused in body, supplementary lists and publication union. No further bibliography/cite calls in final target render.'
    result['status']='PROOF_GENERATED_PENDING_VISUAL_AND_REGRESSIONS'
    result['proofHarnessSha256']=sha(Path(__file__).read_bytes())
    out=proof_log_dir('M0-05');out.mkdir(parents=True,exist_ok=True);(out/'result.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({'status':result['status'],'pages':grid['pages'],'sources':{k:v['markers'] for k,v in result['sources'].items()}},indent=2))

if __name__=='__main__':main()
