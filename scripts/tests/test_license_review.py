import copy
import unittest

from scripts.license_review import approval_problems, review_dependencies


class DevelopmentTests(unittest.TestCase):
    def test_dev_app_forwards_arguments_without_dependency_review(self):
        import sys
        from unittest.mock import patch
        from scripts import suite

        with patch.dict(sys.modules, {"license_inputs": None}), patch.object(
            sys, "argv", ["suite.py", "dev-app", "--help"]
        ), patch.object(suite, "py") as launch:
            suite.main()
        launch.assert_called_once_with("-m", "app", "--help")


class ReviewTests(unittest.TestCase):
    def test_approval_requires_each_condition_independently(self):
        digest = "a" * 64
        decision = {
            "approved": True,
            "reviewSha256": digest,
            "nativeEvidence": "evidence.md",
            "pending": [],
        }
        self.assertEqual(approval_problems(decision, digest), [])
        for field, invalid in {
            "approved": [False, 1, "true"],
            "reviewSha256": ["b" * 64],
            "nativeEvidence": [None, " ", True],
            "pending": [None, "", ["Verify the launcher"]],
        }.items():
            changed = dict(decision, maintainer="legacy")
            del changed[field]
            with self.subTest(missing=field):
                self.assertIn(field, approval_problems(changed, digest)[0])
            for value in invalid:
                with self.subTest(field=field, value=value):
                    changed[field] = value
                    self.assertIn(field, approval_problems(changed, digest)[0])

    def setUp(self):
        self.observed = {"three.js": "a" * 64}
        self.record = {
            "inputs": dict(self.observed),
            "scope": ["wheel", "export"],
            "name": "Three.js",
            "version": "r160",
            "license": "MIT",
            "url": "https://threejs.org/",
            "notices": ["LICENSE"],
            "changes": "Bundled",
            "obligations": "Include notice",
            "compatibility": "compatible",
            "reviewer": "test reviewer",
            "evidence": "Bundle contains the original notice.",
        }

    def check_review(self):
        return review_dependencies(self.observed, [self.record])

    def test_change_in_bytes_without_version_bump(self):
        self.assertEqual(self.check_review(), [])
        self.observed["three.js"] = "b" * 64
        self.assertIn("three.js", str(self.check_review()))
        self.record["inputs"] = dict(self.observed)
        self.record.pop("reviewer")
        self.assertIn("reviewer", str(self.check_review()))

    def test_transitive_removal_and_addition(self):
        self.observed = {"python/requests/certifi": "b" * 64}
        self.assertIn("certifi", str(self.check_review()))
        self.assertIn("three.js", str(self.check_review()))
        self.assertEqual(review_dependencies({}, []), [])

    def test_ambiguous_or_incompatible_terms(self):
        for key, value in [
            ("compatibility", "incompatible"),
            ("license", "UNKNOWN"),
            ("notices", []),
            ("scope", []),
            ("evidence", ""),
        ]:
            row = copy.deepcopy(self.record)
            row[key] = value
            self.assertTrue(review_dependencies(self.observed, [row]), key)

    def test_changed_scope_requires_new_review(self):
        before = copy.deepcopy(self.record)
        before["scope"] = ["test"]
        self.assertTrue(review_dependencies(self.observed, [self.record], [before]))
        self.record["evidence"] = "Reviewed new distribution in wheel and export."
        self.assertFalse(review_dependencies(self.observed, [self.record], [before]))

    def test_graph_covers_real_review_and_forbids_adapters(self):
        from scripts import architecture
        from pathlib import Path
        from unittest.mock import patch

        review = architecture.ROOT / "scripts/license_review.py"
        original = Path.read_text

        def inject(path, *args, **kwargs):
            text = original(path, *args, **kwargs)
            if path == review:
                text += "\nif TYPE_CHECKING:\n from . import license_inputs as inputs\n"
                text += 'import scripts.license_materials as materials\n__import__("scripts.release")'
            return text

        with patch.object(Path, "read_text", inject):
            modules, findings = architecture.findings()
        self.assertIn("scripts.license_review", modules)
        targets = {
            f["target"] for f in findings if f["rule"] == "release-review-outward"
        }
        self.assertTrue(
            {"scripts.license_inputs", "scripts.license_materials", "scripts.release"}
            <= targets
        )
