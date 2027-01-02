from copy import deepcopy
import json
from types import SimpleNamespace
from uuid import uuid4

import pytest

from app.application import workspaces as model
from app.presentation.project_files import identity
from app.presentation.service_catalog import opening_options, WorkspaceGrant
from app.workspace_store import WorkspaceStore, folder, nested, output
from test_generation_publisher import IDENTITY
from test_publish_page import app as _desktop_fixture


app = _desktop_fixture


def test_add_workspace_initializes_only_after_confirmation(tmp_path):
    store = WorkspaceStore()
    manager = model.ManageWorkspaces(store)
    root = tmp_path / "SS 2027"
    assert manager.add(str(root), {}, lambda: None) is None
    assert not root.exists()
    root.mkdir()
    notes = root / "notes.txt"
    notes.write_text("Keep these notes")
    workspace = manager.add(str(root), {}, lambda: root.name)
    assert workspace["name"] == "SS 2027"
    assert sorted(p.name for p in root.iterdir()) == [".lecturer", "notes.txt"]
    assert notes.read_text() == "Keep these notes"
    assert store.load(root) == workspace
    assert manager.add(str(root), {}, lambda: pytest.fail("Unexpected prompt")) == workspace


@pytest.mark.parametrize("contents", [None, "{", "[]", '{"version": 99}', '{"version": 1}'])
def test_add_workspace_preserves_incomplete_or_incompatible_metadata(tmp_path, contents):
    meta = tmp_path / ".lecturer"
    meta.mkdir()
    config = meta / "workspace.json"
    if contents is not None:
        config.write_text(contents)
    with pytest.raises(ValueError, match="workspace.json|Unsupported Workspace version"):
        model.ManageWorkspaces(WorkspaceStore()).add(
            str(tmp_path), {}, lambda: pytest.fail("Unexpected prompt")
        )
    assert (config.read_text() if config.exists() else None) == contents
    assert not (meta / "writing").exists()


def test_add_workspace_rejects_lost_settings_and_concurrent_creation(tmp_path):
    store = WorkspaceStore()
    manager = model.ManageWorkspaces(store)
    root = str(tmp_path / "course")
    with pytest.raises(ValueError, match="registered folder"):
        manager.add(root, {"missing": root}, lambda: pytest.fail("Unexpected prompt"))

    def create_elsewhere():
        store.create(root, "Concurrent")
        return "Second"

    with pytest.raises(ValueError, match="already exists"):
        manager.add(root, {}, create_elsewhere)
    with pytest.raises(ValueError, match="registered folder"):
        manager.add(root, {"old": root}, lambda: pytest.fail("Unexpected prompt"))
    assert store.load(root)["name"] == "Concurrent"


def test_add_workspace_rejects_linked_metadata(tmp_path):
    target = tmp_path / "target"
    target.mkdir()
    (tmp_path / ".lecturer").symlink_to(target, target_is_directory=True)
    with pytest.raises(ValueError, match="without links"):
        model.ManageWorkspaces(WorkspaceStore()).add(
            str(tmp_path), {}, lambda: pytest.fail("Unexpected prompt")
        )
    assert not list(target.iterdir())


def test_from_selection_only_initializes_new_workspaces(tmp_path):
    store = WorkspaceStore()
    manager = model.ManageWorkspaces(store)
    sid = model.source_id("lecture", IDENTITY.key)
    sources = {sid: dict(kind="lecture", key=IDENTITY.key, label="Signals")}
    workspace = manager.add(tmp_path, {}, lambda: "Workshop", sources=sources)
    assert workspace["revision"] == 1
    assert workspace["sources"] == sources
    with pytest.raises(ValueError, match="Add source"):
        manager.add(tmp_path, {}, lambda: pytest.fail("Unexpected prompt"), sources=sources)
    assert store.load(tmp_path) == workspace


def test_add_existing_workspace_and_cancel_picker(app, tmp_path, monkeypatch):
    window, ui = app
    page = window.workspaces
    store, ws, sid = workshop(tmp_path / "course")
    model.assign(ws, sid, "sampling", next(iter(ws["projects"])))
    ws = store.save(ws)
    monkeypatch.setattr(ui, "save_state", lambda: True)
    monkeypatch.setattr(page, "prompt", lambda *_: pytest.fail("Unexpected prompt"))
    choices = iter(["", ws["root"]])
    monkeypatch.setattr("tkinter.filedialog.askdirectory", lambda **kwargs: next(choices))
    page.add_workspace()
    assert not page.state.workspaces
    page.add_workspace()
    assert page.data[ws["id"]] == ws
    assert page.state.workspaces == {ws["id"]: ws["root"]}
    assert not page.state.active_workspace
    assert not page.state.workspace_links


def test_add_workspace_toolbar_and_switcher_share_inspection(app, tmp_path, monkeypatch):
    from tkinter import ttk

    window, ui = app
    page = window.workspaces
    monkeypatch.setattr(ui, "save_state", lambda: True)
    active = page.store.create(tmp_path / "workshop", "Workshop")
    page.register(active)
    page.activate(active["id"])
    root = tmp_path / "SS 2027"
    names = []
    monkeypatch.setattr(page, "prompt", lambda title, text, value: names.append(value) or value)
    monkeypatch.setattr("tkinter.filedialog.askdirectory", lambda **kwargs: str(root))
    buttons = {
        b.cget("text"): b
        for row in page.winfo_children()
        for b in row.winfo_children()
        if isinstance(b, ttk.Button)
    }
    assert not {"New…", "Open…"} & buttons.keys()
    buttons["Add workspace…"].invoke()
    ws = page.store.load(root)
    assert names == ["SS 2027"]
    assert page.current == (ws["id"], "", "")
    page.show(active["id"])
    window.show_tab("publish")
    saved = deepcopy(page.state.workspaces)
    monkeypatch.setattr(ui, "save_state", lambda: pytest.fail("Unexpected registry write"))
    page.menu.invoke("Add workspace…")
    assert names == ["SS 2027"]
    assert page.current == (ws["id"], "", "")
    assert page.state.workspaces == saved
    assert page.state.active_workspace == active["id"]
    assert window.export_dir.get() == str(output(active))
    assert page.store.load(root) == ws


def workshop(root):
    store = WorkspaceStore()
    ws = store.create(root, "Workshop")
    sid = model.source_id("lecture", IDENTITY.key)
    ws["sources"][sid] = dict(kind="lecture", key=IDENTITY.key, label="Demo")
    for mode in ("copy", "local", "steps"):
        pid = str(uuid4())
        p = ws["projects"][pid] = dict(id=pid, mode=mode, name=mode, services=["code-server"])
        if mode != "local":
            p["directory"] = "projects/" + mode
            path = nested(root, p["directory"])
            path.mkdir(parents=True)
            (path / "index.html").write_text("starter")
    return store, store.save(ws), sid


def test_precedence_stale_writes_and_independent_duplicate(tmp_path):
    store, ws, sid = workshop(tmp_path / "SS")
    ids = list(ws["projects"])
    for scope, pid in zip(reversed(model.scopes(sid, IDENTITY.key)), ids):
        model.assign(ws, scope, "demo", pid)
        assert model.resolve(ws, sid, IDENTITY.key, "demo")["id"] == pid
    current = store.save(ws)
    with pytest.raises(ValueError, match="changed"):
        store.save(ws)
    with pytest.raises(ValueError, match="overlap|separate"):
        store.save(dict(current, output="projects/copy/sub"))
    assert store.load(ws["root"]) == current
    output(current).mkdir()
    (output(current) / "private").touch()
    target = store.duplicate(current, tmp_path / "WS", "Next", {})
    assert target["id"] != ws["id"] and not output(target).exists()
    assert model.resolve(target, sid, IDENTITY.key, "demo")["mode"] == "steps"
    local = target["projects"][ids[1]]
    with pytest.raises(ValueError, match="Choose a local folder"):
        folder(target, local, {})
    (folder(target, target["projects"][ids[0]], {}) / "index.html").write_text("changed")
    assert (folder(current, current["projects"][ids[0]], {}) / "index.html").read_text() == "starter"
    config = (tmp_path / "WS/.lecturer/workspace.json").read_text()
    assert str(tmp_path) not in config and "approval" not in config
    assert json.loads(config)["version"] == 1
    untrusted = dict(current, approval="imported")
    with pytest.raises(ValueError, match="Unsupported"):
        store.save(untrusted)
    assert store.load(ws["root"]) == current
    with pytest.raises(FileExistsError):
        store.duplicate(current, tmp_path / "WS", "Again", {})


def test_missing_original_is_not_implicitly_rebound(tmp_path):
    store, ws, sid = workshop(tmp_path / "talk")
    pid = list(ws["projects"])[1]
    model.assign(ws, sid, "test", pid)
    local = tmp_path / "original"
    local.mkdir()
    links = {ws["id"]: {pid: dict(path=str(local), identity=identity(local))}}
    assert folder(ws, ws["projects"][pid], links) == local
    local.rename(tmp_path / "previous")
    local.mkdir()
    with pytest.raises(ValueError, match="changed"):
        folder(ws, ws["projects"][pid], links)
    for path in ("../escape", "/absolute", ".lecturer/test", "."):
        with pytest.raises(ValueError):
            nested(ws["root"], path)
    data = {"lecture": IDENTITY.key, "services": ["code-server"]}
    assert "workspace" not in opening_options({"_workspace-opening": data}, IDENTITY)
    assert "workspace" in opening_options({"_workspace-opening": WorkspaceGrant(data)}, IDENTITY)


def test_source_filter_and_ambiguity():
    graph = IDENTITY.graph_uuid
    parent = str(uuid4())
    source = dict(key=graph + "/" + parent, kind="page")
    option = SimpleNamespace(
        identity=IDENTITY,
        label="Slide",
        outputs=["presentation"],
        page_ancestry=[(parent, "Course")],
    )
    context = SimpleNamespace(session=SimpleNamespace(graph_uuid=graph), options={IDENTITY.key: option})
    assert model.members(context, source) == ("Course", [IDENTITY.key])
    option.page_ancestry = [(parent, "New title")]
    assert model.members(context, source)[0] == "New title"
    with pytest.raises(ValueError, match="missing"):
        model.members(context, dict(source, key=graph + "/" + str(uuid4())))
    sources = {"talk": [IDENTITY.key], "class": [IDENTITY.key]}
    assert model.context_for("class", IDENTITY.key, sources) == "class"
    with pytest.raises(ValueError, match="source"):
        model.context_for("", IDENTITY.key, sources)


def test_inspect_other_workspace_and_restore_no_workspace(app, tmp_path, monkeypatch):
    window, ui = app
    monkeypatch.setattr(ui, "save_state", lambda: True)
    page = window.workspaces
    before = window.export_dir.get()
    store, ws, sid = workshop(tmp_path / "talk")
    model.assign(ws, sid, "demo", next(iter(ws["projects"])))
    ws = store.save(ws)
    page.register(ws)
    window.update()
    assert window.export_dir.get() == before
    page.activate(ws["id"])
    assert window.export_dir.get() == str(output(ws))
    page.show(ws["id"], sid, "demo")
    window.update()
    assert page.current == (ws["id"], sid, "demo")
    second = store.create(tmp_path / "winter", "Winter")
    page.register(second)
    page.show_artifacts(second["id"], "")
    assert ui.app_state.active_workspace == ws["id"]
    assert window.export_dir.get() == str(output(ws))
    snapshot = deepcopy(vars(page.state))
    monkeypatch.setattr(ui, "save_state", lambda: False)
    with pytest.raises(ValueError, match="save"):
        page.activate(second["id"])
    assert vars(page.state) == snapshot
    monkeypatch.setattr(ui, "save_state", lambda: True)
    page.activate("")
    assert window.export_dir.get() == before
    monkeypatch.setattr(page, "confirm", lambda *_: True)
    page.unregister(ws["id"])
    assert store.load(ws["root"]) == ws and ws["id"] not in ui.app_state.workspaces


def test_publish_keyboard_menu_and_workspace_inspector_share_sources(app, tmp_path, monkeypatch):
    from tkinter import Menu

    window, ui = app
    page = window.workspaces
    monkeypatch.setattr(ui, "save_state", lambda: True)
    monkeypatch.setattr(page, "scan", lambda: None)
    monkeypatch.setattr(page, "confirm", lambda _: True)
    assert window.bind("<Control-Key-5>") and not page.rows
    ws = page.store.create(tmp_path / "course", "Engineering")
    page.register(ws)
    parent = str(uuid4())
    graph = IDENTITY.graph_uuid
    group = graph + "/" + str(uuid4())
    option = SimpleNamespace(label="Architecture", page_ancestry=[(parent, "Course")])
    window._view_selection = SimpleNamespace(
        session=SimpleNamespace(graph_uuid=graph),
        options={IDENTITY.key: option},
        groups={group: SimpleNamespace(label="Workshop")},
    )
    opened = []
    monkeypatch.setattr(window, "open_export_dir", opened.append)
    menus = []
    monkeypatch.setattr(Menu, "tk_popup", lambda menu, *_: menus.append(menu))
    tree = window.publication_list
    row = "/page:" + parent
    tree.insert("", "end", row, text="Course")
    tree.focus(row)

    def invoke(label):
        assert page.context(SimpleNamespace(widget=tree, num="??")) == "break"
        menus[-1].invoke(label)

    invoke("Add to Engineering")
    sid = model.source_id("page", graph + "/" + parent)
    wid = ws["id"]
    assert page.current == (wid, sid, "")
    assert page.read(wid)["sources"][sid]["label"] == "Course"
    invoke("Open folder")
    assert opened == [ws["root"]]
    invoke("Engineering / Course · Manage projects")
    assert window.notebook.select() == str(page)
    page.add_source(page.read(wid), sid=model.source_id("group", group))
    page.add_source(page.read(wid), sid=model.source_id("lecture", IDENTITY.key))
    invoke("Remove assignment…")
    assert {s["kind"] for s in page.read(wid)["sources"].values()} == {
        "group",
        "lecture",
    }
    assert not page.state.active_workspace


def test_source_readiness_resolves_each_lecture_override_and_checks_for_a_starter(app, tmp_path):
    window, _ = app
    page = window.workspaces
    store, ws, sid = workshop(tmp_path / "course")
    page.state.workspace_outputs[sid] = [IDENTITY.key]
    ref = dict(projectKey="demo", action=None)
    page.pages[IDENTITY.key] = [ref]
    scope = model.scopes(sid, IDENTITY.key)[0]
    copy, _, steps = ws["projects"]
    model.assign(ws, scope, "demo", copy)
    assert page.readiness(ws, sid, "demo") == "Ready"
    model.assign(ws, scope, "demo", steps)
    for action in (None, "add", "continue"):
        ref["action"] = action
        assert "Replace" in page.readiness(ws, sid, "demo")
    ref.update(action="replace", step="start")
    assert page.readiness(ws, sid, "demo") == "Check folder"
    (folder(ws, ws["projects"][steps], {}) / "steps/start").mkdir(parents=True)
    assert page.readiness(ws, sid, "demo") == "Ready"


def test_rejected_output_edit_keeps_descriptor_and_active_destination(app, tmp_path, monkeypatch):
    window, ui = app
    page = window.workspaces
    monkeypatch.setattr(ui, "save_state", lambda: True)
    store, ws, sid = workshop(tmp_path / "course")
    page.register(ws)
    page.activate(ws["id"])
    previous = window.export_dir.get()
    (tmp_path / "course/README.md").write_text("notes")
    for destination in ("README.md", "README.md/new"):
        with pytest.raises(ValueError, match="directory"):
            page.save(ws, lambda w: w.update(output=destination))
        assert store.load(ws["root"]) == ws
    monkeypatch.setattr(ui, "save_state", lambda: False)
    with pytest.raises(ValueError, match="save"):
        page.save(ws, lambda w: w.update(output="new"))
    restored = store.load(ws["root"])
    assert restored["output"] == ws["output"]
    assert page.data[ws["id"]] == restored
    assert window.export_dir.get() == page.state.export_directory == previous


def test_switching_to_groups_clears_source_output_but_source_changes_preserve_documents(
    app, tmp_path, monkeypatch
):
    window, ui = app
    monkeypatch.setattr(ui, "save_state", lambda: True)
    page = window.workspaces
    store, ws, sid = workshop(tmp_path / "course")
    ws["sources"][sid]["output"] = "special"
    ws = store.save(ws)
    page.register(ws)
    page.activate(ws["id"])
    window.choice.set("Document")
    window.update_choice()
    page.activate(ws["id"], sid)
    assert window.publish_type.get() == "document"
    assert window.export_dir.get() == str(output(ws, sid))
    window.choice.set("Publication Group")
    window.update_choice()
    assert window.publish_type.get() == "group"
    assert page.state.workspace_source == ""
    assert window.export_dir.get() == page.state.export_directory == str(output(ws))


def test_newer_workspace_registry_cannot_be_overwritten(tmp_path, monkeypatch):
    from app.state import AppState

    path = tmp_path / "state.json"
    future = json.dumps(
        dict(
            workspace_registry_version=2,
            workspaces={"abc": "folder"},
            auto_generate=True,
        )
    )
    path.write_text(future)
    monkeypatch.setattr(AppState, "get_state_file_path", lambda _: path)
    state = AppState.load_from_file("default")
    assert not state.workspaces and not state.auto_generate
    assert "Unsupported" in state.selection_notice
    assert not state.save_to_file() and path.read_text() == future


def test_all_workspace_outputs_route_identical_lectures_to_the_selected_store(app, tmp_path, monkeypatch):
    from pathlib import Path
    from app.artifacts.publisher import GenerationPublisher, writable_tree_remove
    from test_artifact_store import publish

    window, ui = app
    page, artifacts = window.workspaces, window.artifacts_page
    monkeypatch.setattr(ui, "save_state", lambda: True)
    store, ws, sid = workshop(tmp_path / "course")
    ws["sources"][sid]["output"] = "special"
    ws = store.save(ws)
    roots = [output(ws), output(ws, sid)]
    seen = []
    monkeypatch.setattr(artifacts, "_open_path", lambda path: seen.append(Path(path)))
    monkeypatch.setattr(window, "present_identity", lambda *args, **kw: seen.append(kw["artifact_root"]))
    monkeypatch.setattr("tkinter.messagebox.askyesno", lambda *args, **kw: True)
    try:
        for directory in roots:
            publisher = GenerationPublisher(directory / "artifacts", session_validator=lambda *_: True)
            publish(publisher, IDENTITY, title="Architecture")
        page.register(ws)
        page.state.workspace_outputs[sid] = [IDENTITY.key]
        page.show_artifacts(ws["id"], "")
        table = artifacts.table
        rows = {table.set(row, "name"): row for row in table.get_children()}
        assert set(rows) == {"Architecture · output", "Architecture · special"}
        table.selection_set(rows["Architecture · special"])
        artifacts.refresh()
        artifacts.open_pdf()
        artifacts.present()
        assert seen[0].is_relative_to(roots[1]) and seen[1] == roots[1] / "artifacts"
        artifacts.remove_selected()
        assert [table.set(row, "name") for row in table.get_children()] == ["Architecture · output"]
        assert not page.state.active_workspace
        page.show_artifacts(ws["id"], sid)
        page.save(ws, lambda draft: draft["sources"][sid].update(output=""))
        assert artifacts.store.publisher.root == roots[0] / "artifacts"
        assert len(table.get_children()) == 1
        page.artifact_choice = None
        page.filter_artifacts()
        assert not artifacts.workspace_stores and not table.get_children()
    finally:
        for directory in roots:
            writable_tree_remove(directory / "artifacts")
