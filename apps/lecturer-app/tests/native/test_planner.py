from dataclasses import replace
from types import SimpleNamespace
import unittest
from app.authoring.models import *
from app.authoring.structure import PublicationStructure
from app.authoring.planner import TargetPlanner
from app.logseq.native import NativeDataError
G='00000000-0000-0000-0000-000000000001';P='00000000-0000-0000-0000-000000000002';S='00000000-0000-0000-0000-000000000003';A='00000000-0000-0000-0000-000000000004';B='00000000-0000-0000-0000-000000000005';C='00000000-0000-0000-0000-000000000006';D='00000000-0000-0000-0000-000000000007'
def f(value):return FieldValue('value',value)
class PlannerTests(unittest.TestCase):
 def plan(self,children,target='presentation',*,extra=None,at_root=False,tags=None,root_fields=None):
  slide=ContentNode(S,'slide','Slide',children=tuple(children));root=ContentNode(P,'publication','Title',fields=root_fields or {},children=tuple(children) if at_root else (slide,));publication=AuthoringPublication(PublicationIdentity(G,P),root,'snapshot','fp');nodes={}
  def add(node,parent=None):
   raw={'id':len(nodes)+1,'uuid':node.source_uuid,'title':node.title};nodes[node.source_uuid]=raw
   raw['tags']=(tags or {}).get(node.source_uuid,())
   if parent:raw['parent']={'id':nodes[parent]['id']}
   for child in node.children:add(child,node.source_uuid)
  add(root)
  for raw in (extra or []):nodes[raw['uuid']]=raw
  snapshot=SimpleNamespace(entities={r['id']:r for r in nodes.values()},schema=SimpleNamespace(types={},properties={}),assets=(),sources={})
  structure=PublicationStructure(publication,(),());return TargetPlanner(snapshot,parse_content=False).plan(structure,target)
 def test_excluded_ancestor_is_monotone_and_notes_are_not_layout_cells(self):
  hidden=ContentNode(A,'group','Hidden',fields={'visibility':f('hidden')},children=(ContentNode(B,'block','Cannot reactivate',fields={'visibility':f('show')}),));note=ContentNode(C,'output-note','Speaker note');body=ContentNode(D,'block','Actual body')
  p=self.plan([hidden,note,body]);slide=p.roots[0].children[0];self.assertEqual([n.source.source_uuid for n in slide.children],[D]);self.assertEqual([n.source.source_uuid for n in slide.notes],[C]);self.assertNotIn(B,p.canonical_occurrences)
  doc=self.plan([note,body],'document');self.assertEqual(doc.roots[0].children[0].notes,());self.assertNotIn(C,doc.canonical_occurrences)
 def test_ribbon_publication_selector_removal_does_not_reinterpret_stored_policy(self):
  body=ContentNode(A,'block','Body',fields={'visibility':f('show')})
  self.assertFalse(self.plan([body],root_fields={'outputs':f(('document',))}).enabled)
  self.assertEqual(self.plan([body],root_fields={'visibility':f('hidden')}).roots,())
  self.assertEqual(self.plan([body],'document',root_fields={'visibility':f('presentation')}).roots,())
  self.assertTrue(self.plan([body],root_fields={'visibility':f('show')}).roots)

 def test_title_slide_branch_defaults_and_explicit_override(self):
  subtitle=ContentNode(A,'block','Subtitle'); title=ContentNode(S,'slide','Cover',fields={'slide_type':f('title')},children=(subtitle,))
  self.assertIn(A,self.plan([title],at_root=True).canonical_occurrences)
  self.assertNotIn(A,self.plan([title],'document',at_root=True).canonical_occurrences)
  self.assertIn(A,self.plan([replace(title,fields={'slide_type':f('title'),'visibility':f('show')})],'document',at_root=True).canonical_occurrences)
  reference=ContentNode(B,'block','Reference',parts=(ContentPart('reference',target_uuid=A),))
  with self.assertRaisesRegex(NativeDataError,'REFERENCE_HIDDEN'):self.plan([title,reference],'document',at_root=True)

 def test_a_title_slide_missing_from_the_only_output_is_reported(self):
  # generation-notices, "Warn when a Title Slide is missing from the only output".
  table=ContentNode(A,'block','A table');title=ContentNode(S,'slide','Types',fields={'slide_type':f('title')},children=(table,))
  only_document={'outputs':f(('document',))}
  plan=self.plan([title],'document',at_root=True,root_fields=only_document)
  self.assertNotIn(S,plan.canonical_occurrences)
  self.assertEqual([(d.code,d.source_uuid,d.severity) for d in plan.diagnostics],[('DOCUMENT_TITLE_SLIDE_OMITTED',S,'warning')])
  # Both outputs: the Slide is in the Presentation.
  self.assertEqual(self.plan([title],'document',at_root=True).diagnostics,())
  # No children, or a Visibility value of its own: nothing is missing by default.
  self.assertEqual(self.plan([replace(title,children=())],'document',at_root=True,root_fields=only_document).diagnostics,())
  explicit=replace(title,fields={'slide_type':f('title'),'visibility':f('presentation')})
  self.assertEqual(self.plan([explicit],'document',at_root=True,root_fields=only_document).diagnostics,())

 def test_empty_groups_and_explicit_layout_placeholders_differ(self):
  empty=ContentNode(A,'group','');outside=self.plan([empty]);self.assertEqual(outside.roots[0].children[0].children,())
  layout=ContentNode(B,'group','Container',fields={'layout_common':f('columns')},children=(empty,ContentNode(C,'block','Actual')))
  p=self.plan([layout]);cell=p.roots[0].children[0].children[0].children[0];self.assertTrue(cell.settings['placeholder'])
 def test_view_wrappers_do_not_change_reference_or_occurrence_identity(self):
  target=ContentNode(A,'block','Target');reference=ContentNode(B,'block','Reference',parts=(ContentPart('reference',target_uuid=A),));a=self.plan([target,reference]);b=self.plan([replace(target,fields={'view':f('hero')}),reference])
  self.assertEqual(a.canonical_occurrences,b.canonical_occurrences);self.assertEqual(a.roots[0].children[0].children[1].source.parts[0].href,'#'+a.canonical_occurrences[A])
 def test_hidden_reference_does_not_project_private_label(self):
  target=ContentNode(A,'block','PRIVATE LABEL',fields={'visibility':f('hidden')});reference=ContentNode(B,'block','Reference',parts=(ContentPart('reference',target_uuid=A),))
  with self.assertRaises(NativeDataError) as caught:self.plan([target,reference])
  self.assertEqual(caught.exception.code,'REFERENCE_HIDDEN');self.assertNotIn('PRIVATE LABEL',str(caught.exception))
 def test_excluded_invalid_or_unsupported_content_is_never_parsed(self):
  hidden=ContentNode(A,'group','Hidden',fields={'visibility':f('hidden')},children=(ContentNode(B,'block','Unsupported',fields={'view':InvalidField('NATIVE_CHOICE_UNKNOWN',Provenance(B,'view'))}),))
  self.plan([hidden])
 def test_untagged_branches_beside_chapters_and_slides_are_ignored(self):
  loose=ContentNode(A,'block','5000',fields={'view':InvalidField('NATIVE_CHOICE_UNKNOWN',Provenance(A,'view'))},children=(ContentNode(B,'block','Private scratch text'),))
  slide=ContentNode(S,'slide','Actual slide',children=(ContentNode(C,'block','Actual content'),))
  for chapter in (False,True):
   with self.subTest(chapter=chapter):
    children=[ContentNode(D,'chapter','Chapter',children=(loose,slide))] if chapter else [loose,slide]
    plan=self.plan(children,at_root=True)
    self.assertNotIn(A,plan.canonical_occurrences);self.assertNotIn(B,plan.canonical_occurrences)
    self.assertIn(S,plan.canonical_occurrences);self.assertIn(C,plan.canonical_occurrences)
 def test_untagged_document_and_slide_content_is_preserved(self):
  body=ContentNode(A,'block','5000')
  for target,at_root in (('document',True),('presentation',False)):
   with self.subTest(target=target,at_root=at_root):
    self.assertIn(A,self.plan([body],target,at_root=at_root).canonical_occurrences)
 def test_tagged_content_outside_slides_still_requires_a_slide(self):
  with self.assertRaisesRegex(NativeDataError,'PRESENTATION_SLIDE_REQUIRED'):
   self.plan([ContentNode(A,'block','Tagged content')],at_root=True,tags={A:({'id':999},)})
  with self.assertRaisesRegex(NativeDataError,'PRESENTATION_SLIDE_REQUIRED'):
   self.plan([ContentNode(A,'group','Explicit group')],at_root=True)
 def test_references_to_ignored_branches_are_hidden(self):
  loose=ContentNode(A,'block','Scratch text')
  slide=ContentNode(S,'slide','Slide',children=(ContentNode(B,'block','Reference',parts=(ContentPart('reference',target_uuid=A),)),))
  with self.assertRaisesRegex(NativeDataError,'REFERENCE_HIDDEN'):
   self.plan([loose,slide],at_root=True)
 def test_untagged_note_children_are_preserved(self):
  note=ContentNode(A,'output-note','Speaker note',children=(ContentNode(B,'block','Note detail'),))
  self.assertIn(B,self.plan([note]).canonical_occurrences)
if __name__=='__main__':unittest.main()
