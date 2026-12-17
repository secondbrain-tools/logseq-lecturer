"""Run from outside the checkout with the installed package on PYTHONPATH."""
import json,sys
from pathlib import Path
from types import SimpleNamespace
from uuid import uuid5,NAMESPACE_URL
from tempfile import TemporaryDirectory
checkout=Path(__file__).resolve().parents[1]
sys.path=[p for p in sys.path if p and Path(p).resolve()!=checkout]
import app
assert all(str(p)!=str(checkout/'app') and '__editable__' not in str(p) for p in app.__path__), list(app.__path__)
from app.authoring.models import ContentNode,ContentPart,AuthoringPublication
from app.authoring.structure import PublicationStructure
from app.authoring.resolver import SettingsResolver
from app.authoring.planner import TargetPlanner
from app.logseq.native import PublicationIdentity
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver,PageHeaderSelection,TemplateMaterializer
from app.template_architecture.builtin import builtin_directory
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle

uuid=lambda x:str(uuid5(NAMESPACE_URL,'pt.install.'+x))
body=ContentNode(uuid('body'),'block','INSTALLED CONTENT',{},(ContentPart('markdown','INSTALLED CONTENT'),),())
slide=ContentNode(uuid('slide'),'slide','Installed template',{},(ContentPart('markdown','Installed template'),),(body,))
root=ContentNode(uuid('root'),'publication','Installed package',{},(),(slide,))
publication=AuthoringPublication(PublicationIdentity(uuid('graph'),root.source_uuid),root,'snapshot','fp')
rows={i:{'id':i,'uuid':n.source_uuid,'title':n.title} for i,n in enumerate((root,slide,body),1)}
snapshot=SimpleNamespace(entities=rows,schema=SimpleNamespace(types={},properties={}),sources={},assets=())
resolver=SettingsResolver(publication,target='presentation')
plan=TargetPlanner(snapshot,parse_content=False,settings_for=resolver).plan(PublicationStructure(publication,(),()),'presentation')
catalog=TemplateCatalog.discover_native(builtin_directory());results={}
with TemporaryDirectory() as tmp:
 for name in ('suite-default',):
  c=TemplateCompositionResolver(catalog).resolve(PageHeaderSelection(template=name),requested_output='presentation')
  captured=TemplateMaterializer(cache_dir=Path(tmp)/'cache').capture(c);bundle=snapshot_bundle(captured);entry=c.template.entrypoints['presentation']
  result=PresentationRenderer(resource_bundle=bundle).render(plan,template_source=bundle[entry],template_name=entry,template_id=name,interactive=True)
  assert 'INSTALLED CONTENT' in result.html and 'resources/presentation-base.html' in bundle
  results[name]={'entrypoint':entry,'resources':len(bundle)}
print(json.dumps({'status':'passed','app':str(Path(sys.modules['app.renderer.presentation'].__file__).resolve()),'templates':results}))
