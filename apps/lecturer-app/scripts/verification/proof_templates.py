#!/usr/bin/env python3
"""Render the proof fixture with the real renderers and compiler; assert its visible content."""
from pathlib import Path
from datetime import datetime,timezone
import sys,json,hashlib,subprocess,argparse,re
from dataclasses import replace
sys.path.insert(0,str(Path(__file__).resolve().parent))  # also under PYTHONSAFEPATH=1
from proof_logs import proof_log_dir
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT));sys.path.insert(0,str(ROOT/'tests/native'))
from html_fixture import node,plan,uuid
from app.authoring.models import ContentPart
from app.authoring.styling import ExportClock
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver,PageHeaderSelection
from app.template_architecture.materializer import TemplateMaterializer
from app.renderer.resource_bundle import snapshot_bundle
from app.authoring.resolver import SettingsResolver
from app.renderer.presentation import PresentationRenderer
from app.renderer.typst_renderer import DocumentRenderer
from app.compiler import compile_document
from app.artifacts.publisher import writable_tree_remove
from PIL import Image
sha=lambda b:hashlib.sha256(b).hexdigest()
parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path,default=ROOT/'output/migration-proofs/m605');parser.add_argument('--evidence-dir',type=Path,default=proof_log_dir('M6-05'));parser.add_argument('--template',action='append',help='Render only these exact template IDs without rewriting historical evidence');arguments=parser.parse_args()
out=arguments.output.resolve();out.mkdir(parents=True,exist_ok=True)
image=out/'native.png';Image.new('RGB',(120,50),(35,100,180)).save(image)
views=['plain','band','panel','lane','card','showcase','step','tag','outline']
children=[node('text',text='NATIVE-TEMPLATE-TEXT Bold **meaning** and a native reference destination.'),node('card','group','NATIVE-CARD',{'view':'card','tone':'warning'},[node('nested',text='NESTED-VALUE')]),node('columns','group','INDEPENDENT-CELLS',{'layout_common':'columns','shared_column_tracks':'1fr 2fr'},[node('left',text='LEFT-VALUE'),node('right',text='RIGHT-VALUE')]),node('figure',parts=[ContentPart('image','NATIVE-FIGURE',asset_identity='native-image')]),node('code',parts=[ContentPart('code','NATIVE_CODE = "complete bytes"',language='python',block=True)])]
for view in views:
 rows=[node('row.'+view+'.'+str(r),'group','LABEL-'+str(r),children=[node(f'cell.{view}.{r}.{c}',text=f'VALUE-{r}-{c}') for c in range(2)]) for r in range(2)]
 children.append(node('table.'+view,'table','TABLE-'+view,{'view':'table-'+view,'table_orientation':'rows'},rows))
children.append(node('last',text='NATIVE-TEMPLATE-END',fields={'page_break':True}))
document=plan(children,target='document')
presentation=plan([node('slide','slide','REFERENCE-NATIVE-SLIDE',{'slide_layout':'columns','column_tracks':'1fr 2fr'},[children[1],children[2]]),*[node('slide.'+view,'slide','TABLE-'+view,{'expand_height':True},[children[5+i]]) for i,view in enumerate(views)],node('media-slide','slide','MEDIA-AND-CODE',children=[children[3],children[4]])])
catalog = TemplateCatalog.discover_native(ROOT.parent.parent/'template-modules')
resolver = TemplateCompositionResolver(catalog)
report={'inputFingerprint':__import__('app.contracts',fromlist=['load_contracts']).load_contracts()['manifest']['inputFingerprint'],'status':'passed','provenance':'Canonical template fixtures; real native graph binding is tested separately.','templates':{}}
mat=TemplateMaterializer(cache_dir=out/'cache')
for name in (arguments.template or ['suite-default']):
 for target in ['document','presentation']:
  if target not in catalog.require_exact(name,__import__('app.template_architecture.models',fromlist=['ArtifactType']).ArtifactType.TEMPLATE).outputs:
   report['templates'][name+':'+target]={'support':'unsupported','diagnostic':'TEMPLATE_TARGET_UNSUPPORTED'};continue
  composition=resolver.resolve(PageHeaderSelection(template=name),requested_output=target);snapshot=mat.capture(composition)
  bundle=snapshot_bundle(snapshot)
  entry=composition.template.entrypoints[target]
  template=next(r.data for r in snapshot.resources if r.relative_path.as_posix()==entry)
  directory=out/(name+'-'+target)
  if directory.exists():writable_tree_remove(directory)
  if target=='document':
   result=DocumentRenderer(media={'native-image':{'path':'native.png'}},resource_bundle=bundle).render(document,theme=SettingsResolver(document.publication,target='document',template_defaults=composition.authoring_defaults).theme(),clock=ExportClock(datetime(2026,11,5,tzinfo=timezone.utc),'UTC'),template_source=template)
   generated={**result.resources,'native-main.typ':result.source.encode(),'native.png':image.read_bytes()}
  else:
   result=PresentationRenderer(media={'native-image':{'url':'native.png'}},resource_bundle=bundle).render(presentation,theme=SettingsResolver(presentation.publication,target='presentation',template_defaults=composition.authoring_defaults).theme(),clock=ExportClock(datetime(2026,11,5,tzinfo=timezone.utc),'UTC'),template_source=template,template_name=entry,template_id=name)
   generated={**result.resources,'index.html':result.html.encode(),'native.png':image.read_bytes()}
  materialized=mat.materialize(composition,directory,snapshot=snapshot.with_generated(generated))
  record={'status':'passed','templateSha256':sha(template),'compositionFingerprint':materialized.composition_fingerprint,'diagnostics':list(result.diagnostics)}
  if target=='document':
   pdf=compile_document(directory/'native-main.typ',font_paths=[directory/'resources/fonts'],timestamp=datetime(2026,11,5,tzinfo=timezone.utc));(directory/'native-main.pdf').write_bytes(pdf)
   visible=' '.join(subprocess.check_output(['/usr/bin/pdftotext','-layout',str(directory/'native-main.pdf'),'-'],text=True).split())
   for token in ['NATIVE-TEMPLATE-TEXT','NATIVE-CARD','NESTED-VALUE','LEFT-VALUE','RIGHT-VALUE','NATIVE_CODE','NATIVE-TEMPLATE-END',*[f'TABLE-{v}' for v in views]]:assert token in visible,(name,token)
   record.update(pdfSha256=sha(pdf),pages=int(re.search(r'Pages:\s+(\d+)',subprocess.check_output(['/usr/bin/pdfinfo',str(directory/'native-main.pdf')],text=True)).group(1)))
  report['templates'][name+':'+target]=record
destination=arguments.evidence_dir.resolve();destination.mkdir(parents=True,exist_ok=True);(destination/'templates.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report['templates'],indent=2))
