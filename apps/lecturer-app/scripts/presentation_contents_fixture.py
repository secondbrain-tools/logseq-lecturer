"""Render the shared Reveal shell, a composed Theme, and the static fallback for browser checks."""
from pathlib import Path
from shutil import copyfile
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / 'tests/native')]

from app.authoring.generated import prepare_generated
from app.authoring.models import ContentPart
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer
from html_fixture import node, plan


def build_fixture(output, *, transitions=False):
    def placed(key, layout, *, highlight=True, children=()):
        return node(key, 'contents', fields={
            'presentation_contents_mode': 'both', 'presentation_contents_layout': layout,
            'presentation_contents_highlight': highlight,
        }, children=children)

    def picture(key, kind='block', **fields):
        return node(key, kind, '', fields, parts=[ContentPart('image', 'Picture', asset_identity='sample.png')])

    chapters = [
        node('intro', 'chapter', 'Introduction', children=[
            node(f'introduction-{i}', 'slide', f'Introduction part {i:02d} ' + 'LongHeading' * 8)
            for i in range(1, 25)
        ]),
        node('methods', 'chapter', 'Methods', children=[
            node('method', 'slide', 'Methods first', {
                'include_in_toc': False, 'slide_layout': 'columns', 'column_tracks': '1fr 3fr',
            }, [placed('narrow', 'side-by-side'), node('method-body', text='Authored body')]),
            node('details', 'slide', 'Methods details', children=[
                placed('stack', 'stacked', highlight=False),
            ]),
        ]),
        node('results', 'chapter', 'Results', children=[
            node('result', 'slide', 'Results first', {'slide_layout': 'columns'}, [
                picture('portrait', presentation_media_size='fit'), placed('beside', 'stacked'),
            ]),
            node('paper', 'slide', 'Results on paper', children=[placed('behind', 'stacked', children=[
                picture('paper-image', 'block-background', background_media_opacity=0.3),
            ])]),
        ]),
    ]
    catalog = TemplateCatalog.discover_native([ROOT.parent.parent / 'template-modules', ROOT / 'tests/fixtures/catalog'])
    resolver = TemplateCompositionResolver(catalog)
    materializer = TemplateMaterializer(cache_dir=output / 'cache')
    variants = (
        ('shared', None, True), ('themed', 'fixture-banner', True), ('static', None, False),
    )
    if transitions:
        chapters = [
            node('start', 'slide', 'Before the chapter'),
            node('intro', 'chapter', 'Introduction', children=[
                node('intro-body', 'slide', 'After the generated roadmap'),
            ]),
            node('standalone', 'contents', fields={'presentation_contents_mode': 'roadmap',
                 'presentation_contents_roadmap_heading': 'Standalone roadmap'}),
            node('last', 'slide', 'After standalone contents', {'transition': 'fade'}, [
                node('inline', 'contents', fields={'presentation_contents_mode': 'roadmap',
                     'presentation_contents_roadmap_heading': 'Inline roadmap'}),
            ]),
        ]
        variants = (('slide', None, True), ('fade', 'fixture-banner', True), ('none', None, True))
    for name, theme_id, interactive in variants:
        selection = PageHeaderSelection(template='suite-default', theme=theme_id)
        composition = resolver.resolve(selection, requested_output='presentation')
        snapshot = materializer.capture(composition)
        bundle = snapshot_bundle(snapshot)
        entry = composition.template.entrypoints['presentation']
        root_fields = {'chapter_start_mode': 'roadmap' if transitions else 'both'}
        defaults = dict(composition.authoring_defaults)
        if transitions:
            defaults['transition'] = name
        canonical = prepare_generated(plan(chapters, root_fields=root_fields,
                                           template_defaults=defaults))
        theme_resources = {}
        for theme in composition.themes:
            for role in ('stylesheet', 'edge-stylesheet'):
                path = theme.resources.get('presentation-' + role)
                if path:
                    theme_resources[role] = f'themes/{theme.id}/{path}'
        rendered = PresentationRenderer(media={'sample.png': {'url': 'sample.png'}}, resource_bundle=bundle).render(
            canonical, template_source=bundle[entry] if interactive else None,
            template_name=entry, template_id=composition.template.id, interactive=interactive,
            theme_resources=theme_resources, title_slide_styles=composition.template.title_slide_styles,
            title_slide_style_fallback=composition.title_slide_style_fallback,
            presentation_edge=composition.template.presentation_edge,
        )
        directory = output / name
        for path, data in snapshot_bundle(snapshot.with_generated({**rendered.resources, 'index.html': rendered.html.encode()})).items():
            destination = directory / path
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(data)
        sample = next((ROOT / 'tests/fixtures/logseq2/2.0.2').glob('*/sample.png'))
        copyfile(sample, directory / 'sample.png')


if __name__ == '__main__':
    build_fixture(Path(sys.argv[1]), transitions='--transitions' in sys.argv[2:])
