#!/usr/bin/env python3
"""Generate an offline browser fixture through the real planner and template capture."""
import argparse
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT),str(ROOT/'tests/native')]
from PIL import Image,ImageDraw
from html_fixture import node,plan
from app.authoring.models import ContentPart
from app.renderer.presentation import PresentationRenderer
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver,PageHeaderSelection
from app.template_architecture.materializer import TemplateMaterializer


def build(destination):
    destination.mkdir(parents=True,exist_ok=True)
    (destination/'assets').mkdir(exist_ok=True)
    image=Image.new('RGB',(800,450),'#174457')
    draw=ImageDraw.Draw(image);draw.rectangle((500,0,800,450),fill='#d48b3a')
    image.save(destination/'assets/background.png')
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','lavfi','-i',
                    'color=c=0x245363:s=320x180:d=2:r=12','-an','-c:v','libvpx',
                    str(destination/'assets/background.webm')],check=True)
    def bg(key,role='slide-background',kind='image',fields=None):
        return node(key,role,text='',fields=fields,parts=[ContentPart(kind,asset_identity=key)])
    slides=[
        node('title','slide',text='Media backgrounds',fields={'slide_type':'title'},children=[bg('title-image')]),
        node('video-slide','slide',text='Video as a slide background',children=[bg('slide-video',kind='video'),node('slide-content',text='Content stays above the video.')]),
        node('block-slide','slide',text='Backgrounds belong to their target',children=[
            node('card','group',text='A block with its own background',fields={'view':'card','padding':'40px','reveal_effect':'fade-in'},children=[
                bg('block-video','block-background','video',{'background_media_opacity':0.4}),
                node('card-content',text='The attached video fills this content block.\n\nIt starts when this block is revealed and pauses when the block is hidden.')])]),
        node('last','slide',text='A normal slide',children=[node('last-content',text='All background videos are paused here.')])]
    p=plan(slides,root_fields={'author':'Background fixture','date_mode':'none'})
    media={key:{'url':'assets/background.'+('webm' if 'video' in key else 'png')} for key in ('title-image','slide-video','block-video')}
    catalog=TemplateCatalog.discover_native(ROOT.parent.parent/'template-modules')
    for template in ('suite-default',):
        folder=destination/template;folder.mkdir(exist_ok=True)
        with TemporaryDirectory() as temp:
            composition=TemplateCompositionResolver(catalog).resolve(PageHeaderSelection(template=template),requested_output='presentation')
            bundle=snapshot_bundle(TemplateMaterializer(cache_dir=Path(temp)).capture(composition))
            entry=composition.template.entrypoints['presentation']
            result=PresentationRenderer(media=media,resource_bundle=bundle).render(p,template_source=bundle[entry],template_name=entry,template_id=template,interactive=True)
            for path,data in {**bundle,**result.resources}.items():
                target=folder/path;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
            (folder/'index.html').write_text(result.html)
        (folder/'assets').mkdir(exist_ok=True)
        for path in (destination/'assets').iterdir():
            (folder/'assets'/path.name).write_bytes(path.read_bytes())
    print(destination)


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('destination',type=Path)
    build(parser.parse_args().destination)
