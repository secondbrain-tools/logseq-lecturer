import copy,json,unittest
from types import SimpleNamespace
from app.authoring.native_adapter import NativeAdapter
from app.authoring.models import InvalidField
from app.logseq.native import plain,NativeDataError
import test_repository as fixture
class AdapterTests(unittest.TestCase):
    def setUp(self):
        fixture.RepositoryTests.setUp(self);schema=self.repo.schema();self.entities=plain(schema.entities)
        self.entities.update(copy.deepcopy(self.host.rows))
        # The real SDK capture expands numeric value nodes that the corresponding
        # raw pull only references. Both come from the same preserved graph.
        for capture in self.host.fixture['captures'].values():
            for value in capture['dto'].get('properties',{}).values():
                for raw in value if isinstance(value,list) else [value]:
                    if isinstance(raw,dict) and 'id' in raw and ':logseq.property/value' in raw:self.entities[raw['id']]=raw
        for key,raw in self.host.responses.items():
            if key.startswith('choice.'):self.entities[raw['id']]=raw
        self.snapshot=SimpleNamespace(schema=schema,entities=self.entities,children={});self.adapter=NativeAdapter(self.snapshot)
    def row(self,role):return copy.deepcopy(self.host.fixture['captures'][role]['raw'])
    def test_actual_tags_override_projection_and_conflicting_leaf_types_fail(self):
        raw=self.row('group');raw[':plugin.property.logseq-lecturer/logseq_lecturer_block_type']='stale projection'
        node,diagnostics=self.adapter.node(raw);self.assertEqual(node.kind,'group');self.assertNotIn('block_type',node.fields);self.assertIn('DERIVED_INPUT_IGNORED',[d.code for d in diagnostics])
        raw['tags'].append({'id':self.snapshot.schema.types['quote']['id']})
        with self.assertRaisesRegex(NativeDataError,'NATIVE_TYPE_CONFLICT'):self.adapter.node(raw)
    def test_renamed_choice_and_false_zero_are_canonical(self):
        node,_=self.adapter.node(self.row('group'));self.assertEqual(node.fields['view'].value,'card')
        changed=self.entities[self.host.fixture['captures']['renamedChoice']['raw']['id']];changed['title']='Another localized label';node,_=self.adapter.node(self.row('group'));self.assertEqual(node.fields['view'].value,'card')
        node,_=self.adapter.node(self.row('zeroFalse'));self.assertIs(node.fields['page_break'].value,False);self.assertEqual(node.fields['reveal_step'].value,0)
    def test_unknown_metadata_and_deferred_invalid_active_publisher_fields(self):
        row=self.row('firstContent');row[':plugin.property.other-plugin/random']='Allowed foreign metadata';row[':plugin.property.logseq-lecturer/unknown']='Unsupported own input'
        node,diagnostics=self.adapter.node(row);self.assertEqual([d.code for d in diagnostics],['UNKNOWN_PUBLISHER_FIELD'])
        row[':plugin.property.logseq-lecturer/logseq_lecturer_reveal_step']=-1;node,_=self.adapter.node(row);self.assertIsInstance(node.fields['reveal_step'],InvalidField)
    def test_native_missing_outputs_and_explicit_none_remain_distinct(self):
        missing,_=self.adapter.node(self.row('missingOutputs'));self.assertNotIn('outputs',missing.fields)
        presence=json.loads((fixture.ROOT/'tests/fixtures/logseq2/derived/M1-01-result.json').read_text())
        node,_=self.adapter.node(presence['captures']['disabled']);self.assertEqual(node.fields['outputs'].value,())

    def test_old_question_view_and_tip_tone_retain_independent_identities(self):
        row=self.row('group')
        for index,(key,value) in enumerate([('view','question'),('tone','tip')],start=800001):
            field=self.adapter.fields[key]
            choice=next(c for c in field['choices'] if c['key']==value)
            owner=self.snapshot.schema.properties[key]['id']
            self.entities[index]={'id':index,'uuid':choice['uuid'],'closed-value-property':[{'id':owner}]}
            row[':plugin.property.logseq-lecturer/'+field['apiKey']]={'id':index}
        before=copy.deepcopy(row)
        node,diagnostics=self.adapter.node(row)
        self.assertNotIn('view',node.fields)
        self.assertEqual(node.fields['tone'].value,'tip')
        self.assertIn(('RETIRED_CHOICE','view'),[(d.code,d.message) for d in diagnostics])
        self.assertEqual(row,before)

    def test_media_inputs_replaced_by_media_size_are_retired(self):
        # unify-media-sizing: stored values stay in the graph, are not converted and never become effective.
        row=self.row('firstContent');keys=('media_width','media_height','presentation_media_autoscale')
        for key in keys:row[':plugin.property.logseq-lecturer/logseq_lecturer_'+key]='80%'
        node,diagnostics=self.adapter.node(row)
        for key in keys:self.assertNotIn(key,node.fields)
        self.assertEqual(sorted(d.message for d in diagnostics if d.code=='RETIRED_INPUT'),sorted(keys))
        self.assertTrue(all(d.severity=='warning' for d in diagnostics if d.code=='RETIRED_INPUT'))
        self.assertEqual(row[':plugin.property.logseq-lecturer/logseq_lecturer_media_width'],'80%')
    def test_foreign_choice_owner_and_retired_inputs_never_become_effective(self):
        row=self.row('group');choice=self.entities[self.host.fixture['captures']['renamedChoice']['raw']['id']]
        choice['closed-value-property']=[];choice[':logseq.property/created-from-property']={'id':-1}
        node,_=self.adapter.node(row);self.assertIsInstance(node.fields['view'],InvalidField);self.assertIn('OWNER_MISMATCH',node.fields['view'].code)
        key=':plugin.property.logseq-lecturer/logseq_lecturer_legacy_properties';row[key]='not parsed as text properties'
        node,diagnostics=self.adapter.node(row);self.assertNotIn('legacy_properties',node.fields);self.assertIn('RETIRED_INPUT',[d.code for d in diagnostics]);self.assertEqual(row[key],'not parsed as text properties')

if __name__=='__main__':unittest.main()
