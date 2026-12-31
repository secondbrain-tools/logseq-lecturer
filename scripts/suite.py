"""Root orchestration. Check commands never regenerate maintained source files."""
import argparse,json,os,pathlib,re,shutil,subprocess,sys,tempfile,zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
APP=ROOT/'apps/lecturer-app';PLUGIN=ROOT/'apps/lecturer-plugin';DIST=ROOT/'dist'
# uv installs the Xft-enabled interpreter from this pinned list until a uv release lists it (ADR-suite-013).
os.environ.setdefault('UV_PYTHON_DOWNLOADS_JSON_URL',str(ROOT/'scripts/uv-python-downloads.json'))
def run(*args,cwd=ROOT,env=None):
 subprocess.run([str(a) for a in args],cwd=cwd,env=env,check=True)
def py(*args,env=None):run('uv','run','--frozen','--extra','dev','python',*args,cwd=APP,env=env)
def version(sync=False):
 v=(ROOT/'VERSION').read_text().strip()
 if not re.fullmatch(r'\d+\.\d+\.\d+(?:-(?:rc|beta|alpha)\.\d+)?',v):raise ValueError('Invalid SemVer')
 pv=re.sub(r'-(rc|beta|alpha)\.(\d+)',lambda m:{'rc':'rc','beta':'b','alpha':'a'}[m[1]]+m[2],v)
 for file,wanted in [(ROOT/'package.json',v),(PLUGIN/'package.json',v)]:
  data=json.loads(file.read_text())
  if sync:data['version']=wanted;file.write_text(json.dumps(data,indent=2)+'\n')
  elif data['version']!=wanted:raise ValueError(f'Version drift: {file}')
 p=APP/'pyproject.toml';text=p.read_text()
 if sync:p.write_text(re.sub(r'(?m)^version = ".*"',f'version = "{pv}"',text,count=1))
 elif f'version = "{pv}"' not in text:raise ValueError('Python version drift')
 p=PLUGIN/'src/startup.js';text=p.read_text()
 if sync:p.write_text(re.sub(r'(export const VERSION\s*=\s*)[\'\"][^\'\"]+[\'\"]',lambda m:m[1]+json.dumps(v),text))
 elif not re.search(r'VERSION\s*=\s*[\'\"]'+re.escape(v)+r'[\'\"]',text):raise ValueError('Startup version drift')
 # Keep dependency resolutions intact when changing only the product version.
 p=ROOT/'package-lock.json';lock=json.loads(p.read_text())
 for item in (lock,lock['packages'][''],lock['packages']['apps/lecturer-plugin']):
  if sync:item['version']=v
  elif item['version']!=v:raise ValueError('npm lock version drift')
 if sync:p.write_text(json.dumps(lock,indent=2,ensure_ascii=False)+'\n')
 p=APP/'uv.lock';text=p.read_text()
 product=r'(?m)(^name = "logseq-lecturer"\nversion = ")[^"]+(")'
 updated,count=re.subn(product,lambda m:m[1]+pv+m[2],text)
 if count!=1:raise ValueError('Expected exactly one Lecturer version in uv.lock')
 if sync:p.write_text(updated)
 elif text!=updated:raise ValueError('uv lock version drift')
 return v

def contracts():
 run('node','scripts/contracts-check.mjs')
 py('scripts/verification/check_runtime_contracts.py');py('scripts/verification/sync_contracts.py')

def docs():
 run('python3','openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py','--source-only')

def build():
 from license_inputs import prepare,plugin_license
 rows=prepare()
 v=version();DIST.mkdir(exist_ok=True)
 run('npm','run','build','--workspace','logseq-plugin-lecturer')
 run('python3', ROOT/'scripts/builtin_inventory.py')
 py('-m','build','--outdir',DIST)
 run('python3', ROOT/'scripts/builtin_inventory.py', *sorted(DIST.glob('*.whl')), *sorted(DIST.glob('*.tar.gz')))
 with zipfile.ZipFile(DIST/'logseq-lecturer-plugin.zip','w',zipfile.ZIP_DEFLATED) as z:
  for rel in ['package.json','icon.svg','dist/index.js','dist/BUILD.json','README.md','LICENSE']:
   info=zipfile.ZipInfo(rel,(2026,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o100644 << 16;z.writestr(info,plugin_license(rows) if rel=='LICENSE' else (PLUGIN/rel).read_bytes())

def release_check():
 run('python3','scripts/release.py','check')

def _app_tests(*paths):
 # Supply the pinned qjs only to the renderer tests, not the rest of the build.
 args=('-m','pytest','-q',*paths)
 if sys.platform!='linux' or os.uname().machine!='x86_64':
  return py(*args)
 from appimage import install_quickjs
 with tempfile.TemporaryDirectory() as tools:
  install_quickjs(pathlib.Path(tools))
  py(*args,env=dict(os.environ,PATH=tools+os.pathsep+os.environ['PATH']))

def main():
 cmd=sys.argv[1]
 if cmd=='version-sync':version(True)
 elif cmd=='setup':
  run('npm','ci');run('uv','sync','--frozen','--extra','dev',cwd=APP)
 elif cmd=='dev-app':
  args=sys.argv[2:]
  if sys.platform=='linux' and os.uname().machine=='x86_64' and not set(args)&{'--help','-h','--version'}:
   py(ROOT/'scripts/dev_app.py',*args)
  else:py('-m','app',*args)
 elif cmd=='dev-plugin':run('npm','run','build','--workspace','logseq-plugin-lecturer');print('Load unpacked plugin:',PLUGIN)
 elif cmd=='contracts-check':contracts()
 elif cmd=='docs-check':docs()
 elif cmd=='check':
  run('python3','scripts/license_inputs.py')
  version();run('python3','scripts/tone_icons.py');run('python3','scripts/builtin_inventory.py');run('npm','run','check','--workspace','logseq-plugin-lecturer');run('npm','run','check:build','--workspace','logseq-plugin-lecturer');contracts();run('python3','scripts/architecture.py');run('node','scripts/architecture-js.mjs');docs()
 elif cmd=='test':run('npm','test','--workspace','logseq-plugin-lecturer');run('npm','test','--workspace','lecturer-demo-tools');_app_tests('tests');run('python3','-m','unittest','discover','-s','scripts/tests')
 elif cmd=='e2e':run('python3','scripts/release.py','native')
 elif cmd=='build':build()
 elif cmd=='candidate':run('python3','scripts/release.py','candidate')
 # The host provides jsonschema. qualify creates its own pinned Python environment for product tests.
 elif cmd=='qualify':run('python3',ROOT/'scripts/release.py','qualify')
 elif cmd=='appimage':run('uv','run','--project',APP,'--frozen','python',ROOT/'scripts/appimage.py')
 elif cmd=='release-check':release_check()
 else:raise ValueError(cmd)
if __name__=='__main__':main()
