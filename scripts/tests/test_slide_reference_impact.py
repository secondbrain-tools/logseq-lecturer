import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

CHECKER = Path(__file__).resolve().parents[1] / 'check-slide-reference-impact.py'
spec = importlib.util.spec_from_file_location('reference_impact', CHECKER)
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


class SlideReferenceImpactTests(unittest.TestCase):
    path = 'apps/lecturer-app/visibility.py'
    tests = 'apps/lecturer-app/tests/test_visibility.py'
    impact = 'openspec/changes/visibility/impact.md'

    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        env = patch.object(gate, 'ROOT', self.root)
        env.start()
        self.addCleanup(env.stop)
        self.git('init', '-q')
        self.git('config', 'user.email', 'fixture@example.com')
        self.git('config', 'user.name', 'Fixture')
        self.registry([gate.REGISTRY, self.path])
        self.write(gate.VECTORS, json.dumps({'cases': [{'id': 'example'}]}))
        self.write(self.path, 'original')
        self.write(self.tests, 'fixture')
        self.base = self.commit()

    def git(self, *args):
        return subprocess.check_output(['git', *args], cwd=self.root, text=True).strip()

    def write(self, name, text):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def registry(self, paths):
        self.write(gate.REGISTRY, json.dumps([
            {'path': path, 'owner': 'suite foundation', 'reason': 'Presentation visibility'} for path in paths
        ]))

    def commit(self):
        self.git('add', '.')
        self.git('commit', '-qm', 'Fixture change')
        return self.git('rev-parse', 'HEAD')

    def review(self, *entries):
        self.write(self.impact, '## Slide reference impact\n\n' + '\n'.join(entries) + '\n')

    def test_suite_workflow_alone_needs_no_assessment(self):
        registry = CHECKER.parents[1] / gate.REGISTRY
        self.write(gate.REGISTRY, registry.read_text())
        base = self.commit()
        self.write('.github/workflows/ci.yml', 'name: Suite CI')
        self.assertEqual(gate.assess(base, self.commit()), 0)

        self.write('apps/lecturer-app/app/authoring/slide_reference.py', 'changed')
        with self.assertRaisesRegex(ValueError, 'Missing Slide reference impact assessment'):
            gate.assess(base, self.commit())

    def test_change_needs_a_review_at_the_head(self):
        self.write(self.path, 'different')
        with self.assertRaisesRegex(ValueError, 'Missing Slide reference impact assessment'):
            gate.assess(self.base, self.commit())

    def test_document_only_dispositions_and_unrelated_paths(self):
        self.write('user-doc/guide.md', 'Edited documentation')
        self.assertEqual(gate.assess(self.base, self.commit()), 0)
        self.write(self.path, 'document target behavior differs')
        self.review(f'- `{self.path}` no-impact — The presentation visibility projection is unchanged by the PDF change.')
        self.assertEqual(gate.assess(self.base, self.commit()), 1)

    def test_malformed_links_and_valid_changed_assessment(self):
        self.write(self.path, 'different')
        def review(scenario):
            self.review(f'- `{self.path}` changed — [scenario](../../../{gate.VECTORS}#{scenario}) '
                        f'[implementation](../../../{self.path}) [test](../../../{self.tests}).')
        review('missing')
        with self.assertRaisesRegex(ValueError, 'unknown shared scenario'):
            gate.assess(self.base, self.commit())
        review('example')
        self.assertEqual(gate.assess(self.base, self.commit()), 1)

    def test_malformed_assessment(self):
        self.write(self.path, 'different')
        self.review(f'- `{self.path}` yes — See the new rule.')
        with self.assertRaisesRegex(ValueError, 'malformed Slide reference impact entry'):
            gate.assess(self.base, self.commit())

    def test_archive_move_keeps_only_entries_reviewed_before(self):
        # Concrete paths covered by a pattern, as in a real impact.md.
        view = 'apps/lecturer-app/views/slide.py'
        delta = 'openspec/changes/visibility/specs/visibility/spec.md'
        archive = 'openspec/changes/archive/2026-01-02-visibility'
        self.registry([gate.REGISTRY, self.path, 'apps/lecturer-app/views/*.py',
                       'openspec/changes/*/specs/visibility/spec.md'])
        self.review(f'- `{gate.REGISTRY}` no-impact — Covering views keeps the presentation reference review.')
        start = self.commit()
        # The change is implemented and reviewed in one range ...
        self.write(view, 'different')
        self.write(delta, 'delta')
        implementation = f'- `{view}` no-impact — The presentation visibility projection is unchanged.'
        active = f'- `{delta}` no-impact — The delta keeps the presentation reference rules.'
        self.review(implementation, active)
        applied = self.commit()
        self.assertEqual(gate.assess(start, applied), 2)

        # ... and archived in a later one, where the implementation is unchanged.
        def archive_with(*entries):
            self.git('reset', '-q', '--hard', applied)
            (self.root / archive).parent.mkdir(parents=True, exist_ok=True)
            self.git('mv', 'openspec/changes/visibility', archive)
            moved = f'- `{archive}/specs/visibility/spec.md` no-impact — The archive keeps the same presentation rules.'
            (self.root / archive / 'impact.md').write_text(
                '## Slide reference impact\n\n' + '\n'.join([*entries, active, moved]) + '\n')
            return self.commit()

        self.assertEqual(gate.assess(applied, archive_with(implementation)), 2)
        # Negative controls: an entry that was not there before, or an edited one, still
        # has to name a path changed in the range or a registered rule.
        unrelated = '- `apps/lecturer-app/views/other.py` no-impact — No presentation reference here.'
        with self.assertRaisesRegex(ValueError, 'other.py does not name a reviewed path'):
            gate.assess(applied, archive_with(implementation, unrelated))
        edited = implementation.replace('is unchanged', 'stays unchanged')
        with self.assertRaisesRegex(ValueError, 'slide.py does not name a reviewed path'):
            gate.assess(applied, archive_with(edited))

    def test_removing_a_coverage_pattern_still_requires_a_review(self):
        self.registry([gate.REGISTRY])
        self.review(f'- `{gate.REGISTRY}` no-impact — Removing coverage requires its own presentation review.')
        with self.assertRaisesRegex(ValueError, self.path):
            gate.assess(self.base, self.commit())
        self.review(
            f'- `{gate.REGISTRY}` no-impact — The reference review scope moves with the implementation.',
            f'- `{self.path}` no-impact — This obsolete presentation implementation has been removed.',
        )
        self.assertEqual(gate.assess(self.base, self.commit()), 2)
