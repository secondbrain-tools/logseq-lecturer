import json
from pathlib import Path
import hashlib,json
import pytest
from html_fixture import node,plan
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver,PageHeaderSelection
from app.template_architecture.models import ArtifactManifest,ArtifactType,TemplateDefaults
from app.template_architecture.materializer import TemplateMaterializer
from app.renderer.resource_bundle import snapshot_bundle
from app.renderer.presentation import PresentationRenderer
from app.logseq.native import NativeDataError
from app.artifacts.publisher import writable_tree_remove
from test_generation_publisher import publisher,begin,FP
from app.renderer.composition_static import staged_composition

def capture(tmp_path,target='presentation'):
 source=tmp_path/'template';source.mkdir();(source/'native.html').write_text('<html><head><title>{{ title }}</title></head><body>CAPTURED SHELL {{ body }}</body></html>')
 manifest=ArtifactManifest('fixture',ArtifactType.TEMPLATE,source=source,entrypoints={'presentation':'native.html'})
 resolver=TemplateCompositionResolver(TemplateCatalog.from_manifests([manifest],root=tmp_path),TemplateDefaults(template='fixture',plugins=(),runtimes=(),apps=()))
 composition=resolver.resolve(requested_output=target)
 materializer=TemplateMaterializer(cache_dir=tmp_path/'cache')
 snapshot=materializer.capture(composition)
 return composition,snapshot,source

def test_renderer_consumes_only_captured_css_javascript_and_fonts(tmp_path,monkeypatch):
 composition,snapshot,source=capture(tmp_path);bundle=snapshot_bundle(snapshot)
 p=plan([node('slide','slide',children=[node('body',text='Native captured content')])])
 (source/'native.html').write_text('MUTATED CHECKOUT')
 import importlib.resources
 def forbidden(*args,**kwargs):raise AssertionError('Renderer attempted a post-acceptance package resource read')
 monkeypatch.setattr(importlib.resources,'files',forbidden)
 result=PresentationRenderer(resource_bundle=bundle).render(p,interactive=True,template_source=bundle['native.html'])
 assert 'CAPTURED SHELL' in result.html and 'MUTATED CHECKOUT' not in result.html
 assert 'resources/runtime/native-runtime.js' in result.html
 assert all(data==bundle[path] for path,data in result.resources.items() if path!='resources/theme.json')
 assert json.loads(result.resources['resources/theme.json'])=={'values':{},'extensions':{},'tokens':{}}
 assert any(r.artifact_id=='lecturer-native-fonts' for r in snapshot.resources)
 broken=dict(bundle);broken.pop('resources/runtime/reveal.js')
 with pytest.raises(NativeDataError,match='CAPTURED_RENDERER_RESOURCE_REQUIRED'):PresentationRenderer(resource_bundle=broken).render(p,interactive=True)

def test_all_static_runtime_bytes_are_validated_before_atomic_commit(tmp_path):
 composition,snapshot,source=capture(tmp_path);bundle=snapshot_bundle(snapshot)
 p=plan([node('slide','slide',children=[node('body')])]);r=PresentationRenderer(resource_bundle=bundle).render(p,interactive=True)
 pub=publisher(tmp_path)
 try:
  with pub.stage(begin(pub,enabled=('presentation',),requested=('presentation',))) as stage:
   files=[stage.write('presentation/index.html',r.html.encode())]
   for path,data in r.resources.items():files.append(stage.write('presentation/'+path,data))
   target=stage.built_target('presentation','presentation/index.html',files,[{'kind':'composition','identity':'captured-runtime','sha256':snapshot.fingerprint}],FP)
   manifest=stage.manifest(display_title='Runtime closure',desired_fingerprints={'presentation':FP,'document':FP},targets={'presentation':target,'document':{'status':'disabled','provenance':'none'}})
   committed=stage.commit(manifest)
  hashes={str(p.relative_to(committed.directory)):hashlib.sha256(p.read_bytes()).hexdigest() for p in committed.directory.rglob('*') if p.is_file()}
  for name in ['reveal.js','notes.js','highlight.js','browser-layout.js','browser-controller.js',
               'browser-view.js','native-runtime.js','libraries.json']:
   assert 'presentation/resources/runtime/'+name in hashes
  assert all(file['sha256']==hashes[file['path']] for file in committed.manifest['targets']['presentation']['dependencies'])
  assert pub.current(committed_identity:=stage.job.identity).directory==committed.directory
  (committed.directory/'presentation/index.html').read_bytes()
  assert hashes=={str(p.relative_to(committed.directory)):hashlib.sha256(p.read_bytes()).hexdigest() for p in committed.directory.rglob('*') if p.is_file()}
 finally:writable_tree_remove(tmp_path/'artifacts')

def test_manifest_declared_injections_use_snapshot_bytes_and_never_capture_dotenv(tmp_path):
 composition,snapshot,source=capture(tmp_path)
 from dataclasses import replace
 app=tmp_path/'client';app.mkdir();(app/'client.js').write_text('window.nativeFixture=true;');(app/'client.css').write_text('.native-fixture{color:blue}');(app/'.env').write_text('PRIVATE_TOKEN=must-never-publish');(app/'.env.local').write_text('PRIVATE_TOKEN=also-private')
 manifest=ArtifactManifest('client',ArtifactType.APP,source=app,output_root='apps/client',html_head=('client.css',),html_body_end=('client.js',),html_head_raw=('<script type="importmap">{"imports":{"client":"./apps/client/client.js"}}</script>',))
 composition=replace(composition,apps=(manifest,));snapshot=TemplateMaterializer(cache_dir=tmp_path/'cache').capture(composition)
 assert not any('.env' in r.relative_path.parts or b'PRIVATE_TOKEN' in r.data for r in snapshot.resources)
 (app/'client.js').write_text('MUTATED SOURCE')
 static=staged_composition(composition,snapshot);html=static.apply('<html><head></head><body>Native</body></html>')
 assert 'apps/client/client.css' in html and 'src="apps/client/client.js"' in html
 assert static.requirements and all('port' not in requirement for requirement in static.requirements)
 missing=replace(manifest,html_body_end=('missing.js',))
 with pytest.raises(NativeDataError,match='COMPOSITION_CLIENT_RESOURCE_MISSING'):staged_composition(replace(composition,apps=(missing,)),snapshot)

def test_document_renderer_also_uses_the_captured_typst_module_and_fonts(tmp_path,monkeypatch):
 composition,snapshot,source=capture(tmp_path,target='document');bundle=snapshot_bundle(snapshot)
 p=plan([node('document-body',text='Captured document')],target='document')
 from app.renderer.typst_renderer import DocumentRenderer
 import importlib.resources
 def forbidden(*args,**kwargs):raise AssertionError('Post-acceptance package read')
 monkeypatch.setattr(importlib.resources,'files',forbidden)
 result=DocumentRenderer(resource_bundle=bundle).render(p)
 assert result.resources['resources/native.typ']==bundle['resources/native.typ']
 assert b'Logseq Lecturer contributors' in bundle['resources/LECTURER-LICENSE.txt']
 assert all(data==bundle[path] for path,data in result.resources.items() if path!='resources/theme.json')
 assert json.loads(result.resources['resources/theme.json'])=={'values':{},'extensions':{},'tokens':{}}
