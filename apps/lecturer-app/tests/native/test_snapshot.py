import unittest
from dataclasses import replace
from app.contracts import immutable
from app.logseq.snapshot import SnapshotAcquirer
from app.logseq.native import PublicationIdentity,NativeDataError
import test_repository as fixture
from app.logseq.native import plain
class SnapshotTests(unittest.TestCase):
    def setUp(self):
        fixture.RepositoryTests.setUp(self)
        # Preserve observed raw entities/values; isolate a native subtree without
        # the fixture's intentionally unsupported embeds or provisional sources.
        roles=self.host.fixture['roles'];self.root=self.host.by_uuid[roles['blockPublication']];self.child=dict(self.host.by_uuid[roles['firstContent']]);self.child['parent']={'id':self.root['id']};self.child['page']=self.root['page'];self.host.rows[self.child['id']]=self.child
        schema=self.repo.schema();self.host.rows={**plain(schema.entities),self.root['id']:self.root,self.child['id']:self.child,self.host.by_uuid[roles['carrier']]['id']:self.host.by_uuid[roles['carrier']]};self.host.by_uuid={r['uuid']:r for r in self.host.rows.values()}
        # Synthetic subtree variant: remove host metadata refs whose targets
        # were not captured; real host closure is checked separately.
        for row in [self.root,self.child]:row['refs']=[r for r in row.get('refs',[]) if r['id'] in self.host.rows]
        self.identity=PublicationIdentity(self.gateway.session.graph_uuid,self.root['uuid'])
    def test_header_batches_fresh_ancestor_rows_and_follows_moves(self):
        from app.logseq.repository import DELETED_AT
        from unittest.mock import patch
        parent = self.host.by_uuid[self.host.fixture['roles']['carrier']]
        parent.pop('parent', None)
        self.root['parent'] = {'id': parent['id']}
        read = SnapshotAcquirer(self.repo).acquire_header
        first = read(self.identity)
        timings = {}
        with patch.object(self.repo, '_rows', wraps=self.repo._rows) as queries:
            second = read(self.identity, timings=timings)
        self.assertEqual(first.fingerprint, second.fingerprint)
        self.assertEqual(queries.call_count, 1)
        self.assertIn(parent['uuid'], queries.call_args.args[0])
        self.assertEqual(set(timings), {'graph checks', 'schema', 'publication and parents', 'decode and fingerprint'})
        parent[DELETED_AT] = 123
        with self.assertRaisesRegex(NativeDataError, 'PUBLICATION_TAG_REQUIRED'):
            read(self.identity)
        moved = dict(parent, id=990002, uuid='00000000-0000-4000-8000-000000990002')
        self.host.rows[moved['id']] = moved
        self.root['parent'] = {'id': moved['id']}
        with self.assertRaisesRegex(NativeDataError, 'PUBLICATION_TAG_REQUIRED'):
            read(self.identity)
        del moved[DELETED_AT]
        read(self.identity)
        with patch.object(self.repo, '_rows', wraps=self.repo._rows) as queries:
            read(self.identity)
        self.assertEqual(queries.call_count, 1)
        self.assertIn(moved['uuid'], queries.call_args.args[0])
        self.assertNotIn(parent['uuid'], queries.call_args.args[0])

    def test_consistent_raw_snapshot_is_immutable_and_preserves_order(self):
        snapshot=SnapshotAcquirer(self.repo).acquire(self.identity)
        self.assertEqual(snapshot.children[self.root['uuid']],(self.child['uuid'],));self.assertEqual(snapshot.attempts,1)
        with self.assertRaises(TypeError):snapshot.entities[self.child['id']]['title']='bad'
        before=snapshot.fingerprint;self.child['title']='Changed bytes';new=SnapshotAcquirer(self.repo).acquire(self.identity);self.assertNotEqual(before,new.fingerprint);self.assertNotEqual(snapshot.entities[self.child['id']]['title'],'Changed bytes')
    def test_concurrent_edit_retries_and_continuous_edits_fail_bounded(self):
        class Changing(SnapshotAcquirer):
            reads=0
            def _capture(this,*args):
                result=super(Changing,this)._capture(*args);this.reads+=1
                if this.reads==1:self.child['title']='Concurrent change'
                return result
        self.assertEqual(Changing(self.repo,verify_consistency=True).acquire(self.identity).attempts,2)
        class Unstable(SnapshotAcquirer):
            def _capture(this,*args):
                result=super(Unstable,this)._capture(*args);self.child['title']+='x';return result
        with self.assertRaisesRegex(NativeDataError,'SNAPSHOT_UNSTABLE'):Unstable(self.repo,max_attempts=2,verify_consistency=True).acquire(self.identity)
    def test_native_embed_preflight_never_expands_target(self):
        self.child['link']={'id':self.child['id']}
        with self.assertRaisesRegex(NativeDataError,'NATIVE_EMBED_UNSUPPORTED'):SnapshotAcquirer(self.repo).acquire(self.identity)

    def test_native_property_value_parent_is_not_an_outline_child(self):
        value={'id':99999,'uuid':'00000000-0000-0000-0000-000000009999','parent':{'id':self.root['id']},'order':self.child['order'],'title':'Hidden native value',':logseq.property/created-from-property':{'id':self.child['id']}}
        self.host.rows[value['id']]=value;self.host.by_uuid[value['uuid']]=value
        snapshot=SnapshotAcquirer(self.repo).acquire(self.identity)
        self.assertEqual(snapshot.children[self.root['uuid']],(self.child['uuid'],));self.assertNotIn(value['id'],snapshot.entities)
    def test_whole_page_read_keeps_only_owned_subtree_and_native_properties(self):
        outside={'id':99998,'uuid':'00000000-0000-0000-0000-000000009998','page':self.root['page'],'parent':self.root['parent'],'order':'zz','title':'Outside the publication','link':{'id':99998},':plugin.property.logseq-lecturer/logseq_lecturer_design_profile':{'id':99997}}
        self.host.rows[outside['id']]=outside
        snapshot=SnapshotAcquirer(self.repo).acquire(self.identity)
        self.assertNotIn(outside['id'],snapshot.entities)
        self.assertEqual(plain(snapshot.entities[self.child['id']]),self.child)
    def test_deep_outline_uses_one_page_query_per_pass_and_preserves_order(self):
        parent=self.child
        for index in range(20):
            row={'id':99000+index,'uuid':f'00000000-0000-0000-0000-{99000+index:012d}','page':self.root['page'],'parent':{'id':parent['id']},'order':'a0','title':str(index)}
            self.host.rows[row['id']]=row;parent=row
        queries=[];transport=self.gateway._transport
        def record(endpoint,method,args):
            if method=='logseq.DB.datascriptQuery' and ':block/page' in args[0]:queries.append(args[0])
            return transport(endpoint,method,args)
        self.gateway._transport=record;self.host.calls.clear()
        snapshot=SnapshotAcquirer(self.repo).acquire(self.identity)
        self.assertEqual(len(queries),1)
        self.assertIn(parent['id'],snapshot.entities)
        self.assertEqual(self.host.calls.count('logseq.App.checkCurrentIsDbGraph'),2)


class SlideReferenceSnapshotTests(unittest.TestCase):
    """Slide references are numbered on the full outline, before target filtering."""
    def setUp(self):SnapshotTests.setUp(self)
    def test_hidden_slide_keeps_its_reference_and_shifts_later_slides(self):
        schema=self.repo.schema();slide_type=schema.types['slide']['id'];rows=[]
        for index,(order,title) in enumerate((('b1','Hidden'),('b2','Visible'))):
            row={'id':98000+index,'uuid':f'00000000-0000-0000-0000-{98000+index:012d}','page':self.root['page'],'parent':{'id':self.root['id']},'order':order,'title':title,'tags':[{'id':slide_type}]}
            self.host.rows[row['id']]=row;self.host.by_uuid[row['uuid']]=row;rows.append(row)
        hidden=rows[0]['uuid']
        class Filtering(SnapshotAcquirer):
            def _included(this,row,schema):return row['uuid']!=hidden and super()._included(row,schema)
        snapshot=Filtering(self.repo,target='presentation').acquire(self.identity)
        self.assertNotIn(hidden,snapshot.children[self.root['uuid']])
        self.assertEqual(dict(snapshot.slide_references),{hidden:1,rows[1]['uuid']:2})

    def test_reference_projection_is_captured_when_root_is_filtered(self):
        schema = self.repo.schema()
        slide = {
            'id': 98000, 'uuid': '00000000-0000-0000-0000-000000098000',
            'page': self.root['page'], 'parent': {'id': self.root['id']}, 'order': 'b1',
            'title': 'Authored Slide', 'tags': [{'id': schema.types['slide']['id']}],
        }
        self.host.rows[slide['id']] = slide
        self.host.by_uuid[slide['uuid']] = slide

        class RootFiltered(SnapshotAcquirer):
            def _included(self, row, schema):
                return False

        snapshot = RootFiltered(self.repo, target='document').acquire(self.identity)
        self.assertEqual(snapshot.children[self.root['uuid']], ())
        self.assertEqual(snapshot.slide_references, {slide['uuid']: 1})
        self.assertNotIn(slide['id'], snapshot.entities)
        slide['title'] = 'Renamed hidden body'
        unchanged = RootFiltered(self.repo, target='document').acquire(self.identity)
        self.assertEqual(unchanged.fingerprint, snapshot.fingerprint)
        slide['order'] = 'b2'
        moved = RootFiltered(self.repo, target='document').acquire(self.identity)
        self.assertNotEqual(moved.fingerprint, snapshot.fingerprint)
        slide.pop('order')
        invalid = RootFiltered(self.repo, target='document').acquire(self.identity)
        self.assertEqual(invalid.slide_references, {})

class ForeignPublicationTagTests(SnapshotTests):
    """A publication class of another plugin namespace is not a Lecturer publication."""
    def _foreign_only(self):
        tag={'id':990001,'uuid':'00000000-0000-4000-8000-000000990001','ident':':plugin.class.other-plugin/Publication','title':'Publication'}
        self.host.rows[tag['id']]=tag;self.host.by_uuid[tag['uuid']]=tag
        self.root['tags']=[{'id':tag['id']}]
    def test_node_tagged_only_by_a_foreign_publication_class_requires_the_lecturer_tag(self):
        self._foreign_only()
        for capture in (lambda:SnapshotAcquirer(self.repo).acquire(self.identity),lambda:SnapshotAcquirer(self.repo).acquire_header(self.identity)):
            with self.assertRaisesRegex(NativeDataError,'PUBLICATION_TAG_REQUIRED'):capture()
    def test_untagged_node_requires_the_publication_tag(self):
        self.root['tags']=[]
        with self.assertRaisesRegex(NativeDataError,'PUBLICATION_TAG_REQUIRED'):SnapshotAcquirer(self.repo).acquire(self.identity)
    def test_no_diagnostic_names_an_unmigrated_graph(self):
        from app.authoring.diagnostic_text import MESSAGES
        self.assertFalse([code for code in MESSAGES if code.endswith('_NOT_MIGRATED')])
