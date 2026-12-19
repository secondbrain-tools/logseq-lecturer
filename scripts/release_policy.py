"""Pure checks for a coordinated stable release."""

import re


def planned_version(current, plan):
    releases = plan["releases"]
    if len(releases) != 1 or releases[0]["name"] != "logseq-plugin-lecturer":
        raise ValueError(
            "Expected a pending Lecturer changeset. Run npm run changeset."
        )
    release = releases[0]
    target = release["newVersion"]
    if release["oldVersion"] != current or not re.fullmatch(
        r"[0-9]+\.[0-9]+\.[0-9]+", target
    ):
        raise ValueError("Expected a stable version based on VERSION")
    if target == current or any(
        not item["summary"].strip() for item in plan["changesets"] if item["releases"]
    ):
        raise ValueError(
            "Supply a version bump and a description for each release change"
        )
    return target


def release_notes(version, tag, changelog):
    if tag != "v" + version:
        raise ValueError("Tag must match v" + version)
    sections = re.split(r"(?m)^## +", changelog)
    if len(sections) > 1:
        heading, _, notes = sections[1].partition("\n")
        if heading.strip() == version and notes.strip():
            return notes.strip() + "\n"
    raise ValueError("Expected release notes for " + version + " first in CHANGELOG.md")
