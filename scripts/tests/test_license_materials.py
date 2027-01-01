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

    def test_only_the_font_directory_identifier_is_local_metadata(self):
        fonts = inputs.APP / "app/fonts"
        self.assertTrue(inputs.is_local_metadata(fonts / ".uuid"))
        for path in (fonts / ".new.ttf", fonts / "new.ttf", fonts.parent / ".uuid"):
            self.assertFalse(inputs.is_local_metadata(path), path)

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
        self.assertTrue(any(ref.startswith("Rust / ") for ref in edges["typst"]))
        typst = next(c for c in bom["components"] if c["bom-ref"] == "typst")
        props = {p["name"]: p["value"] for p in typst["properties"]}
        self.assertEqual(
            props["lecturer:sbom:site-packages-path"],
            f"typst-{typst['version']}.dist-info/sboms/typst-py.cyclonedx.json",
        )
        self.assertRegex(props["lecturer:sbom:sha256"], r"^[0-9a-f]{64}$")
        self.assertIn("libfuse", edges["type2-runtime"])
        self.assertIn("Tabler Icons", edges["plugin"])
        self.assertNotIn("requests", edges["wheel"])
        self.assertNotIn("PyQt6", str(bom))
        self.assertIn("Three.js", edges["wheel"])
        self.assertIn("QuickJS-NG", edges["appimage"])
        self.assertNotIn("Draw.io Desktop", edges)
        for scope in ("wheel", "sdist"):
            self.assertNotIn("QuickJS-NG", edges[scope])
        assets = "Logseq Lecturer template and export resources"
        component = next(c for c in bom["components"] if c["bom-ref"] == assets)
        self.assertEqual(component["licenses"], [{"license": {"id": "MIT"}}])
        for scope in ("wheel", "sdist", "appimage"):
            self.assertIn(assets, edges[scope])
            self.assertIn("Pele", edges[scope])
        self.assertNotIn(assets, edges["plugin"])
        self.assertEqual("incomplete", bom["compositions"][0]["aggregate"])
        self.assertEqual(set(edges), {c["bom-ref"] for c in bom["components"]})
        bom["dependencies"][0]["dependsOn"].append("missing")
        with self.assertRaisesRegex(ValueError, "references"):
            materials.validate_sbom(bom)

    def test_package_evidence_rejects_missing_or_changed_upstream_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            site = Path(tmp) / "site-packages"
            rows = {r["name"]: dict(r) for r in self.rows}
            report = b'{"components":[{"name":"upstream-only"}]}'
            rows["typst"]["upstreamSbomSha256"] = inputs.digest(report)
            files = {
                site.parent
                / "LICENSE.txt": (inputs.DATA / "texts/CPython").read_bytes(),
                site / inputs.typst_sbom_path(rows["typst"]["version"]): report,
            }
            for name in ("pillow", "typst"):
                path = (
                    site / f"{name}-{rows[name]['version']}.dist-info/licenses/LICENSE"
                )
                files[path] = (inputs.DATA / "texts" / name).read_bytes()
            for path, data in files.items():
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            inputs.check_package_evidence(site, rows.values())
            for path, data in files.items():
                with self.subTest(path=path):
                    path.unlink()
                    with self.assertRaisesRegex(ValueError, path.name):
                        inputs.check_package_evidence(site, rows.values())
                    path.write_bytes(data + b"changed")
                    with self.assertRaisesRegex(ValueError, path.name):
                        inputs.check_package_evidence(site, rows.values())
                    path.write_bytes(data)

    def test_escaped_searchable_notices_match_packages(self):
        rows = [dict(r) for r in self.rows]
        rows[0]["changes"] = "<script>fail()</script>"
        page = materials.render_notices(rows).decode()
        self.assertIn("&lt;script&gt;", page)
        self.assertNotIn("<script>fail", page)
        self.assertIn("Mozilla Public License", page)
        self.assertIn("appimage-runtime/BUILD.md", page)
        self.assertNotIn("appimage-runtime-source.tar.xz", page)
        image = inputs.bundled(rows, image=True)
        self.assertIn(
            b"appimage-runtime/BUILD.md in corresponding-source.tar.xz", image
        )
        self.assertNotIn(b"appimage-runtime-source.tar.xz", image)
        self.assertIn("Paweł Kuna", inputs.plugin_license(rows).decode())
        self.assertNotIn(
            "certifi", [r["name"] for r in inputs.notice_data(rows, "wheel")]
        )

    def test_approval_binds_the_decision_to_the_review_without_a_name(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(
            inputs, "APPROVAL", Path(tmp) / "approval.json"
        ) as path:
            decision = {
                "approved": False,
                "reviewSha256": inputs.digest(inputs.REVIEW.read_bytes()),
                "nativeEvidence": "evidence.md",
                "pending": [],
            }
            path.write_text(json.dumps(decision))
            with self.assertRaisesRegex(ValueError, "approved must be true"):
                materials.materials(Path(tmp), {"artifacts": self.hashes})
            decision["approved"] = True
            path.write_text(json.dumps(decision, indent=2))
            self.assertEqual(
                materials.require_review(), inputs.digest(inputs.encode(decision))
            )
            decision["pending"].append("Verify the launcher")
            path.write_text(json.dumps(decision))
            with self.assertRaisesRegex(ValueError, "pending: Verify the launcher"):
                materials.materials(Path(tmp), {"artifacts": self.hashes})

    def test_source_edits_keep_review_but_dependencies_and_notices_stay_pinned(self):
        facts = inputs.collect_inputs()
        prefix = "apps/lecturer-app/app/"
        for suffix in (
            "renderer/resources/runtime/native-session.js",
            "builtin_artifacts/lecturer-builtin-manifest.json",
            "builtin_artifacts/runtimes/code-server/manifest.yaml",
            "builtin_artifacts/runtimes/vite/manifest.yaml",
            "builtin_artifacts/runtimes/code-server/demo/index.html",
            "builtin_artifacts/templates/suite-default/template/layout.css",
            "builtin_artifacts/templates/suite-default/presentation.html",
            "builtin_artifacts/templates/suite-default/presentation.typ",
        ):
            facts[prefix + suffix] = inputs.digest(b"local edit")
        self.assertEqual(review_dependencies(facts, self.rows, self.rows), [])

        for suffix in (
            "renderer/resources/LECTURER-LICENSE.txt",
            "builtin_artifacts/templates/suite-default/template/LICENSE",
            "builtin_artifacts/templates/suite-default/manifest.yaml",
            "builtin_artifacts/apps/lecturer-demo/app/three.js",
            "media/pele.global.js",
            "renderer/resources/runtime/new.js",
        ):
            path = prefix + suffix
            with self.subTest(path=path):
                changed = {**facts, path: inputs.digest(b"changed")}
                self.assertIn(path, str(review_dependencies(changed, self.rows)))
        missing = prefix + "renderer/resources/runtime/native-session.js"
        del facts[missing]
        self.assertIn(missing, str(review_dependencies(facts, self.rows)))

    def test_source_lifecycle_preserves_approval_but_rejects_mixed_changes(self):
        facts = inputs.collect_inputs()
        original = "apps/lecturer-app/app/renderer/resources/runtime/browser-view.js"
        renamed = original.replace("browser-view", "renamed-view")
        sources = json.loads(inputs.PROJECT_SOURCES.read_text())
        paths = next(paths for paths in sources.values() if original in paths)
        base = "b" * 40
        review = inputs.REVIEW.read_bytes()
        with tempfile.TemporaryDirectory() as tmp, patch.object(
            inputs, "PROJECT_SOURCES", Path(tmp) / "sources.json"
        ), patch.object(inputs, "collect_inputs", return_value=facts), patch.object(
            inputs.subprocess, "check_output", return_value=review
        ), patch.object(inputs, "require_review", side_effect=AssertionError("unexpected review")):
            def check():
                inputs.PROJECT_SOURCES.write_text(json.dumps(sources))
                return inputs.records(base)

            paths.remove(original)
            paths.append(renamed)
            facts[renamed] = facts.pop(original)
            check()
            paths.remove(renamed)
            with self.assertRaisesRegex(ValueError, "renamed-view"):
                check()
            del facts[renamed]
            check()
            paths.append(original)
            with self.assertRaisesRegex(ValueError, "browser-view"):
                check()
            facts[original] = inputs.digest(b"new local script")
            check()
            reveal = original.replace("browser-view", "reveal")
            paths.append(reveal)
            with self.assertRaisesRegex(ValueError, "reveal.js"):
                check()
            paths.remove(reveal)
            facts[reveal] = inputs.digest(b"changed upstream")
            with self.assertRaisesRegex(ValueError, "reveal.js"):
                check()

    def test_project_list_rejects_duplicate_and_non_source_paths(self):
        sources = json.loads(inputs.PROJECT_SOURCES.read_text())
        with tempfile.TemporaryDirectory() as tmp, patch.object(
            inputs, "PROJECT_SOURCES", Path(tmp) / "sources.json"
        ):
            paths = next(iter(sources.values()))
            for path in (paths[0], "python/example", "licenses/texts/example",
                         "apps/lecturer-app/app/builtin_artifacts/templates/new/font.ttf"):
                with self.subTest(path=path):
                    paths.append(path)
                    inputs.PROJECT_SOURCES.write_text(json.dumps(sources))
                    with self.assertRaises(ValueError) as error:
                        inputs.records()
                    self.assertIn(path, str(error.exception))
                    paths.pop()

    def test_reviewed_external_update_still_needs_explicit_approval(self):
        prior = json.loads(inputs.REVIEW.read_bytes())
        row = next(item for item in prior if item["name"] == "reveal.js")
        path = next(p for p in row["inputs"] if p.endswith("/reveal.js"))
        row["inputs"][path] = "0" * 64
        row["evidence"] = "Review of earlier upstream version."
        with tempfile.TemporaryDirectory() as tmp, patch.object(
            inputs, "APPROVAL", Path(tmp) / "approval.json"
        ), patch.object(inputs.subprocess, "check_output", return_value=json.dumps(prior).encode()):
            decision = {
                "approved": True,
                "reviewSha256": inputs.digest(json.dumps(prior).encode()),
                "nativeEvidence": "evidence.md",
                "pending": [],
            }
            inputs.APPROVAL.write_text(json.dumps(decision))
            with self.assertRaisesRegex(ValueError, "reviewSha256 is missing or stale"):
                inputs.records("a" * 40)

    def test_source_exclusion_does_not_cover_notice_references(self):
        facts = inputs.collect_inputs()
        path = "apps/lecturer-app/app/renderer/resources/runtime/native-session.js"
        row = next(r for r in self.rows if path in r["inputs"])
        changed = dict(row, notices=[*row["notices"], path])
        rows = [changed if r is row else r for r in self.rows]
        facts[path] = inputs.digest(b"changed notice")
        errors = review_dependencies(facts, rows, self.rows)
        self.assertIn("update review evidence", str(errors))
        self.assertIn(path, str(errors))

    def test_package_must_match_live_source_even_when_approval_is_reused(self):
        resource = "app/renderer/resources/runtime/native-runtime.js"
        path = "apps/lecturer-app/" + resource
        row = next(r for r in self.rows if path in r["inputs"])
        original = (inputs.APP / resource).read_bytes()
        with tempfile.TemporaryDirectory() as tmp, patch.object(inputs, "ROOT", Path(tmp)):
            source = Path(tmp) / path
            source.parent.mkdir(parents=True)
            source.write_bytes(original + b"\n// project edit")
            # Restrict the fixture to the source file and its real notice.
            notice = row["notices"][0]
            (Path(tmp) / notice).write_bytes((inputs.APP / notice.removeprefix("apps/lecturer-app/")).read_bytes())
            rows = [dict(row, inputs={k: row["inputs"][k] for k in (path, notice)})]
            entries = {
                "app/licenses/notices.json": inputs.digest(inputs.bundled(rows)),
                "app/renderer/resources/LECTURER-LICENSE.txt": row["inputs"][notice],
                resource: inputs.digest(source.read_bytes()),
            }
            inputs.check_entries(entries, rows, "wheel")
            entries[resource] = inputs.digest(original)
            with self.assertRaisesRegex(ValueError, resource):
                inputs.check_entries(entries, rows, "wheel")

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

    def test_converter_inspection_rejects_unapproved_payloads_and_unusable_qjs(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(inputs, "DATA", Path(tmp)):
            root = Path(tmp)
            tools = root / "converters"
            tools.mkdir()
            executable = tools / "qjs"
            executable.write_bytes(b"program")
            executable.chmod(0o755)
            (root / "texts").mkdir()
            (root / "texts/diagram-files.json").write_text(
                json.dumps({"qjs": [inputs.digest(b"program"), True]})
            )
            inputs.check_converters(root)
            extra = tools / "unexpected"
            extra.write_bytes(b"unreviewed")
            with self.assertRaisesRegex(ValueError, "unexpected"):
                inputs.check_converters(root)
            extra.unlink()
            executable.chmod(0o644)
            with self.assertRaisesRegex(ValueError, "qjs"):
                inputs.check_converters(root)
            executable.chmod(0o755)
            executable.write_bytes(b"changed")
            with self.assertRaisesRegex(ValueError, "qjs"):
                inputs.check_converters(root)
            executable.unlink()
            target = root / "external"
            target.write_bytes(b"program")
            target.chmod(0o755)
            executable.symlink_to(target)
            with self.assertRaisesRegex(ValueError, "Unexpected converter entry"):
                inputs.check_converters(root)

    def test_changed_source_download_fails_before_packaging(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            changed = root / "changed"
            changed.write_bytes(b"not the requested source")
            with self.assertRaisesRegex(ValueError, "Source digest mismatch"):
                sources.build_sources(root, {}, lambda spec: changed)
            self.assertFalse((root / sources.SOURCE_ARCHIVE).exists())

    def test_source_verification_rejects_unapproved_third_party_archive(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(
            materials, "project_sources", return_value={"VERSION": b"1"}
        ):
            root = Path(tmp)
            sources.write_sources(
                root / sources.SOURCE_ARCHIVE,
                {"VERSION": b"1", "third-party/extra.tar.gz": b"unreviewed"},
            )
            with self.assertRaisesRegex(
                ValueError, "Unexpected source archive member third-party/extra"
            ):
                materials.verify_sources(root, {})

    def test_changed_launcher_rejected_before_extraction(self):
        with tempfile.TemporaryDirectory() as tmp:
            image = Path(tmp) / "changed.AppImage"
            image.write_bytes(b"unreviewed launcher" + b"hsqs" + b"payload")
            with patch.object(inputs.subprocess, "run") as extract:
                with self.assertRaisesRegex(ValueError, "AppImage launcher"):
                    inputs.inspect_image(image, self.rows)
                extract.assert_not_called()

    def test_changed_runtime_tree_rejected(self):
        with self.assertRaisesRegex(ValueError, "type2-runtime"):
            materials.verify_launcher(
                {"type2-runtime/src/runtime/runtime.c": b"changed"}
            )

    def test_single_archive_keeps_launcher_inputs_separate(self):
        self.assertEqual(
            materials.FILES,
            (
                "sbom.cdx.json",
                "THIRD-PARTY-NOTICES.html",
                "corresponding-source.tar.xz",
            ),
        )
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            archive = root / sources.SOURCE_ARCHIVE
            sources.write_sources(
                archive,
                {
                    "BUILD.md": b"app",
                    "licenses/relink.sh": b"project copy",
                    "appimage-runtime/BUILD.md": b"launcher",
                    "appimage-runtime/relink.sh": b"nested script",
                    "appimage-runtime-other/relink.sh": b"wrong prefix",
                },
            )
            self.assertEqual(
                sources.launcher_files(sources.archive_files(archive)),
                {"BUILD.md": b"launcher", "relink.sh": b"nested script"},
            )
            target = root / "rebuild"
            with self.assertRaisesRegex(ValueError, "type2-runtime"):
                materials.prepare_launcher(root, target)
            self.assertFalse(target.exists())

    def test_missing_font_license_rejected(self):
        entries = {
            k.removeprefix("apps/lecturer-app/"): v
            for k, v in inputs.collect_inputs().items()
            if k.startswith("apps/lecturer-app/app/")
        }
        entries["app/licenses/notices.json"] = inputs.digest(inputs.bundled(self.rows))
        inputs.check_entries(entries, self.rows, "wheel")
        jogs = next(k for k in entries if "/jogs/" in k and k.endswith("license.html"))
        with self.assertRaisesRegex(ValueError, "jogs/.*/license.html"):
            inputs.check_entries({**entries, jogs: "0" * 64}, self.rows, "wheel")
        with self.assertRaisesRegex(ValueError, "hidden/library.py"):
            inputs.check_entries(
                {**entries, "hidden/library.py": "0" * 64}, self.rows, "wheel"
            )
        entries.pop(next(key for key in entries if key.endswith("/OFL.txt")))
        with self.assertRaisesRegex(ValueError, "OFL.txt"):
            inputs.check_entries(entries, self.rows, "wheel")
