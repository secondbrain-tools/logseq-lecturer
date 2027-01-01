"""Pure comparison of observed dependency fingerprints and recorded decisions."""

from collections import Counter

PRODUCTS = {"wheel", "sdist", "plugin", "appimage", "export"}
OTHER = {"test", "build", "host", "optional"}
FIELDS = (
    "name",
    "version",
    "url",
    "license",
    "notices",
    "changes",
    "obligations",
    "compatibility",
    "reviewer",
    "evidence",
)
UNKNOWN = {"unknown", "none", "pending", "noassertion", "tbd", "unreviewed"}


EXPORTS = "Logseq Lecturer template and export resources"
BUILD = "Build inputs and first-party assets"
BUILTINS = "apps/lecturer-app/app/builtin_artifacts/"
RENDERER = "apps/lecturer-app/app/renderer/resources/"


def approval_problems(decision, review_hash):
    """Report each condition that prevents release approval."""
    errors = []
    if decision.get("approved") is not True:
        errors.append("approved must be true")
    if decision.get("reviewSha256") != review_hash:
        errors.append("reviewSha256 is missing or stale")
    evidence = decision.get("nativeEvidence")
    if not isinstance(evidence, str) or not evidence.strip():
        errors.append("nativeEvidence needs an evidence reference")
    pending = decision.get("pending")
    if not isinstance(pending, list):
        errors.append("pending must be a list")
    elif pending:
        errors.extend(f"pending: {item}" for item in pending)
    return errors


def _eligible_source(row, path):
    if path in row.get("notices", ()):
        return False
    if row["name"] == BUILD:
        return path == BUILTINS + "lecturer-builtin-manifest.json" or (
            path.startswith(BUILTINS + "runtimes/")
            and path.endswith(("/manifest.yaml", ".sh", ".html", ".js", ".css"))
        )
    return (
        row["name"] == EXPORTS
        and row.get("license") == "MIT"
        and path.startswith((RENDERER, BUILTINS))
        and not path.startswith(BUILTINS + "runtimes/")
        and path.endswith((".js", ".css", ".html", ".typ"))
    )


def with_project_sources(records, sources):
    """Attach explicit checkout paths. Only this in-memory view can have unpinned inputs."""
    rows = {r["name"]: r for r in records}
    if not isinstance(sources, dict) or set(sources) - {BUILD, EXPORTS}:
        raise ValueError("Invalid project source groups")
    claimed = set()
    for row in records:
        for path, sha in row["inputs"].items():
            if sha is None:
                raise ValueError(f"{path}: missing dependency fingerprint")
            claimed.add(path)
        claimed.update(row.get("notices", ()))
    for name, paths in sources.items():
        if name not in rows or not isinstance(paths, list):
            raise ValueError(f"Invalid project source group: {name}")
        for path in paths:
            if not isinstance(path, str) or path in claimed or not _eligible_source(rows[name], path):
                raise ValueError(f"{path}: conflicting or invalid project source classification")
            claimed.add(path)
    return [
        dict(row, inputs={**row["inputs"], **dict.fromkeys(sources.get(row["name"], ()))})
        for row in records
    ]


def is_project_source(row, path):
    return row["inputs"][path] is None and _eligible_source(row, path)


def _dependency_record(row):
    return dict(row, inputs={p: sha for p, sha in row["inputs"].items() if sha is not None})


def review_dependencies(observed, records, previous=()):
    """Return all discrepancies, including stale entries. Never rewrite a review."""
    errors = []
    covered = Counter()
    prior = {r["name"]: r for r in previous}
    for row in records:
        name = row["name"]
        scope = set(row["scope"])
        label = f"{name} ({', '.join(sorted(scope))})"
        if not scope or scope - PRODUCTS - OTHER or not row["inputs"]:
            errors.append(f"{label}: provide valid scope and exact inputs")
        if scope & PRODUCTS:
            for field in FIELDS:
                value = row.get(field)
                if (
                    not value
                    or not str(value).strip()
                    or str(value).strip().lower() in UNKNOWN
                ):
                    errors.append(f"{label}: supply reviewed {field}")
            if row.get("compatibility") != "compatible":
                errors.append(f"{label}: resolve grant compatibility")
            if not row.get("url", "").startswith("https://"):
                errors.append(f"{label}: provide HTTPS project URL")
        old = prior.get(name)
        if (
            old
            and row.get("evidence") == old.get("evidence")
            and _dependency_record(old) != _dependency_record(row)
        ):
            errors.append(f"{label}: update review evidence for changed use")
        for path, digest in row["inputs"].items():
            covered[path] += 1
            if path not in observed:
                errors.append(f"{label}: remove stale input {path}")
            elif observed[path] != digest and not is_project_source(row, path):
                errors.append(f"{label}: review changed bytes or linkage at {path}")
    for path in sorted(observed.keys() - covered.keys()):
        errors.append(
            f"{path}: list original code in licenses/project-sources.json "
            "or provide dependency review evidence in licenses/review.json"
        )
    for name, count in Counter(r["name"] for r in records).items():
        if count > 1:
            errors.append(f"{name}: disambiguate duplicate component identities")
    return errors
