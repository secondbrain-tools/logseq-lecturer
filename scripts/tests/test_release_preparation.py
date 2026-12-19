import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from scripts import architecture, release_policy

ROOT = Path(__file__).resolve().parents[2]


def copy_release_workspace(root):
    for name in [
        "package.json",
        "package-lock.json",
        "VERSION",
        "CHANGELOG.md",
        ".changeset/config.json",
        "scripts/prepare_release.py",
        "scripts/release_policy.py",
        "scripts/suite.py",
        "apps/lecturer-app/pyproject.toml",
        "apps/lecturer-app/uv.lock",
        "apps/lecturer-app/tests/e2e/package.json",
        "demo/tools/package.json",
    ]:
        (root / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / name, root / name)
    plugin = root / "apps/lecturer-plugin"
    shutil.copytree(
        ROOT / "apps/lecturer-plugin",
        plugin,
        ignore=shutil.ignore_patterns(
            "node_modules", ".cache", "output", "build"
        ),
    )
    return plugin


class ReleasePreparationTests(unittest.TestCase):
    def test_only_a_verified_tag_push_can_draft_the_downloaded_files(self):
        # npm run setup installs the locked YAML parser in the desktop environment.
        workflow = (ROOT / ".github/workflows/release.yml").read_text()
        config = json.loads(
            subprocess.check_output(
                [
                    ROOT / "apps/lecturer-app/.venv/bin/python",
                    "-c",
                    "import json, sys, yaml; print(json.dumps(yaml.safe_load(sys.stdin)))",
                ],
                input=workflow,
                text=True,
            )
        )
        self.assertEqual(config["permissions"], {"contents": "read"})
        draft = config["jobs"]["draft"]
        self.assertEqual(draft["needs"], "verified-bundle")
        self.assertEqual(
            draft["if"],
            "github.event_name == 'push' && startsWith(github.ref, 'refs/tags/v')",
        )
        self.assertEqual(draft["permissions"], {"contents": "write"})
        (download,) = [
            step
            for step in draft["steps"]
            if step.get("uses", "").startswith("actions/download-artifact@")
        ]
        self.assertEqual(
            download["with"], {"name": "verified-release", "path": "dist/"}
        )
        script = "\n".join(step["run"] for step in draft["steps"] if "run" in step)
        version = (ROOT / "VERSION").read_text().strip()
        tag = "v" + version
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            copy_release_workspace(root)
            (root / "CHANGELOG.md").write_text(
                f"## {version}\n\nCurrent\n\n## Earlier\n\nOld"
            )
            dist = root / "dist"
            dist.mkdir()
            files = [
                "plugin.zip",
                "app.AppImage",
                "app.whl",
                "app.tar.gz",
                "sbom.cdx.json",
                "THIRD-PARTY-NOTICES.html",
                "corresponding-source.tar.xz",
                "candidate.json",
                "release-manifest.json",
            ]
            for name in files:
                (dist / name).write_text(name)
            (dist / "SHA256SUMS").write_text(
                "".join(
                    f"{hashlib.sha256(name.encode()).hexdigest()}  {name}\n"
                    for name in files
                )
            )
            gh = root / "gh"
            gh.write_text('#!/bin/sh\nprintf "%s\\n" "$@" > "$RUNNER_TEMP/args"\n')
            gh.chmod(0o755)
            args = root / "args"

            def execute(ref):
                return subprocess.run(
                    ["bash", "-eo", "pipefail", "-c", script],
                    cwd=root,
                    env={
                        "RUNNER_TEMP": tmp,
                        "GITHUB_REF_NAME": ref,
                        "PATH": tmp + os.pathsep + os.environ["PATH"],
                    },
                    text=True,
                    capture_output=True,
                )

            result = execute(tag)
            self.assertEqual(result.returncode, 0, result.stderr)
            argv = args.read_text().splitlines()
            self.assertEqual(
                argv[:5], ["release", "create", tag, "--verify-tag", "--draft"]
            )
            notes = Path(argv[argv.index("--notes-file") + 1])
            self.assertEqual(notes.read_text(), "Current\n")
            self.assertCountEqual(
                [arg for arg in argv if arg.startswith("dist/")],
                ["dist/" + name for name in files + ["SHA256SUMS"]],
            )
            args.unlink()
            self.assertNotEqual(execute("v-wrong").returncode, 0)
            self.assertFalse(args.exists())
            (dist / "candidate.json").write_text("changed")
            self.assertNotEqual(execute(tag).returncode, 0)
            self.assertFalse(args.exists())

    def test_only_the_current_tag_notes_are_selected(self):
        changelog = (
            "# Product\n\n## 0.10.0\n\n### Fixes\n\n- Current\n\n## 0.9.0\n\n- Earlier"
        )
        notes = release_policy.release_notes("0.10.0", "v0.10.0", changelog)
        self.assertEqual(notes, "### Fixes\n\n- Current\n")
        for version, tag in [("0.10.0", "v0.9.0"), ("0.9.0", "v0.9.0")]:
            with self.assertRaises(ValueError):
                release_policy.release_notes(version, tag, changelog)
        with self.assertRaises(ValueError):
            release_policy.release_notes("0.10.0", "v0.10.0", "## 0.10.0\n")

    def test_policy_rejects_empty_or_unrelated_release(self):
        for entries in [[], [{"name": "lecturer-demo-tools"}]]:
            with self.assertRaisesRegex(ValueError, "pending Lecturer changeset"):
                release_policy.planned_version("0.10.0", {"releases": entries})

    def test_policy_module_cannot_start_git(self):
        policy = ROOT / "scripts/release_policy.py"
        read = Path.read_text

        def inject(path, *args, **kwargs):
            source = read(path, *args, **kwargs)
            return source + "\nimport subprocess\n" if path == policy else source

        with patch.object(Path, "read_text", inject):
            modules, findings = architecture.findings()
        self.assertIn("scripts.release_policy", modules)
        self.assertIn(
            {
                "source": "scripts.release_policy",
                "target": "subprocess",
                "rule": "release-policy-outward",
            },
            findings,
        )

    def test_changesets_versions_real_workspace_and_both_locks(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            plugin = copy_release_workspace(root)
            (root / "node_modules").symlink_to(
                ROOT / "node_modules", target_is_directory=True
            )
            env = dict(
                os.environ,
                PYTHONDONTWRITEBYTECODE="1",
                GIT_AUTHOR_NAME="Test",
                GIT_AUTHOR_EMAIL="test@example.invalid",
                GIT_COMMITTER_NAME="Test",
                GIT_COMMITTER_EMAIL="test@example.invalid",
            )

            def command(*args, check=True):
                result = subprocess.run(
                    args, cwd=root, env=env, text=True, capture_output=True
                )
                if check:
                    self.assertEqual(
                        result.returncode, 0, result.stdout + result.stderr
                    )
                return result

            command("git", "init", "-b", "main")
            for kind in ["minor", "patch"]:
                (root / f".changeset/test-{kind}.md").write_text(
                    f'---\n"logseq-plugin-lecturer": {kind}\n---\n\nTest {kind} change.\n'
                )
            command("git", "add", ".")
            command("git", "commit", "-m", "Test changes")
            (root / "dirty").touch()
            self.assertNotEqual(
                command("npm", "run", "release:version", check=False).returncode, 0
            )
            (root / "dirty").unlink()
            major, minor, _ = (root / "VERSION").read_text().strip().split(".")
            version = f"{major}.{int(minor) + 1}.0"
            command("npm", "run", "release:version")
            self.assertEqual((root / "VERSION").read_text().strip(), version)
            self.assertEqual(
                json.loads((plugin / "dist/BUILD.json").read_text())["version"], version
            )
            self.assertEqual(
                json.loads((root / "package-lock.json").read_text())["version"], version
            )
            self.assertIn(
                f'name = "logseq-lecturer"\nversion = "{version}"',
                (root / "apps/lecturer-app/uv.lock").read_text(),
            )
            self.assertFalse(list((root / ".changeset").glob("test-*.md")))
            notes = command(
                "python3", "scripts/prepare_release.py", "notes", "v" + version
            ).stdout
            self.assertIn("Test minor change.", notes)
            self.assertIn("Test patch change.", notes)
            self.assertFalse(command("git", "tag").stdout)
