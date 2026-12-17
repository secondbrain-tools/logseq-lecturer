"""Render Suite Default decks for the browser checks of shipped font families (change ship-fonts-with-themes).

Each variant is a complete generated Presentation, written to <output>/<variant>,
rendered with the real catalog, composition resolver, materializer, font binding
(`bind_font_families`, which reads the files through the bounded compiler worker)
and PresentationRenderer from the editable template sources in template-modules.
The Themes are written to <output>/catalog. The repository holds no licensed
font file besides Source Sans Pro, so the Theme `campus` ships copies of it.
"""
from datetime import datetime, timezone
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
SOURCE_SANS = ROOT.parent.parent / 'template-modules/templates/suite-default/template/reveal-theme/fonts/source-sans-pro'
sys.path[:0] = [str(ROOT), str(ROOT / 'tests/native')]

from app.authoring.generated import prepare_generated
from app.authoring.styling import ExportClock, available_families, theme_values
from app.native_processor import bind_font_families
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer
from html_fixture import node, plan

CAMPUS_FILES = ('source-sans-pro-regular.ttf', 'source-sans-pro-semibold.ttf')
THEMES = {
    # Ships Source Sans Pro itself and uses it for body text.
    'campus': ("extends: default\nauthoring-defaults:\n  theme_font: Source Sans Pro\n"
               "include-paths: [fonts/source-sans-pro-regular.ttf, fonts/source-sans-pro-semibold.ttf]\n"
               "fonts:\n  Source Sans Pro: [fonts/source-sans-pro-regular.ttf, fonts/source-sans-pro-semibold.ttf]\n"),
    # Body text in DejaVu Sans, headings in Source Sans Pro.
    'headed': "extends: default\nauthoring-defaults:\n  theme_font: DejaVu Sans\ntokens:\n  font-heading: Source Sans Pro\n",
    # A heading family that is not shipped.
    'georgia': "extends: default\ntokens:\n  font-heading: Georgia\n",
}
# Variant name: (Theme, whether the paragraph contains a character that Source Sans Pro lacks).
VARIANTS = {'default': ('default', False), 'campus': ('campus', False), 'campus-glyph': ('campus', True),
            'headed': ('headed', False), 'georgia': ('georgia', False)}


def write_themes(catalog):
    for identifier, body in THEMES.items():
        source = catalog / 'themes' / identifier
        source.mkdir(parents=True, exist_ok=True)
        (source / 'manifest.yaml').write_text(
            f'id: {identifier}\ntype: theme\nappearance-interface: suite-appearance-v1\n' + body)
    (catalog / 'themes/campus/fonts').mkdir(exist_ok=True)
    for name in CAMPUS_FILES:
        shutil.copyfile(SOURCE_SANS / name, catalog / 'themes/campus/fonts' / name)


def deck(glyph):
    text = 'Plain words and **bold words**' + (' ☺' if glyph else '') + '.'
    return [node('first', 'chapter', 'Fonts', children=[
        node('body', 'slide', 'A standard Slide', children=[node('paragraph', text=text)])])]


def render(output, variant, *, resolver, materializer):
    theme, glyph = VARIANTS[variant]
    composition = resolver.resolve(PageHeaderSelection(template='suite-default', theme=theme),
                                   requested_output='presentation')
    snapshot = materializer.capture(composition)
    bundle = snapshot_bundle(snapshot)
    entry = composition.template.entrypoints['presentation']
    defaults = {**composition.authoring_defaults, 'transition': 'none'}
    planned = plan(deck(glyph), template_defaults=defaults)
    theme_defaults = {'theme.' + key[6:]: value for key, value in defaults.items() if key.startswith('theme_')}
    families = available_families(bind_font_families(composition.font_declarations, bundle))
    rendered = PresentationRenderer(resource_bundle=bundle).render(
        prepare_generated(planned), template_source=bundle[entry], template_name=entry,
        template_id=composition.template.id, interactive=True,
        theme=theme_values(theme_defaults, composition.theme_tokens, families),
        title_slide_styles=composition.template.title_slide_styles,
        title_slide_style_fallback=composition.title_slide_style_fallback,
        presentation_edge=composition.template.presentation_edge,
        clock=ExportClock(datetime(2026, 12, 14, tzinfo=timezone.utc), 'UTC'))
    directory = output / variant
    files = snapshot_bundle(snapshot.with_generated({**rendered.resources, 'index.html': rendered.html.encode()}))
    for path, data in files.items():
        target = directory / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)


def build(output):
    write_themes(output / 'catalog')
    catalog = TemplateCatalog.discover_native([ROOT.parent.parent / 'template-modules', output / 'catalog'])
    options = {'resolver': TemplateCompositionResolver(catalog),
               'materializer': TemplateMaterializer(cache_dir=output / 'cache')}
    for variant in VARIANTS:
        render(output, variant, **options)


if __name__ == '__main__':
    build(Path(sys.argv[1]))
