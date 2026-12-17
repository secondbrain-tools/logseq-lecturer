import json,unittest
from app.contracts import load_contracts
from app.authoring.sources import normalize_source,normalize_registry
from app.logseq.native import NativeDataError,plain
class SourceTests(unittest.TestCase):
    def test_shared_extension_vectors(self):
        for vector in load_contracts()['source-record-contract.json']['vectors']:
            raw=plain(vector['input'])
            if vector.get('error'):
                with self.assertRaisesRegex(NativeDataError,vector['error']):normalize_source(raw,raw['graphUuid'])
            else:self.assertEqual(plain(normalize_source(raw,raw['graphUuid'])['issued']),plain(vector['expectedIssued']))
    def test_registry_collision_and_ordered_literal_names(self):
        graph='00000000-0000-0000-0000-000000000001';raw=dict(uuid='00000000-0000-0000-0000-000000000002',graphUuid=graph,type='misc',title='A',citation_key='Shared',contributors=[dict(uuid='00000000-0000-0000-0000-000000000003',role='author',organization='Research Group')])
        value=normalize_source(raw,graph);self.assertEqual(value['authors'][0]['organization'],'Research Group');self.assertEqual(value['warnings'],())
        with self.assertRaisesRegex(NativeDataError,'SOURCE_KEY_COLLISION'):normalize_registry([raw,{**raw,'uuid':'00000000-0000-0000-0000-000000000004'}],graph)
if __name__=='__main__':unittest.main()

class NativeSourceFixtureTests(unittest.TestCase):
    def test_all_six_real_native_source_records_match_extension_oracle(self):
        from pathlib import Path
        from types import SimpleNamespace
        from app.logseq.repository import SchemaBindings
        from app.logseq.snapshot import SourceRecordInput
        from app.authoring.sources import read_sources
        root=Path(__file__).resolve().parents[2];manifest=json.loads((root/'tests/fixtures/logseq2/source-manifest.json').read_text());fixture=json.loads((root/manifest['fixture']['path']).read_text())
        entities={}
        for values in ['captures','tagDefinitions','propertyDefinitions','choiceDefinitions','referencedValues']:
            for raw in fixture[values].values():
                if isinstance(raw,dict) and 'id' in raw:entities[raw['id']]=raw
        sources={}
        for kind in fixture['normalized']:
            raw=fixture['captures'][kind];contributors=tuple(sorted([r for r in fixture['captures'].values() if r.get('parent',{}).get('id')==raw['id'] and r.get('uuid') in fixture['contributorOrder']],key=lambda r:r['order']))
            sources[raw['uuid']]=SourceRecordInput(raw['uuid'],raw,contributors)
        snapshot=SimpleNamespace(schema=SchemaBindings(entities,fixture['tagDefinitions'],fixture['propertyDefinitions'],fixture['choiceDefinitions']),entities=entities,sources=sources,identity=SimpleNamespace(graph_uuid=fixture['graphUuid']))
        records=read_sources(snapshot)
        self.assertEqual({r['type'] for r in records.values()},set(fixture['normalized']))
        for expected in fixture['normalized'].values():self.assertEqual(plain(records[expected['uuid']]),expected)
