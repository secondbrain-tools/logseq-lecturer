#!/usr/bin/env python3
"""PDF structure/geometry inspection using the pinned development-only pypdf."""
import sys,json,re,subprocess
from pathlib import Path
from pypdf import PdfReader
from proof_typst import tagged_reading_order
from xml.etree import ElementTree as ET
path=Path(sys.argv[1]);reader=PdfReader(path);logical=tagged_reading_order(reader)
visible='\n'.join(p.extract_text() for p in reader.pages)
for prefix,count in [('LEFT',65),('RIGHT',90)]:
 positions=[logical.find(f'{prefix}-{i:03d}') for i in range(1,count+1)]
 assert all(i>=0 for i in positions) and positions==sorted(positions),(prefix,'missing/reordered text')
assert logical.index('LEFT-065')<logical.index('RIGHT-001'),'cell reading order interleaved'
assert 'LEFT-CAPTION' in visible and 'NATIVE-CODE' in visible
xml=subprocess.check_output(['pdftotext','-bbox',str(path),'-'],text=True)
locations={}
for page_index,page in enumerate(ET.fromstring(xml).findall('.//{*}page')):
 width,height=float(page.attrib['width']),float(page.attrib['height'])
 for word in page.findall('.//{*}word'):
  box={k:float(word.attrib[k]) for k in ['xMin','xMax','yMin','yMax']}
  assert -1<=box['xMin']<=box['xMax']<=width+1 and -1<=box['yMin']<=box['yMax']<=height+1,('glyph outside page',word.text)
  if re.fullmatch(r'(LEFT|RIGHT)-\d{3}',word.text or ''):locations[word.text]={'page':page_index+1,**box}
cells=json.loads((path.parent/'cells.json').read_text())
for prefix,key in [('LEFT','left'),('RIGHT','right')]:
 for token,location in locations.items():
  if not token.startswith(prefix):continue
  assert cells[key]['x']-1<=location['xMin']<=location['xMax']<=cells[key]['x']+cells[key]['width']+1,('marker escaped its own independent cell',token,location,cells[key])
assert len(locations)==155
annotations=[a.get_object() for page in reader.pages for a in page.get('/Annots',[])]
assert any(a.get('/Subtype')=='/Link' for a in annotations)
print(json.dumps({'status':'passed','pages':len(reader.pages),'logicalReadingOrderSha256':__import__('hashlib').sha256(logical.encode()).hexdigest(),'all155CellParagraphsPreserved':True,'all155MarkersInsideTheirOwnCellBounds':True,'logicalCellOrderPreserved':True,'captionAndCodePreserved':True,'linkAnnotations':len(annotations),'allGlyphsInsidePage':True,'locations':locations},indent=2))
