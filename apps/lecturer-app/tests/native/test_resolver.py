from dataclasses import replace
import unittest
from app.authoring.models import *
from app.authoring.resolver import SettingsResolver
from app.logseq.native import PublicationIdentity,NativeDataError
G='00000000-0000-0000-0000-000000000001';P='00000000-0000-0000-0000-000000000002';C='00000000-0000-0000-0000-000000000003';B='00000000-0000-0000-0000-000000000004';D='00000000-0000-0000-0000-000000000005'
def f(value):return FieldValue('value',value)
class ResolverTests(unittest.TestCase):
 def pub(self,root):return AuthoringPublication(PublicationIdentity(G,P),root,'snapshot','fp')
 def test_all_seven_levels_and_explicit_resets(self):
  root=ContentNode(P,'publication','Title',fields={'default_block_view':f('statement')});chapter=ContentNode(C,'chapter','Chapter',fields={'default_block_view':f('card')});profile=ContentNode(D,'design-profile','Profile',fields={'default_block_view':f('hero')});block=ContentNode(B,'block','Body',fields={'presentation_view':f('plain'),'view':f('callout')});pub=self.pub(root)
  resolver=SettingsResolver(pub,target='presentation',profile=profile,template_defaults={'view':'statement'},lecturer_defaults={'view':'plain'})
  value=resolver.resolve(block,(root,chapter));self.assertEqual(value.values['appearance.view'],'plain');self.assertEqual(value.provenance['appearance.view']['level'],'local-target')
  block=replace(block,fields={'view':f('callout')});self.assertEqual(resolver.resolve(block,(root,chapter)).provenance['appearance.view']['level'],'local-shared')
  block=replace(block,fields={});self.assertEqual(resolver.resolve(block,(root,chapter)).provenance['appearance.view']['level'],'nearest-type-default')
  self.assertEqual(resolver.resolve(block,(root,)).provenance['appearance.view']['level'],'publication-default')
  empty_root=replace(root,fields={});resolver=SettingsResolver(self.pub(empty_root),target='presentation',profile=profile,template_defaults={'view':'statement'},lecturer_defaults={'view':'plain'});self.assertEqual(resolver.resolve(block,(empty_root,)).provenance['appearance.view']['level'],'design-profile')
  resolver=SettingsResolver(self.pub(empty_root),target='presentation',template_defaults={'view':'statement'},lecturer_defaults={'view':'plain'});self.assertEqual(resolver.resolve(block,(empty_root,)).provenance['appearance.view']['level'],'template')
  resolver=SettingsResolver(self.pub(empty_root),target='presentation',lecturer_defaults={'view':'plain'});self.assertEqual(resolver.resolve(block,(empty_root,)).provenance['appearance.view']['level'],'lecturer')
 def test_local_parent_styles_do_not_inherit_and_slide_defaults_are_presentation_only(self):
  root=ContentNode(P,'publication','Title');parent=ContentNode(C,'group','Parent',fields={'view':f('hero'),'tone':f('danger'),'layout_common':f('columns'),'reveal_step':f(8)});child=ContentNode(B,'block','Body');profile=ContentNode(D,'design-profile','Profile',fields={'default_slide_layout':f('columns')})
  result=SettingsResolver(self.pub(root),target='presentation').resolve(child,(root,parent));self.assertEqual(result.values['appearance.view'],'plain');self.assertEqual(result.values['appearance.tone'],'neutral');self.assertEqual(result.values['layout.mode'],'flow');self.assertNotIn('reveal.step',result.values)
  slide=ContentNode(B,'slide','Slide');self.assertEqual(SettingsResolver(self.pub(root),target='presentation',profile=profile).resolve(slide,(root,)).values['layout.mode'],'columns');self.assertEqual(SettingsResolver(self.pub(root),target='document',profile=profile).resolve(slide,(root,)).values['layout.mode'],'flow')
 def test_false_zero_none_neutral_flow_immediate_and_inherit_are_explicit(self):
  root=ContentNode(P,'publication','Title');profile=ContentNode(D,'design-profile','Profile',fields={'default_block_tone':f('danger'),'default_block_layout':f('columns')});block=ContentNode(B,'block','Body',fields={'tone':f('neutral'),'layout_common':f('flow'),'reveal_effect':f('immediate'),'page_break':f(False),'reveal_step':f(0)})
  result=SettingsResolver(self.pub(root),target='document',profile=profile,lecturer_defaults={'page_break':True}).resolve(block,(root,));self.assertIs(result.values['document.pageBreak'],False);self.assertEqual(result.values['appearance.tone'],'neutral');self.assertEqual(result.values['layout.mode'],'flow')
  pres=SettingsResolver(self.pub(root),target='presentation').resolve(replace(block,fields={'reveal_effect':f('fade-in'),'reveal_step':f(0),'transition':FieldValue('inherit')}),(root,));self.assertEqual(pres.values['reveal.step'],0);slide=ContentNode(B,'slide','Slide',fields={'transition':FieldValue('inherit')});self.assertEqual(SettingsResolver(self.pub(root),target='presentation').resolve(slide,(root,)).values['transition.effect'],'none')
 def test_ribbon_always_fallback_is_not_ordinary_parent_visibility_inheritance(self):
  root=ContentNode(P,'publication','Title',fields={'visibility':f('presentation')});chapter=ContentNode(C,'chapter','Chapter',fields={'visibility':f('hidden')});block=ContentNode(B,'block','Body')
  resolved=SettingsResolver(self.pub(root),target='document').resolve(block,(root,chapter))
  self.assertEqual(resolved.values['visibility'],'show');self.assertEqual(resolved.provenance['visibility']['level'],'lecturer')
  supplied=SettingsResolver(self.pub(root),target='document',template_defaults={'visibility':'document'}).resolve(block,(root,chapter))
  self.assertEqual(supplied.values['visibility'],'document');self.assertEqual(supplied.provenance['visibility']['level'],'template')
  explicit=SettingsResolver(self.pub(root),target='document',template_defaults={'visibility':'hidden'}).resolve(replace(block,fields={'visibility':f('show')}),(root,chapter))
  self.assertEqual(explicit.values['visibility'],'show');self.assertEqual(explicit.provenance['visibility']['level'],'local-shared')

 def test_title_visibility_fallback_and_overrides(self):
  from app.authoring.planner import BasicSettings
  root=ContentNode(P,'publication','Title'); slide=ContentNode(B,'slide','Cover',fields={'slide_type':f('title')})
  for target in ('presentation','document'):
   resolver=SettingsResolver(self.pub(root),target=target)
   self.assertEqual(resolver.policy(slide,(root,))['visibility'],'presentation')
   self.assertEqual(BasicSettings(target).policy(slide,(root,))['visibility'],'presentation')
   self.assertEqual(resolver.policy(replace(slide,fields={'slide_type':f('title'),'visibility':f('show')}),(root,))['visibility'],'show')
   self.assertEqual(SettingsResolver(self.pub(root),target=target,template_defaults={'visibility':'show'}).policy(slide,(root,))['visibility'],'show')
   configured=SettingsResolver(self.pub(root),target=target,lecturer_defaults={'visibility':'document'})
   self.assertEqual(configured.policy(slide,(root,))['visibility'],'document')
   for choice in ('document','hidden','presentation','show'):
    override=replace(slide,fields={**slide.fields,'visibility':f(choice)})
    self.assertEqual(configured.policy(override,(root,))['visibility'],choice)
   self.assertEqual(resolver.policy(replace(slide,fields={'slide_type':f('standard')}),(root,))['visibility'],'show')
   appearance=SettingsResolver(self.pub(root),target=target,template_defaults={'slide_type':'title'})
   self.assertEqual(appearance.policy(replace(slide,fields={}),(root,))['visibility'],'show')

 def test_target_precedence_controls_activation_and_invalid_inactive_values_are_preserved(self):
  root=ContentNode(P,'publication','Title');block=ContentNode(B,'group','Body',fields={'layout_common':f('columns'),'document_layout':f('flow'),'shared_column_tracks':InvalidField('BAD_TRACKS',Provenance(B,'shared_column_tracks'))})
  result=SettingsResolver(self.pub(root),target='document').resolve(block,(root,));self.assertNotIn('layout.columns',result.values);self.assertIn('layout.columns',result.inactive);self.assertIsInstance(block.fields['shared_column_tracks'],InvalidField)
  with self.assertRaisesRegex(NativeDataError,'BAD_TRACKS'):SettingsResolver(self.pub(root),target='presentation').resolve(block,(root,))

 def test_conditional_choice_stays_stored_but_is_not_applied(self):
  root=ContentNode(P,'publication','Title');table=ContentNode(B,'table','Table',fields={'table_orientation':f('rows'),'table_image_position':f('bottom')})
  resolver=SettingsResolver(self.pub(root),target='document');resolved=resolver.resolve(table,(root,));self.assertNotIn('table.image.position',resolved.values);self.assertEqual(table.fields['table_image_position'].value,'bottom')
 def test_content_detection_precedes_activation_but_hidden_own_values_are_not_evaluated(self):
  from types import SimpleNamespace
  from app.authoring.structure import PublicationStructure
  from app.authoring.planner import TargetPlanner
  hidden=ContentNode(C,'group','Hidden',fields={'visibility':f('hidden'),'view':InvalidField('BAD_VIEW',Provenance(C,'view'))})
  code=ContentNode(B,'block','Code',fields={'code_line_numbers':f(False)},parts=(ContentPart('code','print(1)',language='python',block=True),))
  root=ContentNode(P,'publication','Title',children=(hidden,code));pub=self.pub(root);resolver=SettingsResolver(pub,target='document',lecturer_defaults={'code_line_numbers':True})
  snapshot=SimpleNamespace(entities={1:{'id':1,'uuid':P,'title':'Title'},2:{'id':2,'uuid':C,'title':'Hidden'},3:{'id':3,'uuid':B,'title':'Code'}},schema=SimpleNamespace(types={},properties={}),sources={},assets=())
  plan=TargetPlanner(snapshot,settings_for=resolver,parse_content=False).plan(PublicationStructure(pub,(),()),'document');self.assertEqual(len(plan.roots[0].children),1);self.assertIs(plan.roots[0].children[0].settings['code.lineNumbers'],False)

 def test_missing_and_declared_inherit_are_equivalent_for_ribbon_consolidation(self):
  root=ContentNode(P,'publication','Title',fields={'numbering':f('roman'),'transition':f('fade')})
  for key,kind in [('numbering','chapter'),('chapter_heading','chapter'),('repeat_chapter_heading','chapter'),('placement','slide'),('transition','slide')]:
   for target in ['presentation','document']:
    with self.subTest(key=key,target=target):
     node=ContentNode(B,kind,'Body');resolver=SettingsResolver(self.pub(root),target=target)
     absent=resolver.resolve(node,(root,));inherited=resolver.resolve(replace(node,fields={key:FieldValue('inherit')}),(root,))
     self.assertEqual(dict(absent.values),dict(inherited.values));self.assertEqual(dict(absent.provenance),dict(inherited.provenance))
 def test_ribbon_standard_and_as_shared_do_not_override_configured_fallbacks(self):
  root=ContentNode(P,'publication','Title');slide=ContentNode(B,'slide','Slide');resolver=SettingsResolver(self.pub(root),target='presentation',template_defaults={'slide_type':'title','presentation_view':'hero'})
  self.assertEqual(resolver.resolve(slide,(root,)).values['slide.type'],'title')
  self.assertEqual(resolver.resolve(replace(slide,fields={'slide_type':f('standard')}),(root,)).values['slide.type'],'standard')
  self.assertEqual(resolver.resolve(slide,(root,)).values['appearance.view'],'hero')
  self.assertEqual(resolver.resolve(replace(slide,fields={'view':f('card')}),(root,)).values['appearance.view'],'card')
 def test_real_default_source_style_is_not_an_absent_override(self):
  root=ContentNode(P,'publication','Title');slide=ContentNode(B,'slide','Slide');resolver=SettingsResolver(self.pub(root),target='presentation',template_defaults={'bibliography_enabled':True,'slide_bibliography':True,'slide_bibliography_style':'minimal'})
  self.assertEqual(resolver.resolve(slide,(root,)).values['sources.slideStyle'],'minimal')
  self.assertEqual(resolver.resolve(replace(slide,fields={'slide_bibliography_style':f('default')}),(root,)).values['sources.slideStyle'],'default')

if __name__=='__main__':unittest.main()


def test_settings_reuse_tracks_inheritance_content_and_template():
    root = ContentNode(P, 'publication', 'Publication')
    chapter = ContentNode(C, 'chapter', 'Chapter', fields={'default_block_view': f('card')})
    block = ContentNode(B, 'block', 'Text')
    pub = AuthoringPublication(PublicationIdentity(G,P), root, 'snapshot', 'fp')
    cold = SettingsResolver(pub, target='presentation')
    cold.enable_reuse()
    original = cold.resolve(block, (root, chapter))
    warm = SettingsResolver(pub, target='presentation')
    warm.enable_reuse(cold.resolved_snapshot())
    assert warm.resolve(block, (root, chapter)) is original
    formula = replace(block, parts=(ContentPart('math', 'x', block=True),))
    assert warm.resolve(formula, (root, chapter)).values['appearance.view'] == 'plain'
    changed = replace(chapter, fields={'default_block_view': f('statement')})
    assert warm.resolve(block, (root, changed)).values['appearance.view'] == 'statement'
    other = SettingsResolver(pub, target='presentation', template_defaults={'view': 'callout'})
    other.enable_reuse(cold.resolved_snapshot())
    assert other.resolve(block, (root, chapter)) is not original
