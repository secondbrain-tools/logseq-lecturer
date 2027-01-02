"""Publishing decisions shared by the picker, inspector and desktop opening."""

from copy import deepcopy
from app.authoring.projects import valid_key

MODES = {"copy": "Working copy", "local": "Local folder", "steps": "Prepared steps"}
KINDS = {"page": "Parent page", "group": "Lecture group", "lecture": "Lecture"}
SHARED = "shared"


def source_id(kind, key):
    return kind + ":" + key


def members(selection, source):
    """Expand one source at a time, before the native picker deduplicates."""
    key, kind = source["key"], source["kind"]
    graph, uid = key.split("/")
    if graph != selection.session.graph_uuid:
        raise ValueError("Switch to the source graph or reassign this source.")
    if kind == "page":
        title = None
        found = []
        for option in selection.options.values():
            path = dict(option.page_ancestry or ())
            if uid in path and "presentation" in option.outputs:
                title = path[uid]
                found.append(option.identity.key)
        if title is None:
            raise ValueError("Parent page missing or empty. Check the hierarchy.")
        return title, sorted(found, key=lambda k: selection.options[k].label.casefold())
    if kind == "group":
        return selection.option(key, group=True).label, selection.publications(group_keys=[key])
    return selection.option(key).label, [key]


def scopes(source, lecture):
    return [source + "@" + lecture, source, SHARED]


def resolve(workspace, source, lecture, key):
    for scope in scopes(source, lecture):
        assignment = workspace["assignments"].get(scope, {})
        if key in assignment:
            return workspace["projects"][assignment[key]]
    return None


def project_mode_problem(mode, pages):
    """A session starts without any files in Prepared steps mode."""
    actions = {page.get("action") for page in pages}
    if mode == "steps" and actions and "replace" not in actions:
        return "Add a Replace step to this Lecture or choose a working mode without steps."
    if mode != "steps" and actions - {None}:
        return "Choose Prepared steps for this Project."
    return ""


def requirements(pages):
    result = {}
    for lecture, rows in pages.items():
        for page in rows:
            if key := page.get("projectKey"):
                result.setdefault(key, {}).setdefault(lecture, []).append(page)
    return result


def assign(workspace, scope, key, project):
    if not valid_key(key) or project not in workspace["projects"]:
        raise ValueError("Choose a valid Project ID and project.")
    entries = workspace["assignments"].setdefault(scope, {})
    if any(other.lower() == key.lower() and key != other for other in entries):
        raise ValueError("This Project ID already exists with different capitalization.")
    entries[key] = project


def remove_source(workspace, sid):
    workspace["sources"].pop(sid)
    for scope in list(workspace["assignments"]):
        if scope == sid or scope.startswith(sid + "@"):
            del workspace["assignments"][scope]


def duplicate_plan(original, *, sources=True, projects=True, services=True, templates=True):
    result = deepcopy(original)
    if not sources:
        result["sources"].clear()
        result["assignments"] = {SHARED: result["assignments"].get(SHARED, {})}
    if not projects:
        result["assignments"].clear()
        result["projects"].clear()
    if not templates:
        result.pop("templates", None)
    for source in result["sources"].values():
        source.pop("output", None)
        source.pop("directory", None)
    for project in result["projects"].values():
        if not services:
            project.pop("services", None)
    return result


class ManageWorkspaces:
    """Compare revisions in the store even when both entry points edit a single source."""

    def __init__(self, store):
        self.store = store

    def add(self, root, registrations, request_name, *, sources=None):
        workspace = self.store.load_if_present(root)
        registered = next((wid for wid, path in registrations.items() if path == str(root)), None)
        if registered is not None and (workspace is None or workspace["id"] != registered):
            raise ValueError(
                "This registered folder has missing or changed Workspace settings. Check its location."
            )
        if workspace is not None:
            if sources:
                raise ValueError(
                    "This folder already has a Workspace. Choose a new folder or use Add source."
                )
            return workspace
        name = request_name()
        return self.store.create(root, name, sources=sources) if name else None

    def change(self, current, update):
        draft = deepcopy(current)
        update(draft)
        return self.store.save(draft)


def context_for(source, lecture, sources):
    choices = [sid for sid, ids in sources.items() if lecture in ids]
    if source in choices:
        return source
    if len(choices) > 1:
        raise ValueError("Choose the Lecture source in Publish before opening this Project.")
    return choices[0] if choices else SHARED
