"""slide-context-formatting, "Treat a link to a native asset block as its media"."""
import hashlib
from types import SimpleNamespace

from app.authoring.content import ContentParser
from app.authoring.models import AuthoringPublication, ContentNode, FieldValue
from app.authoring.generated import prepare_generated
from app.authoring.planner import TargetPlanner
from app.authoring.resolver import SettingsResolver
from app.authoring.structure import PublicationStructure
from app.logseq.assets import SnapshotAsset
from app.logseq.native import PublicationIdentity
from app.logseq.native_identity import field_ident

G = '00000000-0000-0000-0000-0000000000a0'
P = '00000000-0000-0000-0000-0000000000a1'
S = '00000000-0000-0000-0000-0000000000a2'
ASSET = '00000000-0000-0000-0000-0000000000a3'
TEXT = '00000000-0000-0000-0000-0000000000a4'
CAPTION = field_ident('figure_caption')
DATA = b'png bytes'


def asset_row(caption=None):
    row = {'id': 3, 'uuid': ASSET, 'title': 'grid.png', ':logseq.property.asset/type': 'png',
           ':logseq.property.asset/checksum': hashlib.sha256(DATA).hexdigest(), ':logseq.property.asset/size': len(DATA)}
    if caption is not None:
        row[CAPTION] = caption
    return row


def snapshot(*rows):
    asset = SnapshotAsset(ASSET, 'assets/grid.png', 'png', hashlib.sha256(DATA).hexdigest(), DATA, (ASSET,), native_uuid=ASSET)
    return SimpleNamespace(entities={row['id']: row for row in rows}, assets=(asset,), sources={},
                           schema=SimpleNamespace(types={}, properties={}))


def kinds(parts):
    return [(part.kind.value, part.text, part.target_uuid or part.asset_identity) for part in parts]


def test_a_link_to_an_uncaptioned_asset_block_is_its_media():
    link = {'id': 4, 'uuid': TEXT, 'title': '[A grid of squares]([[' + ASSET + ']])', 'refs': [{'id': 3}]}
    parts = ContentParser(snapshot(asset_row(), link)).parts(link)
    assert kinds(parts) == [('image', 'A grid of squares', ASSET)]


def test_a_reference_to_a_captioned_asset_block_is_a_figure_reference():
    text = {'id': 4, 'uuid': TEXT, 'title': 'See [[' + ASSET + ']] for the panel.', 'refs': [{'id': 3}]}
    parts = ContentParser(snapshot(asset_row('The plugin edits the graph.'), text)).parts(text)
    assert [part.kind.value for part in parts] == ['markdown', 'reference', 'markdown']
    assert parts[1].target_uuid == ASSET
    # The asset block itself is still its media.
    row = asset_row('The plugin edits the graph.')
    assert kinds(ContentParser(snapshot(row)).parts(row)) == [('image', 'grid.png', ASSET)]


def test_an_empty_caption_does_not_make_a_figure():
    link = {'id': 4, 'uuid': TEXT, 'title': '[[' + ASSET + ']]', 'refs': [{'id': 3}]}
    assert kinds(ContentParser(snapshot(asset_row('  '), link)).parts(link))[0][0] == 'image'


def plan(target, caption='The plugin edits the graph.', *, reference=True, key='figure_caption'):
    """A Slide with a captioned native asset block and, in a second Slide, a reference to it."""
    figure = ContentNode(ASSET, 'block', 'grid.png', fields={key: FieldValue('value', caption)})
    see = ContentNode(TEXT, 'block', 'See it')
    first = ContentNode(S, 'slide', 'Panel', children=(figure,))
    second = ContentNode('00000000-0000-0000-0000-0000000000a5', 'slide', 'Next', children=(see,) if reference else ())
    root = ContentNode(P, 'publication', 'Tour', children=(first, second))
    rows = {1: {'id': 1, 'uuid': P, 'title': 'Tour'}, 2: {'id': 2, 'uuid': S, 'title': 'Panel', 'parent': {'id': 1}},
            3: {**asset_row(), field_ident(key): caption, 'parent': {'id': 2}},
            5: {'id': 5, 'uuid': second.source_uuid, 'title': 'Next', 'parent': {'id': 1}},
            4: {'id': 4, 'uuid': TEXT, 'title': 'See [[' + ASSET + ']] for the panel.', 'refs': [{'id': 3}], 'parent': {'id': 5}}}
    publication = AuthoringPublication(PublicationIdentity(G, P), root, 'snapshot', 'fp')
    shot = snapshot(*rows.values())
    structure = PublicationStructure(publication, (), ())
    resolver = SettingsResolver(publication, target=target)
    return prepare_generated(TargetPlanner(shot, settings_for=resolver).plan(structure, target))


def planned(output, uuid):
    found = []
    def visit(node):
        if node.source.source_uuid == uuid:
            found.append(node)
        for child in (*node.children, *node.notes):
            visit(child)
    for root in output.roots:
        visit(root)
    return found[0]


def test_the_caption_of_an_asset_block_is_its_text_in_both_outputs():
    for target in ('presentation', 'document'):
        output = plan(target)
        figure = planned(output, ASSET)
        assert [part.kind.value for part in figure.source.parts] == ['image']
        caption = figure.settings['__caption_parts__']
        assert [part.kind.value for part in caption] == ['markdown'], target
        assert caption[0].text == 'The plugin edits the graph.'
        # The reference in the next Slide reads as the figure, not as the picture.
        see = planned(output, TEXT)
        assert 'image' not in [part.kind.value for part in see.source.parts]
        assert [part.text for part in see.source.parts if part.kind.value == 'reference'] == ['Figure 1']


def test_split_native_asset_keeps_one_image_and_only_the_document_figure_reference():
    for target in ('presentation', 'document'):
        output = plan(target, key='document_figure_caption')
        image = planned(output, ASSET)
        assert [p.kind.value for p in image.source.parts] == ['image']
        assert ('__figure__' in image.settings) == (target == 'document')
        link = planned(output, TEXT).source.parts[1]
        assert link.kind.value == 'reference'
        assert (link.text == 'Figure 1') == (target == 'document')


def test_snapshot_collects_media_inside_both_caption_values(tmp_path):
    from app.logseq.assets import NativeAssetReader
    from app.logseq.gateway import HostSession

    (tmp_path / 'assets').mkdir()
    row = {'uuid': ASSET, 'title': 'Chart'}
    for target in ('presentation', 'document'):
        (tmp_path / 'assets' / (target + '.png')).write_bytes(target.encode())
        row[field_ident(target + '_figure_caption')] = f'![Key](../assets/{target}.png)'
    assets = NativeAssetReader()(HostSession('epoch', G, str(tmp_path), '2.0.2', ()), {1: row}, {ASSET: ()})
    assert {item.data for item in assets} == {b'presentation', b'document'}
