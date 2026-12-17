#!/usr/bin/env python3
"""Generate the browser fixture of content-typesetting through the real planner, renderer and template.

typesetting.spec.mjs navigates by Slide title. Formulas are rendered by the real math renderer.
"""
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
from app.authoring.models import ContentPart
from app.media.math import math_identity,render_math
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver,PageHeaderSelection
from app.template_architecture.materializer import TemplateMaterializer
import app.template_architecture as template_architecture

MU=r'\mu = 3.5\,n'


def line(key,**fields):
    return node(key,text='Before',fields=fields,parts=[ContentPart('markdown','Before '),ContentPart('math',MU),ContentPart('markdown',' after')])


def chapters():
    def contents(key,**fields):
        return node(key,'contents',fields={'presentation_contents_mode':'roadmap',**fields})
    return [
        node('formulas','chapter','Formulas',children=[
            node('inline','slide','Inline formula',children=[line('plain-line'),line('scaled-line',font_scale=2)]),
            node('lists','slide','Two lists',children=[contents('placed-small',font_scale=0.5),contents('placed-plain')],
                 fields={'slide_layout':'columns'}),
        ]),
        node('second','chapter','Second chapter',children=[node('second-slide','slide','Second slide')]),
    ]


def build(destination):
    destination.mkdir(parents=True,exist_ok=True)
    with TemporaryDirectory() as temp:
        result=render_math(MU,cache=Path(temp))
        (destination/'assets').mkdir(exist_ok=True);(destination/'assets/math.svg').write_bytes(result['data'])
        media={math_identity(MU,False):{'url':'assets/math.svg','path':'assets/math.svg',**({'em':result['em']} if 'em' in result else {})}}
        deck=prepare_generated(plan(chapters(),root_fields={'author':'Typesetting fixture','date_mode':'none','chapter_start_mode':'off'}))
        shipped=Path(template_architecture.__file__).resolve().parents[1]/'builtin_artifacts'
        composition=TemplateCompositionResolver(TemplateCatalog.discover_native([shipped])).resolve(PageHeaderSelection(template='suite-default'),requested_output='presentation')
        bundle=snapshot_bundle(TemplateMaterializer(cache_dir=Path(temp)/'templates').capture(composition))
        entry=composition.template.entrypoints['presentation']
        rendered=PresentationRenderer(media=media,resource_bundle=bundle).render(deck,template_source=bundle[entry],template_name=entry,template_id='suite-default',interactive=True)
    for path,data in {**bundle,**rendered.resources}.items():
        target=destination/path;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
    (destination/'index.html').write_text(rendered.html)
    print(destination)


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('destination',type=Path)
    build(parser.parse_args().destination)
