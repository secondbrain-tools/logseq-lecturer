"""Verify the approved catalog against the checkout or a release artifact."""
import hashlib
import json
import sys
import tarfile
import zipfile
from pathlib import Path

SUITE = Path(__file__).resolve().parents[1]
APP = SUITE / "apps/lecturer-app"
MARKER = "lecturer-builtin-manifest.json"
PREFIX = "app/builtin_artifacts/"
APPROVED = json.loads((APP / "builtin-public-inventory.json").read_text())
EXPECTED = {name: row["sha256"] for name, row in APPROVED.items()}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check(entries):
    actual = {name: digest(data) for name, data in entries.items() if name != MARKER}
    if actual != EXPECTED:
        changed = sorted(name for name in actual.keys() | EXPECTED.keys() if actual.get(name) != EXPECTED.get(name))
        raise ValueError(f"Public catalog mismatch: {changed}")
    if json.loads(entries[MARKER])["files"] != EXPECTED:
        raise ValueError("Generated catalog manifest disagrees with public inventory")


def archive_entries(names, read, *, source=False):
    entries = {}
    for member in names:
        name = member.partition("/")[2] if source else member
        if name.startswith(("template-modules/", "templates/", "themes/")):
            raise ValueError(f"Unpackaged catalog source in release: {name}")
        if name.startswith(PREFIX) and not name.endswith("/"):
            relative = name.removeprefix(PREFIX)
            if relative in entries:
                raise ValueError(f"Duplicate catalog file: {relative}")
            entries[relative] = read(member)
    return entries


def main(paths):
    root = APP / PREFIX
    if not paths:
        for name, entry in APPROVED.items():
            source = SUITE / entry["source"]
            if digest(source.read_bytes()) != EXPECTED[name]:
                raise ValueError(f"Public source needs review: {name}")
        check({path.relative_to(root).as_posix(): path.read_bytes() for path in root.rglob("*") if path.is_file()})
    for path in map(Path, paths):
        if path.is_dir():
            check({item.relative_to(path).as_posix(): item.read_bytes() for item in path.rglob("*") if item.is_file() and "__pycache__" not in item.parts})
        elif path.suffix == ".whl":
            with zipfile.ZipFile(path) as archive:
                check(archive_entries(archive.namelist(), archive.read))
        else:
            with tarfile.open(path) as archive:
                check(archive_entries(
                    [member.name for member in archive.getmembers() if not member.isdir()],
                    lambda name: archive.extractfile(name).read(),
                    source=True,
                ))
    print(f"Public catalog: {len(EXPECTED)} files verified")


if __name__ == "__main__":
    main(sys.argv[1:])
