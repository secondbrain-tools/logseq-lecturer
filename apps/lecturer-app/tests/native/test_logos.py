"""Logos of a Template's slots (change place-logos-in-template-slots)."""
import io
import json
import re
from dataclasses import replace
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace

import pytest
from PIL import Image

from html_fixture import node, plan, uuid
from app.authoring.logos import LogoBlock, logo_for
from app.authoring.styling import ExportClock, TokenError, theme_values, token_declarations
from app.logseq.native import NativeDataError
from app.native_processor import NativeProcessor
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer

PUBLIC = Path(__file__).resolve().parents[4] / 'template-modules'
MARK = b'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40"/></svg>'


def png():
    stream = io.BytesIO()
    Image.new('RGB', (4, 2), '#00305e').save(stream, 'PNG')
    return stream.getvalue()


# --- The rule: which logo a slot shows ----------------------------------------------------------------

def block(name, use='all', slides='all'):
    return LogoBlock(name, name, use, slides, name)


THEME = {'logo': 'old', 'logo-title': None, 'logo-title-dark': None, 'logo-corner': 'corner', 'logo-corner-dark': None}


@pytest.mark.parametrize('slot, scheme, theme, expected', [
    ('title', 'light', {'logo': 'old'}, 'old'),                      # a Template without logo tokens
    ('corner', 'light', {'logo': 'old'}, None),
    ('title', 'dark', THEME, 'old'), ('corner', 'light', THEME, 'corner'), ('corner', 'dark', THEME, 'corner'),
    ('title', 'light', {**THEME, 'logo-title': 'new'}, 'new'), ('title', 'dark', {**THEME, 'logo-title': 'new'}, 'new'),
    ('title', 'light', {**THEME, 'logo-title-dark': 'white'}, 'old'), ('title', 'dark', {**THEME, 'logo-title-dark': 'white'}, 'white'),
    ('corner', 'dark', {**THEME, 'logo-corner-dark': 'white'}, 'white'), ('corner', 'light', {}, None)])
def test_the_logo_of_a_theme(slot, scheme, theme, expected):
    assert logo_for(slot, scheme, (), theme) == expected


@pytest.mark.parametrize('slot, scheme, blocks, expected', [
    ('corner', 'light', [block('a')], 'a'), ('title', 'dark', [block('a')], 'a'),
    ('corner', 'light', [block('a', use='title')], 'corner'),        # no block matches: the Theme's logo
    ('corner', 'dark', [block('a'), block('b', slides='dark')], 'b'), ('corner', 'light', [block('a'), block('b', slides='dark')], 'a'),
    ('corner', 'dark', [block('a', use='corner'), block('b', slides='dark')], 'b'),   # light or dark comes before the slot
    ('corner', 'dark', [block('a', slides='dark'), block('b', use='corner', slides='dark')], 'b'),
    ('title', 'light', [block('a'), block('b', use='title'), block('c', use='title')], 'b')])
def test_the_more_specific_block_replaces_the_logo_of_the_theme(slot, scheme, blocks, expected):
    assert logo_for(slot, scheme, blocks, THEME) == expected


def test_a_template_without_a_corner_shows_a_block_on_the_title_slide_only():
    assert logo_for('title', 'light', [block('a')], {'logo': None}) == 'a'
    assert logo_for('corner', 'light', [block('a')], {'logo': None}) is None


# --- Image tokens of a Theme ---------------------------------------------------------------------------

def write_theme(root, name, tokens, *, files=None, extends='default', declared=None, extra=''):
    folder = root / 'themes' / name
    folder.mkdir(parents=True)
    files = {'logos/mark.svg': MARK} if files is None else files
    for path, data in files.items():
        (folder / path).parent.mkdir(parents=True, exist_ok=True)
        (folder / path).write_bytes(data)
    (folder / 'manifest.yaml').write_text(
        f'id: {name}\ntype: theme\nextends: {extends}\nappearance-interface: suite-appearance-v1\n'
        f'include-paths: {json.dumps(list(files) if declared is None else declared)}\ntokens: {json.dumps(tokens)}\n{extra}')


def slides(variant=None):
    return [node('title', 'slide', 'Signals', {'slide_type': 'title'}), node('one', 'slide', 'Sampling theorem'),
            node('dark', 'slide', 'Aliasing', {'slide_variant': 'inverse'}), node('bare', 'slide', 'Photo', {'hide_chrome': True})]


def generate(tmp_path, theme, *, target='presentation', blocks=(), media=None, settings=None):
    """Run the real composition, capture and _payload, as Generate does."""
    catalog = TemplateCatalog.discover_native([PUBLIC, tmp_path])
    composition = TemplateCompositionResolver(catalog).resolve(PageHeaderSelection(theme=theme), requested_output=target)
    captured = TemplateMaterializer(cache_dir=tmp_path / ('cache-' + target)).capture(composition)
    planned = plan(slides(), target=target)
    prepared = SimpleNamespace(plan=planned, logos=tuple(blocks), resolver=SimpleNamespace(
        theme=lambda families=None: theme_values({'theme.background': '#ffffff', 'theme.text': '#20252b', **(settings or {})},
                                                 composition.theme_tokens, families)))
    clock = ExportClock(datetime(2026, 12, 15, tzinfo=timezone.utc), 'UTC')
    generated, entry, _ = NativeProcessor._payload(None, prepared, composition, captured, media or {}, {}, clock,
                                                   clock.metadata(planned.publication.root, {}), uuid('generation'))
    return generated[entry if target == 'presentation' else 'main.typ'].decode(), generated, captured


def corner_logos(html):
    return [re.findall(r'class="suite-logo" src="([^"]+)" alt=""', part) for part in html.split('<section ')[1:]]


def title_logo(html):
    return re.findall(r'class="pub-theme-logo" src="([^"]+)" alt=""', html)


def test_a_logo_token_names_a_file_and_has_no_default():
    [found] = token_declarations({'logo-corner': {'type': 'image', 'outputs': ['presentation']}}, ('presentation',))
    assert (found.type, found.default) == ('image', None)
    with pytest.raises(TokenError):
        token_declarations({'logo-corner': {'type': 'image', 'default': 'logos/mark.svg'}}, ('presentation',))


def test_replace_a_logo_in_a_derived_theme(tmp_path):
    write_theme(tmp_path, 'campus', {'logo-corner': 'logos/mark.svg'})
    write_theme(tmp_path, 'campus-anniversary', {'logo-corner': 'logos/mark-50.png'}, files={'logos/mark-50.png': png()}, extends='campus')
    base, _, _ = generate(tmp_path, 'campus')
    derived, generated, captured = generate(tmp_path, 'campus-anniversary')
    assert corner_logos(base) == [[], ['themes/campus/logos/mark.svg'], ['themes/campus/logos/mark.svg'], []]
    location = 'themes/campus-anniversary/logos/mark-50.png'
    assert corner_logos(derived) == [[], [location], [location], []]
    assert 'mark.svg' not in derived
    assert snapshot_bundle(captured)[location] == png()
    # The location reaches the Template as data, not as a CSS property.
    assert json.loads(generated['resources/theme.json'])['tokens']['logo-corner'] == location
    assert '--pub-token-logo-corner:' not in derived and '--pub-token-logo-corner-height:40px' in derived


@pytest.mark.parametrize('code, files, declared, value', [
    ('THEME_TOKEN_FILE_UNDECLARED', None, [], 'logos/mark.svg'),
    ('THEME_TOKEN_FILE_UNSUPPORTED', {'logos/mark.gif': b'GIF89a'}, None, 'logos/mark.gif'),
    ('THEME_TOKEN_FILE_UNSUPPORTED', {'logos/mark.svg': b'<html/>'}, None, 'logos/mark.svg'),
    ('THEME_TOKEN_FILE_UNSUPPORTED', {'logos/mark.png': b'no image'}, None, 'logos/mark.png')])
def test_name_a_file_that_cannot_be_used(tmp_path, code, files, declared, value):
    from app.authoring.diagnostic_text import describe
    from app.authoring.diagnostics import Diagnostic
    write_theme(tmp_path, 'campus', {'logo-corner': value}, files=files, declared=declared)
    with pytest.raises(NativeDataError) as caught:
        generate(tmp_path, 'campus')
    assert caught.value.code == code
    assert caught.value.params == {'theme': 'campus', 'token': 'logo-corner', 'file': value}
    text = describe(Diagnostic(code, 'g', 'p', params=caught.value.params))
    assert all(name in text.summary + text.explanation for name in ('campus', 'logo-corner', value))


def test_name_a_file_that_is_missing(tmp_path):
    write_theme(tmp_path, 'campus', {'logo-corner': 'logos/gone.svg'}, declared=['logos/mark.svg', 'logos/gone.svg'])
    with pytest.raises(Exception, match='gone.svg|THEME_TOKEN_FILE_MISSING'):
        generate(tmp_path, 'campus')


@pytest.mark.parametrize('value', ['../mark.svg', '/etc/mark.svg', '', 4])
def test_a_path_outside_the_theme_is_no_value(tmp_path, value):
    write_theme(tmp_path, 'campus', {'logo-corner': value})
    with pytest.raises(Exception, match='THEME_TOKEN_INVALID'):
        generate(tmp_path, 'campus')


def test_try_to_set_a_logo_by_text(tmp_path):
    write_theme(tmp_path, 'campus', {'logo-corner': 'logos/mark.svg'})
    with pytest.raises(NativeDataError) as caught:
        generate(tmp_path, 'campus', settings={'theme.extensions': {'logo-corner': 'assets/mark.svg'}})
    assert caught.value.code == 'THEME_TOKEN_INVALID'
    assert (caught.value.field, caught.value.params['token']) == ('theme_extensions', 'logo-corner')


def test_keep_a_theme_that_ships_a_logo_today(tmp_path):
    write_theme(tmp_path, 'campus', {}, extra='resources:\n  presentation-logo: logos/mark.svg\n  document-logo: logos/mark.svg\n')
    html, _, _ = generate(tmp_path, 'campus')
    assert title_logo(html) == ['themes/campus/logos/mark.svg'] and not any(corner_logos(html))
    typst, _, _ = generate(tmp_path, 'campus', target='document')
    assert '#image("themes/campus/logos/mark.svg", width:20%)' in typst


def test_the_profile_replaces_the_logo_of_the_theme_in_both_outputs(tmp_path):
    write_theme(tmp_path, 'campus', {'logo-corner': 'logos/mark.svg'},
                extra='resources:\n  presentation-logo: logos/mark.svg\n  document-logo: logos/mark.svg\n')
    media = {'m': {'url': 'assets/m.svg', 'path': 'assets/m.svg', 'documentPath': 'assets/m.pdf'}, 'w': {'url': 'assets/w.svg', 'path': 'assets/w.svg'}}
    blocks = [LogoBlock(uuid('m'), 'm'), LogoBlock(uuid('w'), 'w', slides='dark')]
    html, _, _ = generate(tmp_path, 'campus', blocks=blocks, media=media)
    assert title_logo(html) == ['assets/m.svg'] and corner_logos(html) == [[], ['assets/m.svg'], ['assets/w.svg'], []]
    typst, _, _ = generate(tmp_path, 'campus', target='document', blocks=blocks, media=media)
    assert '#image("assets/m.pdf", width:20%)' in typst and 'mark.svg' not in typst
    only_title, _, _ = generate(tmp_path, 'campus', blocks=[replace(blocks[0], use='title')], media=media)
    assert title_logo(only_title) == ['assets/m.svg'] and corner_logos(only_title)[1] == ['themes/campus/logos/mark.svg']


def test_the_logo_example_of_the_user_guide_works_as_printed(tmp_path):
    """user-doc/themes.md, "Ship a logo with a Theme", merged into the campus example as the page describes."""
    import yaml
    page = (PUBLIC.parent / 'user-doc/themes.md').read_text()
    blocks = re.findall(r'```yaml\n(.*?)```', page, flags=re.S)
    manifest = yaml.safe_load(next(b for b in blocks if b.startswith('id: campus')))
    manifest.update(yaml.safe_load(next(b for b in blocks if 'logo-corner' in b)))
    folder = tmp_path / 'themes/campus'
    for path in manifest['include-paths']:
        (folder / path).parent.mkdir(parents=True, exist_ok=True)
        (folder / path).write_bytes(MARK)
    (folder / 'manifest.yaml').write_text(yaml.safe_dump(manifest))
    html, _, _ = generate(tmp_path, 'campus')
    assert corner_logos(html) == [[], ['themes/campus/logos/mark.svg'], ['themes/campus/logos/mark-white.svg'], []]


# --- Logo blocks of a Design profile in the graph --------------------------------------------------------

PREFIX = ':plugin.property.logseq-lecturer/'


@pytest.fixture
def graph(request):
    """The repository double of test_target_snapshot with a Design profile and the type Logo."""
    from app.contracts import load_contracts
    from test_target_snapshot import TargetSnapshotTests
    case = TargetSnapshotTests()
    case.setUp()
    request.addfinalizer(case.doCleanups)
    contract = load_contracts()['authoring-contract.json']
    kind = next(item for item in contract['types'] if item['key'] == 'logo')
    tags = case.host.by_uuid
    types = {item['key']: tags.get(item['uuid']) for item in contract['types']}

    def insert(title, **row):
        key = max(case.host.rows) + 1
        row = {'id': key, 'uuid': row.pop('uuid', uuid(f'row-{key}')), 'title': title, **row}
        case.host.rows[key] = case.host.by_uuid[row['uuid']] = row
        return row

    logo = insert('ll.DesignProfile.Logo', uuid=kind['uuid'], ident=':plugin.class.logseq-lecturer/logo',
                  **{':logseq.property.class/extends': [{'id': types['block']['id']}]})
    case.host.responses['logseq.Editor.getAllTags'].append(logo)
    for key in ('logo_use', 'logo_slides'):
        case.add_choice_field(key)
    pointer = insert('logseq_lecturer_design_profile', ident=PREFIX + 'logseq_lecturer_design_profile',
                     **{':logseq.property/type': 'node', 'cardinality': ':db.cardinality/one'})
    case.host.responses['logseq.Editor.getAllProperties'].append(pointer)
    profile = insert('Lecture design', name='lecture design', tags=[{'id': types['design-profile']['id']}])
    tags[case.roles['publication']][PREFIX + 'logseq_lecturer_design_profile'] = {'id': profile['id']}
    count = iter('abcdefgh')

    def child(title, parent=profile, tagged=True, data=None, **choices):
        row = insert(title, parent={'id': parent['id']}, page={'id': profile['id']}, order='a' + next(count), refs=[],
                     tags=[{'id': logo['id']}] if tagged else [])
        for key, choice in choices.items():
            case.choice(row, key, choice)
        return row

    def asset(name, data=MARK):
        path = case.directory / 'assets' / name
        path.parent.mkdir(exist_ok=True)
        path.write_bytes(data)
        return f'![Mark](../assets/{name})'

    from app.logseq.target_snapshot import TargetSnapshotBuilder
    return SimpleNamespace(case=case, child=child, asset=asset, insert=insert, logo=logo, profile=profile,
                           prepare=lambda target='presentation': TargetSnapshotBuilder(case.repo, case.compositions).prepare(case.identity, target))


def test_read_the_logo_blocks_and_ignore_other_children(graph):
    plain = graph.prepare().snapshot
    graph.child('Used in the winter term', tagged=False)
    noted = graph.prepare()
    assert noted.snapshot.fingerprint == plain.fingerprint and noted.logos == ()
    mark = graph.child(graph.asset('mark.svg'))
    white = graph.child(graph.asset('white.svg', MARK.replace(b'<rect', b'<rect fill="#fff"')), logo_use='corner', logo_slides='dark')
    found = graph.prepare()
    assert [(b.source_uuid, b.use, b.slides) for b in found.logos] == [(mark['uuid'], 'all', 'all'), (white['uuid'], 'corner', 'dark')]
    assert {a.logical_address for a in found.snapshot.assets} >= {'assets/mark.svg', 'assets/white.svg'}
    assert {mark['uuid'], white['uuid']} <= {d.identity for d in found.snapshot.dependencies}
    assert 'winter term' not in str([root.source.title for root in found.plan.roots]) and not found.report.errors


def test_a_changed_logo_changes_the_sources_of_the_publication(graph):
    mark = graph.child(graph.asset('mark.svg'))
    first = graph.prepare().snapshot.fingerprint
    graph.asset('mark.svg', MARK.replace(b'80', b'90'))
    second = graph.prepare().snapshot.fingerprint
    graph.case.choice(mark, 'logo_use', 'title')
    third = graph.prepare().snapshot.fingerprint
    del graph.case.host.rows[mark['id']]
    assert len({first, second, third, graph.prepare().snapshot.fingerprint}) == 4


def test_a_native_asset_block_is_a_logo(graph):
    import hashlib
    row = graph.child('mark')
    row.update({':logseq.property.asset/type': 'svg', ':logseq.property.asset/checksum': hashlib.sha256(MARK).hexdigest(),
                ':logseq.property.asset/size': len(MARK)})
    (graph.case.directory / 'assets' / f'{row["uuid"]}.svg').write_bytes(MARK)
    [found] = graph.prepare().logos
    assert found.asset == row['uuid']


@pytest.mark.parametrize('make', [
    lambda g: g.child(g.asset('a.svg') + ' ' + g.asset('b.svg')), lambda g: g.child('The mark of the university'),
    lambda g: g.child(g.asset('a.svg') + ' of the university'), lambda g: g.child('![Film](../assets/film.mp4)')])
@pytest.mark.parametrize('target', ['presentation', 'document'])
def test_a_logo_block_holds_exactly_one_image(graph, make, target):
    row = make(graph)
    with pytest.raises(NativeDataError) as caught:
        graph.prepare(target)
    assert (caught.value.code, caught.value.source_uuid) == ('LOGO_SINGLE_IMAGE_REQUIRED', row['uuid'])


def test_a_logo_block_has_no_content_below_it(graph):
    mark = graph.child(graph.asset('a.svg'))
    graph.child('', parent=mark, tagged=False)          # an empty line that the author left
    assert len(graph.prepare().logos) == 1
    graph.child('A second line', parent=mark, tagged=False)
    with pytest.raises(NativeDataError) as caught:
        graph.prepare()
    assert (caught.value.code, caught.value.source_uuid) == ('LOGO_SINGLE_IMAGE_REQUIRED', mark['uuid'])


@pytest.mark.parametrize('target', ['presentation', 'document'])
def test_leave_a_logo_block_inside_a_slide(graph, target):
    slide = graph.case.host.by_uuid[graph.case.roles['slide1']]
    stray = graph.insert(graph.asset('stray.svg'), parent={'id': slide['id']}, page=slide['page'], order='zz', refs=[], tags=[{'id': graph.logo['id']}])
    found = graph.prepare(target)
    notices = [d for d in found.report.diagnostics if d.code == 'LOGO_OUTSIDE_DESIGN_PROFILE']
    assert [(d.node_uuid, d.severity) for d in notices] == [(stray['uuid'], 'warning')]
    assert not any(a.logical_address == 'assets/stray.svg' for a in found.snapshot.assets) and found.logos == ()
