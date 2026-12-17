"""Render Suite Default decks for the browser checks of the Slide footer.

Change fill-slide-footer-from-publication. Each variant is a complete generated
Presentation, written to <output>/<variant>, rendered with the real catalog,
materializer and PresentationRenderer from the editable sources in
template-modules.
"""
from datetime import datetime, timezone
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / 'tests/native')]

from app.authoring.figures import register_figures
from app.authoring.generated import prepare_generated
from app.authoring.styling import ExportClock, theme_values
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer
from html_fixture import node, plan

TITLE = 'Signals and Systems'
DATE = {'date_mode': 'fixed', 'publication_date': '2026-12-14'}


def slides(prefix, count):
    return [node(f'{prefix}-{i}', 'slide', f'{prefix.title()} {i}') for i in range(1, count + 1)]


def counted_deck():
    """A Title Slide, generated chapter-start Slides, and Slides hidden from the Presentation."""
    chapters = [node(f'chapter-{c}', 'chapter', f'Part {c}', children=[
        *slides(f'part{c}', 3),
        node(f'hidden-{c}', 'slide', f'Hidden {c}', {'visibility': 'document'}),
    ]) for c in (1, 2)]
    deck = [node('title', 'slide', TITLE, {'slide_type': 'title'}), *chapters,
            node('closing', 'slide', 'Closing', {'slide_type': 'title'})]
    return deck, {**DATE, 'chapter_start_mode': 'roadmap'}


def signals_deck(**fields):
    """24 Slides: a Title Slide, two Slides of "1 Signals", 21 of "2 Fourier series"."""
    deck = [node('title', 'slide', TITLE, {'slide_type': 'title'}),
            node('signals', 'chapter', 'Signals', children=slides('signals', 2)),
            node('fourier', 'chapter', 'Fourier series', children=slides('fourier', 21))]
    return deck, {**DATE, 'numbering': 'decimal', **fields}


def group(key, texts, mode='slides', children=()):
    """A Group whose direct children are the steps of a sequence."""
    return node(key, 'group', fields={'sequence_mode': mode},
                children=[*(node(f'{key}-{i}', text=text) for i, text in enumerate(texts)), *children])


def sequence_deck():
    """Slides that the runtime splits into several steps of the deck, and some that it does not."""
    return [
        node('title', 'slide', TITLE, {'slide_type': 'title'}),
        node('three', 'slide', 'Three steps', children=[group('three-steps', ('one', 'two', 'three'))]),
        node('after', 'slide', 'After the steps'),
        node('two-groups', 'slide', 'Two sequences', children=[
            group('first', ('a', 'b')), group('second', ('c', 'd', 'e'))]),
        node('nested', 'slide', 'Nested sequence', children=[
            group('outer', ('outer',), children=[group('inner', ('x', 'y', 'z'))])]),
        node('overlay', 'slide', 'Overlay', children=[group('layers', ('below', 'above'), 'overlay')]),
        node('single', 'slide', 'One step', children=[group('only', ('alone',))]),
        node('last', 'slide', 'Last'),
    ], DATE


def render(output, name, deck, root_fields, own_template=True, *, resolver, materializer):
    composition = resolver.resolve(PageHeaderSelection(template='suite-default'), requested_output='presentation')
    snapshot = materializer.capture(composition)
    bundle = snapshot_bundle(snapshot)
    entry = composition.template.entrypoints['presentation']
    # No transition: the checks read a Slide at rest.
    defaults = {**composition.authoring_defaults, 'transition': 'none'}
    planned = plan(deck, root_fields=root_fields, template_defaults=defaults, title=TITLE)
    canonical = prepare_generated(register_figures(planned))
    rendered = PresentationRenderer(resource_bundle=bundle).render(
        canonical, template_source=bundle[entry] if own_template else None, template_name=entry, template_id=composition.template.id,
        interactive=True, theme=theme_values({}),
        title_slide_styles=composition.template.title_slide_styles,
        title_slide_style_fallback=composition.title_slide_style_fallback,
        presentation_edge=composition.template.presentation_edge,
        clock=ExportClock(datetime(2026, 12, 14, tzinfo=timezone.utc), 'UTC'))
    directory = output / name
    files = snapshot_bundle(snapshot.with_generated({**rendered.resources, 'index.html': rendered.html.encode()}))
    for path, data in files.items():
        target = directory / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)


VARIANTS = {
    'counted': counted_deck,
    'signals': signals_deck,
    'chapter': lambda: signals_deck(footer_center='{chapter}'),
    'long': lambda: signals_deck(footer_center='Signals and Systems, ' * 9 + 'final words'),
    'none': lambda: signals_deck(footer_left='{none}', footer_center='{none}'),
    'sequence': sequence_deck,
    # The shell of the Lecturer app, whose footer lies in each Slide.
    'app-footer': lambda: (*sequence_deck(), False),
}


def build(output):
    catalog = TemplateCatalog.discover_native(ROOT.parent.parent / 'template-modules')
    options = {'resolver': TemplateCompositionResolver(catalog),
               'materializer': TemplateMaterializer(cache_dir=output / 'cache')}
    for name, deck in VARIANTS.items():
        render(output, name, *deck(), **options)


if __name__ == '__main__':
    build(Path(sys.argv[1]))
