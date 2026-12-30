import importlib.util,pathlib,unittest
from unittest.mock import patch
p=pathlib.Path(__file__).resolve().parents[1]/'architecture.py';s=importlib.util.spec_from_file_location('architecture',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class ArchitectureTests(unittest.TestCase):
 def test_capture_snapshot_cannot_import_the_desktop(self):
  monitor = m.ROOT / 'apps/lecturer-app/app/watcher/page_monitor.py'
  read = pathlib.Path.read_text
  def injected(path, *args, **kwargs):
   source = read(path, *args, **kwargs)
   return source + '\nfrom ..ui import ui_calls as desktop\n' if path == monitor else source
  with patch.object(pathlib.Path, 'read_text', injected):
   with self.assertRaisesRegex(ValueError, 'app.watch.+page_monitor.+app.ui.ui_calls'):
    m.check()
 def test_tone_resolution_does_not_depend_on_renderers(self):
  for target in m.imports('from ..renderer.block_renderer import TONES','app.authoring.resolver'):
   self.assertEqual(m.forbidden('app.authoring.resolver',target),'core-outward')
 def test_forbidden_core_dependencies(self):
  for source in ['import requests as req','from app.logseq.gateway import GatewayError','import subprocess as process','__import__("requests")']:
   self.assertTrue(m.violations(source,True),source)
 def test_pure_control(self):self.assertEqual(m.violations('from dataclasses import dataclass',True),[])
 def test_relative_and_reexport_resolution(self):self.assertIn('app.logseq.gateway',list(m.imports('from ..logseq import gateway','app.authoring.boundary')))
 def test_application_adapter_boundary(self):self.assertEqual(m.forbidden('app.artifacts.lifecycle','app.artifacts.publisher'),'application-concrete')
 def test_composition_binding_allowed(self):self.assertIsNone(m.forbidden('app.native_processor','app.renderer.presentation'))
 def test_new_violation_is_not_in_registry(self):self.assertEqual(m.forbidden('app.authoring.models','app.gui'),'core-outward')

 def test_driving_adapter_cannot_bypass_application(self):self.assertEqual(m.forbidden('app.ui.new_screen','app.logseq.gateway'),'driving-bypass')

 def test_copy_application_rejects_concrete_filesystem_import(self):
  source = 'from . import template_copy_filesystem as filesystem'
  module = 'app.template_architecture.copy_template'
  imports = m.imports(source, module)
  self.assertTrue(any(m.forbidden(module, target) == 'application-concrete' for target in imports))

 def test_presentation_grouping_rejects_repository_import(self):
  grouping = m.ROOT / 'apps/lecturer-app/app/logseq/presentation_selection.py'
  read_text = pathlib.Path.read_text

  def with_forbidden_import(path, *args, **kwargs):
   source = read_text(path, *args, **kwargs)
   if path == grouping:
    source += '\nfrom . import repository as adapter\n'
   return source

  with patch.object(pathlib.Path, 'read_text', with_forbidden_import):
   modules, findings = m.findings()
  self.assertIn('app.logseq.presentation_selection', modules)
  self.assertIn({'source': 'app.logseq.presentation_selection', 'target': 'app.logseq.repository',
                 'rule': 'application-concrete'}, findings)

 def test_lifecycle_cannot_import_concrete_build_writer(self):
  lifecycle = m.ROOT / 'apps/lecturer-app/app/artifacts/lifecycle.py'
  read_text = pathlib.Path.read_text

  def with_forbidden_import(path, *args, **kwargs):
   source = read_text(path, *args, **kwargs)
   if path == lifecycle:
    source += '\nfrom . import current_build as filesystem\n'
   return source

  with patch.object(pathlib.Path, 'read_text', with_forbidden_import):
   modules, findings = m.findings()
  self.assertIn('app.artifacts.current_build', modules)
  self.assertIn({'source': 'app.artifacts.lifecycle', 'target': 'app.artifacts.current_build',
                 'rule': 'application-concrete'}, findings)

 def test_lifecycle_cannot_import_the_location_adapter(self):
  lifecycle = m.ROOT / 'apps/lecturer-app/app/artifacts/lifecycle.py'
  read_text = pathlib.Path.read_text

  def with_forbidden_import(path, *args, **kwargs):
   source = read_text(path, *args, **kwargs)
   if path == lifecycle:
    source += '\nfrom . import locations as filesystem\n'
   return source

  with patch.object(pathlib.Path, 'read_text', with_forbidden_import):
   modules, findings = m.findings()
  self.assertIn('app.artifacts.locations', modules)
  self.assertIn({'source': 'app.artifacts.lifecycle', 'target': 'app.artifacts.locations',
                 'rule': 'application-concrete'}, findings)

 def test_lifecycle_cannot_import_the_direct_publisher(self):
  lifecycle = m.ROOT / 'apps/lecturer-app/app/artifacts/lifecycle.py'
  read_text = pathlib.Path.read_text

  def with_forbidden_import(path, *args, **kwargs):
   source = read_text(path, *args, **kwargs)
   if path == lifecycle:
    source += '\nfrom .direct import DirectPublisher\n'
   return source

  with patch.object(pathlib.Path, 'read_text', with_forbidden_import):
   modules, findings = m.findings()
  self.assertIn('app.artifacts.direct', modules)
  self.assertIn({'source': 'app.artifacts.lifecycle', 'target': 'app.artifacts.direct',
                 'rule': 'application-concrete'}, findings)

 def test_lifecycle_cannot_import_preview_delivery(self):
  lifecycle = m.ROOT / 'apps/lecturer-app/app/artifacts/lifecycle.py'
  read_text = pathlib.Path.read_text

  def with_forbidden_import(path, *args, **kwargs):
   source = read_text(path, *args, **kwargs)
   if path == lifecycle:
    source += '\nfrom ..presentation.native_preview import NativePreviewService\n'
   return source

  with patch.object(pathlib.Path, 'read_text', with_forbidden_import):
   modules, findings = m.findings()
  self.assertIn({'source': 'app.artifacts.lifecycle', 'target': 'app.presentation.native_preview',
                 'rule': 'application-concrete'}, findings)

 def test_commit_notification_boundary_stays_composition_local(self):
  # The publisher's on_commit callback interface is injected at composition;
  # application-layer modules must not reach the preview delivery adapters.
  self.assertIsNone(m.forbidden('app.native_processor', 'app.presentation.server_registry'))
  self.assertEqual(m.forbidden('app.watcher.auto_generator', 'app.presentation.native_preview'),
                   'application-concrete')
  self.assertEqual(m.forbidden('app.artifacts.lifecycle', 'app.presentation.server_registry'),
                   'application-concrete')

 def test_diagnostic_text_and_locations_stay_core(self):
  read_text = pathlib.Path.read_text
  targets = {m.ROOT / 'apps/lecturer-app/app/authoring/diagnostic_text.py': '\nimport tkinter\n',
             m.ROOT / 'apps/lecturer-app/app/authoring/source_location.py': '\nfrom app.logseq import gateway\n',
             m.ROOT / 'apps/lecturer-app/app/authoring/slide_reference.py': '\nfrom app.ui import problem_list\n',
             m.ROOT / 'apps/lecturer-app/app/authoring/chapter_start_reference.py':
                 '\nfrom app.logseq import gateway\n__import__("app.renderer.presentation")\n'}

  def with_forbidden_import(path, *args, **kwargs):
   return read_text(path, *args, **kwargs) + targets.get(path, '')

  with patch.object(pathlib.Path, 'read_text', with_forbidden_import):
   modules, findings = m.findings()
  for module, target in (('app.authoring.diagnostic_text', 'tkinter'), ('app.authoring.source_location', 'app.logseq.gateway'),
                         ('app.authoring.slide_reference', 'app.ui.problem_list'),
                         ('app.authoring.chapter_start_reference', 'app.logseq.gateway'),
                         ('app.authoring.chapter_start_reference', 'app.renderer.presentation')):
   self.assertIn(module, modules)
   self.assertIn({'source': module, 'target': target, 'rule': 'core-outward'}, findings)

 def test_desktop_theme_and_publish_page_stay_composition(self):
  for module in ('app.ui.theme', 'app.ui.fonts', 'app.ui.publish_page', 'app.ui.publish_readiness'):
   self.assertEqual(m.layer(module), 'composition', module)
  read_text = pathlib.Path.read_text
  core = m.ROOT / 'apps/lecturer-app/app/artifacts/models.py'

  def with_theme_import(path, *args, **kwargs):
   extra = '\nfrom app.ui import theme\n' if path == core else ''
   return read_text(path, *args, **kwargs) + extra

  with patch.object(pathlib.Path, 'read_text', with_theme_import):
   modules, findings = m.findings()
  self.assertIn('app.artifacts.models', modules)
  self.assertIn({'source': 'app.artifacts.models', 'target': 'app.ui.theme', 'rule': 'core-outward'}, findings)

 def test_pure_ui_modules_and_watcher_stay_toolkit_free(self):
  # resolve-main-window-critique, task 1.2: readiness, failure texts and the watcher run without Tk.
  # add-dark-colour-scheme, task 3.1: the system colour-scheme adapter, too.
  for module in ('app.ui.publish_readiness', 'app.ui.failure_text', 'app.ui.system_appearance', 'app.ui.tray_state', 'app.ui.status_notifier', 'app.ui.run_progress', 'app.watcher.auto_generator'):
   self.assertEqual(m.forbidden(module, 'tkinter'), 'toolkit-in-pure-module', module)
   self.assertEqual(m.forbidden(module, 'tkinter.messagebox'), 'toolkit-in-pure-module', module)
  self.assertIsNone(m.forbidden('app.ui.publish_page', 'tkinter'))
  read_text = pathlib.Path.read_text
  watcher = m.ROOT / 'apps/lecturer-app/app/watcher/auto_generator.py'
  failure_text = m.ROOT / 'apps/lecturer-app/app/ui/failure_text.py'
  system_appearance = m.ROOT / 'apps/lecturer-app/app/ui/system_appearance.py'
  tray_state = m.ROOT / 'apps/lecturer-app/app/ui/tray_state.py'
  status_notifier = m.ROOT / 'apps/lecturer-app/app/ui/status_notifier.py'
  run_progress = m.ROOT / 'apps/lecturer-app/app/ui/run_progress.py'

  def with_tk_import(path, *args, **kwargs):
   extra = '\nimport tkinter\n' if path in (watcher, failure_text, system_appearance, tray_state, status_notifier, run_progress) else ''
   return read_text(path, *args, **kwargs) + extra

  with patch.object(pathlib.Path, 'read_text', with_tk_import):
   modules, findings = m.findings()
  self.assertIn('app.watcher.auto_generator', modules)
  self.assertIn({'source': 'app.watcher.auto_generator', 'target': 'tkinter', 'rule': 'toolkit-in-pure-module'}, findings)
  self.assertIn({'source': 'app.ui.failure_text', 'target': 'tkinter', 'rule': 'toolkit-in-pure-module'}, findings)
  self.assertIn({'source': 'app.ui.system_appearance', 'target': 'tkinter', 'rule': 'toolkit-in-pure-module'}, findings)
  self.assertIn({'source': 'app.ui.tray_state', 'target': 'tkinter', 'rule': 'toolkit-in-pure-module'}, findings)
  self.assertIn({'source': 'app.ui.status_notifier', 'target': 'tkinter', 'rule': 'toolkit-in-pure-module'}, findings)
  self.assertIn({'source': 'app.ui.run_progress', 'target': 'tkinter', 'rule': 'toolkit-in-pure-module'}, findings)
  # Without the injected imports the real modules are clean.
  self.assertNotIn('toolkit-in-pure-module', {f['rule'] for f in m.findings()[1]})

 def test_application_boundary_and_cli_stay_toolkit_free(self):
  # add-command-line-automation, task 1.2 (V7): app.application and app.cli never reach Tk or the desktop adapter.
  self.assertEqual(m.layer('app.application.selection'), 'application')
  self.assertEqual(m.layer('app.cli.commands.generate'), 'composition')
  for source in ('app.application.selection', 'app.cli', 'app.cli.commands.generate'):
   for target in ('tkinter', 'tkinter.ttk', 'app.ui.ui_calls', 'app.gui'):
    self.assertEqual(m.forbidden(source, target), 'toolkit-in-cli', (source, target))
  self.assertIsNone(m.forbidden('app.ui.ui_calls', 'app.application.generation'))
  read_text = pathlib.Path.read_text
  selection = m.ROOT / 'apps/lecturer-app/app/application/selection.py'
  generate = m.ROOT / 'apps/lecturer-app/app/cli/commands/generate.py'
  outputs = m.ROOT / 'apps/lecturer-app/app/cli/commands/outputs.py'
  injected = {
   selection: '\nfrom app.ui.ui_calls import UiCalls as Reexported\n',  # a re-export through app.application
   generate: '\nimport tkinter as tk\n',  # an aliased direct import
   outputs: '\nfrom app.ui import publish_page\n',
  }

  def with_imports(path, *args, **kwargs):
   return read_text(path, *args, **kwargs) + injected.get(path, '')

  with patch.object(pathlib.Path, 'read_text', with_imports):
   modules, findings = m.findings()
  self.assertIn('app.application.selection', modules)
  self.assertIn({'source': 'app.application.selection', 'target': 'app.ui.ui_calls', 'rule': 'toolkit-in-cli'}, findings)
  self.assertIn({'source': 'app.cli.commands.generate', 'target': 'tkinter', 'rule': 'toolkit-in-cli'}, findings)
  self.assertIn({'source': 'app.cli.commands.outputs', 'target': 'app.ui.publish_page', 'rule': 'toolkit-in-cli'}, findings)
  with patch.object(pathlib.Path, 'read_text', with_imports), self.assertRaises(ValueError):
   m.check()
  # Without the injected imports only the reviewed entry-point edge remains.
  self.assertEqual([(f['source'], f['target']) for f in m.findings()[1] if f['rule'] == 'toolkit-in-cli'],
                   [('app.cli', 'app.gui')])

 def test_native_idents_have_one_home(self):
  # Negative control: a literal Lecturer ident outside app.logseq.native_identity is a finding.
  decoding = m.ROOT / 'apps/lecturer-app/app/logseq/decoding.py'
  read_text = pathlib.Path.read_text

  def with_literal(path, *args, **kwargs):
   source = read_text(path, *args, **kwargs)
   if path == decoding:
    source += "\nLEGACY = ':plugin.property.logseq-lecturer/logseq_lecturer_title'\n"
   return source

  with patch.object(pathlib.Path, 'read_text', with_literal):
   modules, findings = m.findings()
  self.assertIn({'source': 'app.logseq.decoding', 'target': ':plugin.property.logseq-lecturer/logseq_lecturer_title',
                 'rule': 'native-ident-literal'}, findings)
  self.assertFalse([f for f in m.findings()[1] if f['rule'] == 'native-ident-literal'])

 def test_native_identity_is_core(self):
  self.assertEqual(m.layer('app.logseq.native_identity'), 'core')
  self.assertIsNone(m.forbidden('app.authoring.planner', 'app.logseq.native_identity'))
  self.assertIsNone(m.forbidden('app.watcher.page_monitor', 'app.logseq.native_identity'))


class RegistryTests(unittest.TestCase):
 def test_registry_rejects_new_and_removed_edges(self):
  modules, edges = m.findings()
  self.assertIn('app.authoring.models', modules)
  extra = dict(source='app.authoring.models', target='app.gui', rule='core-outward')
  for findings, message in [(edges + [extra], 'Forbidden dependencies'), (edges[1:], 'Obsolete exceptions')]:
   with self.subTest(message=message), patch.object(m, 'findings', return_value=(modules, findings)):
    with self.assertRaisesRegex(ValueError, message):
     m.check()
