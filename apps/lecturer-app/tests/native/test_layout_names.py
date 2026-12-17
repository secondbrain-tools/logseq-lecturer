"""The authoring contract names each layout once (openspec authoring-ribbons, "Name each layout once";
change clarify-layouts-tools-and-keys)."""
from app.contracts import load_contracts

NAMES = {'flow': 'Flow', 'stack': 'Stack', 'columns': 'Columns', 'rows': 'Rows',
         'split-x': 'Side by side', 'split-y': 'Top and bottom', 'centered-stack': 'Centered stack'}


def test_every_layout_field_names_the_layouts_alike():
    contract = load_contracts(verify_hashes=True)['authoring-contract.json']
    fields = [f for f in contract['fields'] if any(c['key'] == 'split-x' for c in f.get('choices', ()))]
    assert sorted(f['key'] for f in fields) == ['default_block_layout', 'default_slide_layout', 'document_layout', 'layout_common', 'slide_layout']
    for field in fields:
        for choice in field['choices']:
            if choice['key'] in NAMES:
                assert choice['label'] == NAMES[choice['key']], (field['key'], choice['key'])
    assert contract['schemaVersion'] >= 21
