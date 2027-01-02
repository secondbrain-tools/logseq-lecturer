"""Resolved Python source graph with narrow, reviewed legacy-edge exceptions."""
import ast,importlib.util,json,pathlib,re,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
# Pure modules of the Tk adapter (resolve-main-window-critique): testable without a display.
PURE_UI={'app.ui.publish_readiness','app.ui.failure_text','app.ui.system_appearance','app.ui.tray_state','app.ui.status_notifier','app.ui.run_progress'}
FORBIDDEN={'tkinter','requests','subprocess','urllib.request','app.logseq.gateway','app.artifacts.publisher','app.renderer'}
def layer(module):
 if module in ('app.cli','app.gui','app.native_processor') or module.startswith(('app.ui.','app.cli.')):return 'composition'
 if module=='app.application' or module.startswith('app.application.'):return 'application'
 if module.startswith('app.authoring.') and module not in ('app.authoring.native_adapter','app.authoring.boundary'):return 'core'
 if module in ('app.logseq.native','app.logseq.native_identity','app.artifacts.models'):return 'core'
 if module in ('app.authoring.boundary','app.artifacts.lifecycle','app.template_architecture.copy_template','app.logseq.presentation_selection') or module.startswith('app.watcher.'):return 'application'
 return 'adapter'
def imports(source,module='app.fixture',package=False):
 tree=ast.parse(source);base=module if package else module.rpartition('.')[0]
 for n in ast.walk(tree):
  if isinstance(n,ast.Import):
   for x in n.names:yield x.name
  elif isinstance(n,ast.ImportFrom):
   target=importlib.util.resolve_name('.'*n.level+(n.module or ''),base) if n.level else n.module or ''
   yield target
   for x in n.names:
    if x.name!='*':yield target+'.'+x.name
  elif isinstance(n,ast.Call) and n.args and isinstance(n.args[0],ast.Constant) and isinstance(n.args[0].value,str):
   if isinstance(n.func,ast.Name) and n.func.id=='__import__' or isinstance(n.func,ast.Attribute) and n.func.attr=='import_module':
    value=n.args[0].value;yield importlib.util.resolve_name(value,base) if value.startswith('.') else value

# The shared application boundary and the command line never depend on the desktop toolkit (ADR-suite-014).
TK_FREE=('app.application','app.cli')
def _within(module,roots):return any(module==r or module.startswith(r+'.') for r in roots)
def forbidden(src,target):
 if src=='scripts.release_policy' and target!='re':
  return 'release-policy-outward'
 if src=='scripts.license_review' and target not in ('collections','collections.Counter'):
  return 'release-review-outward'
 if src in ('app.application.workspaces','app.application.project_steps','app.authoring.projects') and _within(target,('os','pathlib','subprocess','shutil','socket')):
  return 'workspace-policy-outward'
 if src=='app.application.desktop_slides' and _within(target,('subprocess','socket','webbrowser','pathlib','os')):
  return 'desktop-slides-outward'
 if src=='app.application.presentation_services' and _within(target,('subprocess','socket','urllib.request','docker','pathlib','shutil')):
  return 'service-policy-outward'
 a,b=layer(src),layer(target)
 if _within(src,TK_FREE) and _within(target,('tkinter','app.ui','app.gui')):return 'toolkit-in-cli'
 if (src=='app.gui' or src.startswith('app.ui.') and src!='app.ui.ui_calls') and any(target==x or target.startswith(x+'.') for x in ('app.logseq.gateway','app.logseq.repository','app.native_processor','app.artifacts.publisher','app.renderer','app.compiler')):return 'driving-bypass'
 if 'lecturer-plugin' in target:return 'cross-application'
 if (src in PURE_UI or src.startswith('app.watcher.')) and (target=='tkinter' or target.startswith('tkinter.')):return 'toolkit-in-pure-module'
 if a=='core' and (b!='core' and target.startswith('app.') or any(target==x or target.startswith(x+'.') for x in FORBIDDEN)):return 'core-outward'
 if a=='application' and target.startswith('app.') and b in ('adapter','composition'):return 'application-concrete'
 return None

def violations(source,core=False):
 return [m for m in imports(source) if any(m==x or m.startswith(x+'.') for x in FORBIDDEN)] if core else [m for m in imports(source) if 'lecturer-plugin' in m]

def graph(root=ROOT):
 modules={f'scripts.{name}':root/f'scripts/{name}.py' for name in ('license_review','release_policy')}
 for p in (root/'apps/lecturer-app/app').rglob('*.py'):
  rel=p.relative_to(root/'apps/lecturer-app').with_suffix('');module='.'.join(rel.parts)
  if p.name=='__init__.py':module=module.removesuffix('.__init__')
  modules[module]=p
 if len(modules)<50:raise ValueError('Production graph unexpectedly empty/incomplete')
 edges=set()
 for module,p in modules.items():
  for name in imports(p.read_text(),module,p.name=='__init__.py'):
   target=name
   while target not in modules and '.' in target:target=target.rpartition('.')[0]
   if target not in modules:target=name
   if target!=module:edges.add((module,target))
 return modules,edges

# The Lecturer namespace has one home in the app (app.logseq.native_identity).
IDENT_OWNERS=('app.logseq.native_identity',)
IDENT_LITERAL=re.compile(r'plugin\.(?:property|class)\.|^logseq_lecturer_')
def ident_literals(source):
 return sorted({n.value for n in ast.walk(ast.parse(source)) if isinstance(n,ast.Constant) and isinstance(n.value,str) and IDENT_LITERAL.search(n.value)})

def findings(root=ROOT):
 modules,edges=graph(root)
 found=[{'source':s,'target':t,'rule':rule} for s,t in sorted(edges) if (rule:=forbidden(s,t))]
 for module,p in sorted(modules.items()):
  if any(module==o or module.startswith(o+'.') for o in IDENT_OWNERS):continue
  found+=[{'source':module,'target':value,'rule':'native-ident-literal'} for value in ident_literals(p.read_text())]
 return modules,found

def check(root=ROOT):
 modules,found=findings(root);p=root/'scripts/architecture-exceptions.json';exceptions=json.loads(p.read_text())['edges']
 for policy in ('app.application.workspaces','app.application.project_steps','app.authoring.projects'):
  if policy not in modules:raise ValueError('Missing workspace policy')
  for fixture in ('from pathlib import Path','import os as files','from tkinter import Button','from ..presentation import project_files','importlib.import_module("shutil")'):
   if not any(forbidden(policy,t) for t in imports(fixture,policy)):raise ValueError('Workspace dependency control failed')
 policy='app.application.desktop_slides'
 if policy not in modules or 'app.presentation.preview_window' not in modules:raise ValueError('Missing desktop slide boundary')
 for fixture in ('import subprocess as run','from tkinter import Button','from ..presentation import preview_window',
                 'importlib.import_module("webbrowser")','if TYPE_CHECKING:\n from app.presentation.preview_window import PreviewWindow'):
  if not any(forbidden(policy,t) for t in imports(fixture,policy)):raise ValueError('Desktop slide dependency control failed')
 policy='app.application.presentation_services'
 if policy not in modules or 'app.presentation.service_providers' not in modules:raise ValueError('Missing service boundary')
 for fixture in ('import subprocess as run','from tkinter import Button','from ..presentation import service_providers','importlib.import_module("docker")'):
  if not any(forbidden(policy,t) for t in imports(fixture,policy)):raise ValueError('Service dependency control failed')
 planner='app.authoring.browser_layout'
 if planner not in modules:raise ValueError('Browser planner missing from production graph')
 for fixture in ('from ..renderer import browser as view', 'import app.renderer as view',
                 'importlib.import_module("app.renderer.browser")','if TYPE_CHECKING:\n from app.renderer import browser'):
  if not any(forbidden(planner,t)=='core-outward' for t in imports(fixture,planner)):
   raise ValueError('Browser planner dependency control failed')
 allowed={(e['source'],e['target'],e['rule']) for e in exceptions}
 for e in exceptions:
  if not all(e.get(k) for k in ['owner','rationale','removalTrigger']):raise ValueError('Incomplete architecture exception')
 actual={(e['source'],e['target'],e['rule']) for e in found}
 if actual-allowed:raise ValueError('Forbidden dependencies: '+repr(sorted(actual-allowed)))
 if allowed-actual:raise ValueError('Obsolete exceptions must be removed: '+repr(sorted(allowed-actual)))
 print(f'Architecture: {len(modules)} resolved modules; {len(exceptions)} explicit legacy edges; no new violations')
if __name__=='__main__':check()
