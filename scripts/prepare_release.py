"""Prepare the shared product version and explicitly release a clean main branch."""

import argparse
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

import suite
from release_policy import planned_version, release_notes

ROOT = suite.ROOT
CHANGELOG = ROOT / "CHANGELOG.md"
CLI = ROOT / "node_modules/.bin/changeset"
VERSION_FILES = (
    "VERSION",
    "CHANGELOG.md",
    "package.json",
    "package-lock.json",
    "apps/lecturer-app/pyproject.toml",
    "apps/lecturer-app/uv.lock",
    "apps/lecturer-plugin/package.json",
    "apps/lecturer-plugin/src/startup.js",
    "apps/lecturer-plugin/dist/index.js",
    "apps/lecturer-plugin/dist/BUILD.json",
)


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def require_clean():
    if git("status", "--porcelain", "--untracked-files=normal"):
        raise ValueError("Commit or set aside local changes before preparing a release")


def changeset_plan():
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "plan.json"
        suite.run(CLI, "status", "--output", path)
        return json.loads(path.read_text())


def bump(target):
    # Changesets writes a workspace changelog. Keep one history at the suite root.
    local = suite.PLUGIN / "CHANGELOG.md"
    if local.exists():
        raise ValueError("Unexpected plugin changelog. Keep the history at the root.")
    shutil.copyfile(CHANGELOG, local)
    suite.run(CLI, "version")
    release_notes(target, "v" + target, local.read_text())
    if json.loads((suite.PLUGIN / "package.json").read_text())["version"] != target:
        raise ValueError("Changesets did not apply the planned version")
    local.replace(CHANGELOG)
    (ROOT / "VERSION").write_text(target + "\n")
    suite.version(sync=True)
    suite.run("npm", "run", "build", "--workspace", "logseq-plugin-lecturer")
    suite.version()


def prepare(push, current):
    require_clean()
    version = suite.version()
    if push and git("branch", "--show-current") != "main":
        raise ValueError("Run npm run release on main")
    if (ROOT / ".changeset/pre.json").exists():
        raise ValueError("Finish Changesets prerelease mode before a stable release")
    plan = changeset_plan()
    if current and plan["changesets"]:
        raise ValueError("Cannot tag the current version with pending changesets")
    target = version if current else planned_version(version, plan)
    tag = "v" + target
    if push:
        from license_inputs import records, require_review

        records()
        require_review()
        if git("tag", "--list", tag) or git(
            "ls-remote", "--refs", "origin", "refs/tags/" + tag
        ):
            raise ValueError("Tag already exists: " + tag)
    if not current:
        bump(target)
    release_notes(target, tag, CHANGELOG.read_text())
    if not push:
        print("Prepared", tag, "locally. Review the changes before committing.")
        return
    suite.run("npm", "run", "check")
    if not current:
        fragments = [f".changeset/{entry['id']}.md" for entry in plan["changesets"]]
        git("add", "--", *VERSION_FILES, *fragments)
        if git("diff", "--name-only") or git(
            "ls-files", "--others", "--exclude-standard"
        ):
            raise ValueError("Unexpected files changed during release preparation")
        git("commit", "-m", "chore: release " + tag)
    require_clean()
    git("tag", tag)
    suite.run(
        "git", "push", "--atomic", "--no-follow-tags", "origin",
        "HEAD:refs/heads/main", "refs/tags/" + tag
    )


def main():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("version")
    commands.add_parser("release").add_argument("--current", action="store_true")
    commands.add_parser("notes").add_argument("tag")
    args = parser.parse_args()
    if args.command == "notes":
        print(release_notes(suite.version(), args.tag, CHANGELOG.read_text()), end="")
    else:
        prepare(args.command == "release", getattr(args, "current", False))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error))
