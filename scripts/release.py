"""Build-once release candidates, executable qualification and read-only validation."""
import contextlib
import re
import argparse,hashlib,json,os,pathlib,platform,shutil,subprocess,sys,tempfile,zipfile
R=pathlib.Path(__file__).resolve().parents[1];D=R/'dist'
# uv installs the Xft-enabled interpreter from this pinned list until a uv release lists it (ADR-suite-013).
os.environ.setdefault('UV_PYTHON_DOWNLOADS_JSON_URL',str(R/'scripts/uv-python-downloads.json'))
def sha(p):
 digest=hashlib.sha256()
 with p.open('rb') as stream:
  while chunk:=stream.read(1024*1024):digest.update(chunk)
 return digest.hexdigest()
def read(p):return json.loads(p.read_text())
def write(p,value):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(value,indent=2)+'\n')
def run(*args,**kw):
 try:return subprocess.run([str(a) for a in args],check=True,**kw)
 except subprocess.CalledProcessError as e:
  if e.stdout:print(e.stdout)
  if e.stderr:print(e.stderr,file=sys.stderr)
  raise
def version():return (R/'VERSION').read_text().strip()
def artifacts():
 v=version();from suite import version as check_version;check_version()
 from suite import re
 pv=re.sub(r'-(rc|beta|alpha)\.(\d+)',lambda m:{'rc':'rc','beta':'b','alpha':'a'}[m[1]]+m[2],v)
 names=['logseq-lecturer-plugin.zip',f'Logseq-Lecturer-{v}-x86_64.AppImage',f'logseq_lecturer-{pv}-py3-none-any.whl',f'logseq_lecturer-{pv}.tar.gz']
 # The product was renamed to Logseq Lecturer before its first public release.
 former=sorted(p.name for p in D.iterdir() if p.name.lower().replace('_','-').startswith('logseq-publisher'))
 if former:raise ValueError('Former product asset names: '+', '.join(former))
 if sorted(p.name for p in D.glob('*.zip'))!=[names[0]]:raise ValueError('Exactly one attached ZIP is allowed')
 for n in names:
  if not (D/n).is_file():raise ValueError('Missing artifact: '+n)
 return {n:sha(D/n) for n in names}
# The plugin ZIP that scripts/suite.py build writes; icon.svg is declared as logseq.icon.
PLUGIN_PAYLOAD={'package.json','icon.svg','dist/index.js','dist/BUILD.json','README.md','LICENSE'}
def candidate():
 hashes=artifacts()
 from builtin_inventory import main as verify_catalog
 verify_catalog([D/name for name in hashes if name.endswith((".whl", ".tar.gz"))])
 with zipfile.ZipFile(D/'logseq-lecturer-plugin.zip') as z:
  pkg=json.loads(z.read('package.json'));build=json.loads(z.read('dist/BUILD.json'))
  if pkg['version']!=version() or pkg['main']!='dist/index.js' or pkg['logseq']['id']!='logseq-lecturer':raise ValueError('Plugin identity/version drift')
  if hashlib.sha256(z.read(pkg['main'])).hexdigest()!=build['sha256']:raise ValueError('Bundle digest mismatch')
  if set(z.namelist())!=PLUGIN_PAYLOAD:raise ValueError('Unexpected plugin payload')
 try:commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=R,text=True,stderr=subprocess.DEVNULL).strip()
 except subprocess.CalledProcessError:commit=None
 return {'version':version(),'commit':commit,'artifacts':hashes,'pluginBuild':build['fingerprint'],'pluginBundleSha256':build['sha256'],'toolchainSha256':sha(R/'scripts/appimage-toolchain.json'),'contractManifestSha256':sha(R/'apps/lecturer-app/app/contracts/manifest.json'),'producerSchemaSha256':sha(R/'apps/lecturer-plugin/docs/schema-manifest.json')}
def distribution(c, folder, fetch=None, preview=False):
 from license_materials import FILES, materials
 allowed=set(c['artifacts'])|set(FILES)|{'candidate.json','release-manifest.json','SHA256SUMS'}
 extra=[p.name for p in folder.iterdir() if p.name not in allowed and (p.is_file() or p.is_symlink())]
 if extra:raise ValueError('Unexpected release assets: '+str(sorted(extra)))
 return {**c,**materials(folder,c,fetch,preview)}

def capture(preview=False):
 from appimage import cached
 c=candidate()
 if preview:
  # No draft can replace an already-qualified file.
  folder=R/'build/license-preview'
  folder.mkdir(parents=True,exist_ok=True)
  for name in c['artifacts']:shutil.copy2(D/name,folder/name)
  distribution(c,folder,cached,True)
  print('Unqualified license preview:',folder)
  return
 result=distribution(c,D,cached)
 tmp=D/'.candidate.tmp'
 write(tmp,result)
 tmp.replace(D/'candidate.json')
 print('Candidate captured')

def verified_candidate():
 c=read(D/'candidate.json')
 if c!=distribution(candidate(),D):raise ValueError('Candidate changed after build; regenerate then requalify')
 return c

FONT_REPORT='Desktop fonts: '
EXPECTED_FONTS={'fontSystem':'xft','TkDefaultFont':'DejaVu Sans','TkFixedFont':'DejaVu Sans Mono'}
def desktop_fonts(log):
 """Return the font report of a GUI smoke log, or reject a bitmap-font Tk (ADR-suite-013)."""
 lines=[line[len(FONT_REPORT):] for line in log.splitlines() if line.startswith(FONT_REPORT)]
 if not lines:raise ValueError('Smoke log has no desktop font report')
 report=json.loads(lines[-1])
 if report.get('fontSystem')!='xft':raise ValueError(f"Embedded Tk uses the font system {report.get('fontSystem')}, not xft")
 for name,family in EXPECTED_FONTS.items():
  if report.get(name)!=family:raise ValueError(f'{name} resolved to {report.get(name)!r}, not {family!r}')
 if report.get('userFontFiles'):raise ValueError('Font files written to the user font directory: '+', '.join(report['userFontFiles']))
 return report

def qualify():
 c=verified_candidate();label=os.environ.get('SUITE_PLATFORM')
 if label not in ['ubuntu-22.04','ubuntu-24.04','local']:raise ValueError('Set SUITE_PLATFORM=local or the CI matrix platform')
 if label!='local':
  values=dict(line.strip().split('=',1) for line in pathlib.Path('/etc/os-release').read_text().splitlines() if '=' in line)
  if label!='ubuntu-'+values.get('VERSION_ID','').strip(chr(34)):raise ValueError('Qualification label does not match host OS')
 with tempfile.TemporaryDirectory(prefix='lecturer-qualify-') as tmp:
  tmp=pathlib.Path(tmp);venv=tmp/'installed';run('uv','venv','--python','3.13.18',venv);python=venv/'bin/python'
  req=tmp/'requirements.txt';run('uv','export','--project',R/'apps/lecturer-app','--frozen','--no-dev','--no-emit-project','--no-hashes','--output-file',req,stdout=subprocess.DEVNULL)
  wheel=next(D.glob('*.whl'));run('uv','pip','install','--python',python,'--no-deps','-r',req,wheel)
  image=next(D.glob('*.AppImage'));run(image,'--appimage-extract',cwd=tmp,stdout=subprocess.DEVNULL)
  from builtin_inventory import main as verify_catalog
  extracted_catalog, = (tmp/'squashfs-root').glob('python/lib/python*/site-packages/app/builtin_artifacts')
  verify_catalog([extracted_catalog])
  installed=tmp/'squashfs-root/python/bin/python3.13'
  smoke=R/'scripts/installed_smoke.py';logs=[]
  for exe in [python,installed]:
   result=run(exe,'-I',smoke,version(),cwd=tmp,env={**os.environ,'PATH':'','PYTHONPATH':'','PYTHONDONTWRITEBYTECODE':'1'},capture_output=True,text=True);logs.append(result.stdout);print(result.stdout)
   run(exe,'-I','-m','app','--help',cwd=tmp,env={**os.environ,'PATH':'','PYTHONPATH':''},stdout=subprocess.DEVNULL)
   cli_smoke(exe,tmp)
  mounted=False
  if os.environ.get('SUITE_REQUIRE_MOUNT')=='1':
   run(image,'--help',cwd=tmp,env={**os.environ,'PYTHONPATH':''},stdout=subprocess.DEVNULL);mounted=True
   from license_materials import prepare_launcher
   rebuild=tmp/'launcher'
   prepare_launcher(D,rebuild)
   run('bash','relink.sh','--test',image,cwd=rebuild)
  # AppRun must also locate the embedded interpreter after moving the AppDir.
  moved=tmp/'relocated app';(tmp/'squashfs-root').rename(moved);run(moved/'AppRun','--help',cwd=tmp,stdout=subprocess.DEVNULL)
  cli_smoke(moved/'AppRun',tmp,module=False)
  if os.environ.get('DISPLAY'):
   fonts=[]
   for exe in [python,moved/'python/bin/python3.13']:
    options=['--gui'] if exe==python else ['--gui','--diagrams']
    result=run(exe,'-I',smoke,version(),*options,cwd=tmp,env={**os.environ,'PYTHONPATH':'','HOME':str(tmp/'home'),'XDG_CONFIG_HOME':str(tmp/'config'),'XDG_DATA_HOME':str(tmp/'data')},capture_output=True,text=True)
    print(result.stdout);logs.append(result.stdout);fonts.append(desktop_fonts(result.stdout))
  else:raise RuntimeError('GUI qualification requires DISPLAY (use xvfb-run in CI)')
 write(R/f'build/qualification/{label}.json',{'version':version(),'status':'passed','kind':'installed','platform':label,'artifacts':c['artifacts'],'candidateSha256':sha(D/'candidate.json'),'mountedAppImage':mounted,'relinkedLauncher':mounted,'smokeLogs':logs,'desktopFonts':fonts,'qualificationScope':'Fresh installed/core smoke plus separately required native suite; historical feature receipt sources are audited, not re-sealed','checks':['wheel isolated','embedded Python isolated','Typst child process','packaged resources and hashes','relocated AppRun','offline CLI','Tk GUI','Xft desktop fonts']})

def cli_smoke(exe,tmp,module=True):
 """Offline installed command-line smoke (add-command-line-automation, task 2.10): no Logseq host needed."""
 settings=tmp/'cli-smoke.yaml';settings.write_text('output-dir: '+json.dumps(str(tmp/'cli-output'))+'\n')
 env={**os.environ,'PATH':'','PYTHONPATH':'','HOME':str(tmp/'cli-home'),'XDG_CONFIG_HOME':str(tmp/'cli-config')}
 prefix=[exe,'-I','-m','app'] if module else [exe]
 line=run(*prefix,'--version',cwd=tmp,env=env,capture_output=True,text=True).stdout.strip()
 if line!=f'Logseq Lecturer {version()}':raise RuntimeError('CLI --version: '+line)
 for argv in (['version'],['paths'],['themes','list']):
  document=json.loads(run(*prefix,'--config',settings,*argv,'--format','json',cwd=tmp,env=env,capture_output=True,text=True).stdout)
  if document.get('schema')!='logseq-lecturer/cli-v1' or document.get('status')!='ok':raise RuntimeError('CLI '+' '.join(argv)+': '+json.dumps(document))
 if not json.loads(run(*prefix,'--config',settings,'themes','list','--format','json',cwd=tmp,env=env,capture_output=True,text=True).stdout)['result']['items']:raise RuntimeError('CLI themes list is empty')
 if (tmp/'cli-output').exists():raise RuntimeError('offline CLI commands created the output directory')

def check_receipts(c,receipt_dir):
 expected={'ubuntu-22.04':'installed','ubuntu-24.04':'installed','native':'native'}
 for name,kind in expected.items():
  x=read(receipt_dir/(name+'.json'))
  if x.get('status')!='passed' or x.get('kind')!=kind or x.get('version')!=version() or x.get('artifacts')!=c['artifacts'] or x.get('candidateSha256')!=sha(D/'candidate.json'):raise ValueError('Missing/stale qualification: '+name)
 for name in ['ubuntu-22.04','ubuntu-24.04']:
  receipt=read(receipt_dir/(name+'.json'))
  if receipt.get('mountedAppImage') is not True:raise ValueError('Mounted AppImage qualification missing: '+name)
  if receipt.get('relinkedLauncher') is not True:raise ValueError('Launcher relink qualification missing: '+name)
  reports=receipt.get('desktopFonts') or []
  if len(reports)!=2 or any(r.get('fontSystem')!='xft' for r in reports):raise ValueError('Xft desktop font qualification missing: '+name)
  logs=receipt.get('smokeLogs',[])
  if not any(re.search(r'^Packaged mermaid SVG: [0-9a-f]{64}$',log,re.MULTILINE) for log in logs):
   raise ValueError('Packaged mermaid qualification missing: '+name)
  if not any('Unconfigured Draw.io: DRAWIO_TOOL_UNQUALIFIED' in log.splitlines() for log in logs):
   raise ValueError('External Draw.io qualification missing: '+name)
 return expected

def check(assemble=False):
 c=verified_candidate();check_receipts(c,R/'build/qualification')
 if os.environ.get('GITHUB_REF_TYPE')=='tag' and os.environ.get('GITHUB_REF_NAME')!='v'+version():raise ValueError('Tag/product version mismatch')
 manifest={**c,'qualifications':{n:read(R/f'build/qualification/{n}.json') for n in ['ubuntu-22.04','ubuntu-24.04','native']}}
 mp=D/'release-manifest.json';sp=D/'SHA256SUMS'
 if assemble:write(mp,manifest)
 elif read(mp)!=manifest:raise ValueError('Release manifest mismatch')
 sums=''.join(f'{sha(D/n)}  {n}\n' for n in sorted([*c['artifacts'],*c['companions'],'release-manifest.json','candidate.json']))
 if assemble:sp.write_text(sums)
 elif sp.read_text()!=sums:raise ValueError('Checksum file mismatch')
 print('Release artifacts and exact-byte qualifications verified')

def remove_owned_tree(path):
 if not path.exists():return
 path.chmod(0o700)
 for item in path.rglob('*'):
  if not item.is_symlink():item.chmod(0o700 if item.is_dir() else 0o600)
 shutil.rmtree(path)

def collect_proof_logs(app_root,target):
 # Proof logs are development output (ADR-suite-012): the native run writes them below
 # output/proof-logs/ of its temporary app copy, and release CI uploads this copy.
 if target.exists():remove_owned_tree(target)
 source=app_root/'output/proof-logs'
 if source.is_dir():shutil.copytree(source,target)
 return sorted(p.relative_to(target).as_posix() for p in target.rglob('*') if p.is_file()) if target.exists() else []

@contextlib.contextmanager
def native_workspace():
 path=pathlib.Path(tempfile.mkdtemp(prefix='lecturer-native-'))
 try:yield path
 finally:remove_owned_tree(path)

def native():
 c=verified_candidate()
 with native_workspace() as temp:
  temp=pathlib.Path(temp);root=temp/'lecturer-app';shutil.copytree(R/'apps/lecturer-app',root,ignore=shutil.ignore_patterns('.venv','.cache','node_modules','output','output_','build','*.egg-info','__pycache__'))
  (root/'tests/e2e/node_modules').symlink_to(R/'node_modules',target_is_directory=True)
  plugin=temp/'plugin';plugin.mkdir()
  with zipfile.ZipFile(D/'logseq-lecturer-plugin.zip') as z:z.extractall(plugin)
  venv=temp/'installed';run('uv','venv','--python','3.13.18',venv);python=venv/'bin/python'
  req=temp/'requirements.txt';run('uv','export','--project',R/'apps/lecturer-app','--frozen','--no-dev','--no-emit-project','--no-hashes','--output-file',req,stdout=subprocess.DEVNULL);run('uv','pip','install','--python',python,'--no-deps','-r',req,next(D.glob('*.whl')))
  (root/'.venv').symlink_to(venv,target_is_directory=True)
  env={**os.environ,'LOGSEQ_RELEASE_CANDIDATE':str(D/'candidate.json'),'LOGSEQ_E2E_EXTENSION':str(plugin),'LOGSEQ_TEST_SCHEMA':str(R/'apps/lecturer-plugin/docs/schema-manifest.json'),'LOGSEQ_E2E_PROFILE':'suite-release','LECTURER_ACCEPTANCE_INSTALLED':'1','LECTURER_ACCEPTANCE_PYTHON':str(python)}
  fixtures=root/'output/playwright/native/fixtures';fixtures.mkdir(parents=True,exist_ok=True)
  run(python,'-I','-c','from PIL import Image; import sys; Image.new("RGB",(8,8),"blue").save(sys.argv[1])',fixtures/'sample.png')
  cwd=root/'tests/e2e'
  run('node','cli.mjs','prepare',cwd=cwd,env=env);run('node','cli.mjs','init',cwd=cwd,env=env)
  try:
   run(R/'node_modules/.bin/playwright','test','--config','production.config.mjs','release-native.spec.mjs','pipeline-native.spec.mjs','presentation-selection.spec.mjs','content-fit.spec.mjs','browser-panes.spec.mjs',cwd=cwd,env=env)
  finally:
   diagnostics=R/'build/qualification/native-diagnostics'
   if diagnostics.exists():remove_owned_tree(diagnostics)
   if (root/'output').exists():shutil.copytree(root/'output',diagnostics)

  collect_proof_logs(root,R/'build/qualification/native-evidence')
 if verified_candidate()!=c:raise ValueError('Candidate changed during native qualification')
 write(R/'build/qualification/native.json',{'status':'passed','kind':'native','version':version(),'candidateSha256':sha(D/'candidate.json'),'artifacts':c['artifacts'],'host':'Logseq 2.0.2','checks':['isolated profile','distributed plugin','installed wheel','native pipeline','watcher','preview','restart']})

if __name__=='__main__':
 cmd=sys.argv[1]
 if cmd=='candidate':capture()
 elif cmd=='license-preview':capture(True)
 elif cmd=='qualify':qualify()
 elif cmd=='native':native()
 elif cmd=='assemble':check(True)
 elif cmd=='check':check()
 else:raise SystemExit('Unknown release command')
