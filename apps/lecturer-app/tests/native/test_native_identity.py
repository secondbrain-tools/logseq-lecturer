import json
from pathlib import Path

from app.logseq import native_identity as ni

ROOT = Path(__file__).resolve().parents[2]


def test_namespace_matches_the_packaged_authoring_contract():
    contract = json.loads((ROOT / 'app/contracts/authoring-contract.json').read_text())
    assert contract['pluginId'] == ni.PLUGIN_ID
    keys = [field['apiKey'] for field in contract['fields']]
    assert keys and all(key == ni.KEY_PREFIX + field['key'] for key, field in zip(keys, contract['fields']))


def test_idents_are_built_in_the_lecturer_namespace():
    assert ni.field_ident('title') == ':plugin.property.logseq-lecturer/logseq_lecturer_title'
    assert ni.property_ident('logseq_lecturer_title') == ni.field_ident('title')
    assert ni.is_property_ident(ni.field_ident('title'))
    assert not ni.is_property_ident(':plugin.property.other-plugin/other_title')
    assert ni.local_name('logseq_lecturer_title') == 'title'
