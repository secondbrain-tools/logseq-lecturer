"""Generate recipient materials once and verify them against the exact product bytes."""

import html
import json
import tempfile
from pathlib import Path

if __package__:
    from .license_inputs import (
        DATA,
        PRODUCT_LICENSE,
        REVIEW,
        SCOPE,
        digest,
        encode,
        file_digest,
        inspect_products,
        notice_data,
        records,
        require_review,
        typst_sbom_path,
    )
    from .license_sources import (
        LAUNCHER_DIR,
        SOURCE_ARCHIVE,
        SOURCES,
        archive_files,
        build_sources,
        check_certifi,
        launcher_files,
        project_sources,
    )
else:
    from license_inputs import (
        DATA,
        PRODUCT_LICENSE,
        REVIEW,
        SCOPE,
        digest,
        encode,
        file_digest,
        inspect_products,
        notice_data,
        records,
        require_review,
        typst_sbom_path,
    )
    from license_sources import (
        LAUNCHER_DIR,
        SOURCE_ARCHIVE,
        SOURCES,
        archive_files,
        build_sources,
        check_certifi,
        launcher_files,
        project_sources,
    )

FILES = (
    "sbom.cdx.json",
    "THIRD-PARTY-NOTICES.html",
    SOURCE_ARCHIVE,
)


def inventory(rows):
    entries = {r["name"]: r for r in rows}
    for item in notice_data(rows, "appimage"):
        if item["name"].startswith("Rust / "):
            entries[item["name"] + "@" + item["version"]] = dict(
                item, scope=["appimage"], parent="typst"
            )
    return {k: v for k, v in entries.items() if set(v["scope"]) & set(SCOPE.values())}


def render_notices(rows):
    esc = html.escape
    parts = [
        """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Logseq Lecturer · Third-party licenses</title>
<style>body{max-width:60rem;margin:auto;padding:2rem;font:1rem/1.5 system-ui;color:#192f39}
summary{cursor:pointer;padding:1rem 0}details{border-bottom:1px solid #becacb}
input{width:100%;padding:.75rem;font:inherit}pre{white-space:pre-wrap;overflow-wrap:anywhere}
a{color:#006555}</style><h1>Third-party licenses</h1>
<p>Logseq Lecturer · The desktop app and plugin use GNU GPL version 3 only (GPL-3.0-only).
Project-owned template and export resources use the MIT License. These terms do
not license users' lesson content. Third-party resources retain their own terms.
See corresponding-source.tar.xz for app, plugin and launcher sources and the covered certifi files.
The AppImage launcher uses libfuse under LGPL 2.1. Open appimage-runtime/BUILD.md
in that archive for relinking instructions.</p>
<label>Find a component or license<input type="search" id="query"></label>"""
    ]
    entries = inventory(rows)
    texts = {
        r["name"]: r["text"]
        for scope in SCOPE.values()
        for r in notice_data(rows, scope)
    }
    for key in sorted(entries, key=str.casefold):
        entry = entries[key]
        title = " · ".join([entry["name"], entry["version"], entry["license"]])
        body = "\n\n".join(
            [
                entry["changes"],
                entry["obligations"],
                entry.get("text") or texts[entry["name"]],
            ]
        )
        parts.append(
            f"<details><summary>{esc(title)}</summary><p>{esc(', '.join(entry['scope']))} · "
            f'<a href="{esc(entry["url"])}">Project and source</a></p><pre>{esc(body)}</pre></details>'
        )
    parts.append(
        """<script>document.getElementById("query").oninput=function(){
for(const d of document.querySelectorAll("details"))
d.hidden=!d.firstElementChild.textContent.toLowerCase().includes(this.value.toLowerCase().trim())
}</script></html>"""
    )
    return "\n".join(parts).encode()


def validate_sbom(bom):
    import jsonschema

    schema = json.loads((DATA / "schema/bom.json").read_text())
    spdx = json.loads((DATA / "schema/spdx.json").read_text())
    # Resolve the external enumeration locally, including on offline qualification hosts.
    schema = json.loads(
        json.dumps(schema).replace(
            '"$ref": "spdx.schema.json"', '"enum": ' + json.dumps(spdx["enum"])
        )
    )
    jsonschema.Draft7Validator(schema).validate(bom)
    refs = {c["bom-ref"] for c in bom["components"]}
    edges = {d["ref"]: d["dependsOn"] for d in bom["dependencies"]}
    reached = set(SCOPE.values())
    pending = list(reached)
    while pending:
        for dep in edges.get(pending.pop(), []):
            if dep not in reached:
                reached.add(dep)
                pending.append(dep)
    if (
        refs != reached
        or len(refs) != len(bom["components"])
        or len(edges) != len(bom["dependencies"])
        or refs != edges.keys()
        or any(set(children) - refs for children in edges.values())
    ):
        raise ValueError("SBOM references are incomplete or duplicated")


def write_sbom(rows, hashes, version):
    entries = inventory(rows)
    components = []
    edges = {}
    rust = json.loads((DATA / "texts/rust.json").read_text())["components"]
    ids = json.loads((DATA / "schema/spdx.json").read_text())["enum"]
    for name, sha in sorted(hashes.items()):
        scope = SCOPE[Path(name).suffix]
        components.append(
            {
                "type": "file",
                "name": name,
                "version": version,
                "bom-ref": scope,
                "licenses": [{"license": {"id": PRODUCT_LICENSE}}],
                "hashes": [{"alg": "SHA-256", "content": sha}],
            }
        )
        edges[scope] = set()
    for ref, row in entries.items():
        name = row["name"]
        lic = row["license"]
        component = {
            "type": "library",
            "name": name,
            "version": row["version"],
            "bom-ref": ref,
            "licenses": [{"license": {"id" if lic in ids else "name": lic}}],
            "externalReferences": [{"type": "website", "url": row["url"]}],
            "properties": [
                {"name": "lecturer:distributed-in", "value": ",".join(row["scope"])}
            ],
        }
        if row.get("python"):
            component["purl"] = f"pkg:pypi/{name.lower()}@{row['version']}"
        if name == "typst":
            component["properties"].extend(
                [
                    {
                        "name": "lecturer:sbom:site-packages-path",
                        "value": typst_sbom_path(row["version"]),
                    },
                    {
                        "name": "lecturer:sbom:sha256",
                        "value": row["upstreamSbomSha256"],
                    },
                ]
            )
        if name.startswith("Rust / "):
            crate = ref.removeprefix("Rust / ")
            component["purl"] = "pkg:cargo/" + crate
            component["externalReferences"].append(
                {
                    "type": "distribution",
                    "url": f"https://static.crates.io/crates/{name[7:]}/{name[7:]}-{row['version']}.crate",
                    "hashes": [{"alg": "SHA-256", "content": rust[crate]["sha256"]}],
                }
            )
        components.append(component)
        edges.setdefault(ref, set())
        if row.get("parent"):
            edges.setdefault(row["parent"], set()).add(ref)
        else:
            for scope in set(row["scope"]) & set(SCOPE.values()):
                edges[scope].add(ref)
        edges[ref].update(row.get("dependencies", []))
    bom = {
        "bomFormat": "CycloneDX",
        "specVersion": "1.6",
        "version": 1,
        "components": components,
        "dependencies": [
            {"ref": k, "dependsOn": sorted(v)} for k, v in sorted(edges.items())
        ],
        "compositions": [
            {
                # Package approval does not prove exhaustive native coverage.
                "aggregate": "incomplete",
                "assemblies": sorted(SCOPE.values()),
            }
        ],
    }
    validate_sbom(bom)
    return encode(bom) + b"\n"


def verify_launcher(launcher):
    # Hash the normalized file map from the pinned dd6cebe archive, independently
    # of the download cache and tar metadata on qualification hosts.
    tree = {
        name.removeprefix("type2-runtime/"): digest(data)
        for name, data in launcher.items()
        if name.startswith("type2-runtime/")
    }
    if (
        digest(encode(tree))
        != "5cbf7151b8f0841e6963e0120989125bb6801ad36e5fbdb27c7a68af57fd2510"
    ):
        raise ValueError("Launcher source mismatch: type2-runtime")
    expected = {
        "BUILD.md": digest((DATA / "runtime-build.md").read_bytes()),
        "LGPL-2.1.txt": digest((DATA / "texts/libfuse").read_bytes()),
        "relink.sh": digest((DATA / "relink.sh").read_bytes()),
        "fuse-3.15.0.tar.xz": SOURCES["fuse.tar.xz"][1],
        "squashfuse-0.5.2.tar.gz": SOURCES["squash.tar.gz"][1],
    }
    files = {name for name in launcher if not name.startswith("type2-runtime/")}
    for path in sorted(files | expected.keys()):
        if path not in files or digest(launcher[path]) != expected.get(path):
            raise ValueError("Launcher source mismatch: " + path)


def verify_sources(folder, certifi):
    project = project_sources()
    source = {}
    for name, data in archive_files(folder / SOURCE_ARCHIVE):
        if name.startswith((LAUNCHER_DIR + "/", "third-party/certifi/")):
            source[name] = data
        elif name not in project:
            raise ValueError("Unexpected source archive member " + name)
        elif project.pop(name) != data:
            raise ValueError("Source mismatch: " + name)
    if project:
        raise ValueError("Missing source: " + next(iter(project)))
    check_certifi(source, certifi)
    verify_launcher(launcher_files(source.items()))


def prepare_launcher(folder, target):
    """Validate the entire launcher subtree before staging a rebuild."""
    launcher = launcher_files(
        archive_files(folder / SOURCE_ARCHIVE, prefix=LAUNCHER_DIR + "/")
    )
    verify_launcher(launcher)
    target.mkdir()
    for name, data in launcher.items():
        path = target / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


def materials(folder, candidate, fetch=None, preview=False):
    rows = records()
    approval = None if preview else require_review()
    certifi = inspect_products(folder, candidate["artifacts"], rows)
    reports = {
        FILES[0]: write_sbom(rows, candidate["artifacts"], candidate["version"]),
        FILES[1]: render_notices(rows),
    }
    if fetch:
        with tempfile.TemporaryDirectory(dir=folder) as tmp:
            stage = Path(tmp)
            for name, data in reports.items():
                (stage / name).write_bytes(data)
            build_sources(stage, certifi, fetch)
            verify_sources(stage, certifi)
            for name in FILES:
                (stage / name).replace(folder / name)
    else:
        for name, data in reports.items():
            if (folder / name).read_bytes() != data:
                raise ValueError("Inconsistent companion " + name)
        verify_sources(folder, certifi)
    return {
        "companions": {name: file_digest(folder / name) for name in FILES},
        "reviewSha256": digest(REVIEW.read_bytes()),
        "approvalSha256": approval,
    }
