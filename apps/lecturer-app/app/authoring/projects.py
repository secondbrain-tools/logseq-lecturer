"""Portable declarations. The graph cannot supply a path or a command."""

import re
from app.logseq.native import NativeDataError


def valid_key(value):
    return (
        isinstance(value, str)
        and bool(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", value))
        and not re.fullmatch("con|prn|aux|nul|com[0-9]|lpt[0-9]", value, re.I)
    )


def reference(settings, owner):
    if settings.get("browser.source") != "code-server" or settings.get("browser.projectSource") != "project":
        return {}
    key = settings.get("browser.projectKey")
    if not valid_key(key):
        raise NativeDataError("PROJECT_KEY_INVALID", owner, field="project_key")
    action = settings.get("browser.projectAction")
    if action not in (None, "replace", "add", "continue"):
        raise NativeDataError("PROJECT_ACTION_INVALID", owner, field="project_action")
    step = settings.get("browser.projectStep") if action in ("replace", "add") else None
    if action in ("replace", "add") and not valid_key(step):
        raise NativeDataError("PROJECT_KEY_INVALID", owner, field="project_step")
    return dict(projectKey=key, action=action, step=step)


def planned_pages(roots):
    from .browser_layout import browser_data

    names = {}

    def visit(node, slide=None):
        if node.source.kind == "slide":
            slide = node
        if node.source.kind == "browser-pane":
            page = browser_data(node)
            if "projectKey" in page:
                key = page["projectKey"]
                for scope, name, field in [("", key, "project_key"), (key, page["step"], "project_step")]:
                    if name and names.setdefault((scope, name.casefold()), name) != name:
                        raise NativeDataError("PROJECT_KEY_INVALID", page["sourceUuid"], field=field)
                page.update(
                    occurrence=node.occurrence.anchor,
                    slide=slide.occurrence.anchor if slide else "",
                    slideTitle=slide.source.title[:100] if slide else "",
                )
            yield page
        for child in node.children:
            yield from visit(child, slide)

    for root in roots:
        yield from visit(root)
