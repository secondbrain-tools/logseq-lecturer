import importlib.util,pathlib,shutil,tempfile,unittest
R=pathlib.Path(__file__).resolve().parents[2]
p=R/'scripts/brand_assets.py';s=importlib.util.spec_from_file_location('brand_assets',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class BrandAssetTests(unittest.TestCase):
 def copy_tree(self,d):
  root=pathlib.Path(d)
  for rel in [m.BRAND,*m.COPIES,*m.PNGS,m.STARTUP]:
   src=R/rel;dst=root/rel;dst.parent.mkdir(parents=True,exist_ok=True)
   (shutil.copytree if src.is_dir() else shutil.copyfile)(src,dst)
  return root
 def test_shipped_files_match_the_source_drawings(self):
  self.assertEqual(m.problems(),[])
 def test_edited_source_drawing_names_the_drifted_copies(self):
  with tempfile.TemporaryDirectory() as d:
   root=self.copy_tree(d);src=root/m.BRAND/'lecturer-logo.svg'
   src.write_text(src.read_text().replace('<svg ', '<svg opacity="0.5" '))
   found=m.problems(root)
   self.assertIn('website/assets/mark.svg differs from docs/brand/lecturer-logo.svg',found)
   self.assertIn('apps/lecturer-plugin/icon.svg differs from docs/brand/lecturer-logo.svg',found)
   self.assertIn('apps/lecturer-app/app/assets/lecturer.svg differs from docs/brand/lecturer-logo.svg',found)
 def test_edited_mark_names_the_toolbar_template(self):
  with tempfile.TemporaryDirectory() as d:
   root=self.copy_tree(d);mark=root/m.BRAND/'lecturer-mark.svg'
   mark.write_text(mark.read_text().replace('currentColor','#000000'))
   self.assertEqual(m.problems(root),[f'{m.STARTUP} toolbar template differs from docs/brand/lecturer-mark.svg'])
 def test_wrong_png_size_is_reported(self):
  with tempfile.TemporaryDirectory() as d:
   root=self.copy_tree(d);shutil.copyfile(root/'apps/lecturer-app/app/assets/icon64.png',root/'apps/lecturer-app/app/assets/icon16.png')
   self.assertEqual(m.problems(root),['apps/lecturer-app/app/assets/icon16.png is not a 16x16 rendering of docs/brand/lecturer-logo-small.svg'])
 def test_write_restores_copies_and_toolbar_mark(self):
  with tempfile.TemporaryDirectory() as d:
   root=self.copy_tree(d);(root/'apps/lecturer-plugin/icon.svg').write_text('<svg/>')
   start=root/m.STARTUP;start.write_text(m.TOOLBAR.sub(lambda x:x.group(1)+'P'+x.group(3),start.read_text()))
   self.assertEqual(len(m.problems(root)),2)
   m.write(root);self.assertEqual(m.problems(root),[])
 def test_toolbar_mark_is_one_line_without_title(self):
  mark=m.toolbar_mark()
  self.assertTrue(mark.startswith('<svg ') and mark.endswith('</svg>'))
  self.assertNotIn('\n',mark);self.assertNotIn('<title',mark);self.assertIn('width="18" height="18"',mark);self.assertIn('aria-hidden="true"',mark)
if __name__=='__main__':unittest.main()
