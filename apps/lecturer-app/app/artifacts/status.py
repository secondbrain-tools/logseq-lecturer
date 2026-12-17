"""Display text for the recorded state of a Lecture's outputs (resolve-main-window-critique, task 7.1).

Pure: it maps target records of a generation manifest to words, for the Artifacts table and for
the rows of the Lecture list. It reads no files.
"""

TARGET_LABEL = {"presentation": "Slides", "document": "PDF"}
FRESHNESS = {"fresh": "up to date", "stale": "out of date", "not-generated": "not generated"}


def _parts(target_states, *, provenance=False):
    parts = []
    for target in sorted(target_states, key=lambda t: t != "presentation"):
        record = target_states[target]
        if record["status"] == "disabled":
            continue
        state = str(FRESHNESS.get(record["status"], record["status"]))
        if provenance and record.get("provenance") == "carried-forward":
            state += ", from an earlier run"
        parts.append((TARGET_LABEL.get(target, target), state))
    return parts


def status_text(entry) -> str:
    """"Slides and PDF up to date", or one part per output, e.g. "PDF out of date, from an earlier run"."""
    parts = _parts(entry.target_states, provenance=True)
    if len(parts) > 1 and len({state for _, state in parts}) == 1:
        return " and ".join(label for label, _ in parts) + " " + parts[0][1]
    return " · ".join(f"{label} {state}" for label, state in parts)


def row_state(target_states, problems: int = 0) -> str:
    """The short state of one Lecture list row: "up to date", "Slides up to date, PDF out of date"
    or "not generated", followed by the latest run's problem count, e.g. "up to date · 1 problem"."""
    parts = _parts(target_states or {})
    states = {state for _, state in parts}
    if not parts:
        text = "not generated"
    elif len(states) == 1:
        text = parts[0][1]
    else:
        text = ", ".join(f"{label} {state}" for label, state in parts)
    if problems:
        text += f" · {problems} problem{'' if problems == 1 else 's'}"
    return text
