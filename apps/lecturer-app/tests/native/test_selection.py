import unittest
from app.state import AppState
from app.logseq.selection import NativeSelection
from app.logseq.native import PublicationIdentity,NativeDataError
import test_repository as fixture
class SelectionTests(unittest.TestCase):
    def setUp(self):
        fixture.RepositoryTests.setUp(self)
        # Add actual same-graph choice captures from the native HTTP probe.
        for key,value in self.host.responses.items():
            if key.startswith('choice.'):
                raw={**value,**value.get('properties',{})};self.host.rows[raw['id']]=raw;self.host.by_uuid[raw['uuid']]=raw
    def test_duplicate_labels_are_independently_selectable_and_group_order_is_native(self):
        catalog=NativeSelection(self.repo).refresh();roles=self.host.fixture['roles'];graph=self.gateway.session.graph_uuid
        a=PublicationIdentity(graph,roles['blockPublication']).key;b=PublicationIdentity(graph,roles['duplicatePublication']).key
        self.assertNotEqual(catalog.option(a).label,catalog.option(b).label)
        key=PublicationIdentity(graph,roles['publicationGroup']).key
        self.assertEqual(catalog.publications('presentation',[key]),[a,PublicationIdentity(graph,roles['publication']).key])
        state=AppState(selected_presentations=[a,b]);self.assertEqual(state.selected_presentations,[a,b])
        self.host.by_uuid[roles['blockPublication']]['title']='Renamed';catalog.refresh();self.assertEqual(catalog.option(a).title,'Renamed');self.assertEqual(state.selected_presentations,[a,b])
    def test_old_names_reset_with_notice_and_graph_keys_never_alias(self):
        state=AppState(state_version=1,selected_presentations=['Old name'],selected_groups=['Old group'],export_directory='/tmp/export')
        self.assertEqual(state.selected_presentations,[]);self.assertTrue(state.selection_notice);self.assertEqual(state.export_directory,'/tmp/export')
        with self.assertRaises(NativeDataError):state.update_selected_presentations(['Old name'])
        catalog=NativeSelection(self.repo).refresh();key=next(iter(catalog.options));other=PublicationIdentity('10000000-0000-0000-0000-000000000003',NativeSelection.identity(key).publication_uuid).key
        self.assertNotEqual(key,other)
        with self.assertRaisesRegex(NativeDataError,'SELECTION_GRAPH_MISMATCH'):catalog.option(other)

    def test_output_filter_reads_native_choices_and_saved_state_version(self):
        import json,tempfile
        from pathlib import Path
        from unittest.mock import patch
        from app.contracts import load_contracts
        uuid=self.host.fixture['roles']['publication'];raw=self.host.by_uuid[uuid]
        field=next(f for f in load_contracts()['authoring-contract.json']['fields'] if f['key']=='outputs')
        none=next(c for c in field['choices'] if c['key']=='none');choice=next(v for v in self.host.rows.values() if v['uuid']==none['uuid'])
        raw[':plugin.property.logseq-lecturer/logseq_lecturer_outputs']=[{'id':choice['id']}]
        catalog=NativeSelection(self.repo).refresh();key=PublicationIdentity(self.gateway.session.graph_uuid,uuid).key
        self.assertNotIn(key,catalog.publications('presentation'));self.assertNotIn(key,catalog.publications('document'))
        with tempfile.TemporaryDirectory() as directory,patch.object(AppState,'get_state_file_path',return_value=Path(directory)/'state.json'):
            old={'selected_presentations':['Old title'],'export_directory':'/tmp/export'}
            (Path(directory)/'state.json').write_text(json.dumps(old));loaded=AppState.load_from_file();self.assertEqual(loaded.selected_presentations,[]);self.assertTrue(loaded.selection_notice)
            loaded.update_selected_presentations([key]);self.assertTrue(loaded.save_to_file());restored=AppState.load_from_file();self.assertEqual(restored.selected_presentations,[key]);self.assertIsNone(restored.selection_notice);self.assertEqual(restored.state_version,2)

if __name__=='__main__':unittest.main()
