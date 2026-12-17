"""An unset Publication value of Document heading numbering takes the Design profile's value.

Behavior: openspec document-heading-numbering, "Number headings in document outline order"
(change apply-settings-and-sources-as-authored). Real resolver, planner, renderer and Typst.
"""
from app.authoring.generated import prepare_generated
from html_fixture import node, plan
from test_document_renderer import compile_plan

OUTLINE = [
    node('alpha', 'chapter', 'Alpha Chapter', children=[node('one', 'slide', 'First Section')]),
    node('beta', 'chapter', 'Beta Chapter', children=[node('two', 'slide', 'Second Section')]),
]
TITLES = ('Alpha Chapter', 'First Section', 'Beta Chapter', 'Second Section')


def headings(tmp_path, **kwargs):
    document = prepare_generated(plan(OUTLINE, target='document', **kwargs))
    _, visible = compile_plan(document, tmp_path)
    lines = [line.strip() for line in visible.splitlines()]
    return [next((line for line in lines if line.endswith(title)), None) for title in TITLES]


def test_the_publication_takes_the_numbering_of_its_design_profile(tmp_path):
    found = headings(tmp_path, profile_fields={'document_heading_numbering': 'sections'})
    assert found == ['1 Alpha Chapter', '1.1 First Section', '2 Beta Chapter', '2.1 Second Section']


def test_the_publication_keeps_its_own_value(tmp_path):
    found = headings(tmp_path, root_fields={'document_heading_numbering': 'none'},
                     profile_fields={'document_heading_numbering': 'sections'})
    assert found == list(TITLES)


def test_the_contract_gives_the_field_publication_and_design_profile_scopes():
    from app.contracts import load_contracts
    contract = load_contracts(verify_hashes=True)['authoring-contract.json']
    field = next(f for f in contract['fields'] if f['key'] == 'document_heading_numbering')
    assert list(field['semantics']['defaultScopes']) == ['publication', 'design-profile']
    assert contract['schemaVersion'] >= 20
