"""Report local release evidence without touching refs, the index or OpenSpec."""

import argparse
import json
from pathlib import Path
import re
import subprocess


def git(*args):
    return subprocess.check_output(["git", "--no-optional-locks", *args], text=True)


def changed_names(paths):
    prefix = "openspec/changes/"
    return {
        path.removeprefix(prefix).split("/", 1)[0]
        for path in paths.split("\0")
        if path.startswith(prefix)
    } - {"archive"}


def evidence(directory):
    tasks = directory / "tasks.md"
    if tasks.exists():
        count = len(re.findall(r"^\s*[-*] \[ \]", tasks.read_text(), re.M))
        work = f"{count} unchecked"
    else:
        work = "tasks missing"
    receipt = directory / "integration.json"
    try:
        data = json.loads(receipt.read_text())
        states = ", ".join(
            f"{key}={data[key]['status']}"
            for key in ("requirements", "companions", "reconciliation")
        )
    except FileNotFoundError:
        states = "receipt missing"
    except (ValueError, KeyError, TypeError):
        states = "review malformed receipt"
    return f"{work} | {states}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--base", help="Previous release tag or commit")
    source.add_argument("--first-release", action="store_true")
    args = parser.parse_args()
    if git("rev-parse", "--show-prefix").strip() or not Path("VERSION").is_file():
        parser.error("Run from the Lecturer repository root.")
    if git("rev-parse", "--is-shallow-repository").strip() == "true":
        parser.error("Check the full history before inferring release scope.")
    revision = "HEAD"
    if args.base:
        base = git(
            "rev-parse", "--verify", "--end-of-options", args.base + "^{commit}"
        ).strip()
        if git("merge-base", base, "HEAD").strip() != base:
            parser.error("The proposed base is not an ancestor of HEAD.")
        revision = base + "..HEAD"

    print(git("status", "--short", "--branch", "--untracked-files=all"))
    print("Working version", Path("VERSION").read_text().strip())
    print(
        "Local version tags at HEAD",
        git("tag", "--points-at", "HEAD", "-l", "v*").splitlines(),
    )
    print("Committed range", revision)
    print(git("log", "--oneline", "--no-decorate", revision))
    committed = (
        changed_names(git("diff", "--no-renames", "--name-only", "-z", revision))
        if args.base
        else (changed_names(git("ls-tree", "-r", "--name-only", "-z", "HEAD")))
    )
    staged = changed_names(git("diff", "--cached", "--no-renames", "--name-only", "-z"))
    working = changed_names(git("diff", "--no-renames", "--name-only", "-z"))
    working |= changed_names(git("ls-files", "--others", "--exclude-standard", "-z"))

    print(
        "Active changes in the working tree. Path evidence alone does not establish inclusion."
    )
    owners = {}
    for directory in sorted(Path("openspec/changes").iterdir()):
        if not directory.is_dir() or directory.name == "archive":
            continue
        name = directory.name
        labels = [
            label
            for label, names in (
                ("committed", committed),
                ("staged", staged),
                ("working", working),
            )
            if name in names
        ]
        print(f"{name} | {', '.join(labels) or 'no path diff'} | {evidence(directory)}")
        for spec in directory.glob("specs/*/spec.md"):
            owners.setdefault(spec.parent.name, []).append(name)
    for capability, names in sorted(owners.items()):
        if len(names) > 1:
            print(f"Shared spec {capability} | {', '.join(names)}")


if __name__ == "__main__":
    main()
