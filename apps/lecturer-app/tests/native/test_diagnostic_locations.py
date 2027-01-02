"""Source locations and node-level error collection through the real model boundary."""
from dataclasses import replace
import unittest
import test_snapshot as fixture
from app.contracts import immutable
from app.authoring.boundary import validate_model
from app.authoring.diagnostics import PreflightError
from app.authoring.planner import PLAN_ERROR_LIMIT
from app.authoring.source_location import excerpt
from app.logseq.native import plain

U=lambda i:f'00000000-0000-0000-0000-{97000+i:012d}'

class DiagnosticLocationTests(unittest.TestCase):
    def setUp(self):fixture.SnapshotTests.setUp(self)
    def snapshot(self,layout):
        """layout: (kind, title) pairs as direct children of the Publication."""
        from app.logseq.snapshot import SnapshotAcquirer
        snapshot=SnapshotAcquirer(self.repo).acquire(self.identity)
        entities=plain(snapshot.entities);children=plain(snapshot.children);types=snapshot.schema.types;root=snapshot.root_uuid
        children[root]=[];refs={};slides=0
        for index,(kind,title) in enumerate(layout):
            row={'id':97000+index,'uuid':U(index),'page':self.root['page'],'parent':{'id':self.root['id']},'order':f'c{index:03d}','title':title,'tags':[{'id':types[kind]['id']}]}
            entities[row['id']]=row;children[root].append(row['uuid']);children[row['uuid']]=[]
            if kind=='slide':slides+=1;refs[row['uuid']]=slides
        return replace(snapshot,entities=immutable(entities),children=immutable(children),slide_references=immutable(refs))

    def test_two_independent_errors_are_reported_with_preceding_slides(self):
        snapshot=self.snapshot([('slide','Components'),('quote','The interface between client and server is versioned.'),('slide','Results'),('quote','A second loose paragraph')])
        with self.assertRaises(PreflightError) as caught:validate_model(snapshot,['presentation'])
        errors=caught.exception.report.errors
        self.assertEqual([e.code for e in errors],['PRESENTATION_SLIDE_REQUIRED']*2)
        self.assertEqual([e.node_uuid for e in errors],[U(1),U(3)])
        first,second=(e.location for e in errors)
        self.assertEqual((first.slide,first.relation),((1,'Components'),'after'))
        self.assertEqual(first.excerpt,'The interface between client and server is versioned.')
        self.assertEqual(second.slide,(2,'Results'))
        self.assertEqual(first.publication_title,excerpt(self.root.get('title','')))

    def test_error_limit_reports_omitted_count(self):
        layout=[('slide','Only slide')]+[('quote',f'Loose {i}') for i in range(PLAN_ERROR_LIMIT+3)]
        with self.assertRaises(PreflightError) as caught:validate_model(self.snapshot(layout),['presentation'])
        report=caught.exception.report
        self.assertEqual(len(report.errors),PLAN_ERROR_LIMIT)
        truncated=[d for d in report.diagnostics if d.code=='DIAGNOSTICS_TRUNCATED']
        self.assertEqual([(d.severity,dict(d.params)) for d in truncated],[('info',{'omitted':'3'})])

    def test_valid_slides_still_plan(self):
        result=validate_model(self.snapshot([('slide','Intro'),('slide','Goals')]),['presentation'])
        self.assertFalse(result.report.errors)

    def test_pane_number_is_local_to_the_browser_and_counts_panes_inside_groups(self):
        from types import SimpleNamespace
        from app.authoring.diagnostics import Diagnostic
        from app.authoring.diagnostic_text import describe
        from app.authoring.source_location import SourceLocator
        kinds=['slide','browser','browser-pane','browser','group','browser-pane','browser-pane']
        children={U(0):[U(1),U(3)],U(1):[U(2)],U(3):[U(4)],U(4):[U(5),U(6)]}
        rows={i:dict(uuid=U(i),kind=kind) for i,kind in enumerate(kinds)}
        rows[6]['title']='Docs'
        snapshot=SimpleNamespace(root_uuid=U(0),entities=rows,children=children)
        locator=SourceLocator(snapshot,lambda row:row['kind'])
        issue=Diagnostic('BROWSER_DESTINATION_REQUIRED','g','p',U(6),'browser_source','presentation')
        view=describe(locator.attach(issue))
        self.assertEqual(view.summary,'Browser Pane 2 has no destination.')
        self.assertIn('"Docs"',view.location_text)

    def test_field_error_names_native_field_title(self):
        from app.logseq.snapshot import SnapshotAcquirer
        snapshot=SnapshotAcquirer(self.repo).acquire(self.identity);entities=plain(snapshot.entities)
        entities[self.child['id']][':plugin.property.logseq-lecturer/logseq_lecturer_view']={'id':self.host.fixture['captures']['renamedChoice']['raw']['id']}
        properties=plain(snapshot.schema.properties);properties['view'][':logseq.property/type']='checkbox'
        snapshot=replace(snapshot,entities=immutable(entities),schema=replace(snapshot.schema,properties=immutable(properties)))
        with self.assertRaises(PreflightError) as caught:validate_model(snapshot,['document'])
        location=caught.exception.report.errors[0].location
        self.assertEqual(location.field_key,'view')
        self.assertTrue(location.field_title)
        self.assertEqual(location.field_title,excerpt(properties['view'].get('title')))

    def test_unknown_field_is_named_in_the_message(self):
        from app.logseq.snapshot import SnapshotAcquirer
        from app.authoring.diagnostic_text import describe,support_text
        snapshot=SnapshotAcquirer(self.repo).acquire(self.identity);entities=plain(snapshot.entities)
        attribute=':plugin.property.logseq-lecturer/logseq_lecturer_unknown_fixture_field'
        entities[self.root['id']][attribute]='both'
        snapshot=replace(snapshot,entities=immutable(entities))
        with self.assertRaises(PreflightError) as caught:validate_model(snapshot,['document'])
        [error]=[d for d in caught.exception.report.errors if d.code=='UNKNOWN_PUBLISHER_FIELD']
        view=describe(error)
        self.assertEqual(view.summary,'This block uses the Lecturer field "unknown_fixture_field", which this version does not know.')
        self.assertIn('remove the field "unknown_fixture_field"',view.action)
        self.assertEqual(view.technical['attribute'],attribute)
        self.assertIn('attribute='+attribute,support_text([error],'1'))

class ExcerptTests(unittest.TestCase):
    def test_excerpt_collapses_and_sanitizes(self):
        self.assertEqual(excerpt('a\n\tb‮c'),'a b c')
        self.assertEqual(len(excerpt('x'*100)),60);self.assertTrue(excerpt('x'*100).endswith('…'))

if __name__=='__main__':unittest.main()
