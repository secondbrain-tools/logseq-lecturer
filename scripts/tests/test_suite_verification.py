"""Exercise the same projection checker and input paths that CI uses."""
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / 'apps/lecturer-app'


class SuiteVerificationTests(unittest.TestCase):
    def test_local_build_skips_catalog_checks_and_preserves_old_packages(self):
        from scripts import license_inputs, suite

        with tempfile.TemporaryDirectory() as directory:
            dist = Path(directory)
            old = [dist / 'previous.whl', dist / 'previous.tar.gz']
            for archive in old:
                archive.write_bytes(b'previous build')
            with patch.object(suite, 'DIST', dist), patch.object(suite, 'run') as run, \
                    patch.object(suite, 'py') as package, \
                    patch.dict('sys.modules', {'license_inputs': license_inputs}), \
                    patch.object(license_inputs, 'prepare', return_value=[]):
                suite.build()

            run.assert_called_once_with('npm', 'run', 'build', '--workspace', 'logseq-plugin-lecturer')
            package.assert_called_once_with('-m', 'build', '--outdir', dist)
            for archive in old:
                self.assertEqual(archive.read_bytes(), b'previous build')
            with zipfile.ZipFile(dist / 'logseq-lecturer-plugin.zip') as plugin:
                self.assertEqual(json.loads(plugin.read('package.json'))['version'], suite.version())

    def test_published_bytes_require_explicit_approval(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'scripts').mkdir()
            checker = root / 'scripts/contracts-check.mjs'
            shutil.copy(ROOT / 'scripts' / checker.name, checker)
            plugin = root / 'apps/lecturer-plugin'
            plugin.mkdir(parents=True)
            for name in ['config', 'src']:
                (plugin / name).symlink_to(ROOT / 'apps/lecturer-plugin' / name, target_is_directory=True)
            shutil.copytree(ROOT / 'apps/lecturer-plugin/docs', plugin / 'docs')
            contracts = root / 'apps/lecturer-app/app/contracts'
            shutil.copytree(APP / 'app/contracts', contracts)

            def check():
                return subprocess.run(['node', checker], capture_output=True, text=True, cwd=root)

            result = check()
            self.assertEqual(result.returncode, 0, result.stderr)
            manifest = plugin / 'docs/schema-manifest.json'
            original = manifest.read_bytes()
            manifest.write_bytes(original + b'\n')
            self.assertIn('Unapproved producer projection revision: schema-manifest.json', check().stderr)
            manifest.write_bytes(original)
            for name in json.loads((contracts / 'manifest.json').read_text())['authoringExtensions']:
                path = contracts / name
                revision = json.loads(path.read_text())
                revision.get('producerProjections', {}).pop(manifest.name, None)
                path.write_text(json.dumps(revision))
            self.assertIn('Unapproved producer projection revision: schema-manifest.json', check().stderr)

    def test_native_harness_has_its_probes_and_selected_inputs(self):
        harness = APP / 'tests/e2e'
        subprocess.run(['node', '--input-type=module', '-e', "import './runtime.mjs'"],
                       cwd=harness, check=True)
        probes = set()
        for source in harness.rglob('*.mjs'):
            if 'node_modules' not in source.parts:
                probes.update(re.findall(r'scripts/[\w/-]+\.py', source.read_text()))
        self.assertIn('scripts/verification/release_native_worker.py', probes)
        for probe in probes:
            self.assertTrue((APP / probe).is_file(), probe)
        inputs = APP / 'tests/verification-inputs'
        report = json.loads((inputs / 'M0-05/template-regressions.json').read_text())
        archive = report['supplementaryInputs']
        self.assertEqual(hashlib.sha256((APP / archive['archive']).read_bytes()).hexdigest(),
                         archive['sha256'])
