"""Forms for Project assignments and a reviewed, independent Workspace copy."""

from copy import deepcopy
from pathlib import Path
from threading import Event
import tkinter as tk
from tkinter import ttk, filedialog, simpledialog, messagebox
from uuid import uuid4

from app.application import workspaces as model
from app.authoring.projects import valid_key
from app.presentation import service_catalog as services
from app.presentation.project_files import copy_project, directory, identity
from app.workspace_store import folder, nested, check_overlap


class DuplicateOptions(simpledialog.Dialog):
    def __init__(self, page, ws):
        self.ws = ws
        super().__init__(page.app, "Duplicate " + ws["name"])

    def body(self, parent):
        self.name = ttk.Entry(parent, width=44)
        self.name.insert(0, self.ws["name"] + " copy")
        self.name.pack(fill="x")
        self.flags = {}
        for key, text in [
            ("sources", "Lecture sources"),
            ("projects", "Projects and assignments"),
            ("copy", "Copy prepared and working files"),
            ("templates", "Template preferences"),
            ("services", "Project service preferences"),
            ("reuse", "Review links to shared originals"),
        ]:
            flag = self.flags[key] = tk.BooleanVar(parent, key != "reuse")
            ttk.Checkbutton(parent, text=text, variable=flag).pack(anchor="w")
        items = tk.Listbox(parent, height=7)
        items.pack(fill="x")
        for s in self.ws["sources"].values():
            items.insert("end", model.KINDS[s["kind"]] + " · " + s["label"])
        for p in self.ws["projects"].values():
            items.insert("end", p["name"] + " · " + model.MODES[p["mode"]])
        ttk.Label(parent, text="New output, no live edits or approvals. Choose a new folder next.").pack()
        return self.name

    def validate(self):
        if not self.name.get().strip():
            return False
        parent = filedialog.askdirectory(parent=self, title="Choose the parent of the new Workspace")
        if not parent:
            return False
        leaf = simpledialog.askstring(
            "Duplicate", "New folder name", initialvalue=self.name.get().strip(), parent=self
        )
        if not leaf:
            return False
        root = Path(parent) / leaf
        if leaf in (".", "..") or Path(leaf).name != leaf or root.exists():
            messagebox.showerror("Duplicate", "Choose a new folder name.", parent=self)
            return False
        flags = {k: v.get() for k, v in self.flags.items()}
        reuse = flags.pop("reuse")
        self.result = (self.name.get().strip(), root, flags, reuse)
        return True


def step_names(path):
    if path and (path / "steps").is_dir():
        return sorted(
            p.name
            for p in directory(path / "steps").iterdir()
            if valid_key(p.name) and not p.is_symlink() and p.is_dir()
        )
    return []


class ProjectInspector:
    def __init__(self, page, ws, sid, key, lecture=""):
        self.page, self.ws, self.sid, self.key = page, ws, sid, key
        self.scope = sid + "@" + lecture if lecture else sid
        users = page.needs(ws, sid).get(key, {})
        source = "Shared projects" if sid == model.SHARED else page.label(ws, sid)
        page.line(source + " / " + key, True)
        page.line("Used by " + (", ".join(page.lecture(k) for k in users) or "no known Lectures"))
        if sid != model.SHARED:
            choices = ["", *page.members(ws, sid)]
            box = ttk.Combobox(
                page.panel,
                state="readonly",
                values=["Source default", *("Override · " + page.lecture(k) for k in choices[1:])],
            )
            box.pack(fill="x")
            box.current(choices.index(lecture))

            def change(_):
                selected = choices[box.current()]
                for widget in page.panel.winfo_children():
                    widget.destroy()
                ProjectInspector(page, ws, sid, key, selected)

            box.bind("<<ComboboxSelected>>", change)
        p = model.resolve(ws, sid, lecture, key)
        self.direct = ws["assignments"].get(self.scope, {}).get(key)
        self.name = page.entry("Display name", p["name"] if p else key)
        self.mode = ttk.Combobox(page.panel, state="readonly", values=list(model.MODES.values()))
        self.mode.set(model.MODES[p["mode"] if p else "copy"])
        self.mode.pack(fill="x", pady=2)
        self.vite = tk.BooleanVar(page, p is not None and "vite" in p.get("services", []))
        ttk.Checkbutton(page.panel, text="Request Vite alongside Code Server", variable=self.vite).pack(
            anchor="w"
        )
        path = None
        try:
            if p:
                path = folder(ws, p, page.state.workspace_links)
            steps = step_names(path)
        except (ValueError, OSError) as exc:
            page.line(str(exc))
            steps = []
        self.path = path
        page.line(page.readiness(ws, sid, key, lecture) + (" · inherited" if p and not self.direct else ""))
        page.line(str(path or "No folder") + ("  ·  Steps: " + ", ".join(steps) if steps else ""))
        page.actions(
            ("Link folder…", lambda: self.configure("link")),
            ("Copy folder…", lambda: self.configure("copy")),
            ("Empty folder…", lambda: self.configure("empty")),
        )
        page.actions(("Assign existing…", self.existing), ("Defer", page.inspect))
        if self.direct:
            page.actions(("Save", lambda: self.configure("save")), ("Remove assignment…", self.remove))
        if path:
            page.actions(
                ("Open folder", lambda: page.app.open_export_dir(str(directory(path)))),
                ("Test project…", lambda: self.test(p)),
            )

    def configure(self, action):
        page, ws = self.page, self.ws
        pid = self.direct if action == "save" else str(uuid4())
        p = deepcopy(ws["projects"][pid]) if action == "save" else dict(id=pid)
        p.update(
            name=self.name.get().strip(),
            mode=list(model.MODES)[self.mode.current()],
            services=["code-server", "vite"] if self.vite.get() else ["code-server"],
        )
        if not p["name"]:
            raise ValueError("Enter a display name.")

        def update(w):
            w["projects"][pid] = p
            model.assign(w, self.scope, self.key, pid)

        def commit(_=None):
            page.save(ws, update, (ws["id"], self.sid, self.key))

        original = None
        if action in ("copy", "link"):
            chosen = filedialog.askdirectory(parent=page.app, title="Choose trusted Project files")
            if not chosen:
                return
            original = directory(chosen)
            check_overlap(ws, original)
        if action in ("empty", "copy"):
            base = ws["sources"].get(self.sid, {}).get("directory") or "projects"
            relative = page.prompt("New folder in " + ws["name"], "Relative folder", base + "/" + self.key)
            if not relative:
                return
            path = nested(ws["root"], relative)
            check_overlap(ws, path)
            if not page.confirm(f"Create {path}" + (f" from {original}" if original else "") + "?"):
                return
            p["directory"] = relative
            if original:
                marker = identity(original)

                def copy():
                    if marker != identity(original):
                        raise ValueError("The selected source changed. Review it again.")
                    return copy_project(original, path)

                page.background("Copying " + p["name"] + "…", copy, commit)
                return
            path.mkdir(parents=True, exist_ok=False)
            if p["mode"] == "steps":
                (path / "steps").mkdir()
        elif action == "link":
            if not page.confirm(f"Link {original} to {self.key} in {ws['name']} on this computer?"):
                return
            links = deepcopy(page.state.workspace_links)
            links.setdefault(ws["id"], {})[pid] = dict(path=str(original), identity=identity(original))
            page.persist(workspace_links=links)
        elif not page.confirm(f"Update {p['name']} for every assignment using this Project?"):
            return
        commit()

    def existing(self):
        from app.ui.workspaces import choose

        ids = list(self.ws["projects"])
        idx = choose(
            self.page.app,
            "Assign to " + self.key,
            [self.ws["projects"][i]["name"] + " · " + i[:8] for i in ids],
        )
        if idx is not None:
            self.page.save(
                self.ws,
                lambda w: model.assign(w, self.scope, self.key, ids[idx]),
                (self.ws["id"], self.sid, self.key),
            )

    def remove(self):
        if self.page.confirm("Remove this assignment? The Project and its files will remain."):
            self.page.save(
                self.ws, lambda w: w["assignments"][self.scope].pop(self.key), (self.ws["id"], self.sid, "")
            )

    def test(self, p):
        from app.ui.workspaces import choose

        page = self.page
        source = directory(self.path)
        check_overlap(self.ws, source)
        if p["mode"] == "steps":
            names = step_names(source)
            idx = choose(page.app, "Choose one step to test", names)
            if idx is None:
                return
            source = directory(source / "steps" / names[idx])
        wanted = p.get("services") or ["code-server"]
        if not page.confirm(
            f"Start {', '.join(wanted)} on a disposable copy of {source}? Only test trusted code."
        ):
            return
        config = deepcopy(page.app.yaml_config.config)
        frontend = config.get("presentation-frontend", {})
        permission = page.app.yaml_config.get_artifact_enabled_runtimes()
        marker = identity(source)

        def work():
            if identity(source) != marker:
                raise ValueError("Review the changed test folder again.")
            key = "vite" if "vite" in wanted else "code-server"
            return services.trial(
                list(services.catalog(config).values()),
                key,
                frontend.get("service-profiles", {}),
                Event(),
                permission=permission,
                selection=wanted,
                project_source=source,
            )

        page.background(
            "Testing " + p["name"] + "…",
            work,
            lambda status: page.status.configure(text=p["name"] + " · " + status),
        )
