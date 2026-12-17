"""Render Suite Default decks for the browser checks of its Theme tokens (change declare-theme-tokens).

Each variant is a complete generated Presentation, written to <output>/<variant>,
rendered with the real catalog, composition resolver, materializer and
PresentationRenderer from the editable template sources in template-modules.
The Themes that set tokens are written to <output>/catalog and discovered with
the public catalog, as a lecturer's local Themes are.
"""
from datetime import datetime, timezone
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / 'tests/native')]

from app.authoring.generated import prepare_generated
from app.authoring.styling import ExportClock, theme_values
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer
from html_fixture import node, plan

THEMES = {
    'larger': "extends: default\ntokens:\n  slide-text-size: 40px\n",
    'wider': "extends: default\ntokens:\n  slide-inset: 84px\n",
    'marked': "extends: default\nauthoring-defaults:\n  theme_accent: '#245b78'\ntokens:\n  accent-secondary: '#c8102e'\n",
    'own-base': ("authoring-defaults:\n  theme_accent: '#245b78'\n  theme_text: '#20252b'\n"
                 "  theme_background: '#ffffff'\n"),
}
VARIANTS = ('default', *THEMES)


def write_themes(catalog):
    for identifier, body in THEMES.items():
        source = catalog / 'themes' / identifier
        source.mkdir(parents=True, exist_ok=True)
        (source / 'manifest.yaml').write_text(
            f'id: {identifier}\ntype: theme\nappearance-interface: suite-appearance-v1\n' + body)


def deck():
    root = {'date_mode': 'fixed', 'publication_date': '2026-12-14', 'chapter_start_mode': 'roadmap',
            'chapter_start_highlight': True}
    slides = [
        node('title', 'slide', 'Signals and Systems', {'slide_type': 'title', 'title_slide_style': 'plain'}),
        node('first', 'chapter', 'Signals', children=[
            node('body', 'slide', 'A standard Slide', children=[
                node('paragraph', text='A paragraph with [a link](https://example.org).'),
                node('card', text='A Card', fields={'view': 'card'}, children=[node('card-text', text='Inside the Card.')]),
            ]),
        ]),
        node('second', 'chapter', 'Systems', children=[node('second-slide', 'slide', 'Another Slide')]),
    ]
    return slides, root


def render(output, variant, *, resolver, materializer):
    composition = resolver.resolve(PageHeaderSelection(template='suite-default', theme=variant),
                                   requested_output='presentation')
    snapshot = materializer.capture(composition)
    bundle = snapshot_bundle(snapshot)
    entry = composition.template.entrypoints['presentation']
    defaults = {**composition.authoring_defaults, 'transition': 'none'}
    slides, root = deck()
    planned = plan(slides, root_fields=root, template_defaults=defaults)
    # The Theme's colours and tokens, as the settings resolver supplies them without a Design profile.
    theme_defaults = {'theme.' + key[6:]: value for key, value in defaults.items() if key.startswith('theme_')}
    rendered = PresentationRenderer(resource_bundle=bundle).render(
        prepare_generated(planned), template_source=bundle[entry], template_name=entry,
        template_id=composition.template.id, interactive=True,
        theme=theme_values(theme_defaults, composition.theme_tokens),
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
