"""Readiness and reasons for the desktop actions and both Present choices.

A pure function of the window's state, so it is tested without a display
(suite-distribution, "Show why an action is unavailable").
"""

from dataclasses import dataclass

from app.application.desktop_slides import presentation_actions

ACTIONS = ("generate", "preview", "present", "present_existing", "open_pdf")
NOUNS = {"presentation": "Presentation", "document": "Document", "group": "Lecture group"}

NOT_CONNECTED = "Logseq is not connected."
SLIDES_NEED_ONE = "Preview and Present need exactly one Presentation."
SLIDES_NEED_PRESENTATION = "Preview and Present need a Presentation."
NO_SLIDES = "No slides yet. Use Present."
PDF_NEEDS_ONE = "Open PDF needs exactly one {noun}."
PDF_MISSING = "No PDF yet. Generate one first."
GROUP_NEEDS_ONE = "Preview, Present and Open PDF need one Presentation or Document."


@dataclass(frozen=True)
class Action:
    enabled: bool
    reason: str = ""


@dataclass(frozen=True)
class Readiness:
    actions: dict
    summary: str


def _plural(count, noun):
    return f"{count} {noun}{'' if count == 1 else 's'}"


def readiness(connected, publish_type, selected, has_slides, has_pdf):
    """``selected`` counts the checked rows of the active list; ``has_slides`` and ``has_pdf`` say whether
    the one selected Lecture has generated slides or a PDF in the output folder. The Outputs choice
    does not affect Present (suite-distribution, "Explain why a desktop action is unavailable")."""
    noun = NOUNS[publish_type]
    if not connected:
        blocked = Action(False, NOT_CONNECTED)
        return Readiness(dict.fromkeys(ACTIONS, blocked), NOT_CONNECTED)
    if selected == 0:
        reason = f"Select at least one {noun}."
        return Readiness(dict.fromkeys(ACTIONS, Action(False, reason)), reason)

    actions = {"generate": Action(True)}
    if publish_type == "group":
        actions.update(dict.fromkeys(("preview", "present", "present_existing", "open_pdf"),
                                     Action(False, GROUP_NEEDS_ONE)))
    else:
        if publish_type != "presentation":
            slides = Action(False, SLIDES_NEED_PRESENTATION)
        elif selected != 1:
            slides = Action(False, SLIDES_NEED_ONE)
        else:
            slides = Action(True)
        actions["preview"] = slides
        update, existing = presentation_actions(connected=connected, presentation=publish_type == "presentation",
                                                selected=selected, has_slides=has_slides)
        actions["present"] = Action(update, slides.reason)
        actions["present_existing"] = Action(existing, "" if existing else slides.reason or NO_SLIDES)
        if selected != 1:
            actions["open_pdf"] = Action(False, PDF_NEEDS_ONE.format(noun=noun))
        else:
            actions["open_pdf"] = Action(True) if has_pdf else Action(False, PDF_MISSING)

    if publish_type == "presentation" and selected != 1:
        return Readiness(actions, f"{_plural(selected, noun)} selected. {SLIDES_NEED_ONE}")
    notes = [f"Ready: {_plural(selected, noun)} selected."]
    if publish_type == "presentation" and not actions["present_existing"].enabled:
        notes.append(actions["present_existing"].reason)
    if publish_type != "group" and selected == 1 and not actions["open_pdf"].enabled:
        notes.append(actions["open_pdf"].reason)
    return Readiness(actions, " ".join(notes))
