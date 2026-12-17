"""Runs with -I from a temporary cwd and imports only installed product bytes."""
import sys,pathlib,hashlib,json,importlib.metadata,tempfile
assert importlib.metadata.version('logseq-lecturer')==sys.argv[1]
import app.native_processor as p
assert '/apps/lecturer-app/app/' not in str(pathlib.Path(p.__file__).resolve())
from importlib.resources import files
from app.contracts import load_contracts
from app.template_architecture.builtin import builtin_directory
from app.compiler_process import compile_bounded
from app.compiler import font_resources
from datetime import datetime,timezone
load_contracts(verify_hashes=True)
builtin=builtin_directory();manifest=json.loads((builtin/'lecturer-builtin-manifest.json').read_text())
for path,digest in manifest['files'].items():assert hashlib.sha256((builtin/path).read_bytes()).hexdigest()==digest,path
with tempfile.TemporaryDirectory() as tmp:
 root=pathlib.Path(tmp);fonts=root/'resources/fonts';fonts.mkdir(parents=True)
 for name,data in font_resources().items():(fonts/name).write_bytes(data)
 source=root/'main.typ';source.write_text('#set text(font:"DejaVu Sans")\nInstalled suite qualification')
 assert compile_bounded(source,root=root,timestamp=datetime(2026,11,18,tzinfo=timezone.utc)).startswith(b'%PDF-')
if '--gui' in sys.argv:
 from app.config import get_user_config_dir
 config_path=pathlib.Path(get_user_config_dir())/'config.yaml'
 config_path.parent.mkdir(parents=True,exist_ok=True)
 from app.gui import PresentationApp
 for text in ['', 'templates:\n  root-directories: [template-modules]\n', 'templates: [broken', 'templates: {root-directories: [/missing/custom]}']:
  config_path.write_text(text)
  gui=PresentationApp()
  if not text:
   target='certifi' if (files('app')/'licenses'/'runtime.json').is_file() else 'reveal.js'
   dialog=gui.show_licenses()
   dialog.query.set(target)
   assert dialog.selected['name']==target
   assert 'MPL-2.0' in dialog.detail.get('1.0','end') if target=='certifi' else 'MIT' in dialog.detail.get('1.0','end')
   dialog.destroy()
  assert (gui.configuration_notice is not None) == bool(text)
  assert config_path.read_text()==text
  callback_errors=[]
  gui.report_callback_exception=lambda kind,error,trace:callback_errors.append(str(error))
  def close():
   try:
    for timer in gui.tk.call('after','info'):gui.tk.call('after','cancel',timer)
    gui.on_closing()
   finally:gui.quit()
  gui.after(400,close);gui.mainloop()
  assert not callback_errors,callback_errors
  assert config_path.read_text()==text
 # The first PresentationApp prepared fontconfig for this process (ADR-suite-013).
 import os,tkinter,tkinter.font as tkfont
 from app.ui import fonts as desktop_fonts
 tk_root=tkinter.Tk();tk_root.withdraw();desktop_fonts.configure_tkinter(tk_root)
 user_fonts=pathlib.Path(os.environ.get('XDG_DATA_HOME') or pathlib.Path.home()/'.local/share')/'fonts'
 report={'fontSystem':tk_root.tk.eval('::tk::pkgconfig get fontsystem'),
  **{name:tkfont.nametofont(name,tk_root).actual('family') for name in ('TkDefaultFont','TkFixedFont')},
  'userFontFiles':sorted(p.name for p in user_fonts.rglob('*') if p.is_file()) if user_fonts.exists() else []}
 tk_root.destroy()
 print('Desktop fonts: '+json.dumps(report,sort_keys=True))
 # Print first, so a failure names the values it found.
 assert report['fontSystem']=='xft' and report['TkDefaultFont']=='DejaVu Sans' and report['TkFixedFont']=='DejaVu Sans Mono' and not report['userFontFiles'],report
 from unittest.mock import patch
 import tkinter as tk
 from app.config import YamlConfig
 from app.ui.config_ui import ConfigEditor
 from app.template_architecture import ArtifactType, TemplateCatalog
 with tempfile.TemporaryDirectory() as directory:
  root=pathlib.Path(directory)
  settings=root/'config.yaml';settings.write_text('templates: {}\n')
  config=YamlConfig(settings)
  host=tk.Tk();host.withdraw()
  try:
   editor=ConfigEditor(host,config,config.save_config)
   with patch('app.ui.config_ui.simpledialog.askstring',return_value=None):
    editor.copy_builtin_template()
   assert settings.read_text()=='templates: {}\n'
   with patch('app.ui.config_ui.simpledialog.askstring',side_effect=['suite-default','smoke-copy']), \
        patch('app.ui.config_ui.filedialog.askdirectory',return_value=directory), \
        patch('app.ui.config_ui.messagebox.askyesno',return_value=True):
    editor.copy_builtin_template()
   assert settings.read_text()=='templates: {}\n'
   editor.save_and_close()
   restored=YamlConfig(settings)
   catalog=TemplateCatalog.discover_native(restored.get_template_root_directories())
   assert catalog.require_exact('smoke-copy',ArtifactType.TEMPLATE).default_theme=='default'
  finally:
   host.destroy()
print('Installed product smoke passed')
