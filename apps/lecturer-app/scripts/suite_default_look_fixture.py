"""Render Suite Default decks for the browser checks of its Presentation look.

Each variant is a complete generated Presentation, written to <output>/<variant>,
rendered with the real catalog, materializer and PresentationRenderer from the
editable template sources in template-modules.
"""
from datetime import datetime, timezone
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / 'tests/native')]

from app.authoring.figures import register_figures
from app.authoring.generated import prepare_generated
from app.authoring.models import ContentPart
from app.authoring.styling import ExportClock, theme_values
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer
from html_fixture import node, plan

PICTURE = (b'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200">'
           b'<rect width="400" height="200" fill="#88c2bd"/></svg>')
CHAPTERS = ('What Logseq Lecturer is', 'Set up', 'Author in Logseq')


def card(key, title, children=(), **fields):
    return node(key, text=title, fields={'view': 'card', **fields},
                children=[node(f'{key}-{i}', text=text) for i, text in enumerate(children)])


def standard_deck():
    root = {'subtitle': 'From a Logseq outline to slides and a handout', 'author': 'The Logseq Lecturer project',
            'date_mode': 'fixed', 'publication_date': '2026-12-12', 'chapter_start_mode': 'roadmap',
            'chapter_start_highlight': True}
    three = ('Runs inside Logseq.', 'Adds the types and a ribbon.', 'Stores every setting.')
    first = node('first', 'chapter', CHAPTERS[0], children=[
        node('outline', 'slide', 'One outline, two outputs', {'slide_layout': 'columns', 'layout_gap': 'medium'}, [
            card('plugin', 'The Lecturer plugin', three),
            card('scaled', 'The scaled card', three, font_scale=0.8),
        ]),
        node('plain-text', 'slide', 'Plain text', children=[
            node('paragraph', text='A paragraph of body text beside a picture.'),
            node('figure', fields={'figure_caption': 'A picture with a caption.', 'presentation_media_size': 'fixed',
                                   'presentation_media_width': '30%'},
                 parts=[ContentPart('image', 'Picture', asset_identity='picture')]),
            card('leaf', 'First, this block fades in.'),
        ]),
    ])
    second = node('second', 'chapter', CHAPTERS[1], children=[
        node('tones', 'slide', 'Tones', {'slide_layout': 'columns'}, [
            node('information', text='Information', fields={'view': 'callout', 'tone': 'info'}),
            node('success', text='Success', fields={'view': 'callout', 'tone': 'success'}),
            node('warning', text='Warning', fields={'view': 'callout', 'tone': 'warning'}),
            node('danger', text='Danger', fields={'view': 'callout', 'tone': 'danger'}),
            node('important', text='Important', fields={'view': 'callout', 'tone': 'important'}),
        ]),
        node('ask', 'slide', 'Discussion', children=[
            node('bet', text='Would you change your bet?', fields={'view':'card','tone':'question'}),
            node('answer', text='Count the outcomes.', fields={'view':'card','tone':'exercise'}),
        ]),
        node('nested', 'slide', 'Nested', children=[
            node('outer', text='Outer card', fields={'view': 'card'}, children=[
                node('inner', text='Inner callout', fields={'view': 'callout', 'tone': 'warning'})]),
        ]),
        node('coloured', 'slide', 'Coloured', {'slide_background': '#cfe6e1'}, [node('coloured-text', text='On colour')]),
        node('bare', 'slide', 'Bare', {'bare': True}, [node('bare-text', text='Bare content')]),
        node('no-footer', 'slide', 'Without footer', {'hide_footer': True}, [node('no-footer-text', text='No footer')]),
    ])
    third = node('third', 'chapter', CHAPTERS[2], {'chapter_start_mode': 'both'}, children=[
        node('third-a', 'slide', 'A Slide of the third Chapter'),
        node('third-b', 'slide', 'Another Slide of the third Chapter'),
    ])
    slides = [
        node('title', 'slide', 'Logseq Lecturer tour', {'slide_type': 'title', 'title_slide_style': 'banner'}),
        first, second, third,
        node('closing', 'slide', 'Thank you', {'slide_type': 'title', 'title_slide_style': 'plain'}),
    ]
    return slides, root


def profile_deck():
    slides = [node('spaced', 'slide', 'Authored spacing and radius', {'slide_layout': 'columns', 'layout_gap': 'medium'}, [
        card('left', 'Left card', ('One line.',)),
        node('right', text='Right callout', fields={'view': 'callout', 'tone': 'info'}),
    ])]
    theme = {'theme.background': '#fdfcf9', 'theme.spacing': '8pt', 'theme.radius': '0'}
    return slides, {}, theme


def long_roadmap_deck():
    chapters = [node(f'chapter-{i}', 'chapter', f'Chapter number {i:02d}', children=[
        node(f'slide-{i}', 'slide', f'Slide of chapter {i:02d}')]) for i in range(1, 31)]
    return chapters, {'chapter_start_mode': 'both', 'chapter_start_highlight': True}


def render(output, name, slides, root_fields, theme=None, *, resolver, materializer):
    composition = resolver.resolve(PageHeaderSelection(template='suite-default'), requested_output='presentation')
    snapshot = materializer.capture(composition)
    bundle = snapshot_bundle(snapshot)
    entry = composition.template.entrypoints['presentation']
    # No transition: the checks measure a Slide at rest.
    defaults = {**composition.authoring_defaults, 'transition': 'none'}
    planned = plan(slides, root_fields=root_fields, template_defaults=defaults)
    # The Theme's colours, as the settings resolver supplies them without a Design profile.
    theme_defaults = {'theme.' + key[6:]: value for key, value in defaults.items() if key.startswith('theme_')}
    canonical = prepare_generated(register_figures(planned))
    rendered = PresentationRenderer(media={'picture': {'url': 'picture.svg'}}, resource_bundle=bundle).render(
        canonical, template_source=bundle[entry], template_name=entry, template_id=composition.template.id,
        interactive=True, theme=theme_values({**theme_defaults, **(theme or {})}),
        title_slide_styles=composition.template.title_slide_styles,
        title_slide_style_fallback=composition.title_slide_style_fallback,
        presentation_edge=composition.template.presentation_edge,
        clock=ExportClock(datetime(2026, 12, 13, tzinfo=timezone.utc), 'UTC'))
    directory = output / name
    files = snapshot_bundle(snapshot.with_generated({**rendered.resources, 'index.html': rendered.html.encode()}))
    for path, data in {**files, 'picture.svg': PICTURE}.items():
        target = directory / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)


def build(output):
    catalog = TemplateCatalog.discover_native(ROOT.parent.parent / 'template-modules')
    options = {'resolver': TemplateCompositionResolver(catalog),
               'materializer': TemplateMaterializer(cache_dir=output / 'cache')}
    render(output, 'standard', *standard_deck(), **options)
    render(output, 'profile', *profile_deck(), **options)
    render(output, 'roadmap', *long_roadmap_deck(), **options)


if __name__ == '__main__':
    build(Path(sys.argv[1]))
