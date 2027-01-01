"""Read-only adapters for reviewed dependency inputs and built distributions."""

import hashlib
import json
import re
import subprocess
import tarfile
import tempfile
import zipfile
from email.parser import BytesHeaderParser
from pathlib import Path

if __package__:
    from .license_review import (
        approval_problems, is_project_source, review_dependencies, with_project_sources,
    )
else:
    from license_review import (
        approval_problems, is_project_source, review_dependencies, with_project_sources,
    )

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "apps/lecturer-app"
DATA = ROOT / "licenses"
REVIEW = DATA / "review.json"
PROJECT_SOURCES = DATA / "project-sources.json"
APPROVAL = DATA / "approval.json"
SCOPE = {".whl": "wheel", ".gz": "sdist", ".AppImage": "appimage", ".zip": "plugin"}
PRODUCT_LICENSE = "GPL-3.0-only"


def check_app_license(metadata, license_text):
    headers = BytesHeaderParser().parsebytes(metadata)
    if (
        headers.get_all("License-Expression") != [PRODUCT_LICENSE]
        or license_text != (APP / "LICENSE").read_bytes()
    ):
        raise ValueError(f"Expected {PRODUCT_LICENSE} metadata and full app license")


def check_plugin_license(package, readme, license_text, rows):
    if json.loads(package).get("license") != PRODUCT_LICENSE:
        raise ValueError(f"Expected {PRODUCT_LICENSE} in plugin package.json")
    if b"corresponding-source.tar.xz" not in readme:
        raise ValueError("Missing plugin source location")
    if license_text != plugin_license(rows) or not license_text.startswith(
        (APP / "LICENSE").read_bytes()
    ):
        raise ValueError("Plugin LICENSE does not match required notices")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def stream_digest(stream):
    sha = hashlib.sha256()
    while chunk := stream.read(1024 * 1024):
        sha.update(chunk)
    return sha.hexdigest()


def file_digest(path):
    with path.open("rb") as stream:
        return stream_digest(stream)


def encode(value):
    return json.dumps(
        value, sort_keys=True, ensure_ascii=False, separators=(",", ":")
    ).encode()


def is_local_metadata(path):
    # Fontconfig can leave a directory identifier beside the bundled fonts.
    return "__pycache__" in path.parts or path == APP / "app/fonts/.uuid"


def collect_inputs():
    """Fingerprint locked records separately so diagnostics identify transitive changes."""
    facts = {}
    lock = (APP / "uv.lock").read_text()
    for block in lock.split("[[package]]")[1:]:
        name = re.search(r'^name = "([^"]+)"', block, re.M)[1]
        if name == "logseq-lecturer":
            block = re.sub(r"^version = .*$", "", block, flags=re.M)
        key = "python/" + name
        if key in facts:
            raise ValueError(f"{key}: review multiple locked versions separately")
        facts[key] = digest(block.strip().encode())
    for name, fields in json.loads((ROOT / "package-lock.json").read_text())[
        "packages"
    ].items():
        if not name.startswith("node_modules/"):
            fields.pop("version", None)
        facts["npm/" + (name or "root")] = digest(encode(fields))
    for file in [
        ROOT / "package.json",
        *ROOT.glob("apps/*/package.json"),
        *ROOT.glob("apps/*/tests/e2e/package.json"),
        ROOT / "demo/tools/package.json",
    ]:
        data = json.loads(file.read_text())
        facts[str(file.relative_to(ROOT))] = digest(
            encode(
                {
                    k: v
                    for k, v in data.items()
                    if k.endswith("ependencies")
                    or k in ("overrides", "workspaces", "license")
                }
            )
        )
    facts["pyproject"] = digest(
        re.sub(
            r"^version = .*$", "", (APP / "pyproject.toml").read_text(), flags=re.M
        ).encode()
    )
    paths = [
        ROOT / "scripts/appimage-toolchain.json",
        ROOT / "scripts/diagram-converters.json",
        ROOT / "demo/tools/build-three.mjs",
        ROOT / "scripts/tone_icons.py",
        APP / "requirements.txt",
        *APP.glob("app/media/**/*.js"),
        APP / "LICENSE",
        ROOT / "apps/lecturer-plugin/LICENSE",
        ROOT / "apps/lecturer-plugin/config/tone-icons.js",
    ]
    for directory in (
        APP / "app/typst-packages",
        APP / "app/fonts",
        APP / "app/renderer/resources",
        APP / "app/builtin_artifacts",
        ROOT / "template-modules/tone-icons",
        DATA / "texts",
        DATA / "schema",
    ):
        paths.extend(
            f
            for f in directory.rglob("*")
            if f.is_file() and not is_local_metadata(f)
        )
    for path in paths:
        if path.is_symlink():
            raise ValueError(f"Review linked input {path.relative_to(ROOT)}")
        facts[str(path.relative_to(ROOT))] = digest(path.read_bytes())
    return facts


def require_review():
    decision = json.loads(APPROVAL.read_text())
    review_hash = digest(REVIEW.read_bytes())
    problems = approval_problems(decision, review_hash)
    if problems:
        raise ValueError(
            f"Release blocked. Reconcile licenses/approval.json for {review_hash}:\n"
            + "\n".join(problems)
        )
    return digest(encode(decision))


def records(base=None):
    reviewed = json.loads(REVIEW.read_text())
    rows = with_project_sources(reviewed, json.loads(PROJECT_SOURCES.read_text()))
    old = []
    if base:
        if not re.fullmatch("[a-f0-9]{40}", base):
            raise ValueError("Expected PR base commit")
        path = "licenses/review.json"
        if subprocess.check_output(["git", "ls-tree", base, "--", path], cwd=ROOT):
            old = json.loads(
                subprocess.check_output(["git", "show", base + ":" + path], cwd=ROOT)
            )
    problems = review_dependencies(collect_inputs(), rows, old)
    for row in rows:
        for path in row.get("notices", []):
            if (
                path not in row["inputs"]
                or not (ROOT / path).resolve().is_relative_to(ROOT)
                or not (ROOT / path).is_file()
            ):
                problems.append(f"{row['name']}: pin local notice {path}")
    if problems:
        raise ValueError("Dependency review failed:\n" + "\n".join(problems))
    if base and old and old != reviewed:
        require_review()
    return rows


def notice_data(rows, scope):
    result = []
    for row in rows:
        if scope not in row["scope"]:
            continue
        entry = {
            key: row[key]
            for key in ("name", "version", "url", "license", "changes", "obligations")
        }
        entry["text"] = "\n\n".join(
            (ROOT / path).read_text() for path in row["notices"]
        )
        if not entry["text"].strip():
            raise ValueError("Empty notice for " + row["name"])
        result.append(entry)
    if scope == "appimage":
        rust = json.loads((DATA / "texts/rust.json").read_text())
        for key, crate in rust["components"].items():
            name, version = key.split("@")
            result.append(
                dict(
                    name="Rust / " + name,
                    version=version,
                    license=crate["license"],
                    changes="Embedded in the Typst Python extension.",
                    obligations="Keep applicable notices.",
                    url=f"https://crates.io/crates/{name}/{version}",
                    text="\n\n".join(rust["texts"][ref] for ref in crate["texts"]),
                )
            )
    return sorted(result, key=lambda r: r["name"].lower())


def bundled(rows, image=False):
    if image:
        rows = [r for r in rows if "wheel" not in r["scope"]]
    return encode(notice_data(rows, "appimage" if image else "wheel"))


def plugin_license(rows):
    return (
        (ROOT / "apps/lecturer-plugin/LICENSE").read_bytes()
        + b"\n"
        + b"\n".join(
            (
                r["name"] + " " + r["version"] + "\n" + r["url"] + "\n" + r["text"]
            ).encode()
            for r in notice_data(rows, "plugin")
        )
    )


def check_entries(entries, rows, scope):
    expected = {"app/licenses/notices.json": digest(bundled(rows))}
    prefix = "apps/lecturer-app/"
    for row in rows:
        for key, value in row["inputs"].items():
            if key.startswith(prefix + "app/"):
                # The inventory classifies project source. Its build input is
                # the checked-out file, while dependencies use reviewed bytes.
                if is_project_source(row, key):
                    value = digest((ROOT / key).read_bytes())
                expected[key[len(prefix) :]] = value
    if scope == "appimage":
        expected["app/licenses/runtime.json"] = digest(bundled(rows, True))
    for path, sha in expected.items():
        if entries.get(path) != sha:
            raise ValueError(f"{scope}: missing or changed resource {path}")
    for path in entries.keys() - expected.keys():
        if (
            scope == "wheel"
            and not path.startswith("app/")
            and not re.fullmatch(
                r"logseq_lecturer-[^/]+\.dist-info/(?:licenses/LICENSE|METADATA|WHEEL|entry_points\.txt|top_level\.txt|RECORD)",
                path,
            )
        ):
            raise ValueError(f"{scope}: unreviewed payload {path}")
        if path.startswith("app/"):
            f = APP / path
            if (
                not f.resolve().is_relative_to(APP / "app")
                or not f.is_file()
                or digest(f.read_bytes()) != entries[path]
                or path.endswith(
                    (".so", ".wasm", ".js", ".woff", ".woff2", ".ttf", ".otf")
                )
            ):
                raise ValueError(f"{scope}: unreviewed payload {path}")


def installed_payload(site):
    """Cover transitive Python code and data even when upstream kept its version."""
    return {
        str(f.relative_to(site)): digest(f.read_bytes())
        for f in site.rglob("*")
        if f.is_file()
        and f.relative_to(site).parts[0] != "app"
        and ".dist-info" not in str(f)
        and "__pycache__" not in f.parts
    }


def compare_files(actual, expected, scope):
    changed = sorted(
        k for k in actual.keys() | expected.keys() if actual.get(k) != expected.get(k)
    )
    if changed:
        raise ValueError(
            f"{scope}: review missing, changed or unexpected bytes at {changed}"
        )


def typst_sbom_path(version):
    return f"typst-{version}.dist-info/sboms/typst-py.cyclonedx.json"


def check_package_evidence(site, rows):
    """Verify upstream files outside the installed Python payload inventory."""
    packages = {r["name"]: r for r in rows}
    cpython = packages["CPython"]["inputs"]["licenses/texts/CPython"]
    expected = {site.parent / "LICENSE.txt": cpython}
    for name in ("pillow", "typst"):
        row = packages[name]
        path = site / f"{name}-{row['version']}.dist-info/licenses/LICENSE"
        expected[path] = row["inputs"]["licenses/texts/" + name]
    typst = packages["typst"]
    report = site / typst_sbom_path(typst["version"])
    expected[report] = typst.get("upstreamSbomSha256")
    for path, sha in expected.items():
        if not path.is_file() or path.is_symlink() or digest(path.read_bytes()) != sha:
            raise ValueError(
                f"AppImage: review upstream evidence at {path.relative_to(site.parent)}"
            )


def check_converters(root):
    """Check the private runtime and reject any unreviewed converter payload."""
    tools = root / "converters"
    expected = json.loads((DATA / "texts/diagram-files.json").read_text())
    actual = {}
    if tools.is_symlink():
        raise ValueError("Linked AppImage converter directory")
    for path in tools.rglob("*"):
        if path.is_symlink() or not (path.is_dir() or path.is_file()):
            raise ValueError(f"Unexpected converter entry: {path}")
        if path.is_file():
            name = str(path.relative_to(tools))
            actual[name] = [file_digest(path), bool(path.stat().st_mode & 0o111)]
    compare_files(actual, expected, "AppImage diagram converters")


def inspect_image(image, rows):
    # Read the SquashFS filesystem without executing a candidate launcher.
    runtime = json.loads((ROOT / "scripts/appimage-toolchain.json").read_text())[
        "runtime"
    ]
    with image.open("rb") as stream:
        prefix = stream.read(4 * 1024 * 1024)
    # appimagetool fills the 16-byte .digest_md5 field of this pinned ELF.
    # Restore the original zeros solely for the toolchain digest comparison.
    # The candidate SHA-256 still covers every byte including this field.
    prefix = prefix[:0xE3900] + bytes(16) + prefix[0xE3910:]
    offset = next(
        (
            m.start()
            for m in re.finditer(b"hsqs", prefix)
            if digest(prefix[: m.start()]) == runtime["sha256"]
        ),
        None,
    )
    if not offset:
        raise ValueError(
            "AppImage launcher: review changed runtime and libfuse provenance"
        )
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp) / "image"
        subprocess.run(
            [
                "unsquashfs",
                "-quiet",
                "-no-progress",
                "-o",
                str(offset),
                "-d",
                root,
                image,
            ],
            check=True,
        )
        check_converters(root)
        (site,) = root.glob("python/lib/python*/site-packages")
        check_package_evidence(site, rows)
        (info,) = site.glob("logseq_lecturer-*.dist-info")
        check_app_license(
            (info / "METADATA").read_bytes(), (info / "licenses/LICENSE").read_bytes()
        )
        entries = {
            str(f.relative_to(site)): digest(f.read_bytes())
            for f in (site / "app").rglob("*")
            if f.is_file() and not f.is_symlink()
        }
        check_entries(entries, rows, "appimage")
        compare_files(
            installed_payload(site),
            json.loads((DATA / "texts/python-files.json").read_text()),
            "AppImage Python packages",
        )
        actual = {}
        for f in site.glob("*.dist-info/METADATA"):
            text = f.read_text()
            name = re.search(r"^Name: (.*)", text, re.M)[1].lower()
            if name != "logseq-lecturer":
                actual[name] = re.search(r"^Version: (.*)", text, re.M)[1]
        expected = {r["name"].lower(): r["version"] for r in rows if r.get("python")}
        if actual != expected:
            raise ValueError(
                f"AppImage dependency drift: {actual.items() ^ expected.items()}"
            )
        native = {
            str(f.relative_to(root)): digest(f.read_bytes())
            for f in root.rglob("*")
            if not f.is_relative_to(root / "converters")
            and f.is_file()
            and not f.is_symlink()
            and (".so" in f.name or f.name == "python3.13")
        }
        known = json.loads((DATA / "texts/native.json").read_text())
        compare_files(native, known, "AppImage native inputs and linkage")
        return {
            f.name: f.read_bytes() for f in (site / "certifi").iterdir() if f.is_file()
        }


def inspect_products(folder, hashes, rows):
    certifi = None
    for name, sha in hashes.items():
        file = folder / name
        if file_digest(file) != sha:
            raise ValueError("Changed product " + name)
        scope = SCOPE[file.suffix]
        if scope == "plugin":
            with zipfile.ZipFile(file) as z:
                check_plugin_license(
                    z.read("package.json"), z.read("README.md"), z.read("LICENSE"), rows
                )
                if (
                    digest(z.read("dist/index.js"))
                    != json.loads(
                        (ROOT / "apps/lecturer-plugin/dist/BUILD.json").read_text()
                    )["sha256"]
                ):
                    raise ValueError("Plugin bundle differs from source build")
        elif scope == "wheel":
            with zipfile.ZipFile(file) as z:
                (metadata,) = [
                    p for p in z.namelist() if p.endswith(".dist-info/METADATA")
                ]
                check_app_license(
                    z.read(metadata),
                    z.read(metadata.removesuffix("METADATA") + "licenses/LICENSE"),
                )
                entries = {p: digest(z.read(p)) for p in z.namelist()}
                if len(entries) != len(z.namelist()):
                    raise ValueError("Duplicate wheel paths")
                check_entries(entries, rows, scope)
        elif scope == "sdist":
            with tarfile.open(file) as archive:
                prefix = file.name.removesuffix(".tar.gz")
                check_app_license(
                    archive.extractfile(prefix + "/PKG-INFO").read(),
                    archive.extractfile(prefix + "/LICENSE").read(),
                )
                entries = {
                    m.name.partition("/")[2]: digest(archive.extractfile(m).read())
                    for m in archive
                    if m.isfile()
                }
                check_entries(entries, rows, scope)
        else:
            certifi = inspect_image(file, rows)
    if certifi is None or len(hashes) != 4:
        raise ValueError("Inspect all four distribution files")
    return certifi


def prepare():
    rows = records()
    path = APP / "app/licenses/notices.json"
    path.parent.mkdir(exist_ok=True)
    path.write_bytes(bundled(rows))
    return rows


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--base")
    parser.add_argument("--products", action="store_true")
    parser.add_argument("--show-inputs", action="store_true")
    args = parser.parse_args()
    if args.show_inputs:
        print(json.dumps(collect_inputs(), sort_keys=True, indent=2))
    else:
        checked = records(args.base)
        if args.products:
            from release import artifacts

            inspect_products(ROOT / "dist", artifacts(), checked)
        print(f"Dependency fingerprints checked against {len(checked)} records.")
