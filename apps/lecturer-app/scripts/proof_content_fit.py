#!/usr/bin/env python3
"""Generate the Fit slide content browser fixture through the real planner, renderer and template capture.

Each Slide key is stable so content-fit.spec.mjs can navigate by id. Image sizes are fixed so the
expected heights in the spec are exact.
"""
import argparse
import importlib.util
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT=Path(__file__).resolve().parents[1]
# The release qualification runs this script from a copy of the app with the installed
# wheel. Putting the copy in front as well would make the namespace package `app` span
# two folders, and its resource paths would no longer resolve.
sys.path[:0]=[str(ROOT/'tests/native')] if importlib.util.find_spec('app') else [str(ROOT),str(ROOT/'tests/native')]
from PIL import Image,ImageDraw
from html_fixture import node,plan
from app.authoring.models import ContentPart
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver,PageHeaderSelection
from app.template_architecture.materializer import TemplateMaterializer
import app.template_architecture as template_architecture

LONG=(
    '**Schneller Start:** fertige UX, Auth, Modellzugang und bewährte Defaults',
    '**Tiefe Integration:** bringen bereits eigene Cloud-Ökosysteme',
    '**Enterprise-ready:** Support, Governance, Billing, Policies und klare Produktverantwortung',
)
ASSETS={'landscape':(1600,900),'portrait':(900,1600),'late':(1600,900),'wide':(3000,1000)}
FIT={'presentation_media_size':'fit'}
FILL={'presentation_media_size':'fill'}


def sized(height,**media):
    """Fit to slide and Fill free space start at a preferred height; without a size the medium is Fixed size."""
    if media.get('presentation_media_size') in ('fit','fill'):return {'presentation_media_preferred_height':height,**media}
    return {'presentation_media_size':'fixed','presentation_media_height':height,**media}


def image(key,asset='landscape',kind='image',**fields):
    return node(key,text='',fields=fields,parts=[ContentPart(kind,f'{asset} {kind}',asset_identity=asset)])


def lines(key,count,**fields):
    return [node(f'{key}-text-{i}',text=f'Line {i+1}: '+LONG[i%len(LONG)],fields=fields) for i in range(count)]


def slide(key,title,children,**fields):
    return node(key,'slide',text=title,fields=fields,children=children)


def replica(key,title,extra=0,**media):
    """Slide 6 of the Command Line Agents Publication: H3, a 10em image and three long lines.

    extra adds lines so the Slide overflows its content area."""
    return slide(key,title,[
        node(key+'-heading',text='### Github Copilot, Claude Code, Codex'),
        image(key+'-image',**sized('10em',**media)),
        *(node(f'{key}-line-{i}',text=line) for i,line in enumerate(LONG)),
        *lines(key,extra),
    ])


def slides():
    return [
        slide('m-title','Content fitting fixture',[],slide_type='title'),
        replica('a-off','Replica with fixed size'),
        replica('a-dense-off','Dense replica fixed',3),
        replica('a-dense-shrink','Dense replica fit to slide',3,**FIT),
        replica('a-dense-fill','Dense replica fill free space',3,**FILL),
        replica('a-fill','Replica with fill free space',**FILL),
        slide('b-fill','Fill uses free height',[node('b-text',text='One short line.'),image('b-image',**sized('4em',**FILL))]),
        slide('c-share','Two images share the reduction',[
            image('c-first',presentation_media_min_height='100px',**sized('300px',**FIT)),
            image('c-second',presentation_media_min_height='100px',**sized('200px',**FIT)),
            *lines('c',3)]),
        slide('d-columns','Image beside text',[
            image('d-image',**sized('14em',**FIT)),
            node('d-text',text='\n\n'.join(LONG*3))],slide_layout='columns'),
        slide('e-rows','Image in a bounded row',[
            image('e-image',**sized('600px',**FIT)),
            node('e-text',text=LONG[0])],slide_layout='rows'),
        slide('f-fragments','Fragments keep the fit',[
            image('f-image',**sized('10em',**FIT)),
            *lines('f',4,reveal_effect='fade-in')]),
        slide('g-expanded','Expanded slide is not fitted',[
            image('g-image',**sized('10em',**FIT)),*lines('g',6)],expand_height=True),
        slide('h-video','Video fills free height',[node('h-text',text='A short clip.'),image('h-clip','clip','video',**sized('4em',**FILL))]),
        slide('i-diagram','Diagram fits to slide',[
            image('i-svg','diagram','diagram',**sized('12em',**FIT)),*lines('i',4)]),
        slide('j-late','Late image refits',[image('j-image','late',**FIT),*lines('j',4)]),
        slide('k-minimum','Minimum above preferred',[
            image('k-image',presentation_media_min_height='8em',**sized('6em',**FIT)),*lines('k',8)]),
        slide('k-off','Minimum above preferred, fixed',[
            image('k-off-image',**sized('6em')),*lines('k-off',8)]),
        slide('l-portrait','Portrait fill stays in its column',[
            image('l-image','portrait',**FILL),node('l-text',text='Text column.')],slide_layout='columns'),
        # Ralph Wiggum Loop: a portrait picture beside two short lines, default size.
        slide('n-portrait','Portrait beside text',[
            node('n-text',text=LONG[0]+'\n\n`while :; do cat PROMPT.md | claude-code; done`'),
            image('n-image','portrait')],slide_layout='columns'),
        slide('o-stop','Growth stops at the column width',[
            image('o-image','landscape',**FILL),node('o-text',text='Text column.')],slide_layout='columns'),
        slide('p-original','Original size stays within the column',[image('p-image','wide',presentation_media_size='original')]),
        slide('q-left','Left-aligned narrow picture',[image('q-image','portrait',media_align='left')]),
        slide('m-plain','Plain text slide',[node('m-plain-text',text='A short paragraph that fits.')]),
        node('alignment','chapter','Alignment',children=[
            slide('center','Centered content',[node('center-text',text='A centered paragraph.')],halign='center',valign='center'),
        ]),
    ]


def write_assets(destination):
    (destination/'assets').mkdir(parents=True,exist_ok=True)
    for name,(width,height) in ASSETS.items():
        picture=Image.new('RGB',(width,height),'#174457')
        ImageDraw.Draw(picture).rectangle((0,0,width//2,height//2),fill='#d48b3a')
        picture.save(destination/'assets'/f'{name}.png')
    (destination/'assets/diagram.svg').write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">'
        '<rect width="800" height="450" fill="#e8eef2"/><rect x="40" y="40" width="300" height="160" fill="#174457"/></svg>')
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','lavfi','-i',
                    'color=c=0x245363:s=320x180:d=1:r=12','-an','-c:v','libvpx',
                    str(destination/'assets/clip.webm')],check=True)


def build(destination):
    destination.mkdir(parents=True,exist_ok=True)
    write_assets(destination)
    p=plan(slides(),root_fields={'author':'Content fit fixture','date_mode':'none'})
    media={**{name:{'url':f'assets/{name}.png'} for name in ASSETS},'diagram':{'url':'assets/diagram.svg'},'clip':{'url':'assets/clip.webm'}}
    # The shipped catalog carries suite-default. The repository's top-level
    # template-modules is absent where the release qualification copies this app.
    shipped=Path(template_architecture.__file__).resolve().parents[1]/'builtin_artifacts'
    catalog=TemplateCatalog.discover_native([shipped])
    with TemporaryDirectory() as temp:
        composition=TemplateCompositionResolver(catalog).resolve(PageHeaderSelection(template='suite-default'),requested_output='presentation')
        bundle=snapshot_bundle(TemplateMaterializer(cache_dir=Path(temp)).capture(composition))
        entry=composition.template.entrypoints['presentation']
        result=PresentationRenderer(media=media,resource_bundle=bundle).render(p,template_source=bundle[entry],template_name=entry,template_id='suite-default',interactive=True)
    for path,data in {**bundle,**result.resources}.items():
        target=destination/path;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
    (destination/'index.html').write_text(result.html)
    print(destination)


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('destination',type=Path)
    build(parser.parse_args().destination)
