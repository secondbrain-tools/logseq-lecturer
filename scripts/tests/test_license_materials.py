import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from scripts import license_inputs as inputs
from scripts import license_materials as materials
from scripts import license_sources as sources
from scripts.license_review import review_dependencies


class DistributionChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = inputs.records()
        cls.hashes = {
            n: "b" * 64
            for n in ("test.whl", "test.AppImage", "test.tar.gz", "test.zip")
        }

    def test_first_party_grants_and_plugin_source(self):
        license_text = (inputs.APP / "LICENSE").read_bytes()
        inputs.check_app_license(b"License-Expression: GPL-3.0-only\n", license_text)
        with self.assertRaisesRegex(ValueError, "GPL-3.0-only"):
            inputs.check_app_license(
                b"License-Expression: GPL-3.0-or-later\n", license_text
            )
        plugin = inputs.ROOT / "apps/lecturer-plugin"
        package = (plugin / "package.json").read_bytes()
        readme = (plugin / "README.md").read_bytes()
        notices = inputs.plugin_license(self.rows)
        inputs.check_plugin_license(package, readme, notices, self.rows)
        self.assertIn(b"Tabler Icons", notices)
        with self.assertRaisesRegex(ValueError, "required notices"):
            inputs.check_plugin_license(package, readme, license_text, self.rows)
        with self.assertRaisesRegex(ValueError, "source location"):
            inputs.check_plugin_license(package, b"", notices, self.rows)
        with self.assertRaisesRegex(ValueError, "GPL-3.0-only"):
            inputs.check_plugin_license(
                b'{"license":"MIT"}', readme, notices, self.rows
            )

    def test_inventory_and_edges_match_packaging(self):
        bom = json.loads(materials.write_sbom(self.rows, self.hashes, "0.10.0"))
        edges = {d["ref"]: d["dependsOn"] for d in bom["dependencies"]}
        for component in bom["components"]:
            if component["type"] == "file":
                self.assertEqual(
                    component["licenses"], [{"license": {"id": "GPL-3.0-only"}}]
                )
        self.assertIn("certifi", edges["requests"])
        self.assertIn("libfuse", edges["type2-runtime"])
        self.assertIn("Tabler Icons", edges["plugin"])
        self.assertNotIn("requests", edges["wheel"])
        self.assertNotIn("PyQt6", str(bom))
        self.assertIn("Three.js", edges["wheel"])
        self.assertEqual("incomplete", bom["compositions"][0]["aggregate"])
        self.assertEqual(set(edges), {c["bom-ref"] for c in bom["components"]})
        bom["dependencies"][0]["dependsOn"].append("missing")
        with self.assertRaisesRegex(ValueError, "references"):
            materials.validate_sbom(bom)

    def test_escaped_searchable_notices_match_packages(self):
        rows = [dict(r) for r in self.rows]
        rows[0]["changes"] = "<script>fail()</script>"
        page = materials.render_notices(rows).decode()
        self.assertIn("&lt;script&gt;", page)
        self.assertNotIn("<script>fail", page)
        self.assertIn("Mozilla Public License", page)
        self.assertIn("Paweł Kuna", inputs.plugin_license(rows).decode())
        self.assertNotIn(
            "certifi", [r["name"] for r in inputs.notice_data(rows, "wheel")]
        )

    def test_review_blocks_when_approval_is_missing_or_stale(self):
        with patch.object(
            Path,
            "read_text",
            return_value='{"reviewSha256":"old","maintainer":"fixture"}',
        ):
            with self.assertRaisesRegex(ValueError, "Release blocked"):
                materials.require_review()

    def test_added_package_and_replaced_script_report_exact_path(self):
        facts = inputs.collect_inputs()
        facts["python/unreviewed"] = "8" * 64
        bundle = next(k for k in facts if k.endswith("/app/three.js"))
        facts[bundle] = "9" * 64
        errors = str(review_dependencies(facts, self.rows))
        self.assertIn("python/unreviewed", errors)
        self.assertIn(bundle, errors)

    def test_source_packaging_and_local_mpl_change(self):
        with tempfile.TemporaryDirectory() as tmp:
            archive = Path(tmp) / "sources.tar.xz"
            source = {"third-party/certifi/certifi/core.py": b"original"}
            sources.write_sources(archive, source)
            sha = inputs.digest(archive.read_bytes())
            sources.write_sources(archive, source)
            self.assertEqual(sha, inputs.digest(archive.read_bytes()))
            sources.check_certifi(
                dict(sources.archive_files(archive)), {"core.py": b"original"}
            )
            with self.assertRaisesRegex(ValueError, "certifi"):
                sources.check_certifi(source, {"core.py": b"modified"})
            with self.assertRaisesRegex(ValueError, "Unsafe"):
                sources.write_sources(archive, {"../secret": b"bad"})

    def test_changed_runtime_tree_rejected(self):
        with self.assertRaisesRegex(ValueError, "type2-runtime"):
            materials.verify_launcher(
                {"type2-runtime/src/runtime/runtime.c": b"changed"}
            )

    def test_missing_font_license_rejected(self):
        entries = {
            k.removeprefix("apps/lecturer-app/"): v
            for k, v in inputs.collect_inputs().items()
            if k.startswith("apps/lecturer-app/app/")
        }
        entries["app/licenses/notices.json"] = inputs.digest(inputs.bundled(self.rows))
        inputs.check_entries(entries, self.rows, "wheel")
        with self.assertRaisesRegex(ValueError, "hidden/library.py"):
            inputs.check_entries(
                {**entries, "hidden/library.py": "0" * 64}, self.rows, "wheel"
            )
        entries.pop(next(key for key in entries if key.endswith("/OFL.txt")))
        with self.assertRaisesRegex(ValueError, "OFL.txt"):
            inputs.check_entries(entries, self.rows, "wheel")
