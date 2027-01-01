"""Desktop slide decisions. The caller owns the server, window and export worker."""


def preview_action(destination, *, window, matching=False, available=True):
    if destination == "browser":
        return "browser"
    if window == "absent":
        return "create" if available else "fallback"
    if window == "open":
        return "activate" if matching else "navigate"
    return "retry"


def presentation_actions(*, connected, presentation, selected, has_slides):
    """Return readiness for updating first and for showing an existing build."""
    eligible = connected and presentation and selected == 1
    return eligible, eligible and has_slides


def presentation_outcome(*, cancelled, diagnostics):
    if cancelled:
        return "cancelled"
    if any(d.severity == "error" for d in diagnostics):
        return "failed"
    return "present"
