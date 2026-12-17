"""LaTeX math to the same immutable SVG for browser and PDF; no Node process."""
from pathlib import Path
from tempfile import TemporaryDirectory
import base64,hashlib,json,re
from app.compiler import compile_document
from app.compiler_packages import package_directory
from app.template_architecture.materializer import ImmutableResourceCache
from app.renderer.typst_renderer import string

def math_identity(tex,block):return 'math:'+hashlib.sha256(json.dumps([tex,bool(block)],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()

def render_math(tex,*,block=False,cache,isolated=False,cancel=None,timeout=120):
    packages=package_directory();identity=math_identity(tex,block)
    source='#import "@preview/m-jaxon:0.1.2"\n#set page(width:auto,height:auto,margin:0pt,fill:none)\n#m-jaxon.render('+string(tex)+',inline:'+str(not block).lower()+')'
    with TemporaryDirectory(prefix='lecturer-math-') as directory:
        path=Path(directory)/'math.typ';path.write_text(source)
        if isolated:
            from datetime import datetime,timezone
            from app.compiler_process import compile_bounded
            data=compile_bounded(path,root=directory,timestamp=datetime.fromtimestamp(0,timezone.utc),format='svg',fonts='packaged',cancel=cancel,timeout=timeout)
        else:data=compile_document(path,format='svg',package_path=packages)
    if isinstance(data,list):
        if len(data)!=1:raise ValueError('MATH_SINGLE_SVG_REQUIRED')
        data=data[0]
    data,em=mathjax_svg(bytes(data));owned=ImmutableResourceCache(cache).put(data)
    return {'identity':identity,'path':owned,'sha256':hashlib.sha256(data).hexdigest(),'data':data,'em':em}

def mathjax_svg(page):
    """MathJax's own SVG from the Typst page around it, and its extent in em.

    The page is as high as the formula above its baseline and has a white fill, so it cuts
    off the descent. MathJax's viewBox is in thousandths of an em with the baseline at y=0
    (openspec content-typesetting, "Set a formula at the size of its text")."""
    found=re.search(rb'xlink:href="data:image/svg\+xml;base64,([A-Za-z0-9+/=]+)"',page)
    if found is None:raise ValueError('MATH_MATHJAX_SVG_REQUIRED')
    svg=base64.b64decode(found.group(1))
    box=re.search(rb'viewBox="([^"]+)"',svg)
    if box is None:raise ValueError('MATH_VIEWBOX_REQUIRED')
    x,y,width,height=(float(v) for v in box.group(1).split())
    # Size and alignment come from the renderers; ex units would follow each viewer's font.
    svg=re.sub(rb'^<svg style="vertical-align:[^"]*"',b'<svg',svg,count=1)
    svg=re.sub(rb'^(<svg[^>]*?) width="[^"]*" height="[^"]*"',lambda m:m.group(1)+(' width="%gem" height="%gem"'%(width/1000,height/1000)).encode(),svg,count=1)
    return svg,{'width':round(width/1000,4),'height':round(height/1000,4),'depth':round((y+height)/1000,4)}
