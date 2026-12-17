"""Default block view and tone apply to text blocks only.

Behavior: openspec block-type-defaults (change apply-settings-and-sources-as-authored). The planner
tests run the real planner and settings resolver for both outputs.
"""
import pytest

from app.authoring.models import AuthoringPublication, ContentNode, ContentPart, FieldValue
from app.authoring.resolver import SettingsResolver
from app.logseq.native import PublicationIdentity
from html_fixture import node, plan, uuid

DEFAULTS = {'default_block_view': 'callout', 'default_block_tone': 'info'}


def look(planned):
    return planned.settings['appearance.view'], planned.settings['appearance.tone']


def find(output, key):
    found = []

    def visit(planned):
        if planned.source.source_uuid == uuid(key):
            found.append(planned)
        for child in (*planned.children, *planned.notes):
            visit(child)
    for root in output.roots:
        visit(root)
    assert len(found) == 1, key
    return found[0]


def content(target, **fields):
    rows = [node(f'row{r}', 'group', f'LABEL-{r}', children=[node(f'cell-{r}-{c}', text=f'VALUE-{r}-{c}') for c in range(2)]) for r in range(2)]
    children = [
        node('paragraph', text='A paragraph.'),
        node('table', 'table', 'A table', children=rows),
        node('picture', text='', parts=[ContentPart('image', '', asset_identity='picture.png', block=True)]),
        node('code', text='', parts=[ContentPart('code', 'print(1)', language='python', block=True)], fields=fields.get('code')),
        node('formula', text='', parts=[ContentPart('math', 'x^2', block=True)]),
        node('inline-code', text='Run', parts=[ContentPart('markdown', 'Run '), ContentPart('code', 'make'), ContentPart('markdown', ' now.')]),
    ]
    return plan([node('slide', 'slide', 'Slide', children=children)], root_fields=DEFAULTS, target=target)


@pytest.mark.parametrize('target', ['presentation', 'document'])
def test_a_paragraph_takes_the_default_and_a_cell_does_not(target):
    output = content(target)
    assert look(find(output, 'paragraph')) == ('callout', 'info')
    for key in ('cell-0-0', 'cell-1-1', 'row0', 'row1'):
        assert look(find(output, key)) == ('plain', 'neutral'), key


@pytest.mark.parametrize('target', ['presentation', 'document'])
def test_a_picture_code_and_formula_keep_plain(target):
    output = content(target)
    for key in ('picture', 'code', 'formula'):
        assert look(find(output, key)) == ('plain', 'neutral'), key


@pytest.mark.parametrize('target', ['presentation', 'document'])
def test_a_local_view_still_applies_and_text_with_inline_code_is_a_text_block(target):
    output = content(target, code={'view': 'card'})
    assert look(find(output, 'code'))[0] == 'card'
    assert look(find(output, 'inline-code')) == ('callout', 'info')


def test_the_design_profile_default_follows_the_same_rule():
    graph, publication, profile = (f'00000000-0000-0000-0000-00000000000{i}' for i in (1, 2, 3))
    root = ContentNode(publication, 'publication', 'Title')
    design = ContentNode(profile, 'design-profile', 'Profile', fields={key: FieldValue('value', value) for key, value in DEFAULTS.items()})
    resolver = SettingsResolver(AuthoringPublication(PublicationIdentity(graph, publication), root, 'snapshot', 'fp'), target='document', profile=design)
    table = ContentNode('00000000-0000-0000-0000-000000000004', 'table', 'Table')
    text = ContentNode('00000000-0000-0000-0000-000000000005', 'block', 'Text')
    code = ContentNode('00000000-0000-0000-0000-000000000006', 'block', '', parts=(ContentPart('code', 'x', block=True),))
    assert resolver.resolve(text, (root,)).values['appearance.view'] == 'callout'
    assert resolver.resolve(text, (root, table)).values['appearance.view'] == 'plain'
    assert resolver.resolve(code, (root,)).values['appearance.tone'] == 'neutral'
    # The table keeps its own default view.
    assert resolver.resolve(table, (root,)).values['appearance.view'] == 'table-plain'
