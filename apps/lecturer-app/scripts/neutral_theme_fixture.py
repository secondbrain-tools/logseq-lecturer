"""Generate a real captured HTML/PDF neutral-theme review fixture; no graph writes."""
from pathlib import Path
import argparse
import json
import sys
import tempfile
import shutil
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT/'tests/native'))
from html_fixture import node, plan
from app.authoring.models import ContentPart
from app.authoring.resolver import SettingsResolver
from app.authoring.styling import ExportClock
from app.renderer.presentation import PresentationRenderer
from app.renderer.typst_renderer import DocumentRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import TemplateCatalog, TemplateCompositionResolver, PageHeaderSelection
from app.template_architecture.materializer import TemplateMaterializer
from app.compiler import compile_document

CLOCK = ExportClock(datetime(2026, 11, 20, tzinfo=timezone.utc), 'Europe/Berlin')


def content():
    return [node('title', 'slide', 'Logseq Lecturer', {'slide_type':'title'}, [node('intro', text='A clear starting point for your ideas')]),
        node('chapter', 'chapter', 'From outline to publication', children=[
            node('lists', 'slide', 'Structure without decoration', children=[
                node('bullets', 'group', '', {'presentation_bullets':True, 'document_bullets':True}, [
                    node('first', text='A neutral palette keeps the focus on content'),
                    node('nested', 'group', 'Make it your own', {'presentation_bullets':True, 'document_bullets':True}, [
                        node('nested-a', text='Choose an accent in your Design profile'),
                        node('nested-b', text='Adjust markers in the theme files')])]),
                node('hidden', 'group', '', {'presentation_bullets':False, 'document_bullets':False}, [node('unmarked', text='An explicitly unmarked block stays unmarked')]),
                node('ordered', text='', parts=[ContentPart('markdown', '1. Keep existing template selections\n2. Generate a new publication', block=True)]),
                node('link', text='', parts=[ContentPart('markdown','[Theme reference](https://example.com)',block=True)])]),
            node('columns', 'slide', 'The same layout foundations', {'slide_layout':'columns', 'column_tracks':'1fr 1fr'}, [
                node('card', 'group', 'Readable groups', {'view':'card'}, [node('card-text', text='Content retains its structure and reading order.')]),
                node('callout', 'group', 'Useful distinctions', {'view':'callout','tone':'info'}, [node('callout-text', text='Semantic tones remain independent of the main accent.')])]),
            *[node('table-'+view, 'slide', view.title()+' table', children=[
                node('table-content-'+view, 'table', fields={'view':'table-'+view}, parts=[ContentPart('markdown','| Topic | Detail |\n|---|---|\n| Palette | Profile colors |\n| Markers | Central theme settings |',block=True)])])
              for view in ['band','outline','tag','step','panel','lane','card','showcase']],
            node('background', 'slide', 'An authored background', {'slide_type':'title','slide_background':'#e6eef1'}, [node('bg-intro',text='Explicit slide settings still take priority')]),
            node('bare', 'slide', 'Bare slide', {'bare':True}, [node('bare-content',text='BARE CONTENT')])])]


def write(directory, files):
    for name, data in files.items():
        p=directory/name
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_bytes(data)


def generate(catalog_root, output, *, variant='default', compile_pdf=True):
    catalog=TemplateCatalog.discover_native(catalog_root)
    c=TemplateCompositionResolver(catalog).resolve(PageHeaderSelection(template='suite-default'))
    snapshot=TemplateMaterializer(cache_dir=output.parent/'cache').capture(c)
    bundle=snapshot_bundle(snapshot)
    values={'theme_accent':'#245b78','theme_text':'#20252b','theme_background':'#fafafa','theme_info':'#73521a','theme_font':'DejaVu Sans Mono','theme_radius':'0px','theme_spacing':'12pt'} if variant=='profile' else {}
    for target in ['presentation','document']:
        p=plan(content(),target=target,template_defaults=c.authoring_defaults,root_fields={'author':'Logseq Lecturer','date_mode':'none'})
        profile=node('profile','design-profile','Theme',values) if values else None
        theme=SettingsResolver(p.publication,target=target,template_defaults=c.authoring_defaults,profile=profile).theme()
        directory=output/target
        if target=='presentation':
            result=PresentationRenderer(resource_bundle=bundle).render(p,clock=CLOCK,theme=theme,template_source=bundle['presentation.html'],template_name='presentation.html',template_id='suite-default',interactive=True)
            write(directory,{**bundle,**result.resources,'index.html':result.html.encode()})
        else:
            # Authored slide backgrounds are presentation-only in this fixture.
            result=DocumentRenderer(resource_bundle=bundle).render(p,clock=CLOCK,theme=theme,template_source=bundle['presentation.typ'])
            write(directory,{**bundle,**result.resources,'main.typ':result.source.encode()})
            if compile_pdf:
                (directory/'main.pdf').write_bytes(compile_document(directory/'main.typ',font_paths=[directory/'resources/fonts']))


def main():
    args=argparse.ArgumentParser()
    args.add_argument('--output',type=Path,default=ROOT/'output/playwright/neutral-theme')
    parsed=args.parse_args()
    for variant in ['default','profile']:
        generate(ROOT.parent.parent/'template-modules',parsed.output/variant,variant=variant)
    with tempfile.TemporaryDirectory(prefix='suite-theme-') as temp:
        catalog=Path(temp)/'catalog'
        shutil.copytree(ROOT.parent.parent/'template-modules',catalog)
        template=catalog/'templates/suite-default'
        css=template/'template/theme.css'
        css.write_text(css.read_text().replace('--suite-list-style: disc','--suite-list-style: square').replace('--suite-heading-marker: ""','--suite-heading-marker: "—"').replace('--suite-heading-marker-gap: 0','--suite-heading-marker-gap: .5em').replace('--suite-title-background: none','--suite-title-background: url("cover.svg")'))
        (template/'template/cover.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#e4ebe7"/></svg>')
        import yaml
        manifest=template/'manifest.yaml'
        data=yaml.safe_load(manifest.read_text());data['include-paths'].append('template/cover.svg');manifest.write_text(yaml.safe_dump(data,sort_keys=False))
        theme=template/'theme.typ';theme.write_text(theme.read_text().replace('([•], [◦])','([▪], [▫])'))
        generate(catalog,parsed.output/'custom',variant='custom')
    print(json.dumps({'output':str(parsed.output)}))


if __name__=='__main__':main()
