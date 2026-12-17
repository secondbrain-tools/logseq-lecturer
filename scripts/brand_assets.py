"""Write or check the shipped Lecturer logo files (change adopt-lecturer-logo).

docs/brand/ owns the source drawings. Every shipped logo file is a byte copy,
an inline toolbar mark or a PNG rendering of one of them.

  python3 scripts/brand_assets.py check           compare the shipped files
  python3 scripts/brand_assets.py write           rewrite copies and the toolbar mark
  python3 scripts/brand_assets.py write --render  also render the PNG files

PNG files are rendered by a maintainer with rsvg-convert or, when it is missing,
with headless Chromium (scripts/render_brand_png.mjs), and committed. The check compares their
dimensions, not their pixels, because renderers differ in anti-aliasing."""
import argparse,pathlib,re,shutil,struct,subprocess,sys
R=pathlib.Path(__file__).resolve().parents[1]
BRAND='docs/brand'
COPIES={'website/assets/mark.svg':'lecturer-logo.svg',
 'apps/lecturer-plugin/icon.svg':'lecturer-logo.svg','apps/lecturer-app/app/assets/lecturer.svg':'lecturer-logo.svg'}
PNGS={'apps/lecturer-app/app/assets/icon16.png':('lecturer-logo-small.svg',16),
 'apps/lecturer-app/app/assets/icon50.png':('lecturer-logo.svg',50),
 'apps/lecturer-app/app/assets/icon64.png':('lecturer-logo.svg',64),
 'apps/lecturer-app/app/assets/icon_large.png':('lecturer-logo.svg',710)}
STARTUP='apps/lecturer-plugin/src/startup.js'
TOOLBAR=re.compile(r"(key:'lecturer-toolbar', template:'<a [^']*?>)(.*?)(</a>')")
SIZE=18

def toolbar_mark(root=R):
 """The single-color mark as one line of inline SVG at SIZE pixels, without its title."""
 svg=(root/BRAND/'lecturer-mark.svg').read_text(encoding='utf-8')
 svg=re.sub(r'\s*<title[^>]*>.*?</title>','',svg,flags=re.S)
 svg=re.sub(r'\s+role="img" aria-labelledby="t"',' aria-hidden="true" focusable="false"',svg)
 svg=re.sub(r'width="24" height="24"',f'width="{SIZE}" height="{SIZE}"',svg)
 svg=re.sub(r'>\s+<','><',svg.strip())
 if "'" in svg:raise ValueError('The toolbar mark must not contain a single quote')
 return svg

def png_size(path):
 head=path.read_bytes()[:24]
 if head[:8]!=b'\x89PNG\r\n\x1a\n':raise ValueError(f'Not a PNG file: {path}')
 return struct.unpack('>II',head[16:24])

def problems(root=R):
 found=[]
 for target,source in COPIES.items():
  p=root/target
  if not p.is_file() or p.read_bytes()!=(root/BRAND/source).read_bytes():found.append(f'{target} differs from {BRAND}/{source}')
 for target,(source,size) in PNGS.items():
  p=root/target
  if not p.is_file() or png_size(p)!=(size,size):found.append(f'{target} is not a {size}x{size} rendering of {BRAND}/{source}')
 m=TOOLBAR.search((root/STARTUP).read_text(encoding='utf-8'))
 if not m or m.group(2)!=toolbar_mark(root):found.append(f'{STARTUP} toolbar template differs from {BRAND}/lecturer-mark.svg')
 return found

def render(source,target,size):
 if shutil.which('rsvg-convert'):
  subprocess.run(['rsvg-convert','-w',str(size),'-h',str(size),'-o',str(target),str(source)],check=True)
 else:
  # Fallback: the Playwright Chromium of the plugin smoke tests (CHROMIUM_PATH as there).
  subprocess.run(['node',str(R/'scripts/render_brand_png.mjs'),str(source),str(target),str(size)],check=True,cwd=R)

def write(root=R,render_png=False):
 for target,source in COPIES.items():
  (root/target).parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(root/BRAND/source,root/target)
 p=root/STARTUP;text=p.read_text(encoding='utf-8')
 text,n=TOOLBAR.subn(lambda m:m.group(1)+toolbar_mark(root)+m.group(3),text)
 if n!=1:raise ValueError(f'{STARTUP}: toolbar template not found')
 p.write_text(text,encoding='utf-8')
 if render_png:
  for target,(source,size) in PNGS.items():render(root/BRAND/source,root/target,size)

def main(argv=None):
 a=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
 a.add_argument('command',choices=['check','write']);a.add_argument('--render',action='store_true',help='render the PNG files (write only)')
 args=a.parse_args(argv)
 if args.command=='write':write(render_png=args.render)
 found=problems()
 for line in found:print(line,file=sys.stderr)
 if not found:print(f'Brand assets: {len(COPIES)} copies, {len(PNGS)} PNG files and the toolbar mark match {BRAND}')
 return 1 if found else 0
if __name__=='__main__':sys.exit(main())
