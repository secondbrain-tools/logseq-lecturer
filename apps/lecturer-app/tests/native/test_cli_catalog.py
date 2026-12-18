"""V3: catalog listings equal the desktop menus; Copy template from the command line."""
import yaml

from app.config import YamlConfig
from app.state import AppState
from app.ui.ui_calls import UiCalls
from catalog_roots import FIXTURE_CATALOG, PUBLIC_CATALOG
from cli_fixture import run_json, write_settings


def configured(tmp_path):
    roots = [str(PUBLIC_CATALOG), str(FIXTURE_CATALOG)]
    return write_settings(tmp_path, yaml.safe_dump({'templates': {'root-directories': roots, 'only-custom-directories': True}}))


def test_theme_template_and_app_preset_sets_equal_the_desktop_menus(tmp_path):
    path = configured(tmp_path)
    themes, presets, templates = UiCalls(YamlConfig(str(path)), AppState()).get_desktop_composition_choices()
    for output in ('presentation', 'document'):
        assert [i['id'] for i in run_json('themes', 'list', '--output', output, config=path)[1]['result']['items']] == themes[output]
        assert [i['id'] for i in run_json('templates', 'list', '--output', output, config=path)[1]['result']['items']] == templates[output]
    assert [i['id'] for i in run_json('app-presets', 'list', config=path)[1]['result']['items']] == presets


def test_document_only_theme_is_not_offered_for_slides(tmp_path):
    path = configured(tmp_path)
    document = {i['id'] for i in run_json('themes', 'list', '--output', 'document', config=path)[1]['result']['items']}
    slides = {i['id'] for i in run_json('themes', 'list', '--output', 'presentation', config=path)[1]['result']['items']}
    assert 'fixture-document' in document and 'fixture-document' not in slides
    assert 'fixture-banner' in slides and 'fixture-banner' not in document


def test_catalog_show_reports_type_outputs_parent_and_root(tmp_path):
    path = configured(tmp_path)
    code, data, _ = run_json('catalog', 'show', 'fixture-banner', config=path)
    [item] = data['result']['items']
    assert code == 0 and item['type'] == 'theme' and item['outputs'] == ['presentation']
    assert item['parent'] == 'default' and item['root'] == str(FIXTURE_CATALOG)
    assert run_json('catalog', 'show', 'no-such', config=path)[0] == 1


def test_copy_template_adds_the_root_and_lists_the_copy(tmp_path):
    path = write_settings(tmp_path)
    target = tmp_path / 'templates'
    code, data, _ = run_json('templates', 'copy', 'suite-default', 'course-look', '--to', str(target), '--add-root',
                             config=path)
    assert code == 0 and (target / 'templates/course-look').is_dir() and data['result']['rootAdded']
    assert data['result']['manifest'] == str(target / 'templates/course-look/manifest.yaml')
    notice = (target / 'templates/course-look/template/LICENSE').read_text()
    assert 'Logseq Lecturer contributors' in notice and 'Paweł Kuna' in notice
    assert 'Hakim El Hattab' in notice
    saved = yaml.safe_load(path.read_text())['templates']
    assert saved['root-directories'] == [str(target)] and saved['only-custom-directories'] is False
    listed = [i['id'] for i in run_json('templates', 'list', config=path)[1]['result']['items']]
    assert 'course-look' in listed and 'suite-default' in listed
    assert run_json('templates', 'copy', 'suite-default', 'course-look', '--to', str(target), config=path)[0] == 2


def test_look_up_what_a_theme_can_set(tmp_path):
    path = configured(tmp_path)
    code, data, _ = run_json('catalog', 'show', 'suite-default', config=path)
    [item] = data['result']['items']
    assert code == 0
    assert item['tokens'] == [
        {'name': 'accent-secondary', 'type': 'color', 'outputs': ['presentation'], 'default': None,
         'description': 'Colour of marks that point at one thing. The accent is used when it is unset.'},
        {'name': 'document-font', 'type': 'font', 'outputs': ['document'], 'default': 'Source Sans 3',
         'description': "Family of the PDF's text. The field Theme font is used instead when it is set."},
        {'name': 'document-page-margin', 'type': 'length', 'outputs': ['document'], 'default': '25mm',
         'description': 'Distance between the edges of a PDF page and its text.'},
        {'name': 'document-text-size', 'type': 'length', 'outputs': ['document'], 'default': '11pt',
         'description': "Size of the PDF's body text."},
        {'name': 'font-heading', 'type': 'font', 'outputs': ['presentation'], 'default': None,
         'description': "Family of Slide titles and headings. Body text's family is used when it is unset."},
        {'name': 'inverse-accent', 'type': 'color', 'outputs': ['presentation'], 'default': None,
         'description': 'Accent of an inverse Slide. A mix of the accent and the inverse text colour is used when it is unset.'},
        {'name': 'inverse-background', 'type': 'color', 'outputs': ['presentation'], 'default': None,
         'description': "Background of an inverse Slide. The Theme's text colour is used when it is unset."},
        {'name': 'inverse-text', 'type': 'color', 'outputs': ['presentation'], 'default': None,
         'description': "Text colour of an inverse Slide. The Theme's background colour is used when it is unset."},
        {'name': 'logo-corner', 'type': 'image', 'outputs': ['presentation'], 'default': None,
         'description': 'Logo at the top right of every other Slide.'},
        {'name': 'logo-corner-dark', 'type': 'image', 'outputs': ['presentation'], 'default': None,
         'description': 'Logo at the top right of every other dark Slide. The other corner logo is used when it is unset.'},
        {'name': 'logo-corner-height', 'type': 'length', 'outputs': ['presentation'], 'default': '40px',
         'description': 'Height of the corner logo on the 1600 x 900 slide canvas.'},
        {'name': 'logo-title', 'type': 'image', 'outputs': ['presentation'], 'default': None,
         'description': "Logo of a Title Slide. The Theme's logo resource is used when it is unset."},
        {'name': 'logo-title-dark', 'type': 'image', 'outputs': ['presentation'], 'default': None,
         'description': 'Logo of a dark Title Slide. The logo of a Title Slide is used when it is unset.'},
        {'name': 'slide-inset', 'type': 'length', 'outputs': ['presentation'], 'default': '56px',
         'description': 'Distance between the left and right edge of a Slide and its content.'},
        {'name': 'slide-text-size', 'type': 'length', 'outputs': ['presentation'], 'default': '36px',
         'description': 'Size of body text on the 1600 x 900 slide canvas.'},
    ]


def test_look_up_what_a_theme_can_set_as_text(tmp_path):
    from cli_fixture import run
    path = configured(tmp_path)
    code, text, _ = run('catalog', 'show', 'suite-default', config=path)
    assert code == 0
    assert '  Token accent-secondary: color, presentation, no default' in text
    assert '  Token slide-inset: length, presentation, default 56px' in text
    assert '  Token slide-text-size: length, presentation, default 36px' in text


def test_look_up_what_a_theme_sets(tmp_path):
    source = tmp_path / 'local/themes/campus'
    source.mkdir(parents=True)
    (source / 'manifest.yaml').write_text('id: campus\ntype: theme\nextends: default\n'
                                          'appearance-interface: suite-appearance-v1\ntokens:\n  slide-text-size: 34px\n')
    roots = [str(PUBLIC_CATALOG), str(tmp_path / 'local')]
    path = write_settings(tmp_path, yaml.safe_dump({'templates': {'root-directories': roots, 'only-custom-directories': True}}))
    code, data, _ = run_json('catalog', 'show', 'campus', config=path)
    [item] = data['result']['items']
    assert code == 0 and item['tokens'] == [{'name': 'slide-text-size', 'value': '34px'}]
    # A Template's declaration list and an artifact without tokens report an empty list.
    assert run_json('catalog', 'show', 'fixture-banner', config=configured(tmp_path))[1]['result']['items'][0]['tokens'] == []


def test_look_up_the_fonts_of_a_template(tmp_path):
    from cli_fixture import run
    path = configured(tmp_path)
    [item] = run_json('catalog', 'show', 'suite-default', config=path)[1]['result']['items']
    prefix = 'template/reveal-theme/fonts/source-sans-pro/source-sans-pro-'
    assert item['fonts'] == [{'family': 'Source Sans Pro', 'files': [
        prefix + 'regular.ttf', prefix + 'italic.ttf', prefix + 'semibold.ttf', prefix + 'semibolditalic.ttf']},
        {'family': 'Source Sans 3', 'files': [
            f'template/fonts/source-sans-3/SourceSans3-{face}.ttf' for face in ('Regular', 'It', 'Bold', 'BoldIt')]}]
    code, text, _ = run('catalog', 'show', 'suite-default', config=path)
    assert code == 0 and '  Font Source Sans Pro: 4 files' in text
    assert run_json('catalog', 'show', 'fixture-banner', config=path)[1]['result']['items'][0]['fonts'] == []
