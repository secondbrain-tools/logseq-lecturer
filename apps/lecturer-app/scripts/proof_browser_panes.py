"""Build a real Reveal presentation against a local, separate test origin."""
import argparse
import importlib.util
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

ROOT=Path(__file__).resolve().parents[1]
# As proof_content_fit.py: the release qualification runs this from a copy with the installed wheel.
sys.path[:0]=[str(ROOT/'tests/native')] if importlib.util.find_spec('app') else [str(ROOT),str(ROOT/'tests/native')]
from html_fixture import node,plan
from app.authoring.generated import prepare_generated
from app.renderer.browser import browser_pane
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver,PageHeaderSelection
from app.template_architecture.materializer import TemplateMaterializer
import app.template_architecture as template_architecture


def slides(origin):
    def pane(name, suffix='', **fields):
        return node(name+suffix, 'browser-pane', name, {'browser_url':origin+'/'+name, **fields})
    return [
        node('demo','slide','Browser lab',children=[
            node('intro',text='Introduction'),
            node('browser','browser','Experiment',{'browser_session':'signals'},[
                pane('Editor',browser_locked=True,icon='∿'),pane('Sampling',browser_page_key='sample'),
                pane('Console',browser_initial='tab',icon='favicon'),pane('Docs',browser_initial='tab'),
                *[pane('Extra'+str(i),browser_initial='tab') for i in range(12)]
            ]),
        ]),
        node('embed','slide','Embed',children=[
            pane('Sampling','shared',browser_display='embed',browser_page_key='sample',browser_session='signals',icon='favicon')]),
        node('focus','slide','Focus',children=[pane('Sampling','new',browser_display='focus',icon='favicon')]),
        node('legacy','slide','Standalone',children=[node('before'),pane('Docs','legacy',icon='favicon')]),
        node('several','slide','More',children=[pane('A'),pane('B')]),
        node('private','slide','Private',children=[
            node('private-browser','browser',children=[
                node('code-server','browser-pane','Code',{'browser_source':'code-server','project_directory':'private-project'}),
                node('service','browser-pane','Preview',{'browser_source':'service','browser_service':'private-preview','icon':'favicon'}),
                pane('Reference')])]),
        node('authored','slide','Grouped',children=[
            node('pair','browser','Pair',{},[pane('Editor','2',browser_locked=True),
                node('Demo','group','Demo',{'slide_layout':'rows','row_tracks':'2:1'},
                    [pane('Sampling','2'),pane('Console','2')]),pane('Docs','2',browser_initial='tab')])]),
    ]


def build(destination,origin):
    destination.mkdir(parents=True,exist_ok=True)
    with TemporaryDirectory() as temp:
        deck=prepare_generated(plan(slides(origin),root_fields={'date_mode':'none'}))
        shipped=Path(template_architecture.__file__).resolve().parents[1]/'builtin_artifacts'
        composition=TemplateCompositionResolver(TemplateCatalog.discover_native([shipped])).resolve(PageHeaderSelection(template='suite-default'),requested_output='presentation')
        bundle=snapshot_bundle(TemplateMaterializer(cache_dir=Path(temp)/'templates').capture(composition))
        entry=composition.template.entrypoints['presentation']
        rendered=PresentationRenderer(browser_renderer=browser_pane,resource_bundle=bundle).render(deck,template_source=bundle[entry],template_name=entry,template_id='suite-default',interactive=True)
    for path,data in {**bundle,**rendered.resources}.items():
        target=destination/path;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
    (destination/'index.html').write_text(rendered.html)
    print(destination)


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('destination',type=Path)
    parser.add_argument('origin')
    args=parser.parse_args()
    build(args.destination,args.origin)
