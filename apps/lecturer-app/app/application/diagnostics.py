"""Readable problems, grouped as the desktop Problems list shows them."""


def problem_groups(diagnostics):
    """Group diagnostics by the publication title captured in their locations."""
    groups = {}
    for diagnostic in diagnostics:
        location = diagnostic.location
        label = (location.publication_title if location and location.publication_title else "Lecture")
        groups.setdefault(label, []).append(diagnostic)
    return groups


def readable_problems(report):
    """Summary, location, explanation, action and technical details of each problem in ``report``."""
    from app.authoring.diagnostic_text import describe, view_data
    if report is None:
        return []
    return [view_data(describe(d, include_publication=True)) for d in report.diagnostics
            if d.severity in ('error', 'warning') or d.code == 'DIAGNOSTICS_TRUNCATED']
