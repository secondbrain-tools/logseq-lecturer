"""Build a relocatable AppDir using hash-pinned inputs and the uv runtime lock."""
import json,os,pathlib,shutil,subprocess,tarfile,tempfile,urllib.request
R=pathlib.Path(__file__).resolve().parents[1]
CONVERTERS=json.loads((R/'scripts/diagram-converters.json').read_text())
def run(*args,**kw):subprocess.run([str(a) for a in args],check=True,**kw)
def cached(spec):
 from license_inputs import file_digest
 p=R/'.cache/toolchain'/spec['filename'];p.parent.mkdir(parents=True,exist_ok=True)
 if not p.exists():
  # The test runner, development launcher and AppImage build share this cache.
  with tempfile.TemporaryDirectory(dir=p.parent) as stage:
   tmp=pathlib.Path(stage)/p.name
   with urllib.request.urlopen(spec['url'],timeout=120) as src,tmp.open('wb') as dst:shutil.copyfileobj(src,dst)
   if file_digest(tmp)!=spec['sha256']:raise ValueError('Download digest mismatch')
   tmp.replace(p)
 elif file_digest(p)!=spec['sha256']:raise ValueError('Cached tool digest mismatch: '+p.name)
 return p

def install_quickjs(tools):
 tools.mkdir(exist_ok=True)
 qjs=tools/'qjs'
 shutil.copyfile(cached(CONVERTERS['qjs']),qjs)
 qjs.chmod(0o755)
 return qjs

def require_xft_tk(lib):
 """Reject an embedded Tk without Xft: it would draw X11 core bitmap fonts (ADR-suite-013).
 The build has no display, so the check reads the Tk library instead of starting Tk."""
 libraries=sorted(lib.glob('lib*tk*.so*'))
 if not libraries:raise ValueError('Embedded Tk library not found in '+str(lib))
 missing=[p.name for p in libraries if b'XftDrawStringUtf8' not in p.read_bytes()]
 if missing:raise ValueError('Embedded Tk lacks Xft: '+', '.join(missing))

# Parts of the embedded CPython runtime that the installed app never uses (AppDir-relative globs).
# The interpreter links CPython statically, so nothing loads the shared runtime library.
# MarkupSafe 2.1.5 builds this optional accelerator with the host compiler.
# Use its Python implementation so reviewed payloads are independent of that build.
MARKUPSAFE_ACCELERATOR='python/lib/python3.13/site-packages/markupsafe/_speedups.cpython-313-x86_64-linux-gnu.so'
UNUSED=(MARKUPSAFE_ACCELERATOR,'python/lib/libpython3*.so*','python/include','python/lib/pkgconfig','python/lib/python3.13/config-*','python/bin/python3*-config',
 'python/lib/python3.13/ensurepip','python/lib/python3.13/site-packages/pip','python/lib/python3.13/site-packages/pip-*.dist-info','python/bin/pip*',
 'python/lib/python3.13/idlelib','python/bin/idle*','python/bin/pydoc*',
 # The pinned CPython build links Berkeley DB into the optional ndbm backend.
 'python/lib/python3.13/lib-dynload/_dbm.*so',
 'python/lib/python3.13/lib-dynload/_test*.so','python/lib/python3.13/lib-dynload/_xxtestfuzz*.so','python/lib/python3.13/lib-dynload/xx*.so')

def unused_parts(app):return sorted({p for pattern in UNUSED for p in app.glob(pattern)})

def tk_libraries(app):return set((app/'python/lib').glob('lib*tk*.so*'))

def native_files(app):
 """Regular ELF files in the AppDir; symlinks are reached through their targets."""
 for p in sorted(app.rglob('*')):
  if p.is_file() and not p.is_symlink():
   with p.open('rb') as f:
    if f.read(4)==b'\x7fELF':yield p

def strip_file(path):
 """Strip into a new file and replace the entry: uv installs hard links into its cache,
 and GNU strip writes through hard links when it strips in place."""
 tmp=path.with_name(path.name+'.stripped')
 try:
  run('strip','--strip-all','-o',tmp,path);shutil.copymode(path,tmp);os.replace(tmp,path)
 finally:tmp.unlink(missing_ok=True)

def slim_appdir(app):
 """Remove unused runtime parts and strip native files, keeping Tk's symbols for the Xft check."""
 for p in unused_parts(app):
  if p.is_dir() and not p.is_symlink():shutil.rmtree(p)
  else:p.unlink(missing_ok=True)
 keep=tk_libraries(app)
 for p in native_files(app):
  if p not in keep:strip_file(p)

# readelf translates its labels; the C locale keeps them parseable on any build host.
def readelf(*args):return subprocess.run(['readelf',*map(str,args)],check=True,capture_output=True,text=True,env={**os.environ,'LC_ALL':'C'}).stdout

def require_slim(app):
 """Reject an AppDir that still ships unused parts, symbols or a need for the shared runtime."""
 problems=[f'unused part {p.relative_to(app)}' for p in unused_parts(app)]
 keep=tk_libraries(app)
 for p in native_files(app):
  sections=readelf('-S','-W',p)
  if p not in keep and (' .symtab ' in sections or ' .debug_' in sections):problems.append(f'symbols in {p.relative_to(app)}')
  if 'Shared library: [libpython' in readelf('-d',p):problems.append(f'libpython needed by {p.relative_to(app)}')
 if problems:raise ValueError('AppDir is not slim: '+'; '.join(problems))

def write_apprun(app):
 # Use only shell builtins before exec. Offline qualification clears PATH.
 launcher=app/'AppRun'
 launcher.write_text("""#!/bin/sh
case "$0" in
  */*) HERE=${0%/*} ;;
  *) HERE=. ;;
esac
export PYTHONDONTWRITEBYTECODE=1
exec "$HERE/python/bin/python3.13" -I -m app "$@"
""")
 launcher.chmod(0o755)

def main():
 c=json.loads((R/'scripts/appimage-toolchain.json').read_text());archive=cached(c['python']);tool=cached(c['appimagetool']);tool.chmod(0o755)
 base=R/'build/appimage';base.mkdir(parents=True,exist_ok=True);app=base/'Lecturer.AppDir'
 if app.exists():shutil.rmtree(app)
 app.mkdir()
 # This archive contains only the relocatable install tree, rooted at python/.
 with tarfile.open(archive) as saved:saved.extractall(app,members=[m for m in saved.getmembers() if '/share/terminfo/' not in m.name],filter='data')
 python=app/'python/bin/python3.13'
 run(python,'-I','-c','import sys,tkinter; assert sys.version_info[:3] == (3,13,18)')
 wheel=list((R/'dist').glob('*.whl'))
 if len(wheel)!=1:raise ValueError('Exactly one wheel required')
 requirements=base/'requirements.txt'
 run('uv','export','--project',R/'apps/lecturer-app','--frozen','--no-dev','--no-emit-project','--no-hashes','--output-file',requirements)
 run('uv','pip','install','--python',python,'--no-deps','-r',requirements,wheel[0])
 install_quickjs(app/'converters')
 slim_appdir(app);require_slim(app);require_xft_tk(app/'python/lib')
 from license_inputs import check_converters
 check_converters(app)
 run(python,'-I','-B','-c',"""
import dbm, importlib.util, tempfile
from pathlib import Path
assert importlib.util.find_spec('_dbm') is None, 'Unexpected Berkeley DB backend'
with tempfile.TemporaryDirectory() as tmp:
 path = str(Path(tmp) / 'probe')
 with dbm.open(path, 'n') as store:
  store['probe'] = b'ok'
 assert dbm.whichdb(path) == 'dbm.sqlite3'
 with dbm.open(path, 'r') as store:
  assert store['probe'] == b'ok'
from jinja2 import Environment
from markupsafe import escape
assert escape.__module__ == 'markupsafe._native'
assert Environment(autoescape=True).from_string('{{ value }}').render(value='<a>&') == '&lt;a&gt;&amp;'
""")
 catalog, = app.glob('python/lib/python*/site-packages/app/builtin_artifacts')
 run('python3',R/'scripts/builtin_inventory.py',catalog)
 from license_inputs import bundled,records
 (catalog.parent/'licenses/runtime.json').write_bytes(bundled(records(),image=True))
 write_apprun(app)
 (app/'lecturer.desktop').write_text('[Desktop Entry]\nType=Application\nName=Logseq Lecturer\nExec=AppRun\nIcon=lecturer\nCategories=Office;\nTerminal=false\n')
 shutil.copyfile(R/'apps/lecturer-app/app/assets/lecturer.svg',app/'lecturer.svg')
 (app/'.DirIcon').symlink_to('lecturer.svg')
 # Extract the build tool to avoid requiring FUSE in CI.
 td=base/'tool';td.mkdir(exist_ok=True)
 run(tool,'--appimage-extract',cwd=td,stdout=subprocess.DEVNULL)
 v=(R/'VERSION').read_text().strip();out=R/f'dist/Logseq-Lecturer-{v}-x86_64.AppImage'
 run(td/'squashfs-root/AppRun','--runtime-file',cached(c['runtime']),app,out,env={**os.environ,'ARCH':'x86_64','SOURCE_DATE_EPOCH':os.environ.get('SOURCE_DATE_EPOCH','1794960000')})
 print(out)
if __name__=='__main__':main()
