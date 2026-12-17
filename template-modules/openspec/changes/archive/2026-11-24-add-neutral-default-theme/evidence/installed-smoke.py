from pathlib import Path
import sys,json
sys.path.insert(0,'/home/st6ka8/Code/logseq-publisher-suite/apps/publisher/tests/native')
import app
import app.config
assert Path(app.config.__file__).is_relative_to('/tmp/neutral-runtime'), app.config.__file__
from html_fixture import node,plan
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver
from app.template_architecture.builtin import builtin_directory
from app.template_architecture.materializer import TemplateMaterializer
from app.renderer.resource_bundle import snapshot_bundle
from app.renderer.presentation import PresentationRenderer
from app.renderer.typst_renderer import DocumentRenderer
from app.authoring.resolver import SettingsResolver
from app.compiler import compile_document
out=Path('/tmp/neutral-installed-output')
c=TemplateCompositionResolver(TemplateCatalog.discover_native(builtin_directory())).resolve()
assert c.template.id=='suite-default'
from app.qualifications import load_qualifications
from app.template_architecture.capabilities import CapabilityChecker
snapshot=TemplateMaterializer(cache_dir=out/'cache').capture(c);bundle=snapshot_bundle(snapshot)
for target in ['presentation','document']:
 p=plan([node('smoke','slide','Installed theme',children=[node('content',text='INSTALLED NEUTRAL CONTENT')])],target=target,template_defaults=c.authoring_defaults)
 theme=SettingsResolver(p.publication,target=target,template_defaults=c.authoring_defaults).theme()
 target_c=TemplateCompositionResolver(TemplateCatalog.discover_native(builtin_directory())).resolve(requested_output=target)
 target_snapshot=TemplateMaterializer(cache_dir=out/'cache').capture(target_c)
 assert CapabilityChecker(target_c,target_snapshot,qualifications=load_qualifications(),verify_hashes=True).check('view.general',target,context={'paginationDescendants':False}).support=='full'
 renderer=PresentationRenderer(resource_bundle=bundle) if target=='presentation' else DocumentRenderer(resource_bundle=bundle)
 opts={'template_name':'presentation.html','template_id':'suite-default','interactive':True} if target=='presentation' else {}
 r=renderer.render(p,theme=theme,template_source=bundle[c.template.entrypoints[target]],**opts)
 generated={'index.html':r.html.encode()} if target=='presentation' else {'main.typ':r.source.encode()}
 directory=out/target
 for n,b in {**bundle,**r.resources,**generated}.items():
  f=directory/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
 if target=='document':(directory/'main.pdf').write_bytes(compile_document(directory/'main.typ',font_paths=[directory/'resources/fonts']))
print(json.dumps({'app':app.config.__file__,'catalog':str(builtin_directory()),'template':c.template.id,'outputs':['presentation','document'],'files':len(bundle)}))
