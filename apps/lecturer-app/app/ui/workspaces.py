"""Desktop registration, source selection and inspection of local teaching materials."""

from copy import deepcopy
from functools import partial
from pathlib import Path
from queue import SimpleQueue
from threading import Event
import tkinter as tk
from tkinter import ttk, messagebox, filedialog, simpledialog
from concurrent.futures import ThreadPoolExecutor

from app.application import workspaces as model
from app.authoring.projects import valid_key
from app.presentation import service_catalog as services
from app.presentation.project_files import directory, identity, separate
from app.state import AppState
from app.ui.background_loader import BackgroundLoader
from app.workspace_store import (
    WorkspaceStore,
    folder,
    nested,
    output,
    check_overlap,
    validate_output_folder,
)

LOOK = (
    "selected_preset",
    "selected_themes",
    "change_presentation_template",
    "change_typst_template",
    "selected_presentation_template",
    "selected_document_template",
)
VIEW = (
    *LOOK,
    "workspace_source",
    "selected_type",
    "selected_groups",
    "selected_presentations",
    "group_by_parent_page",
    "expanded_groups",
    "export_directory",
    "presentation_only",
    "document_only",
    "auto_generate",
    "preview_destination",
)


def view(state):
    return {name: deepcopy(getattr(state, name)) for name in VIEW}


def choose(parent, title, labels):
    if not labels:
        raise ValueError("No matching items. Connect to Logseq or refresh first.")

    class Picker(simpledialog.Dialog):
        def body(self, master):
            self.box = tk.Listbox(master, width=55, height=min(14, len(labels)), exportselection=False)
            self.box.insert("end", *labels)
            self.box.selection_set(0)
            self.box.pack(fill="both", expand=True)
            self.box.bind("<Double-1>", self.ok)
            return self.box

        def apply(self):
            if self.box.curselection():
                self.result = self.box.curselection()[0]

    return Picker(parent, title).result


class WorkspacesPage(ttk.Frame):
    def __init__(self, parent, app):
        super().__init__(parent, padding=10)
        self.app, self.state = app, app.app_state
        self.store = WorkspaceStore()
        self.manager = model.ManageWorkspaces(self.store)
        self.epoch = 0
        self.operations = ThreadPoolExecutor(max_workers=1, thread_name_prefix="workspace-files")
        self.data, self.failures, self.pages, self.errors, self.labels = (
            {},
            {},
            {},
            {},
            {},
        )
        self.current = (self.state.active_workspace, "", "")
        self.loader = BackgroundLoader(self.after, lambda: app._view_selection)
        self.artifact_choice = None
        self.switcher = ttk.Menubutton(
            app.graph_label.master, style="Status.TMenubutton", takefocus=True, width=17
        )
        self.switcher.pack(anchor="w")
        self.menu = tk.Menu(self.switcher, tearoff=False)
        self.switcher.configure(menu=self.menu)
        row = app.publish_page.heading_frame
        self.sources = ttk.Combobox(row, width=21, state="readonly")
        self.sources.bind("<<ComboboxSelected>>", lambda _: self.call(self.select_source))
        self.details = tk.BooleanVar(self)
        self.toggle = ttk.Checkbutton(
            row,
            text="Show projects",
            variable=self.details,
            command=app.update_presentation_listbox,
        )
        for widget in (app.publication_list, app.group_list):
            for event in ("<Button-3>", "<Shift-F10>", "<Menu>"):
                widget.bind(event, self.context, add="+")
        self.filters = ttk.Combobox(app.artifacts_tab, state="readonly")
        self.filters.bind("<<ComboboxSelected>>", lambda _: self.call(self.choose_filter))
        bar = ttk.Frame(self)
        bar.pack(fill="x", pady=(0, 10))
        for title, fn in [
            ("Add workspace…", self.add_workspace),
            ("From selection…", self.from_selection),
            ("Duplicate…", self.duplicate),
            ("Refresh", self.refresh),
        ]:
            self.button(bar, title, fn)
        panes = ttk.Panedwindow(self, orient="horizontal")
        panes.pack(fill="both", expand=True)
        left = ttk.Frame(panes)
        panes.add(left, weight=2)
        self.tree = ttk.Treeview(left, show="tree", selectmode="browse")
        scroll = ttk.Scrollbar(left, command=self.tree.yview)
        scroll.pack(side="right", fill="y")
        self.tree.configure(yscrollcommand=scroll.set)
        self.tree.pack(fill="both", expand=True)
        self.tree.bind("<<TreeviewSelect>>", self.inspect)
        self.tree.bind("<Return>", lambda _: self.inspect())
        self.panel = ttk.Frame(panes, padding=(16, 2))
        panes.add(self.panel, weight=3)
        self.status = ttk.Label(self, wraplength=720)
        self.status.pack(fill="x", pady=(6, 0))
        self.refresh()

    def call(self, fn, *args):
        try:
            return fn(*args)
        except Exception as exc:
            self.status.configure(text=str(exc))
            messagebox.showerror("Workspaces", str(exc), parent=self.app)

    def background(self, title, operation, done):
        self.status.configure(text=title)
        job = self.operations.submit(operation)

        def finish():
            if not job.done():
                self.after(80, finish)
                return
            self.status.configure(text="")
            self.call(lambda: done(job.result()))

        self.after(80, finish)

    def validate_output(self, path):
        if not self.state.active_workspace:
            return
        ws = self.read(self.state.active_workspace)
        separate(path, Path(ws["root"]) / ".lecturer")
        for p in ws["projects"].values():
            if p.get("directory"):
                separate(path, nested(ws["root"], p["directory"]))
            else:
                local = self.state.workspace_links.get(ws["id"], {}).get(p["id"])
                if local:
                    separate(path, local["path"])

    def button(self, row, title, command):
        ttk.Button(row, text=title, command=partial(self.call, command)).pack(side="left", padx=(0, 5))

    def confirm(self, text):
        return messagebox.askyesno("Workspaces", text, parent=self.app)

    def prompt(self, title, text, value=""):
        result = simpledialog.askstring(title, text, initialvalue=value, parent=self.app)
        return result.strip() if result is not None else None

    def persist(self, **changes):
        previous = {k: getattr(self.state, k) for k in changes}
        vars(self.state).update(changes)
        try:
            if self.app.uiCalls.save_state() is False:
                raise ValueError(
                    "Could not save local settings. Use Add workspace… to reopen a completed Workspace."
                )
        except Exception:
            vars(self.state).update(previous)
            raise

    def read(self, wid):
        data = self.store.load(self.state.workspaces[wid])
        if data["id"] != wid:
            raise ValueError(
                "Workspace identity changed. Review the folder and locate the original Workspace."
            )
        return data

    def refresh(self):
        self.data.clear()
        self.failures.clear()
        for wid in self.state.workspaces:
            try:
                self.data[wid] = self.read(wid)
            except (OSError, ValueError) as exc:
                self.failures[wid] = str(exc)
        if self.state.active_workspace and self.state.active_workspace not in self.data:
            self.app._resume_auto_generate = False
            self.status.configure(
                text="Active Workspace unavailable. Locate its folder or select No workspace."
            )
        self.redraw()
        self.scan()

    def scan(self):
        self.loader.invalidate()
        selection = self.app._view_selection
        sources = {s: v for ws in self.data.values() for s, v in ws["sources"].items()}
        if not selection or not sources:
            self.status.configure(
                text="" if not self.failures else "Check the unavailable Workspace folders."
            )
            return
        self.status.configure(text="Checking Lecture sources and Project references…")

        def load():
            groups, pages, errors, labels = {}, {}, {}, {}
            for sid, source in sources.items():
                try:
                    labels[sid], groups[sid] = model.members(selection, source)
                except Exception as error:
                    errors[sid] = str(error)
                    groups[sid] = []
            for key in dict.fromkeys(k for ids in groups.values() for k in ids):
                try:
                    pages[key] = self.app.uiCalls.workspace_pages(selection.options[key].identity)
                except Exception as error:
                    errors[key] = str(error)
            return groups, pages, errors, labels

        def accept(result):
            groups, self.pages, self.errors, self.labels = result
            self.state.workspace_outputs.update(groups)
            ws = self.data.get(self.state.active_workspace)
            if ws and self.state.workspace_source and self.app.publish_type.get() != "group":
                sid = self.state.workspace_source
                eligible = set(self.members(ws, model.SHARED if sid == "*" else sid))
                selected = [k for k in self.state.selected_presentations if k in eligible]
                if selected != self.state.selected_presentations:
                    self.state.update_selected_presentations(selected)
                    self.app.on_selection_changed(sync_state=False, source="restore")
            self.status.configure(text="Check the marked sources and Lectures." if self.errors else "")
            focused = self.focus_get()
            if not focused or not str(focused).startswith(str(self.panel)):
                self.redraw()
            self.app.update_presentation_listbox()

        self.loader.submit(selection, load, accept, lambda e: self.status.configure(text=str(e)))

    def name(self, wid):
        return (
            self.data[wid]["name"]
            if wid in self.data
            else Path(self.state.workspaces[wid]).name + " · unavailable"
        )

    def label(self, ws, sid):
        return self.labels.get(sid, ws["sources"][sid]["label"])

    def members(self, ws, sid):
        if sid == model.SHARED:
            return list(dict.fromkeys(k for s in ws["sources"] for k in self.members(ws, s)))
        return self.state.workspace_outputs.get(sid, [])

    def needs(self, ws, sid):
        return model.requirements({k: self.pages.get(k, []) for k in self.members(ws, sid)})

    def readiness(self, ws, sid, key, lecture=""):
        users = self.needs(ws, sid).get(key, {})
        for member in [lecture] if lecture else users or [""]:
            project = model.resolve(ws, sid, member, key)
            if not project:
                return "Unconfigured"
            pages = users.get(member, [])
            problem = model.project_mode_problem(project["mode"], pages)
            if problem:
                return problem
            try:
                path = folder(ws, project, self.state.workspace_links)
                check_overlap(ws, path)
                for page in pages:
                    if page.get("step"):
                        directory(path / "steps" / page["step"])
            except (ValueError, OSError):
                return "Check folder"
        return "Ready"

    def redraw(self):
        active = self.state.active_workspace
        self.switcher.configure(
            text=(self.name(active) if active in self.state.workspaces else "No workspace")
        )
        self.menu.delete(0, "end")
        for wid in ("", *self.state.workspaces):
            self.menu.add_command(
                label=self.name(wid) if wid else "No workspace",
                command=partial(self.call, self.activate, wid),
            )
        self.menu.add_separator()
        for title, fn in [
            ("Add workspace…", self.add_workspace),
            ("Duplicate…", partial(self.duplicate, active)),
            ("Manage workspaces", lambda: self.show(active)),
        ]:
            self.menu.add_command(label=title, command=partial(self.call, fn))
        self.tree.delete(*self.tree.get_children())
        self.rows = {}

        def add(parent, text, row):
            item = self.tree.insert(parent, "end", text=text, open=True)
            self.rows[item] = row
            return item

        for wid in self.state.workspaces:
            root = add(
                "",
                self.name(wid) + (" (active)" if wid == active else ""),
                (wid, "", ""),
            )
            if wid not in self.data:
                continue
            ws = self.data[wid]
            for sid in (*ws["sources"], model.SHARED):
                title = "Shared projects" if sid == model.SHARED else self.label(ws, sid)
                group = add(
                    root,
                    title + (" · check source" if sid in self.errors else ""),
                    (wid, sid, ""),
                )
                keys = set(ws["assignments"].get(sid, {}))
                if sid != model.SHARED:
                    keys.update(self.needs(ws, sid))
                    for scope, entries in ws["assignments"].items():
                        if scope.startswith(sid + "@"):
                            keys.update(entries)
                for key in sorted(keys):
                    add(
                        group,
                        key + " · " + self.readiness(ws, sid, key),
                        (wid, sid, key),
                    )
        self.select(self.current)
        self.sources.pack_forget()
        self.toggle.pack_forget()
        if active in self.data:
            ws = self.data[active]
            self.source_ids = ["", "*", *ws["sources"]]
            self.sources.configure(
                values=[
                    "All Lectures",
                    "Workspace",
                    *(self.label(ws, s) for s in ws["sources"]),
                ]
            )
            sid = self.state.workspace_source
            self.sources.current(self.source_ids.index(sid) if sid in self.source_ids else 0)
            self.sources.pack(side="left", padx=8)
            self.toggle.pack(side="left")
        self.filter_options = [None]
        labels = ["Current output"]
        for wid, ws in self.data.items():
            self.filter_options.append((wid, ""))
            labels.append(ws["name"] + " · all outputs")
            for sid in ws["sources"]:
                self.filter_options.append((wid, sid))
                labels.append(ws["name"] + " / " + self.label(ws, sid))
        if self.artifact_choice:
            if self.artifact_choice not in self.filter_options:
                self.artifact_choice = None
            self.filter_artifacts()
        if self.data:
            self.filters.configure(values=labels)
            self.filters.current(
                self.filter_options.index(self.artifact_choice)
                if self.artifact_choice in self.filter_options
                else 0
            )
            self.filters.pack(before=self.app.artifacts_page, fill="x", padx=8, pady=4)
        else:
            self.filters.pack_forget()

    def select(self, row):
        if not self.rows:
            self.current = ("", "", "")
            self.inspect()
            return
        item = next((k for k, r in self.rows.items() if r == row), next(iter(self.rows)))
        self.tree.selection_set(item)
        self.tree.focus(item)
        self.tree.see(item)
        self.inspect()

    def show(self, wid, sid="", key=""):
        self.app.show_tab("workspaces")
        self.select((wid, sid, key))
        self.tree.focus_set()

    def activate(self, wid, sid=None):
        app, state = self.app, self.state
        if app._opening or app._running or getattr(app.auto_generate_ui, "_toggling", False):
            raise ValueError("Wait for the current operation to finish.")
        ws = self.read(wid) if wid else None
        if ws and wid in self.data and self.data[wid]["revision"] != ws["revision"]:
            raise ValueError("Workspace changed. Refresh and review the new settings before switching.")
        views = {**state.workspace_views, state.active_workspace: view(state)}
        target = view(AppState())
        target.update({k: deepcopy(v) for k, v in views.get(wid, {}).items() if k in VIEW})
        if ws:
            if wid not in views:
                target.update({k: v for k, v in ws.get("templates", {}).items() if k in LOOK})
                target["workspace_source"] = "*" if ws["sources"] else ""
            if sid is not None:
                target["workspace_source"] = sid
                eligible = set(self.members(ws, model.SHARED if sid == "*" else sid)) if sid else None
                if eligible is not None:
                    target["selected_presentations"] = [
                        k for k in target["selected_presentations"] if k in eligible
                    ]
                if target["selected_type"] == "Publication Group":
                    target.update(selected_type="Presentation", selected_groups=[])
            source = target["workspace_source"]
            if source not in ("", "*", *ws["sources"]):
                target["workspace_source"] = "*" if ws["sources"] else ""
            if target["selected_type"] == "Publication Group":
                target["workspace_source"] = ""
            destination = output(ws, target["workspace_source"])
            validate_output_folder(destination)
            target["export_directory"] = str(destination)
            for project in ws["projects"].values():
                try:
                    location = folder(ws, project, state.workspace_links)
                except (ValueError, OSError):
                    continue
                check_overlap(ws, location)
        directory_name = target["export_directory"]
        if directory_name and Path(directory_name).exists() and not Path(directory_name).is_dir():
            raise ValueError("The selected output is not a directory.")
        # Construct the read adapter before replacing any local selection.
        next_store = app.uiCalls._artifact_store(directory_name)
        watcher = app.auto_generator
        if watcher.is_enabled:
            watcher.disable()
        if getattr(watcher, "thread", None) and watcher.thread.is_alive():

            def recover():
                if watcher.thread and watcher.thread.is_alive():
                    self.after(100, recover)
                elif state.auto_generate and not watcher.is_enabled:
                    app._resume_auto_generate = True
                    app.update_readiness()

            self.after(100, recover)
            raise ValueError("Automatic export is stopping. Retry after it finishes.")
        app.auto_generate_ui._events = SimpleQueue()
        app.auto_generate_ui._last_failure = None
        app._resume_auto_generate = False
        try:
            self.persist(workspace_views=views, active_workspace=wid, **target)
        except Exception:
            app._resume_auto_generate = state.auto_generate
            app.update_readiness()
            raise
        if ws:
            self.data[wid] = ws
        self.epoch += 1
        app._row_state_token = getattr(app, "_row_state_token", 0) + 1
        app.uiCalls.artifact_store = next_store
        app.live_server_ui.park_workspace(directory_name)
        app._group_loader.invalidate()
        app._previewed = set()
        app._row_problems = {}
        app._outcome = None
        app._show_problems({})
        app.export_dir.set(directory_name)
        self.artifact_choice = None
        self.redraw()
        app._restore_grouping()
        app.restore_ui_from_state()
        app.update_override_lists()
        app.auto_generate_ui.update_auto_generate_button_state()
        app._resume_auto_generate = state.auto_generate
        app.on_selection_changed(sync_state=False, source="restore")
        self.filter_artifacts()
        self.scan()

    def select_source(self):
        try:
            self.activate(self.state.active_workspace, self.source_ids[self.sources.current()])
        finally:
            self.redraw()

    def filtered(self, keys, label):
        ws = self.data.get(self.state.active_workspace)
        source = self.state.workspace_source
        if not ws or not source:
            return keys, label
        by_key = {}
        for sid in ws["sources"]:
            if source not in ("*", sid):
                continue
            for key in self.members(ws, sid):
                by_key.setdefault(key, []).append(sid)

        def describe(k):
            titles = []
            for sid in by_key[k]:
                statuses = [
                    (p + " · " if self.details.get() else "") + self.readiness(ws, sid, p, k)
                    for p, users in self.needs(ws, sid).items()
                    if k in users
                ]
                if k in self.errors:
                    statuses = ["Check Lecture"]
                titles.append(
                    self.label(ws, sid) + (" · " + ", ".join(dict.fromkeys(statuses)) if statuses else "")
                )
            return label(k) + "   —   " + " / ".join(titles)

        available = set(keys)
        return [k for k in by_key if k in available], describe

    def choose_filter(self):
        self.artifact_choice = self.filter_options[self.filters.current()]
        self.filter_artifacts()

    def filter_artifacts(self):
        page = self.app.artifacts_page
        if self.artifact_choice:
            wid, sid = self.artifact_choice
            ws = self.read(wid)
            paths = [output(ws, sid)]
            if not sid:
                paths.extend(output(ws, source) for source in ws["sources"])
            stores = [
                (str(path.relative_to(ws["root"])), self.app.uiCalls._artifact_store(str(path)))
                for path in dict.fromkeys(paths)
            ]
            page.store = stores[0][1]
            page.workspace_stores = stores if len(stores) > 1 else []
            page.lecture_filter = set(self.members(ws, sid)) if sid else None
            if sid:
                for record in self.state.workspace_deliveries.values():
                    if (record["workspace"], record["source"], record["directory"]) == (
                        wid,
                        sid,
                        str(output(ws, sid)),
                    ):
                        page.lecture_filter.add(record["lecture"])
        else:
            self.app.uiCalls.processor()
            page.store = self.app.uiCalls.artifact_store
            page.workspace_stores = []
            page.lecture_filter = None
        page.refresh()

    def register(self, ws, links=None):
        wid = ws["id"]
        old = self.state.workspaces.get(wid)
        if old == ws["root"] and not links:
            if self.data.get(wid) != ws:
                self.refresh()
            self.show(wid)
            return
        local = dict(self.state.workspace_links)
        if old and old != ws["root"]:
            if not self.confirm(f"Use {ws['root']} instead of {old}? Review all linked folders again."):
                return
            if wid == self.state.active_workspace:
                self.activate("")
            local.pop(wid, None)
        if links:
            local[wid] = links
        self.persist(workspaces={**self.state.workspaces, wid: ws["root"]}, workspace_links=local)
        self.current = (wid, "", "")
        self.refresh()
        self.show(wid)

    def add_workspace(self, sources=None):
        title = "Choose a new Workspace folder" if sources else "Add workspace"
        root = filedialog.askdirectory(parent=self.app, title=title, mustexist=False)
        if not root:
            return
        root = str(Path(root).absolute())
        ws = self.manager.add(
            root,
            self.state.workspaces,
            lambda: self.prompt(
                "Create Workspace", f"Create a Workspace in {root}?\n\nName", Path(root).name
            ),
            sources=sources,
        )
        if ws is not None:
            self.register(ws)

    def open(self):
        path = filedialog.askdirectory(parent=self.app, title="Open a Workspace root")
        if path:
            self.register(self.store.load(path))

    def unregister(self, wid):
        if not self.confirm("Remove " + self.name(wid) + " from this list? All files stay on disk."):
            return
        if wid == self.state.active_workspace:
            self.activate("")
        changes = {}
        for attr in ("workspaces", "workspace_links", "workspace_views"):
            changes[attr] = {k: v for k, v in getattr(self.state, attr).items() if k != wid}
        self.persist(**changes)
        if self.artifact_choice and self.artifact_choice[0] == wid:
            self.artifact_choice = None
            self.filter_artifacts()
        self.refresh()

    def duplicate(self, wid=None):
        from app.ui.workspace_project import DuplicateOptions

        original = self.read(wid or self.current[0])
        options = DuplicateOptions(self, original).result
        if not options:
            return
        name, root, settings, reuse = options
        local = deepcopy(self.state.workspace_links)
        self.background(
            "Copying " + original["name"] + "…",
            lambda: self.store.duplicate(original, root, name, local, **settings),
            lambda result: self.register_duplicate(original, result, name, reuse),
        )

    def register_duplicate(self, original, result, name, reuse):
        links = {}
        if reuse:
            for pid, p in result["projects"].items():
                if p["mode"] == "local":
                    try:
                        path = folder(
                            original,
                            original["projects"][pid],
                            self.state.workspace_links,
                        )
                    except (OSError, ValueError):
                        continue
                    if self.confirm(
                        f"Share the same original {path} with {name}? Saved edits can affect both Workspaces."
                    ):
                        links[pid] = dict(path=str(path), identity=identity(path))
        self.register(result, links)

    def save(self, ws, update, select=None):
        wid = ws["id"]
        active = wid == self.state.active_workspace
        if active and (
            self.app._running or self.app._opening or getattr(self.app.auto_generate_ui, "_toggling", False)
        ):
            raise ValueError("Wait for the current operation to finish.")

        def checked(draft):
            update(draft)
            for pid, item in self.state.workspace_links.get(wid, {}).items():
                if pid in draft["projects"]:
                    check_overlap(draft, item["path"])

        result = self.manager.change(ws, checked)
        previous = self.current
        if select:
            self.current = select
        self.data[wid] = result
        sid = self.state.workspace_source
        if active and (output(ws, sid) != output(result, sid) or sid not in ("", "*", *result["sources"])):
            epoch = self.epoch
            try:
                self.activate(wid)
            except Exception:
                if self.epoch == epoch:
                    # Activation failed before committing the new desktop state.
                    # Compare the new revision so a concurrent edit always wins.
                    self.current = previous
                    try:
                        self.data[wid] = self.store.save(dict(ws, revision=result["revision"]))
                    except (OSError, ValueError) as error:
                        self.refresh()
                        raise ValueError(
                            "Could not restore the previous Workspace. Review its settings."
                        ) from error
                    self.redraw()
                raise
        else:
            self.redraw()
            if active:
                self.app.update_presentation_listbox()
            self.scan()
        return result

    def sources_available(self):
        selection = self.app._view_selection
        if not selection:
            return {}
        sources = {}

        def add(kind, key, label):
            sources[model.source_id(kind, key)] = dict(key=key, kind=kind, label=label)

        for key, opt in selection.options.items():
            add("lecture", key, opt.label)
            for uid, title in opt.page_ancestry or ():
                add("page", selection.session.graph_uuid + "/" + uid, title)
        for key, opt in selection.groups.items():
            add("group", key, opt.label)
        return sources

    def from_selection(self):
        groups = self.app.publish_type.get() == "group"
        keys = self.state.selected_groups if groups else self.state.selected_presentations
        available = self.sources_available()
        rows = {
            sid: available[sid]
            for k in keys
            if (sid := model.source_id("group" if groups else "lecture", k)) in available
        }
        if not rows:
            raise ValueError("Check Lectures or Lecture groups in Publish first.")
        self.add_workspace(rows)

    def add_source(self, ws, replace="", sid=""):
        available = self.sources_available()
        if not sid:
            ids = sorted(
                available.keys() - ws["sources"].keys(),
                key=lambda s: (available[s]["kind"], available[s]["label"]),
            )
            idx = choose(
                self.app,
                "Choose source for " + ws["name"],
                [model.KINDS[available[s]["kind"]] + " · " + available[s]["label"] for s in ids],
            )
            if idx is None:
                return
            sid = ids[idx]

        def edit(draft):
            if replace:
                draft["sources"].pop(replace)
                for k in list(draft["assignments"]):
                    if k.partition("@")[0] == replace:
                        draft["assignments"][sid + k[len(replace) :]] = draft["assignments"].pop(k)
            draft["sources"][sid] = available[sid]

        if not replace or self.confirm("Reassign the existing Projects to " + available[sid]["label"] + "?"):
            self.save(ws, edit, (ws["id"], sid, ""))

    def remove(self, ws, sid):
        if self.confirm(
            "Remove " + self.label(ws, sid) + " from " + ws["name"] + "? All Project folders stay on disk."
        ):
            self.save(ws, lambda w: model.remove_source(w, sid), (ws["id"], "", ""))

    def context(self, event):
        widget = event.widget
        mouse = event.num == 3
        key = widget.identify_row(event.y) if mouse else widget.focus()
        if not key:
            return
        kind = "group" if widget is self.app.group_list else "lecture"
        if key.startswith("/page:"):
            kind = "page"
            key = self.app._view_selection.session.graph_uuid + "/" + key.rsplit(":", 1)[1]
        sid = model.source_id(kind, key)
        available = self.sources_available()
        if sid not in available:
            return
        menu = tk.Menu(widget, tearoff=False)

        def action(title, fn):
            menu.add_command(label=title, command=partial(self.call, fn))

        action(
            "New workspace from this source…",
            lambda: self.add_workspace({sid: available[sid]}),
        )
        action("Create workspace from selection…", self.from_selection)
        for wid, ws in self.data.items():
            if sid not in ws["sources"]:
                action("Add to " + ws["name"], partial(self.add_source, ws, "", sid))
            for source in ws["sources"]:
                if source != sid and (kind != "lecture" or key not in self.members(ws, source)):
                    continue
                menu.add_separator()
                action(
                    ws["name"] + " / " + self.label(ws, source) + " · Manage projects",
                    partial(self.show, wid, source),
                )
                action("Open folder", partial(self.open_source, ws, source))
                action("Show artifacts", partial(self.show_artifacts, wid, source))
                if source == sid:
                    action("Remove assignment…", partial(self.remove, ws, sid))
        if kind == "lecture":
            from app.ui.presentation_services import ServiceWindow

            opt = self.app._view_selection.options[key]
            action(
                "Services…",
                lambda: ServiceWindow(
                    self.app,
                    self.app.yaml_config,
                    opt.identity,
                    self.app.export_dir.get(),
                    live=self.app.live_server_ui.live_server,
                ),
            )
        x, y = (event.x_root, event.y_root) if mouse else (widget.winfo_rootx(), widget.winfo_rooty())
        menu.tk_popup(x, y)
        return "break"

    def show_artifacts(self, wid, sid):
        self.artifact_choice = (wid, sid)
        self.redraw()
        self.app.show_tab("artifacts")

    def open_source(self, ws, sid):
        path = ws["sources"].get(sid, {}).get("directory")
        self.app.open_export_dir(str(directory(nested(ws["root"], path) if path else ws["root"])))

    def inspect(self, event=None):
        row = self.rows.get(self.tree.focus())
        if row:
            self.current = row
        wid, sid, key = self.current
        for child in self.panel.winfo_children():
            child.destroy()
        if not self.rows:
            self.line("Organize a class, workshop or talk", True)
            self.line(
                "Choose Add workspace… for a new or existing folder, or From selection… for checked Lectures."
            )
            return
        self.line(self.name(wid), True)
        if wid not in self.data:
            self.line(self.failures[wid])
            self.actions(
                ("Locate…", self.open),
                ("Remove from list…", lambda: self.unregister(wid)),
            )
            return
        ws = self.data[wid]
        if key:
            from app.ui.workspace_project import ProjectInspector

            ProjectInspector(self, ws, sid, key)
        elif sid:
            self.source_panel(ws, sid)
        else:
            self.line(ws["root"])
            name = self.entry("Name", ws["name"])
            description = self.entry("Description", ws.get("description", ""))
            destination = self.entry("Output folder", ws["output"])

            def save():
                self.save(
                    ws,
                    lambda w: w.update(
                        name=name.get().strip(),
                        description=description.get(),
                        output=destination.get(),
                    ),
                )

            self.actions(
                ("Save", save),
                ("Activate", lambda: self.activate(wid)),
                ("Open folder", lambda: self.open_source(ws, "")),
            )
            self.actions(
                ("Add source…", lambda: self.add_source(ws)),
                ("Locate moved root…", self.open),
                ("Remove from list…", lambda: self.unregister(wid)),
            )
            self.line(f"{len(ws['sources'])} sources · {len(ws['projects'])} Projects")
            self.line(
                "Templates · "
                + (
                    ", ".join(
                        v
                        for k, v in ws.get("templates", {}).items()
                        if v and k.endswith("_template") and isinstance(v, str)
                    )
                    or "Defaults"
                )
            )
            self.actions(
                (
                    "Use current template preferences",
                    lambda: self.save(
                        ws,
                        lambda w: w.update(templates={k: view(self.state)[k] for k in LOOK}),
                    ),
                ),
            )

    def source_panel(self, ws, sid):
        shared = sid == model.SHARED
        if shared:
            self.line("Shared projects", True)
            self.line("These assignments are used when a Lecture and its source have no override.")
        else:
            source = ws["sources"][sid]
            keys = self.members(ws, sid)
            self.line(self.label(ws, sid) + " · " + model.KINDS[source["kind"]] + f" · {len(keys)} Lectures")
            if sid in self.errors:
                self.line(self.errors[sid])
            self.line(source["key"])
            project = self.entry("Project folder", source.get("directory", ""))
            dest = self.entry("Output folder", source.get("output", ""))

            def save():
                self.save(
                    ws,
                    lambda w: w["sources"][sid].update(directory=project.get(), output=dest.get()),
                )

            self.actions(
                ("Save", save),
                ("Open folder", lambda: self.open_source(ws, sid)),
                ("Open in Logseq", lambda: self.logseq(source)),
            )
            self.actions(
                ("Reassign…", lambda: self.add_source(ws, sid)),
                ("Remove…", lambda: self.remove(ws, sid)),
                ("Show artifacts", lambda: self.show_artifacts(ws["id"], sid)),
            )
            box = tk.Listbox(self.panel, height=4, width=30)
            box.pack(fill="x", pady=4)
            for k in keys:
                box.insert(
                    "end",
                    self.lecture(k) + (" · " + self.errors[k] if k in self.errors else ""),
                )

        def add():
            key = self.prompt("Add project to " + ws["name"], "Project ID")
            if key:
                if not valid_key(key):
                    raise ValueError(
                        "Use 1–64 letters, digits, hyphens or underscores. Start with a letter or digit."
                    )
                from app.ui.workspace_project import ProjectInspector

                for child in self.panel.winfo_children():
                    child.destroy()
                ProjectInspector(self, ws, sid, key)

        self.actions(
            ("Add project…", add),
            ("Activate", lambda: self.activate(ws["id"], None if shared else sid)),
        )

    def logseq(self, source):
        from app.ui.problem_list import logseq_block_link
        import webbrowser

        graph, uid = source["key"].split("/")
        if not self.app._view_selection or self.app._view_selection.session.graph_uuid != graph:
            raise ValueError("Connect to the original graph first.")
        url = logseq_block_link(self.app.uiCalls.logseq_graph_name(), uid)
        if not url or not webbrowser.open(url):
            raise ValueError("Cannot open this source in Logseq.")

    def lecture(self, key):
        sel = self.app._view_selection
        return sel.options[key].label if sel and key in sel.options else key

    def line(self, text, heading=False):
        ttk.Label(
            self.panel,
            text=text,
            wraplength=435,
            style="Section.TLabel" if heading else "TLabel",
        ).pack(anchor="w", pady=3)

    def entry(self, title, value):
        row = ttk.Frame(self.panel)
        row.pack(fill="x", pady=3)
        ttk.Label(row, text=title, width=16).pack(side="left")
        entry = ttk.Entry(row)
        entry.insert(0, value)
        entry.pack(side="left", fill="x", expand=True)
        return entry

    def actions(self, *items):
        row = ttk.Frame(self.panel)
        row.pack(fill="x", pady=4)
        for title, fn in items:
            self.button(row, title, fn)

    def ask_on_desktop(self, fn):
        from threading import current_thread, main_thread

        if current_thread() is main_thread():
            return fn()
        done = Event()
        result = []

        def ask():
            try:
                result.append(fn())
            finally:
                done.set()

        self.app.after(0, ask)
        if not done.wait(timeout=300) or not result:
            raise ValueError("Project review expired.")
        return result[0]

    def opening(self, lecture, destination, config, root=None, context=None):
        """Read the exact private delivery before reviewing any folder access."""
        wid, source = context or (
            self.state.active_workspace,
            self.state.workspace_source,
        )
        if not wid:
            return config
        ws = self.read(wid)
        key = getattr(lecture, "key", lecture)
        delivery, keys = services.project_request(
            root or self.app.yaml_config.get_artifact_root(destination),
            destination,
            key,
        )
        if not keys:
            return {
                **config,
                "_workspace-opening": services.WorkspaceGrant(
                    id=wid, source=source, lecture=key, delivery=delivery, bindings={}
                ),
            }
        membership = {s: self.members(ws, s) for s in ws["sources"]}
        if context and not source and Path(destination).absolute() != output(ws):
            # A row from a source-specific output cannot authorize a different source.
            membership = {s: ids for s, ids in membership.items() if output(ws, s) == Path(destination).absolute()}
            if not any(key in ids for ids in membership.values()):
                return config
        if context and source and (source not in membership or key not in membership[source]):
            # A historical source must never inherit today's membership by accident.
            return config
        if not context and self.state.selected_type == "Publication Group":
            selected = [model.source_id("group", k) for k in self.state.selected_groups]
            membership = {s: membership[s] for s in selected if s in membership}
            source = ""
        if source in ws["sources"] and source in self.errors:
            raise ValueError("Refresh the missing Lecture source in Workspaces.")
        try:
            sid = model.context_for(source, key, membership)
        except ValueError:
            ids = [s for s, lectures in membership.items() if key in lectures]
            idx = self.ask_on_desktop(
                lambda: choose(self.app, "Choose Lecture source", [self.label(ws, s) for s in ids])
            )
            if idx is None:
                raise ValueError("Opening cancelled.")
            sid = ids[idx]
        grant = services.WorkspaceGrant(id=wid, source=sid, lecture=key, delivery=delivery, bindings={})
        for requested in keys:
            project = model.resolve(ws, sid, key, requested)
            if not project:
                continue
            try:
                path = folder(ws, project, self.state.workspace_links)
                check_overlap(ws, path)
                marker = identity(path)
            except (OSError, ValueError):
                continue
            allowed = project.get("services", ["code-server"])
            if grant.get("services", allowed) != allowed:
                raise ValueError("Choose compatible Project services for this presentation.")
            grant["services"] = allowed
            if "code-server" not in self.app.yaml_config.get_artifact_enabled_runtimes():
                continue
            effect = {
                "local": "Edits will change the original files permanently.",
                "steps": "Only reviewed steps will be copied into this session.",
                "copy": "Edits affect a temporary copy.",
            }[project["mode"]]
            message = (
                f"{ws['name']} · {requested}\n{path}\n\nAllow {', '.join(allowed)} to use this trusted Project? "
                f"{effect} Local services can execute code with your account permissions."
            )
            if not self.ask_on_desktop(lambda: self.confirm(message)):
                raise ValueError("Project access cancelled.")
            grant["bindings"][requested] = dict(
                project=project["id"],
                mode=project["mode"],
                path=str(path),
                identity=marker,
                approved=True,
            )
        return {**config, "_workspace-opening": grant}
