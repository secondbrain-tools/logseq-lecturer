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


def is_project_source(row, path):
    """Only listed first-party source may vary independently of the review."""
    return (
        row["name"] == "Logseq Lecturer template and export resources"
        and row.get("license") == "MIT"
        and path in row["inputs"]
        and path not in row.get("notices", ())
        and path.startswith(
            (
                "apps/lecturer-app/app/renderer/resources/",
                "apps/lecturer-app/app/builtin_artifacts/",
            )
        )
        and path.endswith((".js", ".css", ".html", ".typ"))
    )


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
        if old and old != row and row.get("evidence") == old.get("evidence"):
            errors.append(f"{label}: update review evidence for changed use")
        for path, digest in row["inputs"].items():
            covered[path] += 1
            if path not in observed:
                errors.append(f"{label}: remove stale input {path}")
            elif observed[path] != digest and not is_project_source(row, path):
                errors.append(f"{label}: review changed bytes or linkage at {path}")
    for path in sorted(observed.keys() - covered.keys()):
        errors.append(f"{path}: classify new dependency and provide review evidence")
    for name, count in Counter(r["name"] for r in records).items():
        if count > 1:
            errors.append(f"{name}: disambiguate duplicate component identities")
    return errors
