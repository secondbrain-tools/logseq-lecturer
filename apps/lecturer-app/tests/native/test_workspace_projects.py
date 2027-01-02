from threading import Event
from types import SimpleNamespace
import pytest

from app.application import workspaces as model
from app.presentation.service_catalog import opening_options
from app.presentation.project_files import inventory, copy_project
from app.workspace_store import folder
from app.watcher.auto_generator import AutoGenerator
from test_generation_publisher import IDENTITY
from test_publish_page import app as _desktop_fixture
from test_workspaces import workshop


app = _desktop_fixture


def test_desktop_opening_needs_exact_local_review(app, tmp_path, monkeypatch):
    window, ui = app
    page = window.workspaces
    store, ws, sid = workshop(tmp_path / "talk")
    pid = list(ws["projects"])[1]
    model.assign(ws, sid, "demo", pid)
    ws = store.save(ws)
    monkeypatch.setattr(ui, "save_state", lambda: True)
    monkeypatch.setattr(window.yaml_config, "get_artifact_enabled_runtimes", lambda: ["code-server"])
    page.register(ws)
    page.state.workspace_outputs[sid] = [IDENTITY.key]
    page.activate(ws["id"], sid)
    monkeypatch.setattr("app.presentation.service_catalog.project_request", lambda *_: ("delivery", ["demo"]))
    original = tmp_path / "local"
    original.mkdir()
    from app.presentation.project_files import identity

    page.state.workspace_links[ws["id"]] = {pid: dict(path=str(original), identity=identity(original))}
    questions = []
    monkeypatch.setattr(page, "confirm", lambda prompt: questions.append(prompt))
    with pytest.raises(ValueError, match="cancelled"):
        page.opening(IDENTITY, tmp_path, {})
    assert str(original) in questions[0] and "permanently" in questions[0] and "code-server" in questions[0]
    monkeypatch.setattr(page, "confirm", lambda _: True)
    config = page.opening(IDENTITY, tmp_path, {})
    context = opening_options(config, IDENTITY)["workspace"]
    assert context["source"] == sid and context["bindings"]["demo"]["approved"]
    assert context["bindings"]["demo"]["path"] == str(original)
    page.activate("")
    assert page.opening(IDENTITY, tmp_path, {}) == {}
    assert context["bindings"]["demo"]["path"] == str(original)


def test_duplicate_omissions_and_failures(tmp_path):
    store, ws, sid = workshop(tmp_path / "workshop")
    first = next(iter(ws["projects"].values()))
    model.assign(ws, sid, "demo", first["id"])
    model.assign(ws, "shared", "test", first["id"])
    ws = store.save(ws)
    source = folder(ws, first, {})
    expected = inventory(source)
    limited = store.duplicate(ws, tmp_path / "talk", "Talk", {}, sources=False, services=False, copy=False)
    assert not limited["sources"] and list(limited["assignments"]) == ["shared"]
    assert all("directory" not in p and "services" not in p for p in limited["projects"].values())
    with pytest.raises(ValueError, match="separate"):
        store.duplicate(ws, source / "duplicate", "Overlap", {})
    (source / ".env").write_text("private")
    with pytest.raises(ValueError, match="incomplete"):
        store.duplicate(ws, tmp_path / "failed", "Incomplete", {})
    assert not (tmp_path / "failed/.lecturer/workspace.json").exists()
    (source / ".env").unlink()
    assert inventory(source) == expected
    (source / "other").hardlink_to(source / "index.html")
    with pytest.raises(ValueError, match="Links"):
        copy_project(source, tmp_path / "unsafe")


def test_watch_resume_does_not_generate_until_an_edit(monkeypatch):
    generated = Event()
    state = SimpleNamespace(is_valid_for_generation=lambda: (True, ""), selected_presentations=[IDENTITY.key])
    ui = SimpleNamespace(
        app_state=state,
        selected_keys=lambda: [IDENTITY.key],
        generate_incremental=lambda *args, **kwargs: generated.set() or [],
    )
    config = SimpleNamespace(
        config={"watcher": {"debounce-delay-ms": 10}}, get_template_root_directories=lambda **_: []
    )
    watcher = AutoGenerator(ui, config)
    for monitor in (watcher.page_monitor, watcher.template_monitor):
        monkeypatch.setattr(monitor, "start_monitoring", lambda *_: None)
        monkeypatch.setattr(monitor, "stop_monitoring", lambda: None)
    watcher.revision = 7
    watcher.enable(watch_only=True)
    try:
        assert not generated.wait(0.4)
        watcher.invalidate("Next edit")
        assert generated.wait(2)
    finally:
        watcher.disable()
