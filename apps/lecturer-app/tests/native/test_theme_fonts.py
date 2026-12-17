"""Font families that a Template or Theme ships (change ship-fonts-with-themes)."""
import threading
from pathlib import Path

import pytest

from app.compiler_process import read_font_faces
from app.logseq.native import NativeDataError

ROOT = Path(__file__).parents[2]
SUITE = ROOT.parents[1] / 'template-modules/templates/suite-default'
SOURCE_SANS = SUITE / 'template/reveal-theme/fonts/source-sans-pro'


def test_read_the_faces_of_the_shipped_files_through_the_bounded_worker():
    files = sorted(SOURCE_SANS.glob('*.ttf'))
    faces = read_font_faces(files)
    assert {Path(path).name: found for path, found in faces.items()} == {
        'source-sans-pro-regular.ttf': (('Source Sans Pro', 400, 'normal'),),
        'source-sans-pro-italic.ttf': (('Source Sans Pro', 400, 'italic'),),
        'source-sans-pro-semibold.ttf': (('Source Sans Pro', 600, 'normal'),),
        'source-sans-pro-semibolditalic.ttf': (('Source Sans Pro', 600, 'italic'),),
    }


def test_a_file_that_is_no_font_reports_no_face(tmp_path):
    fake = tmp_path / 'not-a-font.ttf'
    fake.write_text('This is text, not a font.')
    assert read_font_faces([fake]) == {str(fake.resolve()): ()}


def test_reading_stops_at_its_limits(tmp_path):
    fake = tmp_path / 'other.ttf'
    fake.write_bytes(b'\0' * 64)
    cancel = threading.Event()
    cancel.set()
    with pytest.raises(NativeDataError) as error:
        read_font_faces([fake], cancel=cancel)
    assert error.value.code == 'GENERATION_CANCELLED'
    with pytest.raises(ValueError):
        read_font_faces([fake], timeout=0)


# --- Declare, bind and use families (slices 2 and 3) -------------------------------------------

import json
import re
import shutil
import subprocess
from datetime import datetime, timezone
from types import SimpleNamespace

from app.authoring.styling import ExportClock, available_families, theme_values
from app.compiler_process import compile_bounded
from app.native_processor import NativeProcessor, bind_font_families, font_directories
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer
from app.template_architecture.resolver import TemplateValidationError

PUBLIC = ROOT.parents[1] / 'template-modules'
FILES = {'regular': 'source-sans-pro-regular.ttf', 'bold': 'source-sans-pro-semibold.ttf',
         'italic': 'source-sans-pro-italic.ttf'}


def write_theme(root, theme_id, *, extends='default', family='Source Sans Pro', files=('regular', 'bold'),
                font=None, extra=''):
    """A Theme that ships copies of the Source Sans Pro files under fonts/."""
    folder = root / 'themes' / theme_id
    (folder / 'fonts').mkdir(parents=True, exist_ok=True)
    paths = []
    for kind in files:
        name = FILES.get(kind, kind)
        if kind in FILES:
            shutil.copyfile(SOURCE_SANS / name, folder / 'fonts' / name)
        paths.append('fonts/' + name)
    text = (f'id: {theme_id}\ntype: theme\nextends: {extends}\nappearance-interface: suite-appearance-v1\n'
            f'include-paths: {json.dumps(paths)}\nfonts:\n  {json.dumps(family)}: {json.dumps(paths)}\n')
    if font:
        text += f'authoring-defaults:\n  theme_font: {json.dumps(font)}\n'
    (folder / 'manifest.yaml').write_text(text + extra)
    return folder


def resolve(root, theme_id, output='presentation'):
    catalog = TemplateCatalog.discover_native([PUBLIC] + ([root] if (root / 'themes').exists() else []))
    return TemplateCompositionResolver(catalog).resolve(PageHeaderSelection(theme=theme_id), requested_output=output)


def families_of(tmp_path, composition):
    captured = TemplateMaterializer(cache_dir=tmp_path / 'cache').capture(composition)
    return captured, available_families(bind_font_families(composition.font_declarations, snapshot_bundle(captured)))


def generate(tmp_path, composition, settings, target):
    """Run the real _payload with the composition's Theme values, as Generate does."""
    from html_fixture import node, plan
    captured = TemplateMaterializer(cache_dir=tmp_path / ('cache-' + target)).capture(composition)
    target_plan = plan([node('s', 'slide', 'Fonts', children=[
        node('p', text='Plain words and **bold words**. Outline ☺ Slides')])], target=target)
    prepared = SimpleNamespace(plan=target_plan, logos=(), resolver=SimpleNamespace(
        theme=lambda families=None: theme_values(settings, composition.theme_tokens, families)))
    clock = ExportClock.start()
    metadata = clock.metadata(target_plan.publication.root, {})
    generated, _, diagnostics = NativeProcessor._payload(None, prepared, composition, captured, None, {}, clock,
                                                         metadata, '17c07884-b8f3-4e9a-9792-c9609353b280')
    return captured, generated, diagnostics


def compile_pdf(tmp_path, captured, generated):
    directory = tmp_path / 'document'
    for name, data in {**snapshot_bundle(captured), **generated}.items():
        path = directory / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    pdf = compile_bounded(directory / 'main.typ', root=directory, timestamp=datetime.now(timezone.utc),
                          font_directories=font_directories(generated))
    (tmp_path / 'main.pdf').write_bytes(pdf)
    return subprocess.run(['pdffonts', str(tmp_path / 'main.pdf')], capture_output=True, text=True, check=True).stdout


def test_use_a_themes_family_in_the_document(tmp_path):
    write_theme(tmp_path, 'campus', font='Source Sans Pro')
    composition = resolve(tmp_path, 'campus', 'document')
    captured, generated, diagnostics = generate(tmp_path, composition, {'theme.font': 'Source Sans Pro'}, 'document')
    source = generated['main.typ'].decode()
    assert '#set text(font:("Source Sans Pro","DejaVu Sans",))' in source
    assert sorted(name for name in generated if name.startswith('resources/theme-fonts/')) == [
        'resources/theme-fonts/0/source-sans-pro-regular.ttf', 'resources/theme-fonts/0/source-sans-pro-semibold.ttf']
    fonts = compile_pdf(tmp_path, captured, generated)
    # Regular and bold text from the shipped files; ☺, which Source Sans Pro lacks, from DejaVu Sans.
    assert re.search(r'SourceSansPro-Regular', fonts) and re.search(r'SourceSansPro-Semibold', fonts)
    assert 'DejaVuSans' in fonts
    assert not [d for d in diagnostics if 'FONT' in d['code']]


def test_the_document_ignores_a_family_installed_on_the_machine(tmp_path):
    """Without the Theme's files the PDF keeps DejaVu Sans, even where Source Sans Pro is installed."""
    composition = resolve(tmp_path, 'default', 'document')
    captured, generated, diagnostics = generate(tmp_path, composition, {'theme.font': 'Helvetica Neue'}, 'document')
    assert '#set text(font:("Helvetica Neue"' not in generated['main.typ'].decode()
    [notice] = [d for d in diagnostics if d['code'] == 'DOCUMENT_THEME_FONT_FALLBACK']
    assert notice['params']['family'] == 'Helvetica Neue'
    assert 'SourceSansPro' not in compile_pdf(tmp_path, captured, generated)


def test_name_a_family_that_is_not_shipped(tmp_path):
    composition = resolve(tmp_path, 'default', 'presentation')
    _, generated, diagnostics = generate(tmp_path, composition, {'theme.font': 'Helvetica Neue'}, 'presentation')
    [notice] = [d for d in diagnostics if d['code'] == 'HTML_THEME_FONT_FALLBACK']
    assert notice['params'] == {'family': 'Helvetica Neue', 'available': 'DejaVu Sans, DejaVu Sans Mono, Source Sans 3, Source Sans Pro'}
    assert '--pub-font:"DejaVu Sans"' in generated['index.html'].decode()


def test_use_a_themes_family_in_the_presentation(tmp_path):
    write_theme(tmp_path, 'campus', family='Campus Sans Test', files=('regular',), extra='')
    (tmp_path / 'themes/campus/manifest.yaml').write_text(
        (tmp_path / 'themes/campus/manifest.yaml').read_text().replace('"Campus Sans Test"', '"Source Sans Pro"'))
    composition = resolve(tmp_path, 'campus', 'presentation')
    _, generated, diagnostics = generate(tmp_path, composition, {'theme.font': 'Source Sans Pro'}, 'presentation')
    html = generated['index.html'].decode()
    assert ('@font-face{font-family:"Source Sans Pro";src:url("themes/campus/fonts/source-sans-pro-regular.ttf");'
            'font-weight:400;font-style:normal;font-display:block}') in html
    assert '--pub-font:"Source Sans Pro","DejaVu Sans"' in html
    assert not [d for d in diagnostics if 'FONT' in d['code']]


def test_reject_a_file_of_another_family(tmp_path):
    write_theme(tmp_path, 'campus', family='Campus Sans')
    composition = resolve(tmp_path, 'campus')
    with pytest.raises(NativeDataError) as error:
        families_of(tmp_path, composition)
    assert error.value.code == 'FONT_FAMILY_MISMATCH'
    assert error.value.params == {'artifact': 'campus', 'family': 'Campus Sans',
                                  'file': 'source-sans-pro-regular.ttf', 'found': 'Source Sans Pro'}


def test_reject_a_file_that_is_no_font(tmp_path):
    folder = write_theme(tmp_path, 'campus', files=('broken.ttf',))
    (folder / 'fonts/broken.ttf').write_text('no font')
    with pytest.raises(NativeDataError) as error:
        families_of(tmp_path, resolve(tmp_path, 'campus'))
    assert error.value.code == 'FONT_FILE_UNSUPPORTED' and error.value.params['file'] == 'broken.ttf'


def test_reject_a_declared_file_that_was_not_captured(tmp_path):
    write_theme(tmp_path, 'campus')
    composition = resolve(tmp_path, 'campus')
    with pytest.raises(NativeDataError) as error:
        bind_font_families(composition.font_declarations, {})
    assert error.value.code == 'FONT_FILE_MISSING' and error.value.params['artifact'] == 'campus'


@pytest.mark.parametrize('family, files', [
    ('DejaVu Sans', '["fonts/source-sans-pro-regular.ttf"]'),
    ('Campus Sans', '["fonts/not-included.ttf"]'),
    ('Campus Sans', '["fonts/source-sans-pro-regular.woff2"]'),
    ('Campus Sans', '[]'),
    ('Campus Sans', '"fonts/source-sans-pro-regular.ttf"'),
])
def test_reject_an_invalid_declaration(tmp_path, family, files):
    folder = write_theme(tmp_path, 'campus')
    text = (folder / 'manifest.yaml').read_text().split('fonts:\n')[0]
    (folder / 'manifest.yaml').write_text(text + f'fonts:\n  {json.dumps(family)}: {files}\n')
    with pytest.raises(TemplateValidationError) as error:
        resolve(tmp_path, 'campus')
    assert error.value.code == 'FONT_DECLARATION_INVALID'
    assert error.value.params == {'artifact': 'campus', 'family': family}


def test_replace_a_family_in_a_derived_theme(tmp_path):
    write_theme(tmp_path, 'campus', family='Source Sans Pro', files=('regular', 'bold'))
    write_theme(tmp_path, 'campus-2027', extends='campus', family='Source Sans Pro', files=('italic',))
    _, base = families_of(tmp_path / 'a', resolve(tmp_path, 'campus'))
    _, derived = families_of(tmp_path / 'b', resolve(tmp_path, 'campus-2027'))
    assert [face.path for face in base['Source Sans Pro']] == [
        'themes/campus/fonts/source-sans-pro-regular.ttf', 'themes/campus/fonts/source-sans-pro-semibold.ttf']
    assert [face.path for face in derived['Source Sans Pro']] == ['themes/campus-2027/fonts/source-sans-pro-italic.ttf']


# --- Suite Default (slice 4) ---------------------------------------------------------------------

def test_print_a_handout_in_the_font_of_the_slides(tmp_path):
    composition = resolve(tmp_path, 'default', 'document')
    captured, generated, diagnostics = generate(tmp_path, composition, {'theme.font': 'Source Sans Pro'}, 'document')
    assert '#set text(font:("Source Sans Pro","DejaVu Sans",))' in generated['main.typ'].decode()
    fonts = compile_pdf(tmp_path, captured, generated)
    assert 'SourceSansPro-Regular' in fonts and 'SourceSansPro-Semibold' in fonts
    assert not [d for d in diagnostics if 'FONT' in d['code']]


def test_keep_both_defaults(tmp_path):
    slides = resolve(tmp_path, 'default', 'presentation')
    _, html, notices = generate(tmp_path, slides, {}, 'presentation')
    html = html['index.html'].decode()
    assert '--pub-font' not in html.split('</style>')[0] and '--pub-token-font-heading' not in html
    assert '@font-face{font-family:"Source Sans Pro";src:url("template/reveal-theme/fonts/source-sans-pro/source-sans-pro-regular.ttf")' in html
    document = resolve(tmp_path, 'default', 'document')
    captured, generated, more = generate(tmp_path, document, {}, 'document')
    # The PDF has a family of its own (improve-pdf-readability, test_document_look.py).
    fonts = compile_pdf(tmp_path, captured, generated)
    assert 'SourceSans3-Regular' in fonts and 'SourceSansPro' not in fonts
    assert not [d for d in notices + more if 'FONT' in d['code']]


def test_set_a_heading_font_for_slides(tmp_path):
    folder = tmp_path / 'themes/headed'
    folder.mkdir(parents=True)
    (folder / 'manifest.yaml').write_text('id: headed\ntype: theme\nextends: default\nappearance-interface: suite-appearance-v1\n'
                                          'tokens:\n  font-heading: Source Sans Pro\n')
    composition = resolve(tmp_path, 'headed', 'presentation')
    _, generated, diagnostics = generate(tmp_path, composition, {'theme.font': 'DejaVu Sans'}, 'presentation')
    html = generated['index.html'].decode()
    assert '--pub-token-font-heading:"Source Sans Pro","DejaVu Sans"' in html
    assert '--pub-font:"DejaVu Sans"' in html
    assert not [d for d in diagnostics if 'FONT' in d['code']]


def test_name_a_heading_font_that_is_not_shipped(tmp_path):
    folder = tmp_path / 'themes/georgia'
    folder.mkdir(parents=True)
    (folder / 'manifest.yaml').write_text('id: georgia\ntype: theme\nextends: default\nappearance-interface: suite-appearance-v1\n'
                                          'tokens:\n  font-heading: Georgia\n')
    composition = resolve(tmp_path, 'georgia', 'presentation')
    _, generated, diagnostics = generate(tmp_path, composition, {}, 'presentation')
    assert '--pub-token-font-heading' not in generated['index.html'].decode()
    [notice] = [d for d in diagnostics if d['code'] == 'HTML_THEME_FONT_FALLBACK']
    assert notice['field'] == 'token.font-heading'
    assert notice['params'] == {'family': 'Georgia', 'available': 'DejaVu Sans, DejaVu Sans Mono, Source Sans 3, Source Sans Pro'}


def test_the_font_example_of_the_user_guide_declares_its_family(tmp_path):
    """user-doc/themes.md: the `fonts` example, merged into the campus example as the page describes."""
    import yaml
    page = (ROOT.parents[1] / 'user-doc/themes.md').read_text()
    blocks = page.split('save this as `themes/campus/manifest.yaml`', 1)[1].split('```yaml\n')
    manifest = yaml.safe_load(blocks[1].split('```', 1)[0])
    [fonts] = [block.split('```', 1)[0] for block in blocks[2:] if 'fonts:' in block.split('```', 1)[0]]
    manifest.update(yaml.safe_load(fonts))
    folder = tmp_path / 'themes/campus'
    folder.mkdir(parents=True)
    (folder / 'manifest.yaml').write_text(yaml.safe_dump(manifest))
    composition = resolve(tmp_path, 'campus')
    [campus] = [d for d in composition.font_declarations if d.family == 'Campus Sans']
    assert campus.files == ('themes/campus/fonts/CampusSans-Regular.ttf', 'themes/campus/fonts/CampusSans-Bold.ttf')
