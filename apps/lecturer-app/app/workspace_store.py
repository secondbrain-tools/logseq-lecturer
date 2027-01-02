"""Workspace descriptors. No executable settings or grants are imported from disk."""

import json
import os
from pathlib import Path
import tempfile
from uuid import uuid4, UUID

from app.application.workspaces import MODES, KINDS, SHARED, source_id, duplicate_plan
from app.authoring.projects import valid_key
from app.logseq.native import PublicationIdentity
from app.presentation.project_files import directory, separate, copy_project, identity


def nested(root, relative):
    root = directory(root)
    if (
        not isinstance(relative, str)
        or not relative
        or Path(relative).is_absolute()
        or ".." in Path(relative).parts
    ):
        raise ValueError("Use a folder relative to the Workspace.")
    value = root / relative
    if value.resolve() != value or value == root or value.is_relative_to(root / ".lecturer"):
        raise ValueError("Choose a separate folder without links.")
    return value


def folder(ws, project, links):
    path = project.get("directory")
    if path:
        return directory(nested(ws["root"], path))
    local = links.get(ws["id"], {}).get(project["id"])
    if not local:
        raise ValueError("Choose a local folder for this Project.")
    target = directory(local["path"])
    if identity(target) != local["identity"]:
        raise ValueError("The linked folder changed. Review it again.")
    return target


def output(ws, sid=None):
    return nested(ws["root"], ws["sources"].get(sid, {}).get("output") or ws["output"])


def validate_output_folder(path):
    existing = path
    while not existing.exists():
        existing = existing.parent
    if not existing.is_dir() or not os.access(existing, os.W_OK | os.X_OK):
        raise ValueError(f"Choose a writable output directory. Check {existing}.")


def check_overlap(ws, path):
    for sid in (None, *ws["sources"]):
        separate(path, output(ws, sid))


def validate(ws):
    if type(ws.get("version")) is not int or ws["version"] != 1:
        raise ValueError("Unsupported Workspace version.")
    if ws.keys() - {
        "version",
        "id",
        "root",
        "name",
        "revision",
        "description",
        "output",
        "sources",
        "projects",
        "assignments",
        "templates",
    }:
        raise ValueError("Unsupported Workspace settings. Review the descriptor before importing.")
    if str(UUID(ws["id"])) != ws["id"]:
        raise ValueError("Invalid Workspace identity.")
    if not isinstance(ws.get("description", ""), str):
        raise ValueError("Expected a description.")
    templates = ws.get("templates", {})
    for k, v in templates.items():
        if k in (
            "selected_document_template",
            "selected_presentation_template",
            "selected_preset",
        ):
            if v is not None and not isinstance(v, str):
                raise ValueError("Invalid template name.")
        elif k in (
            "change_document_template",
            "change_presentation_template",
            "change_typst_template",
        ):
            if type(v) is not bool:
                raise ValueError("Invalid template switch.")
        elif k == "selected_themes":
            if not isinstance(v, dict) or not all(isinstance(t, str) for t in v.values()):
                raise ValueError("Invalid theme.")
        else:
            raise ValueError("Unsupported template setting.")
    if not ws["name"].strip() or type(ws["revision"]) is not int:
        raise ValueError("A Workspace needs a name and a revision.")
    output(ws)
    for sid, source in ws["sources"].items():
        if source.keys() - {"kind", "key", "label", "directory", "output"}:
            raise ValueError("Unsupported Lecture source setting.")
        kind, key = source["kind"], source["key"]
        PublicationIdentity(*key.split("/"))
        if kind not in KINDS or sid != source_id(kind, key) or not isinstance(source["label"], str):
            raise ValueError("Invalid Lecture source.")
        output(ws, sid)
        if source.get("directory"):
            check_overlap(ws, nested(ws["root"], source["directory"]))
    for pid, project in ws["projects"].items():
        UUID(pid)
        if project.keys() - {"id", "name", "mode", "directory", "services"}:
            raise ValueError("Unsupported Project setting.")
        if pid != project["id"] or project["mode"] not in MODES or not isinstance(project["name"], str):
            raise ValueError("Invalid Project.")
        if project.get("directory"):
            check_overlap(ws, nested(ws["root"], project["directory"]))
        if project.get("services", ["code-server"]) not in (
            ["code-server"],
            ["code-server", "vite"],
        ):
            raise ValueError("Invalid Project services.")
    for scope, rows in ws["assignments"].items():
        if scope != SHARED and scope.partition("@")[0] not in ws["sources"]:
            raise ValueError("Unknown Lecture source.")
        if "@" in scope:
            source, lecture = scope.split("@")
            if (
                source == SHARED
                or PublicationIdentity(*lecture.split("/")).graph_uuid
                != ws["sources"][source]["key"].split("/")[0]
            ):
                raise ValueError("Invalid Lecture override.")
        if len({k.lower() for k in rows}) != len(rows) or any(
            not valid_key(k) or v not in ws["projects"] for k, v in rows.items()
        ):
            raise ValueError("Invalid Project assignment.")
    return ws


class WorkspaceStore:
    def load_if_present(self, root):
        """Only absent metadata is a candidate for initialization."""
        root = Path(root).expanduser().absolute()
        if root.resolve() != root or root.parent == root or root.name == ".lecturer":
            raise ValueError("Choose the Workspace folder itself, without links or parent traversal.")
        try:
            (root / ".lecturer").lstat()
        except FileNotFoundError:
            return None
        return self.load(root)

    def load(self, root):
        root = directory(root)
        file = directory(root / ".lecturer") / "workspace.json"
        if file.is_symlink() or not file.is_file():
            raise ValueError("Choose a Workspace containing .lecturer/workspace.json.")
        try:
            data = json.loads(file.read_text("utf8"))
            if not isinstance(data, dict):
                raise ValueError("Expected a Workspace object in .lecturer/workspace.json.")
            return validate(dict(data, root=str(root)))
        except (KeyError, AttributeError, TypeError, json.JSONDecodeError, UnicodeDecodeError) as exc:
            raise ValueError("Invalid Workspace settings. Check .lecturer/workspace.json.") from exc

    def create(self, root, name, *, sources=None):
        root = Path(root).expanduser().absolute()
        root.mkdir(parents=True, exist_ok=True)
        return self.save(
            dict(
                root=str(directory(root)),
                version=1,
                id=str(uuid4()),
                revision=0,
                name=name,
                description="",
                output="output",
                sources=sources or {},
                projects={},
                assignments={},
            )
        )

    def save(self, data):
        data = validate(data)
        for sid in (None, *data["sources"]):
            validate_output_folder(output(data, sid))
        meta = Path(data["root"]) / ".lecturer"
        if not data["revision"]:
            try:
                meta.mkdir(mode=0o700)
            except FileExistsError as exc:
                raise ValueError("Workspace metadata already exists. Use Add workspace… to open it.") from exc
        file = directory(meta) / "workspace.json"
        lock = meta / "writing"
        try:
            lock.mkdir()
        except FileExistsError as exc:
            raise ValueError("Workspace busy. If a save was interrupted, inspect .lecturer/writing.") from exc
        try:
            if data["revision"]:
                previous = self.load(data["root"])
                if previous["id"] != data["id"] or previous["revision"] != data["revision"]:
                    raise ValueError("Workspace changed. Refresh and retry.")
            elif file.exists() or file.is_symlink():
                raise ValueError("Workspace already exists. Use Add workspace… to open it.")
            value = dict(data, revision=data["revision"] + 1)
            root = value.pop("root")
            with tempfile.NamedTemporaryFile("w", dir=meta, encoding="utf8", delete=False) as tmp:
                json.dump(value, tmp, indent=2, ensure_ascii=False)
                tmp.flush()
                os.fsync(tmp.fileno())
            os.replace(tmp.name, file)
            return dict(value, root=root)
        finally:
            lock.rmdir()

    def duplicate(self, original, destination, name, links, *, copy=True, **options):
        dest = Path(destination).expanduser().absolute()
        separate(original["root"], dest)
        result = duplicate_plan(original, **options)
        result.update(id=str(uuid4()), name=name, root=str(dest), revision=0, output="output")
        for project in original["projects"].values():
            try:
                location = folder(original, project, links)
            except (OSError, ValueError):
                continue
            separate(location, dest)
        dest.mkdir(mode=0o700, exist_ok=False)
        directory(dest)
        try:
            for project in result["projects"].values():
                project.pop("directory", None)
                if copy and project["mode"] != "local":
                    relative = "projects/" + project["id"]
                    copy_project(
                        folder(original, original["projects"][project["id"]], links),
                        dest / relative,
                    )
                    project["directory"] = relative
            return self.save(result)
        except Exception as exc:
            raise ValueError(f"Copy incomplete. Inspect {dest} before retrying. {exc}") from exc
