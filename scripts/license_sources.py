"""Reproducible, allowlisted source delivery. Never extract untrusted archives."""

import io
import tarfile
from pathlib import PurePosixPath

if __package__:
    from .license_inputs import ROOT, DATA, file_digest, is_local_metadata
else:
    from license_inputs import ROOT, DATA, file_digest, is_local_metadata

SOURCE_ARCHIVE = "corresponding-source.tar.xz"
LAUNCHER_DIR = "appimage-runtime"
SOURCES = {
    "runtime.tar.gz": (
        "https://codeload.github.com/AppImage/type2-runtime/tar.gz/dd6cebe",
        "ff71d46847aa5f114b30c80d3bb73457eaeb2c827f8ecb92d1d59f866ec99de5",
    ),
    "fuse.tar.xz": (
        "https://github.com/libfuse/libfuse/releases/download/fuse-3.15.0/fuse-3.15.0.tar.xz",
        "70589cfd5e1cff7ccd6ac91c86c01be340b227285c5e200baa284e401eea2ca0",
    ),
    "squash.tar.gz": (
        "https://codeload.github.com/vasi/squashfuse/tar.gz/0.5.2",
        "db0238c5981dabbd80ee09ae15387f390091668ca060a7bc38047912491443d3",
    ),
    "certifi.tar.gz": (
        "https://files.pythonhosted.org/packages/source/c/certifi/certifi-2024.7.4.tar.gz",
        "5a1e7645bc0ec61a09e26c36f6106dd4cf40c6db3a1fb6352b0244e7fb057c7b",
    ),
}


def safe_name(name):
    path = PurePosixPath(name)
    if path.is_absolute() or ".." in path.parts or not path.name or str(path) != name:
        raise ValueError("Unsafe source path " + name)
    return name


def archive_files(path, *, prefix=""):
    """Validate file entries before selecting the requested subtree."""
    with tarfile.open(path) as archive:
        seen = set()
        for member in archive:
            if member.isdir():
                continue
            name = safe_name(member.name)
            if not member.isfile() or name in seen:
                raise ValueError("Unexpected source archive member " + name)
            seen.add(name)
            if name.startswith(prefix):
                yield name, archive.extractfile(member).read()


def write_sources(path, entries):
    with tarfile.open(path, "w:xz", preset=3) as archive:
        for name, data in sorted(entries.items()):
            member = tarfile.TarInfo(safe_name(name))
            member.mode = 0o755 if name.endswith(".sh") else 0o644
            member.size = len(data)
            archive.addfile(member, io.BytesIO(data))


def launcher_files(entries):
    """Select only the standalone rebuild inputs from the shared archive."""
    prefix = LAUNCHER_DIR + "/"
    return {
        safe_name(name.removeprefix(prefix)): data
        for name, data in entries
        if name.startswith(prefix)
    }


def project_sources():
    # Build inputs only. Never traverse local graphs, working output or private settings.
    files = [
        "VERSION",
        "CHANGELOG.md",
        ".changeset/config.json",
        "package.json",
        "package-lock.json",
        "LICENSES.md",
        "demo/tools/package.json",
        "demo/tools/build-three.mjs",
        "apps/lecturer-app/tests/e2e/package.json",
        "apps/lecturer-plugin/tests/e2e/package.json",
        "apps/lecturer-app/pyproject.toml",
        "apps/lecturer-app/uv.lock",
        "apps/lecturer-app/requirements.txt",
        "apps/lecturer-app/builtin-public-inventory.json",
        "apps/lecturer-app/LICENSE",
        "apps/lecturer-app/README.md",
        "apps/lecturer-app/.python-version",
        "apps/lecturer-plugin/LICENSE",
        "apps/lecturer-plugin/package.json",
        "apps/lecturer-plugin/icon.svg",
        "apps/lecturer-plugin/index.html",
        "apps/lecturer-plugin/README.md",
    ]
    for directory in [
        "apps/lecturer-app/app",
        "apps/lecturer-plugin/src",
        "apps/lecturer-plugin/config",
        "apps/lecturer-plugin/scripts",
        "template-modules/tone-icons",
        "licenses",
    ]:
        for f in (ROOT / directory).rglob("*"):
            if (
                f.is_file()
                and not is_local_metadata(f)
                and f.name != "notices.json"
            ):
                files.append(str(f.relative_to(ROOT)))
    files.extend(
        str(f.relative_to(ROOT))
        for f in (ROOT / "scripts").glob("*")
        if f.suffix in (".json", ".py")
    )
    import json

    catalog = json.loads(
        (ROOT / "apps/lecturer-app/builtin-public-inventory.json").read_text()
    )
    files.extend(item["source"] for item in catalog.values())
    result = {}
    for name in sorted(set(files)):
        f = ROOT / safe_name(name)
        if (
            f.resolve() != f
            or f.name.startswith(".env")
            or f.suffix in {".key", ".pem", ".pyc"}
        ):
            raise ValueError("Unexpected source input " + name)
        result[name] = f.read_bytes()
    result["BUILD.md"] = (DATA / "source-build.md").read_bytes()
    return result


def build_sources(folder, certifi, fetch):
    sources = {}
    for name, (url, sha) in SOURCES.items():
        path = fetch({"filename": name, "sha256": sha, "url": url})
        if file_digest(path) != sha:
            raise ValueError("Source digest mismatch " + name)
        sources[name] = path
    launcher = {
        "type2-runtime/" + p.partition("/")[2]: data
        for p, data in archive_files(sources["runtime.tar.gz"])
    }
    launcher.update(
        {
            "fuse-3.15.0.tar.xz": sources["fuse.tar.xz"].read_bytes(),
            "squashfuse-0.5.2.tar.gz": sources["squash.tar.gz"].read_bytes(),
            "LGPL-2.1.txt": (DATA / "texts/libfuse").read_bytes(),
            "BUILD.md": (DATA / "runtime-build.md").read_bytes(),
            "relink.sh": (DATA / "relink.sh").read_bytes(),
        }
    )
    app = project_sources()
    app.update({f"{LAUNCHER_DIR}/{name}": data for name, data in launcher.items()})
    for path, data in archive_files(sources["certifi.tar.gz"]):
        app["third-party/certifi/" + path.partition("/")[2]] = data
    check_certifi(app, certifi)
    write_sources(folder / SOURCE_ARCHIVE, app)


def check_certifi(files, certifi):
    prefix = "third-party/certifi/certifi/"
    source = {p[len(prefix) :]: v for p, v in files.items() if p.startswith(prefix)}
    if not certifi or source != certifi:
        raise ValueError(
            "certifi: deliver the exact MPL source including local changes"
        )
