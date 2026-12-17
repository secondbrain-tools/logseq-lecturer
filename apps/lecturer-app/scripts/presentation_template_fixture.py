"""Browser fixture for the shared presentation template."""
from pathlib import Path
import sys,json
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT));sys.path.insert(0,str(ROOT/'tests/native'))
from html_fixture import node,plan
from app.renderer.presentation import PresentationRenderer
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver,PageHeaderSelection
from app.template_architecture.materializer import TemplateMaterializer
from app.renderer.resource_bundle import snapshot_bundle
from app.authoring.models import ContentPart
from app.authoring.styling import ExportClock
from datetime import datetime,timezone

out=ROOT/'output/playwright/PT';out.mkdir(parents=True,exist_ok=True)
p=plan([node('title','slide','User Harness Engineering',{'slide_type':'title'},[node('intro',text='LLM-assisted software development')]),
 node('chapter','chapter','Harness Engineering',children=[
 node('layout','slide','Shared content, individual design',{'slide_layout':'columns','column_tracks':'1fr 2fr'},[
 node('left',text='LEFT COLUMN',fields={'view':'card'},children=[node('nested','group',fields={'block_layout':'columns'},children=[node('a',text='NESTED A'),node('b',text='NESTED B')])]),node('right',text='RIGHT COLUMN')]),
 node('sequence-slide','slide','Sequence with template chrome',children=[node('steps','group',fields={'sequence_mode':'slides'},children=[node('step-zero',text='SEQUENCE ZERO'),node('step-one',text='SEQUENCE ONE')])]),
 node('table-slide','slide','Table and code',children=[node('table','table',parts=[ContentPart('markdown','| A | B |\n|---|---|\n| One | Two |',block=True)]),node('code',parts=[ContentPart('code','print("PT-CODE")',language='python',block=True)])]),
 node('bare-slide','slide','Bare slide',{'bare':True},[node('bare-body',text='BARE CONTENT')])])],root_fields={'author':'PT Author','date_mode':'none'})
catalog=TemplateCatalog.discover_native(ROOT.parent.parent/'template-modules');resolver=TemplateCompositionResolver(catalog);mat=TemplateMaterializer(cache_dir=out/'cache')
for name in ('suite-default',):
 c=resolver.resolve(PageHeaderSelection(template=name),requested_output='presentation');snap=mat.capture(c);bundle=snapshot_bundle(snap);entry=c.template.entrypoints['presentation']
 resolved=plan(p.publication.root.children,root_fields={k:v.value for k,v in p.publication.root.fields.items()},template_defaults=c.authoring_defaults)
 result=PresentationRenderer(resource_bundle=bundle).render(resolved,template_source=bundle[entry],template_name=entry,template_id=name,interactive=True,clock=ExportClock(datetime(2026,11,9,tzinfo=timezone.utc),'UTC'))
 # Mutable proof output, never a committed generation.
 directory=out/name;directory.mkdir(exist_ok=True)
 for path,data in snapshot_bundle(snap.with_generated({**result.resources,'index.html':result.html.encode()})).items():
  target=directory/path;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
print(json.dumps({'directory':str(out)}))
