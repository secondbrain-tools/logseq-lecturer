import json,re,tempfile,unittest
from dataclasses import replace
from pathlib import Path
from app.authoring.citations import format_registry,rich_text,scoped_registry,bibliography_record
from app.authoring.contents import plan_contents
from app.authoring.figures import register_figures
from app.authoring.models import *
from app.authoring.resolver import SettingsResolver
from app.logseq.native import NativeDataError,PublicationIdentity,plain

G='00000000-0000-0000-0000-000000000001'
def uuid(n):return '00000000-0000-0000-0000-'+str(n).zfill(12)
def publication():return AuthoringPublication(PublicationIdentity(G,uuid(2)),ContentNode(uuid(2),'publication','Publication'),'snapshot','fp')
def node(n,kind='block',*,settings=None,children=(),notes=(),parts=(),title=None):
    source=ContentNode(uuid(n),kind,title or 'NODE-'+str(n),parts=parts)
    occurrence=OccurrenceIdentity(publication().identity,'document',uuid(n),(uuid(2),uuid(n)) if n!=2 else (uuid(2),))
    return PlannedNode(source,occurrence,settings or {},children,notes)
def actual_records():
    root=Path(__file__).parents[2];manifest=json.loads((root/'tests/fixtures/logseq2/source-manifest.json').read_text());fixture=json.loads((root/manifest['fixture']['path']).read_text())
    return {v['uuid']:v for v in fixture['normalized'].values()}

class CitationTests(unittest.TestCase):
    def test_all_six_native_records_and_five_styles_have_one_canonical_result(self):
        records=actual_records();order=list(reversed(records))
        for style in ('ieee','apa','mla','harvard','chicago-author-date'):
            registry=format_registry(records,order,style=style,citation_style='numeric')
            self.assertEqual([rich_text(registry['markers'][u]) for u in order],['[1]','[2]','[3]','[4]','[5]','[6]'])
            self.assertEqual(set(registry['entries']),set(records))
            for u,record in records.items():self.assertIn(record['title'].casefold(),rich_text(registry['entries'][u]).casefold())
    def test_author_year_disambiguation_and_placement_independent_scopes(self):
        records=actual_records();book=next(v for v in records.values() if v['type']=='book');a=book['uuid'];b=uuid(40)
        second={**book,'uuid':b,'identity':{'graphUuid':book['graphUuid'],'sourceUuid':b},'citationKey':'second','title':'Another native title'};records={a:book,b:second}
        result=format_registry(records,[b,a],style='apa')
        labels=[rich_text(result['markers'][u]) for u in [b,a]]
        self.assertNotEqual(*labels);self.assertTrue(all(re.search(r'2024[ab]',label) for label in labels));self.assertTrue(all(label.startswith('(') and label.endswith(')') for label in labels))
        cite=lambda u:ContentPart('citation',target_uuid=u)
        slide1=node(4,'slide',children=(node(5,parts=(cite(b),cite(a))),),notes=(node(6,'output-note',parts=(cite(a),)),))
        slide2=node(8,'slide',children=(node(9,parts=(cite(b),)),))
        root=node(2,'publication',settings={'sources.enabled':True,'sources.style':'apa'},children=(node(3,'chapter',children=(slide1,)),node(7,'chapter',children=(slide2,))))
        plan=OutputPlan(publication(),'document',(root,),generated={'source_records':records,'citation_order':[b,a]})
        registry=scoped_registry(plan).generated['citations'];self.assertEqual(set(registry['scopes'][uuid(3)]),{a,b});self.assertEqual(registry['scopes'][uuid(7)],(b,));self.assertEqual(registry['scopes'][uuid(2)],registry['bibliographyOrder'])
        moved=replace(root,children=(*root.children,node(10,'bibliography')))
        self.assertEqual(scoped_registry(replace(plan,roots=(moved,))).generated['citations']['markers'],registry['markers'])
    def test_missing_membership_and_uncaptured_custom_style_fail(self):
        records=actual_records()
        with self.assertRaisesRegex(NativeDataError,'MEMBERSHIP'):format_registry(records,[])
        with self.assertRaisesRegex(NativeDataError,'CAPTURED_CSL_REQUIRED'):format_registry(records,list(records),style='custom')
    def test_metadata_stays_literal_and_publisher_is_a_publisher_name(self):
        records=actual_records();book=next(v for v in records.values() if v['type']=='book');u=book['uuid']
        title='Literal $hello$ #read("/secret") {CASE}'
        result=format_registry({u:{**book,'title':title}},[u],style='ieee')
        rendered=rich_text(result['entries'][u]);self.assertIn(title,rendered);self.assertIn(book['publisher'],rendered)
    def test_custom_csl_is_captured_bytes_and_never_an_external_path(self):
        records=actual_records();book=next(v for v in records.values() if v['type']=='book');u=book['uuid']
        csl=b'''<style xmlns="http://purl.org/net/xbiblio/csl" version="1.0" class="in-text"><info><title>Native fixture</title><id>https://example.org/native-fixture</id><updated>2024-01-01T00:00:00+00:00</updated></info><citation><layout prefix="(" suffix=")"><text variable="citation-number"/></layout></citation><bibliography><layout><text variable="title"/><text variable="publisher" prefix=", "/></layout></bibliography></style>'''
        result=format_registry({u:book},[u],style='custom',citation_style='bibliography',custom_csl=csl)
        self.assertEqual(rich_text(result['markers'][u]),'(1)');self.assertIn(book['publisher'],rich_text(result['entries'][u]));self.assertIn('customCslSha256',result)
        with self.assertRaisesRegex(NativeDataError,'CSL_UNSAFE_XML'):format_registry({u:book},[u],style='custom',custom_csl=b'<!DOCTYPE style>'+csl)
    def test_source_enabled_activates_slide_lists_through_publication_context(self):
        pub=publication();pub=replace(pub,root=replace(pub.root,fields={'bibliography_enabled':FieldValue('value',True),'slide_bibliography':FieldValue('value',True)}))
        slide=ContentNode(uuid(3),'slide','Slide');settings=SettingsResolver(pub,target='presentation').resolve(slide,(pub.root,))
        self.assertTrue(settings.values['sources.slideList']);self.assertEqual(settings.values['sources.slideStyle'],'default')

class ContentsTests(unittest.TestCase):
    def plan(self,*,manual=(),chapter_settings=None,root_settings=None):
        chapter=node(3,'chapter',settings=chapter_settings or {},children=(*manual,node(4,'slide'),node(5,'slide')))
        return OutputPlan(publication(),'document',(node(2,'publication',settings=root_settings or {},children=(chapter,node(6,'chapter',children=(node(7,'slide'),)))),))
    def test_defaults_and_manual_suppression_are_scope_and_chapter_specific(self):
        # The retired chapter overview settings generate no chapter-local list (refine-content-ribbons).
        overview={'contents.chapter.enabled':True,'contents.chapter.outputs':'both'}
        plan=plan_contents(self.plan(root_settings=overview))
        self.assertEqual(len(plan.generated['automatic_contents'][uuid(2)]['entries']),5)
        self.assertEqual(set(plan.generated['automatic_contents']),{uuid(2)})
        manual=node(8,'contents',settings={'contents.scope':'chapter','contents.depth':1})
        other=plan_contents(self.plan(manual=(manual,),root_settings=overview))
        self.assertEqual(set(other.generated['automatic_contents']),{uuid(2)})
        self.assertEqual(len(other.generated['contents'][uuid(8)]['entries']),2)
    def test_manual_publication_suppresses_main_only_and_ids_do_not_depend_on_titles(self):
        manual=node(8,'contents',settings={'contents.scope':'publication'})
        plan=plan_contents(self.plan(manual=(manual,)));self.assertNotIn(uuid(2),plan.generated['automatic_contents']);self.assertEqual(len(plan.generated['contents'][uuid(8)]['entries']),5)
        first=plan_contents(self.plan());second=plan_contents(replace(self.plan(),publication=replace(publication(),metadata={'changed':'irrelevant'})))
        self.assertEqual(first.generated['automatic_contents'],second.generated['automatic_contents'])

class FigureTests(unittest.TestCase):
    def test_unique_labels_stable_references_and_caption_sources(self):
        figure=node(3,settings={'figure.caption':'Caption','figure.label':'diagram','figure.reference':'Diagram A','figure.allColumns':True},parts=(ContentPart('code','value=1',block=True),))
        ref=node(4,parts=(ContentPart('reference','Old generated text',target_uuid=uuid(3),href='#old'),ContentPart('reference','My label',target_uuid=uuid(3),authored_label=True)))
        plan=OutputPlan(publication(),'document',(node(2,'publication',children=(figure,ref)),));result=register_figures(plan)
        target,reference=result.roots[0].children;self.assertTrue(target.settings['document.allColumns']);self.assertEqual(reference.source.parts[0].text,'Diagram A');self.assertEqual(reference.source.parts[1].text,'My label');self.assertEqual(reference.source.parts[0].href,'#'+target.settings['__figure__']['anchor'])
        with self.assertRaisesRegex(NativeDataError,'FIGURE_LABEL_DUPLICATE'):register_figures(replace(plan,roots=(replace(plan.roots[0],children=(figure,replace(ref,settings=figure.settings))),)))

class NativeGeneratedFixtureTests(unittest.TestCase):
    def prepared(self,target='presentation'):
        from generated_fixture import load_fixture
        from app.authoring.structure import build_publication
        from app.authoring.planner import TargetPlanner
        from app.authoring.generated import prepare_generated
        snapshot,raw=load_fixture();structure=build_publication(snapshot);resolver=SettingsResolver(structure.publication,target=target)
        return prepare_generated(TargetPlanner(snapshot,settings_for=resolver).plan(structure,target)),raw
    def test_native_first_citation_order_and_all_slide_list_styles(self):
        from app.renderer.generated import GeneratedContent
        from app.renderer.block_renderer import BlockRenderer
        from html import unescape
        plan,raw=self.prepared();roles=raw['roles'];order=[roles[k] for k in ['book','article','chapterSource','webpage','secondBook','proceedings','misc']]
        self.assertEqual(list(plan.generated['citation_order']),order)
        numeric=scoped_registry(replace(plan,roots=(replace(plan.roots[0],settings={**plan.roots[0].settings,'sources.citationStyle':'numeric'}),)))
        self.assertEqual([rich_text(numeric.generated['citations']['markers'][u]) for u in order],['[1]','[2]','[3]','[4]','[5]','[6]','[7]'])
        content=GeneratedContent(plan);slide=content.nodes[roles['slide1']];members=content.scope(slide,'slide')
        for style in ['default','minimal','title-first','title-first-minimal']:
            html=content.bibliography(slide,BlockRenderer(),scope='slide',automatic=True,slide_style=style)
            self.assertEqual(html.count('<li '),len(members))
            for uuid in members:self.assertIn(plan.generated['source_records'][uuid]['title'].casefold(),unescape(re.sub('<[^>]+>','',html)).casefold())
    def test_real_rich_caption_refs_code_metadata_and_sources_replay(self):
        from generated_fixture import load_fixture
        from app.authoring.structure import build_publication
        from app.authoring.planner import TargetPlanner
        from app.authoring.generated import prepare_generated
        snapshot,raw=load_fixture();structure=build_publication(snapshot);roles=raw['roles']
        for target in ['presentation','document']:
            resolver=SettingsResolver(structure.publication,target=target)
            plan=prepare_generated(TargetPlanner(snapshot,settings_for=resolver).plan(structure,target))
            self.assertEqual(len(plan.generated['citations']['order']),7);self.assertNotIn(roles['unused'],plan.generated['citations']['order'])
            nodes={}
            def visit(node):
                nodes[node.source.source_uuid]=node
                for c in (*node.children,*node.notes):visit(c)
            for node in plan.roots:visit(node)
            caption=nodes[roles['figure']].settings['__caption_parts__'];self.assertEqual([p.target_uuid for p in caption if p.kind.value=='citation'],[roles['secondBook']])
            code=nodes[roles['codeFigure']].source.parts;self.assertEqual(code[0].language,'python');self.assertNotIn('```',code[0].text)
            self.assertEqual(nodes[roles['figureRef']].source.parts[-1].text,'Diagram M9')
            self.assertNotIn(roles['chapter2'],plan.generated['automatic_contents'])

if __name__=='__main__':unittest.main()


def test_registry_reuse_tracks_source_and_marker_policy():
    book = next(v for v in actual_records().values() if v['type']=='book')
    u = book['uuid']
    records = {u: book}
    first = format_registry(records, [u])
    assert format_registry(records, [u]) is first
    numeric = format_registry(records, [u], citation_style='numeric')
    assert numeric['citationStyle'] == 'numeric'
    changed = format_registry({u: {**book, 'title': 'Updated book'}}, [u])
    assert 'updated book' in rich_text(changed['entries'][u]).casefold()
