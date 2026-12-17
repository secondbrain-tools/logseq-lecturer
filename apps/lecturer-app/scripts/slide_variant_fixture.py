"""Render Suite Default decks for the browser checks of the Slide variants.

Change add-inverse-slide-variant. Each variant is a complete generated
Presentation, written to <output>/<variant>, rendered with the real catalog,
composition resolver, materializer and PresentationRenderer from the editable
sources in template-modules. The Themes are written to <output>/catalog and
discovered with the public catalog, as a lecturer's local Themes are.
"""
from datetime import datetime, timezone
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / 'tests/native')]

from app.authoring.generated import prepare_generated
from app.authoring.models import ContentPart
from app.authoring.styling import ExportClock, theme_values
from app.media.math import math_identity, render_math
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer
from html_fixture import node, plan

# The Theme example of user-doc/themes.md.
THEMES = {
    'campus': "extends: default\ntokens:\n  inverse-background: '#00305e'\n  inverse-accent: '#ffd200'\n",
    'plain-colours': "extends: default\nauthoring-defaults:\n  theme_background: '#fdf6e3'\n  theme_text: '#002b36'\n",
}
# Values that a Design profile sets.
PROFILES = {'dark': {'theme.background': '#101418', 'theme.text': '#f2f4f6'}}
VARIANTS = ('default', *THEMES, *PROFILES)

BLACK, RED = 'E = mc^2', r'\color{red}{E = mc^2}'
TABLE = '| Topic | Detail |\n|---|---|\n| Rate | 44.1 kHz |\n| Depth | 16 bit |\n| Channels | 2 |'
PHOTO = (b'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#14303c"/>'
         b'<circle cx="1200" cy="450" r="300" fill="#2b5a4a"/></svg>')
INVERSE = {'slide_variant': 'inverse'}


def write_themes(catalog):
    for identifier, body in THEMES.items():
        source = catalog / 'themes' / identifier
        source.mkdir(parents=True, exist_ok=True)
        (source / 'manifest.yaml').write_text(
            f'id: {identifier}\ntype: theme\nappearance-interface: suite-appearance-v1\n' + body)


def deck():
    def both(key, title, make):
        """The same content on a standard and on an inverse Slide."""
        return [node(key + suffix, 'slide', title, fields, children=make(key + suffix))
                for suffix, fields in (('-standard', {}), ('-inverse', INVERSE))]

    def code(key):
        return [node(key + '-code', parts=[ContentPart('code', 'def rate(n):\n    return 2 * n', block=True, language='python')])]

    def formula(key):
        return [node(key + '-' + name, parts=[ContentPart('math', tex, block=True)]) for name, tex in (('black', BLACK), ('red', RED))]

    def text(key):
        return [node(key + '-text', text='A paragraph with [a link](https://example.org).\n\n- First point\n- Second point')]

    def blocks(key):
        return [node(key + '-callout', 'group', 'Mind the aliasing', {'view': 'callout', 'tone': 'warning'},
                     [node(key + '-inside', text='Filter before you sample.')]),
                *[node(f'{key}-table-{view}', 'table', fields={'view': 'table-' + view},
                       parts=[ContentPart('markdown', TABLE, block=True)]) for view in ('band', 'showcase')]]

    photo = node('photo-background', 'slide-background', '', parts=[ContentPart('image', asset_identity='photo')])
    return [
        node('title', 'slide', 'Signals and Systems', {'slide_type': 'title', 'title_slide_style': 'plain', **INVERSE}),
        node('banner', 'slide', 'Signals and Systems', {'slide_type': 'title', 'title_slide_style': 'banner', **INVERSE}),
        *both('text', 'Why sampling matters', text), *both('blocks', 'A callout and tables', blocks),
        *both('formula', 'A formula', formula), *both('code', 'Code', code),
        node('photo', 'slide', 'Field measurements', INVERSE, children=[photo, node('photo-text', text='On the roof.')]),
        node('chapter', 'chapter', 'Sampling', {'chapter_start_variant': 'inverse'}, children=[node('end', 'slide', 'The end')]),
    ]


def render(output, variant, media, files, *, resolver, materializer):
    theme = variant if variant in THEMES else None
    composition = resolver.resolve(PageHeaderSelection(template='suite-default', theme=theme), requested_output='presentation')
    snapshot = materializer.capture(composition)
    bundle = snapshot_bundle(snapshot)
    entry = composition.template.entrypoints['presentation']
    # No transition: the checks read a Slide at rest.
    defaults = {**composition.authoring_defaults, 'transition': 'none'}
    planned = plan(deck(), root_fields={'author': 'Dr. Ada Brandt', 'date_mode': 'fixed', 'publication_date': '2026-12-14',
                                        'chapter_start_mode': 'roadmap'}, template_defaults=defaults)
    values = {'theme.' + key[6:]: value for key, value in defaults.items() if key.startswith('theme_')}
    rendered = PresentationRenderer(media=media, resource_bundle=bundle).render(
        prepare_generated(planned), template_source=bundle[entry], template_name=entry,
        template_id=composition.template.id, interactive=True,
        theme=theme_values({**values, **PROFILES.get(variant, {})}, composition.theme_tokens),
        title_slide_styles=composition.template.title_slide_styles,
        title_slide_style_fallback=composition.title_slide_style_fallback,
        slide_variants=composition.template.slide_variants,
        presentation_edge=composition.template.presentation_edge,
        clock=ExportClock(datetime(2026, 12, 14, tzinfo=timezone.utc), 'UTC'))
    generated = snapshot_bundle(snapshot.with_generated({**rendered.resources, 'index.html': rendered.html.encode()}))
    for path, data in {**generated, **files}.items():
        target = output / variant / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)


def build(output):
    write_themes(output / 'catalog')
    media, files = {'photo': {'url': 'photo.svg'}}, {'photo.svg': PHOTO}
    for name, tex in (('black', BLACK), ('red', RED)):
        files[f'{name}.svg'] = render_math(tex, block=True, cache=output / 'cache')['data']
        media[math_identity(tex, True)] = {'url': f'{name}.svg'}
    catalog = TemplateCatalog.discover_native([ROOT.parent.parent / 'template-modules', output / 'catalog'])
    options = {'resolver': TemplateCompositionResolver(catalog),
               'materializer': TemplateMaterializer(cache_dir=output / 'cache')}
    for variant in VARIANTS:
        render(output, variant, media, files, **options)


if __name__ == '__main__':
    build(Path(sys.argv[1]))
