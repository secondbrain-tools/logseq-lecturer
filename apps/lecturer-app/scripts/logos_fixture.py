"""Render Suite Default decks for the browser checks of the logo slots.

Change place-logos-in-template-slots. Each variant is a complete generated Presentation,
written to <output>/<variant>, rendered with the real catalog, composition resolver,
materializer and NativeProcessor._payload. The Themes are written to <output>/catalog and
discovered with the public catalog, as a lecturer's local Themes are.
"""
from datetime import datetime, timezone
import json
from pathlib import Path
import sys
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / 'tests/native')]

from app.authoring.generated import prepare_generated
from app.authoring.logos import LogoBlock
from app.authoring.styling import ExportClock, theme_values
from app.native_processor import NativeProcessor
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer
from html_fixture import node, plan, uuid


def mark(colour, width=80):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="40" viewBox="0 0 {width} 40">'
            f'<rect width="{width}" height="40" rx="6" fill="{colour}"/></svg>').encode()


# The Theme example of user-doc/themes.md.
CORNER = {'logo-corner': 'logos/mark.svg', 'logo-corner-dark': 'logos/mark-white.svg'}
THEMES = {
    'campus': (CORNER, ''),
    'large': ({**CORNER, 'logo-corner-height': '56px'}, ''),
    'wide': ({'logo-corner': 'logos/wide.svg'}, ''),
    'existing': ({}, 'resources:\n  presentation-logo: logos/mark.svg\n'),
}
FILES = {'logos/mark.svg': mark('#00305e'), 'logos/mark-white.svg': mark('#ffffff'), 'logos/wide.svg': mark('#00305e', 240)}
# Logo blocks of a Design profile: asset, use, Slides.
BLOCKS = {'profile': [('department', 'all', 'all'), ('department-white', 'all', 'dark')], 'profile-title': [('department', 'title', 'all')]}
MEDIA = {'department': mark('#8a1538', 60), 'department-white': mark('#f4d7de', 60)}
VARIANTS = {'plain': None, **{name: name for name in THEMES}, 'profile': 'campus', 'profile-title': None}
LONG = 'Why a signal that is sampled below twice its highest frequency cannot be told apart from another signal of lower frequency'


def deck():
    def text(key):
        return [node(key, text='- First point\n- Second point')]
    return [
        node('title', 'slide', 'Signals and Systems', {'slide_type': 'title', 'title_slide_style': 'plain'}),
        node('short', 'slide', 'Sampling theorem', children=text('a')), node('long', 'slide', LONG, children=text('b')),
        node('inverse', 'slide', 'Aliasing', {'slide_variant': 'inverse'}, children=text('c')),
        node('hidden', 'slide', LONG, {'hide_chrome': True}, children=text('d')),
        node('untitled', 'slide', 'No title', {'hide_title': True}, children=text('e')),
        node('chapter', 'chapter', 'Sampling', children=[node('end', 'slide', 'The end', children=text('f'))]),
    ]


def write_themes(catalog):
    for name, (tokens, extra) in THEMES.items():
        folder = catalog / 'themes' / name
        for path, data in FILES.items():
            (folder / path).parent.mkdir(parents=True, exist_ok=True)
            (folder / path).write_bytes(data)
        (folder / 'manifest.yaml').write_text(
            f'id: {name}\ntype: theme\nextends: default\nappearance-interface: suite-appearance-v1\n'
            f'include-paths: {json.dumps(list(FILES))}\ntokens: {json.dumps(tokens)}\n{extra}')


def render(output, variant, theme, *, resolver, materializer):
    composition = resolver.resolve(PageHeaderSelection(template='suite-default', theme=theme), requested_output='presentation')
    captured = materializer.capture(composition)
    defaults = {**composition.authoring_defaults, 'transition': 'none'}
    planned = prepare_generated(plan(deck(), root_fields={'author': 'Dr. Ada Brandt', 'date_mode': 'fixed',
        'publication_date': '2026-12-15', 'chapter_start_mode': 'roadmap'}, template_defaults=defaults))
    values = {'theme.' + key[6:]: value for key, value in defaults.items() if key.startswith('theme_')}
    blocks = tuple(LogoBlock(uuid(asset), asset, use, slides) for asset, use, slides in BLOCKS.get(variant, ()))
    media = {name: {'url': f'assets/{name}.svg', 'path': f'assets/{name}.svg'} for name in MEDIA}
    prepared = SimpleNamespace(plan=planned, logos=blocks, resolver=SimpleNamespace(
        theme=lambda families=None: theme_values(values, composition.theme_tokens, families)))
    clock = ExportClock(datetime(2026, 12, 15, tzinfo=timezone.utc), 'UTC')
    metadata = clock.metadata(planned.publication.root, planned.roots[0].settings)
    generated, _, _ = NativeProcessor._payload(None, prepared, composition, captured, media, {}, clock, metadata, uuid('generation'))
    files = {f'assets/{name}.svg': data for name, data in MEDIA.items()}
    for path, data in {**snapshot_bundle(captured), **generated, **files}.items():
        target = output / variant / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)


def build(output):
    write_themes(output / 'catalog')
    catalog = TemplateCatalog.discover_native([ROOT.parent.parent / 'template-modules', output / 'catalog'])
    options = {'resolver': TemplateCompositionResolver(catalog), 'materializer': TemplateMaterializer(cache_dir=output / 'cache')}
    for variant, theme in VARIANTS.items():
        render(output, variant, theme, **options)


if __name__ == '__main__':
    build(Path(sys.argv[1]))
