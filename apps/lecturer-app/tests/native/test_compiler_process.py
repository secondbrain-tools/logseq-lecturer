from pathlib import Path
import tempfile,unittest
from time import monotonic
from datetime import datetime,timezone
from app.compiler_process import compile_bounded
from app.compiler import font_resources
from app.logseq.native import NativeDataError

class CompilerProcessTests(unittest.TestCase):
    def test_real_pinned_python_compiler_runs_in_its_private_workspace(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);fonts=root/'resources/fonts';fonts.mkdir(parents=True)
            for name,data in font_resources().items():(fonts/name).write_bytes(data)
            source=root/'main.typ';source.write_text('#set text(font:"DejaVu Sans")\nComplete compiler process')
            data=compile_bounded(source,root=root,timestamp=datetime(2026,11,5,12,34,56,789123,tzinfo=timezone.utc));self.assertTrue(data.startswith(b'%PDF-'));self.assertFalse(list(root.glob('.compiler-*')))
    def test_infinite_loop_fails_bounded_without_partial_output(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);source=root/'main.typ';source.write_text('#let x=0\n#while x>=0 {x += 1}')
            started=monotonic()
            with self.assertRaises(NativeDataError) as error:compile_bounded(source,root=root,timestamp=datetime(2026,11,5,tzinfo=timezone.utc),timeout=.3)
            self.assertIn(error.exception.code,('TYPST_COMPILE_TIMEOUT','TYPST_COMPILE_FAILED'));self.assertLess(monotonic()-started,3)
            self.assertFalse(list(root.glob('.compiler-*')))
    def test_startup_deadline_terminates_the_owned_python_process(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);source=root/'main.typ';source.write_text('Bounded startup')
            with self.assertRaisesRegex(NativeDataError,'TYPST_COMPILE_TIMEOUT'):compile_bounded(source,root=root,timestamp=datetime(2026,11,5,tzinfo=timezone.utc),timeout=.001)
            self.assertFalse(list(root.glob('.compiler-*')))

if __name__=='__main__':unittest.main()
