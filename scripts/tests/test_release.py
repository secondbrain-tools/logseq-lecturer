import importlib.util,pathlib,tempfile,unittest,json
from unittest.mock import patch
p=pathlib.Path(__file__).resolve().parents[1]/'release.py';s=importlib.util.spec_from_file_location('release',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
XFT_REPORT={'fontSystem':'xft','TkDefaultFont':'DejaVu Sans','TkFixedFont':'DejaVu Sans Mono','userFontFiles':[]}
DIAGRAM_LOG='Packaged mermaid SVG: '+'a'*64+'\nUnconfigured Draw.io: DRAWIO_TOOL_UNQUALIFIED\n'
def smoke_log(**changes):return 'Installed product smoke passed\nDesktop fonts: '+json.dumps({**XFT_REPORT,**changes})+'\n'
class ReleaseTests(unittest.TestCase):
 def test_reject_stale_standalone_launcher_archive(self):
  from scripts import license_materials
  with tempfile.TemporaryDirectory() as tmp, patch.dict('sys.modules',{'license_materials':license_materials}):
   folder=pathlib.Path(tmp)
   (folder/'appimage-runtime-source.tar.xz').write_bytes(b'old')
   with self.assertRaisesRegex(ValueError,'Unexpected release assets.*appimage-runtime-source'):
    m.distribution({'artifacts':{}},folder)

 def test_assembly_and_read_only_check_reject_changed_companions(self):
  import sys
  from scripts import license_materials as materials
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp);folder=root/'dist';folder.mkdir()
   (root/'VERSION').write_text('0.9.0')
   product=folder/'product.zip';product.write_bytes(b'product')
   c={'version':'0.9.0','artifacts':{product.name:m.sha(product)}}
   for name in materials.FILES:(folder/name).write_bytes(name.encode())
   with patch.object(m,'R',root),patch.object(m,'D',folder),patch.object(m,'candidate',return_value=c), \
        patch.dict(sys.modules,{'license_materials':materials}),patch.dict(m.os.environ,{'GITHUB_REF_TYPE':'branch'}), \
        patch.object(materials,'records',return_value=[]),patch.object(materials,'require_review',return_value='fixture'), \
        patch.object(materials,'inspect_products'),patch.object(materials,'verify_sources'), \
        patch.object(materials,'write_sbom',return_value=materials.FILES[0].encode()), \
        patch.object(materials,'render_notices',return_value=materials.FILES[1].encode()):
    m.write(folder/'candidate.json',m.distribution(c,folder))
    for platform in ['ubuntu-22.04','ubuntu-24.04','native']:
     m.write(root/'build/qualification'/(platform+'.json'),{
      **c,'status':'passed','kind':'native' if platform=='native' else 'installed',
      'mountedAppImage':True,'relinkedLauncher':True,'desktopFonts':[XFT_REPORT,XFT_REPORT],
      'smokeLogs':[DIAGRAM_LOG] if platform!='native' else [],
      'candidateSha256':m.sha(folder/'candidate.json')})
    m.check(assemble=True)
    def snapshot():return {f.name:m.sha(f) for f in folder.iterdir()}
    before=snapshot();m.check();self.assertEqual(snapshot(),before)
    for name in materials.FILES:
     self.assertIn(before[name]+'  '+name+'\n',(folder/'SHA256SUMS').read_text())
     path=folder/name;path.write_bytes(name.encode()+b'!')
     changed=snapshot()
     for assemble in (True,False):
      with self.assertRaisesRegex(ValueError,'Inconsistent companion|Candidate changed'):m.check(assemble)
      self.assertEqual(snapshot(),changed)
     path.write_bytes(name.encode())

 def test_native_run_collects_only_its_proof_logs(self):
  with tempfile.TemporaryDirectory() as d:
   root=pathlib.Path(d)/'app';target=pathlib.Path(d)/'build/native-evidence'
   (root/'output/proof-logs/M10-09').mkdir(parents=True);(root/'output/proof-logs/M10-09/cli.json').write_text('{}')
   (root/'output/playwright').mkdir(parents=True);(root/'output/playwright/trace.zip').write_text('x')
   (root/'tests/verification-inputs/LR-01').mkdir(parents=True);(root/'tests/verification-inputs/LR-01/result.json').write_text('{}')
   target.mkdir(parents=True);(target/'stale.json').write_text('{}')
   self.assertEqual(m.collect_proof_logs(root,target),['M10-09/cli.json'])
 def test_native_run_without_proof_logs_collects_nothing(self):
  with tempfile.TemporaryDirectory() as d:
   self.assertEqual(m.collect_proof_logs(pathlib.Path(d)/'app',pathlib.Path(d)/'evidence'),[])
 def plugin_candidate(self,names):
  import hashlib,sys,types,zipfile
  with tempfile.TemporaryDirectory() as d:
   root=pathlib.Path(d);bundle=b'bundle'
   files={'package.json':json.dumps({'version':'0.9.0','main':'dist/index.js','logseq':{'id':'logseq-lecturer','icon':'./icon.svg'}}),'icon.svg':'<svg/>','dist/index.js':bundle,'dist/BUILD.json':json.dumps({'sha256':hashlib.sha256(bundle).hexdigest(),'fingerprint':'f'}),'README.md':'r','LICENSE':'l'}
   with zipfile.ZipFile(root/'logseq-lecturer-plugin.zip','w') as z:
    for n in names:z.writestr(n,files[n])
   inventory=types.ModuleType('builtin_inventory');inventory.main=lambda paths:None
   with patch.object(m,'D',root),patch.object(m,'version',return_value='0.9.0'),patch.object(m,'artifacts',return_value={}),patch.object(m,'sha',return_value='0'*64),patch.dict(sys.modules,{'builtin_inventory':inventory}):
    try:return m.candidate()
    finally:self.assertFalse((root/'candidate.json').exists())
 def test_plugin_zip_without_declared_icon_is_rejected(self):
  with self.assertRaisesRegex(ValueError,'Unexpected plugin payload'):self.plugin_candidate(sorted(m.PLUGIN_PAYLOAD-{'icon.svg'}))
 def test_plugin_zip_with_icon_is_accepted(self):
  self.assertEqual(self.plugin_candidate(sorted(m.PLUGIN_PAYLOAD))['pluginBuild'],'f')
 def test_missing_receipts_reject_release(self):
  with tempfile.TemporaryDirectory() as d:
   with self.assertRaises(FileNotFoundError):m.check_receipts({'artifacts':{}},pathlib.Path(d))
 def scenario(self,mutate,target="native"):
  with tempfile.TemporaryDirectory() as d:
   root=pathlib.Path(d);(root/'candidate.json').write_text('{}');art={'plugin.zip':'a'*64}
   with patch.object(m,'D',root),patch.object(m,'version',return_value='0.9.0'):
    for name,kind in [('ubuntu-22.04','installed'),('ubuntu-24.04','installed'),('native','native')]:
     data={'mountedAppImage':True,'relinkedLauncher':True,'status':'passed','kind':kind,'version':'0.9.0','artifacts':art,'candidateSha256':m.sha(root/'candidate.json')}
     if kind=='installed':
      data['desktopFonts']=[XFT_REPORT,XFT_REPORT]
      data['smokeLogs']=[DIAGRAM_LOG]
     if name==target:mutate(data)
     (root/(name+'.json')).write_text(json.dumps(data))
    return m.check_receipts({'artifacts':art},root)
 def test_matching_platform_and_native_receipts_pass(self):self.assertIn('native',self.scenario(lambda d:None))
 def test_failed_native_rejects(self):
  with self.assertRaisesRegex(ValueError,'native'):self.scenario(lambda d:d.update(status='failed'))
 def test_different_artifact_bytes_reject(self):
  with self.assertRaisesRegex(ValueError,'native'):self.scenario(lambda d:d.update(artifacts={'plugin.zip':'b'*64}))
 def test_different_candidate_rejects(self):
  with self.assertRaisesRegex(ValueError,'native'):self.scenario(lambda d:d.update(candidateSha256='c'*64))

 def test_desktop_fonts_accepts_the_packaged_typefaces_through_xft(self):
  self.assertEqual(m.desktop_fonts(smoke_log()),XFT_REPORT)
 def test_desktop_fonts_rejects_a_bitmap_font_tk_and_names_it(self):
  with self.assertRaisesRegex(ValueError,'font system x11'):m.desktop_fonts(smoke_log(fontSystem='x11'))
 def test_desktop_fonts_rejects_other_typefaces_and_home_font_files(self):
  with self.assertRaisesRegex(ValueError,'TkFixedFont'):m.desktop_fonts(smoke_log(TkFixedFont='fixed'))
  with self.assertRaisesRegex(ValueError,'DejaVuSans.ttf'):m.desktop_fonts(smoke_log(userFontFiles=['DejaVuSans.ttf']))
 def test_desktop_fonts_rejects_a_log_without_a_report(self):
  with self.assertRaisesRegex(ValueError,'no desktop font report'):m.desktop_fonts('Installed product smoke passed\n')
 def test_receipt_with_a_bitmap_font_tk_cannot_promote(self):
  with self.assertRaisesRegex(ValueError,'ubuntu-24.04'):self.scenario(lambda d:d.update(desktopFonts=[XFT_REPORT,{**XFT_REPORT,'fontSystem':'x11'}]),target='ubuntu-24.04')
 def test_receipt_without_a_font_report_cannot_promote(self):
  with self.assertRaisesRegex(ValueError,'ubuntu-22.04'):self.scenario(lambda d:d.pop('desktopFonts'),target='ubuntu-22.04')
 def test_missing_diagram_proof_cannot_promote(self):
  mermaid,drawio=DIAGRAM_LOG.splitlines()
  for missing,other in [('mermaid',drawio),('External Draw.io',mermaid)]:
   with self.assertRaisesRegex(ValueError,missing+' qualification missing: ubuntu-24.04'):
    self.scenario(lambda d:d.update(smokeLogs=[other]),target='ubuntu-24.04')
 def test_malformed_mermaid_digest_cannot_promote(self):
  for digest in ('','a'*63,'a'*65,'g'*64):
   with self.subTest(digest=digest),self.assertRaisesRegex(ValueError,'mermaid qualification missing: ubuntu-22.04'):
    self.scenario(lambda d:d.update(smokeLogs=[DIAGRAM_LOG.replace('a'*64,digest)]),target='ubuntu-22.04')
 def test_wrong_drawio_diagnostic_cannot_promote(self):
  with self.assertRaisesRegex(ValueError,'External Draw.io qualification missing: ubuntu-22.04'):
   self.scenario(lambda d:d.update(smokeLogs=[DIAGRAM_LOG.replace('DRAWIO_TOOL_UNQUALIFIED','DRAWIO_TOOL_UNQUALIFIED_EXTRA')]),target='ubuntu-22.04')
 def test_unverified_launcher_cannot_promote(self):
  with self.assertRaisesRegex(ValueError,'Launcher relink'):self.scenario(lambda d:d.pop('relinkedLauncher'),target='ubuntu-22.04')
 def test_unmounted_platform_cannot_promote(self):
  with self.assertRaisesRegex(ValueError,'Mounted AppImage'):self.scenario(lambda d:d.update(mountedAppImage=False),target='ubuntu-22.04')
 def test_former_product_asset_names_reject(self):
  for former in ['Logseq-Publisher-0.9.0-x86_64.AppImage','logseq_publisher-0.9.0.tar.gz','logseq-publisher-plugin.zip']:
   with tempfile.TemporaryDirectory() as d,self.subTest(asset=former):
    root=pathlib.Path(d);(root/former).write_bytes(b'x')
    with patch.object(m,'D',root),patch.object(m,'version',return_value='0.10.0'),patch.dict('sys.modules'):
     import sys;sys.path.insert(0,str(p.parent))
     with self.assertRaisesRegex(ValueError,'Former product asset names'):m.artifacts()
 def test_cleanup_readonly_committed_generation(self):
  with tempfile.TemporaryDirectory() as d:
   root=pathlib.Path(d)/'generation';root.mkdir();file=root/'main.pdf';file.write_bytes(b'fixture');file.chmod(0o400);root.chmod(0o500)
   m.remove_owned_tree(root);self.assertFalse(root.exists())
