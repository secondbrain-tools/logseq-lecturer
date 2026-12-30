from dataclasses import replace
from pathlib import Path
import unittest
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver,PageHeaderSelection
from app.template_architecture.models import ArtifactManifest,ArtifactType,CompositionDefaults,PresetSpec,TemplateDefaults
from app.template_architecture.resolver import TemplateValidationError,UnknownArtifactError
from app.authoring.models import *
from app.logseq.native import PublicationIdentity,NativeDataError
G='00000000-0000-0000-0000-000000000001';P='00000000-0000-0000-0000-000000000002';R='00000000-0000-0000-0000-000000000003'
def f(value):return FieldValue('value',value)
class CompositionTests(unittest.TestCase):
 def setUp(self):
  manifests=[ArtifactManifest('a',ArtifactType.TEMPLATE,defaults=CompositionDefaults(plugins=('base','one')),authoring_defaults={'default_block_view':'card'}),ArtifactManifest('b',ArtifactType.TEMPLATE),ArtifactManifest('preset',ArtifactType.PRESET,preset=PresetSpec(template='a',plugins_add=('two',),plugins_remove=('one',))),*[ArtifactManifest(id,ArtifactType.PLUGIN,outputs=('presentation',)) for id in ['base','one','two']],ArtifactManifest('app',ArtifactType.APP,aliases=('old-app',))]
  self.catalog=TemplateCatalog.from_manifests(manifests,root=Path('.'));self.resolver=TemplateCompositionResolver(self.catalog,TemplateDefaults(template='a',plugins=(),apps=(),runtimes=()))
 def pub(self,fields):return AuthoringPublication(PublicationIdentity(G,P),ContentNode(P,'publication','Title',fields=fields),'snapshot','fp')
 def test_design_reuse_rechecks_the_current_selection(self):
  resolver = TemplateCompositionResolver(self.catalog, self.resolver.defaults, reuse_selections=True)
  def resolve(fields, **options):
   return resolver.resolve_native(self.pub(fields), requested_output='presentation', **options)
  first = resolve({})
  self.assertIs(first, resolve({}))
  self.assertEqual(resolve({'template_id': f('b')}).template.id, 'b')
  self.assertEqual(resolve({'template_id': f('b')}, request=PageHeaderSelection(template='a')).template.id, 'a')
  with self.assertRaisesRegex(NativeDataError, 'DESIGN_PROFILE_INVALID'):
   resolve({'design_profile': f({'uuid': R})})

 def test_replacement_empty_and_add_remove_order(self):
  base=self.resolver.resolve(PageHeaderSelection(preset='preset'));self.assertEqual([p.id for p in base.plugins],['base','two'])
  empty=self.resolver.resolve(PageHeaderSelection(preset='preset',plugins=()));self.assertEqual(empty.plugins,())
  result=self.resolver.resolve(PageHeaderSelection(preset='preset',plugins_add=('two',),plugins_remove=('one',)),profile=PageHeaderSelection(plugins=(),plugins_add=('one',)))
  self.assertEqual([p.id for p in result.plugins],['two']);self.assertEqual(result.provenance['preset'],'local-shared')
 def test_native_profile_reference_selection_before_template_defaults(self):
  profile=ContentNode(R,'design-profile','Profile',fields={'template_id':f('b')});publication=self.pub({'design_profile':f({'uuid':R,'tags':['design-profile']})})
  self.assertEqual(self.resolver.resolve_native(publication,profile=profile).template.id,'b')
  local=self.pub({'design_profile':f({'uuid':R,'tags':['design-profile']}),'template_id':f('a')});self.assertEqual(self.resolver.resolve_native(local,profile=profile).template.id,'a')
  with self.assertRaisesRegex(NativeDataError,'DESIGN_PROFILE_INVALID'):self.resolver.resolve_native(publication)
  self.assertEqual(self.resolver.resolve_native(local,profile=profile,request=PageHeaderSelection(template='b')).template.id,'b')
 def test_two_publications_do_not_share_mutable_selection_or_defaults(self):
  a=self.resolver.resolve_native(self.pub({'template_id':f('a'),'plugins':f([])}));b=self.resolver.resolve_native(self.pub({'template_id':f('b')}));self.assertEqual(a.plugins,());self.assertEqual(a.template.id,'a');self.assertEqual(b.template.id,'b')
  with self.assertRaises(TypeError):a.authoring_defaults['view']='hero'
 def test_exact_ids_and_typed_objects_only(self):
  with self.assertRaises(TemplateValidationError):self.resolver.resolve({'publisher.template':'a'})
  with self.assertRaises(UnknownArtifactError):self.resolver.resolve(PageHeaderSelection(apps=('old-app',)))
  with self.assertRaises(TemplateValidationError):self.resolver.resolve(PageHeaderSelection(plugins=('one','one')))
 def test_declared_target_filter_and_no_circular_selection_defaults(self):
  doc=self.resolver.resolve(PageHeaderSelection(template='a'),requested_output='document');self.assertEqual(doc.plugins,());self.assertEqual(doc.diagnostics,())
  bad=replace(self.catalog.require_exact('a',ArtifactType.TEMPLATE),authoring_defaults={'template_id':'b'});catalog=TemplateCatalog.from_manifests([bad,*[m for m in self.catalog.manifests.values() if not (m.id=='a' and m.type==ArtifactType.TEMPLATE)]],root=Path('.'))
  with self.assertRaisesRegex(TemplateValidationError,'SELECTION_OR_DATA_FORBIDDEN'):TemplateCompositionResolver(catalog,TemplateDefaults(template='a',plugins=(),runtimes=(),apps=())).resolve()
 def test_an_inapplicable_artifact_is_reported_only_when_requested_for_the_output(self):
  # Defaults, Template, Preset, Design profile and the Publication's shared selection: silent.
  for selection,profile in ((PageHeaderSelection(template='a'),None),(PageHeaderSelection(preset='preset'),None),
                            (PageHeaderSelection(template='a',plugins=('two',)),None),(PageHeaderSelection(template='a'),PageHeaderSelection(plugins_add=('two',),plugins_remove=()))):
   with self.subTest(selection=selection,profile=profile):
    doc=self.resolver.resolve(selection,profile=profile,requested_output='document')
    self.assertEqual(doc.plugins,());self.assertEqual(doc.diagnostics,())
  # The selection for the Document itself: added or listed.
  added=self.resolver.resolve(PageHeaderSelection(template='a'),request=PageHeaderSelection(plugins_add=('two',),plugins_remove=()),requested_output='document')
  self.assertEqual(added.plugins,());self.assertEqual(added.diagnostics,('ARTIFACT_TARGET_INAPPLICABLE: two',))
  listed=self.resolver.resolve(PageHeaderSelection(template='a'),request=PageHeaderSelection(plugins=('one',)),requested_output='document')
  self.assertEqual(listed.diagnostics,('ARTIFACT_TARGET_INAPPLICABLE: one',))
  # The Presentation keeps every artifact that applies to it.
  presentation=self.resolver.resolve(PageHeaderSelection(template='a'),requested_output='presentation')
  self.assertEqual([p.id for p in presentation.plugins],['base','one']);self.assertEqual(presentation.diagnostics,())
if __name__=='__main__':unittest.main()
