import hashlib,importlib.util,os,pathlib,subprocess,tempfile,unittest
p=pathlib.Path(__file__).resolve().parents[1]/'appimage.py';s=importlib.util.spec_from_file_location('appimage',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)


class AppRunTests(unittest.TestCase):
 def test_relocated_entry_point_preserves_arguments_and_cwd_without_path(self):
  with tempfile.TemporaryDirectory() as directory:
   root = pathlib.Path(directory)
   app = root / 'Lecturer.AppDir'
   python = app / 'python/bin/python3.13'
   python.parent.mkdir(parents=True)
   python.write_text('#!/bin/sh\nprintf "%s\\n" "$PWD" "$@"\n')
   python.chmod(0o755)
   m.write_apprun(app)
   moved = app.rename(root / 'relocated app')
   args = ['--version', 'a file with spaces', '*', '']
   for command in [[moved / 'AppRun'], ['relocated app/AppRun'], ['/bin/sh', 'AppRun']]:
    with self.subTest(command=command):
     cwd = moved if command[0] == '/bin/sh' else root
     result = subprocess.run([*command, *args], cwd=cwd, env={'PATH': ''},
                             check=True, capture_output=True, text=True)
     self.assertEqual(result.stdout.splitlines(), [str(cwd), '-I', '-m', 'app', *args])
     self.assertEqual(result.stderr, '')


class EmbeddedTkTests(unittest.TestCase):
 def library(self, root, name, content):
  path = root / name
  path.write_bytes(b'\x7fELF' + content)
  return path

 def test_accepts_a_tk_built_with_xft(self):
  with tempfile.TemporaryDirectory() as directory:
   root = pathlib.Path(directory)
   self.library(root, 'libtcl9tk9.0.so', b'...XftFontOpen...XftDrawStringUtf8...')
   m.require_xft_tk(root)

 def test_rejects_a_bitmap_font_tk_and_names_it(self):
  with tempfile.TemporaryDirectory() as directory:
   root = pathlib.Path(directory)
   self.library(root, 'libtk8.6.so', b'...XLoadQueryFont...')
   with self.assertRaisesRegex(ValueError, 'lacks Xft: libtk8.6.so'):
    m.require_xft_tk(root)

 def test_rejects_a_missing_tk(self):
  with tempfile.TemporaryDirectory() as directory:
   with self.assertRaisesRegex(ValueError, 'not found'):
    m.require_xft_tk(pathlib.Path(directory))


def compile_library(path, *args):
 """A real shared object with debug information and a symbol table."""
 source = path.with_suffix('.c')
 source.write_text('int lecturer_fixture(void){return 1;}\n')
 subprocess.run(['cc', '-g', '-shared', '-fPIC', '-o', str(path), str(source), *args], check=True)
 source.unlink()
 return path


def sections(path):
 return subprocess.run(['readelf', '-S', '-W', str(path)], check=True, capture_output=True, text=True).stdout


def digest(path):
 return hashlib.sha256(path.read_bytes()).hexdigest()


class SlimAppDirTests(unittest.TestCase):
 def setUp(self):
  self.directory = tempfile.TemporaryDirectory()
  self.root = pathlib.Path(self.directory.name)
  self.app = self.root / 'Lecturer.AppDir'
  self.lib = self.app / 'python/lib'
  self.stdlib = self.lib / 'python3.13'
  self.site = self.stdlib / 'site-packages'
  for d in [self.app / 'python/bin', self.stdlib / 'lib-dynload', self.site / 'typst']:
   d.mkdir(parents=True)

 def tearDown(self):
  self.directory.cleanup()

 def touch(self, relative, content=b'x'):
  path = self.app / relative
  path.parent.mkdir(parents=True, exist_ok=True)
  path.write_bytes(content)
  return path

 def test_removes_exactly_the_unused_runtime_parts(self):
  unused = ['python/lib/libpython3.13.so.1.0', 'python/lib/libpython3.so', 'python/include/python3.13/Python.h',
   'python/lib/pkgconfig/python3.pc', 'python/lib/python3.13/config-3.13-x86_64-linux-gnu/Makefile',
   'python/bin/python3.13-config', 'python/lib/python3.13/ensurepip/__init__.py',
   'python/lib/python3.13/site-packages/pip/__init__.py', 'python/lib/python3.13/site-packages/pip-26.3.dist-info/METADATA',
   'python/bin/pip3.13', 'python/lib/python3.13/idlelib/idle.py', 'python/bin/idle3.13', 'python/bin/pydoc3.13',
   'python/lib/python3.13/lib-dynload/_testcapi.cpython-313-x86_64-linux-gnu.so',
   'python/lib/python3.13/lib-dynload/_xxtestfuzz.cpython-313-x86_64-linux-gnu.so',
   'python/lib/python3.13/lib-dynload/xxsubtype.cpython-313-x86_64-linux-gnu.so']
  kept = ['python/bin/python3.13', 'python/bin/logseq-lecturer', 'python/lib/python3.13/pydoc.py',
   'python/lib/python3.13/tkinter/__init__.py', 'python/lib/python3.13/site-packages/typst/__init__.py',
   'python/lib/python3.13/site-packages/pipx_like/__init__.py', 'python/lib/libtcl9.0.so']
  for relative in unused + kept:
   self.touch(relative)
  (self.app / 'python/bin/pip').symlink_to('pip3.13')
  m.slim_appdir(self.app)
  remaining = sorted(str(p.relative_to(self.app)) for p in self.app.rglob('*') if p.is_file() or p.is_symlink())
  self.assertEqual(remaining, sorted(kept))
  m.require_slim(self.app)

 def test_removes_berkeley_db_and_keeps_sqlite_and_the_dbm_package(self):
  backend = self.touch('python/lib/python3.13/lib-dynload/_dbm.cpython-313-x86_64-linux-gnu.so')
  sqlite = self.touch('python/lib/python3.13/lib-dynload/_sqlite3.cpython-313-x86_64-linux-gnu.so')
  package = self.touch('python/lib/python3.13/dbm/__init__.py')
  with self.assertRaisesRegex(ValueError, 'unused part .*lib-dynload/_dbm'):
   m.require_slim(self.app)
  m.slim_appdir(self.app)
  m.require_slim(self.app)
  self.assertFalse(backend.exists())
  self.assertTrue(sqlite.exists())
  self.assertTrue(package.exists())

 def test_removes_only_the_optional_markupsafe_binary_without_changing_the_cache(self):
  from scripts.license_inputs import compare_files, installed_payload
  package = self.site / 'markupsafe'
  package.mkdir()
  fallback = package / '_native.py'
  fallback.write_text('# Python escape implementation')
  cached = compile_library(self.root / 'cached.so')
  original = digest(cached)
  accelerator = package / '_speedups.cpython-313-x86_64-linux-gnu.so'
  os.link(cached, accelerator)
  with self.assertRaisesRegex(ValueError, 'unused part .*markupsafe/_speedups'):
   m.require_slim(self.app)
  m.slim_appdir(self.app)
  m.require_slim(self.app)
  self.assertFalse(accelerator.exists())
  self.assertEqual(digest(cached), original)
  expected = {'markupsafe/_native.py': digest(fallback)}
  compare_files(installed_payload(self.site), expected, 'test')
  compile_library(package / 'unexpected.so')
  m.slim_appdir(self.app)
  with self.assertRaisesRegex(ValueError, 'markupsafe/unexpected.so'):
   compare_files(installed_payload(self.site), expected, 'test')

 def test_strips_native_files_and_keeps_tk_for_the_xft_check(self):
  extension = compile_library(self.stdlib / 'lib-dynload/_ssl.cpython-313-x86_64-linux-gnu.so')
  extension.chmod(0o755)
  tk = compile_library(self.lib / 'libtcl9tk9.0.so')
  with tk.open('ab') as f:
   f.write(b'XftDrawStringUtf8')
  tk_digest = digest(tk)
  self.assertIn(' .symtab ', sections(extension))
  m.slim_appdir(self.app)
  self.assertNotIn(' .symtab ', sections(extension))
  self.assertNotIn(' .debug_', sections(extension))
  self.assertEqual(extension.stat().st_mode & 0o777, 0o755)
  self.assertEqual(digest(tk), tk_digest)
  m.require_slim(self.app)
  m.require_xft_tk(self.lib)

 def test_leaves_a_hard_linked_cache_file_untouched(self):
  cache = compile_library(self.root / 'uv-cache-typst.so')
  before = digest(cache)
  installed = self.site / 'typst/_typst.abi3.so'
  os.link(cache, installed)
  m.slim_appdir(self.app)
  self.assertEqual(digest(cache), before)
  self.assertIn(' .symtab ', sections(cache))
  self.assertNotIn(' .symtab ', sections(installed))

 def test_rejects_a_leftover_shared_runtime_library(self):
  self.touch('python/lib/libpython3.13.so.1.0')
  with self.assertRaisesRegex(ValueError, 'unused part python/lib/libpython3.13.so.1.0'):
   m.require_slim(self.app)

 def test_rejects_a_native_file_that_keeps_its_symbols(self):
  compile_library(self.site / 'typst/_typst.abi3.so')
  with self.assertRaisesRegex(ValueError, 'symbols in python/lib/python3.13/site-packages/typst/_typst.abi3.so'):
   m.require_slim(self.app)

 def test_rejects_a_native_file_that_needs_the_shared_runtime(self):
  stub = self.root / 'stub'
  stub.mkdir()
  compile_library(stub / 'libpython3.13.so', '-Wl,-soname,libpython3.13.so.1.0')
  extension = compile_library(self.stdlib / 'lib-dynload/_needs.cpython-313-x86_64-linux-gnu.so', '-L' + str(stub), '-Wl,--no-as-needed', '-lpython3.13')
  m.strip_file(extension)
  with self.assertRaisesRegex(ValueError, 'libpython needed by python/lib/python3.13/lib-dynload/_needs'):
   m.require_slim(self.app)


if __name__ == '__main__':
 unittest.main()
