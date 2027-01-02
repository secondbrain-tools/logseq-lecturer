import os
from pathlib import Path
import shutil
import subprocess
import threading
from urllib.request import urlopen
import pytest

from app.application.presentation_services import Opening
from app.application.project_steps import ProjectSteps
from app.authoring.projects import planned_pages
from app.authoring.planner import PlanErrors
from app.presentation.project_files import (
    SessionFiles,
    identity,
    inventory,
    copy_project,
)
from app.presentation.service_catalog import catalog, reviewed, trial
from app.presentation.session_projects import control
from app.renderer.browser import browser_pane
from app.renderer.presentation import PresentationRenderer
from html_fixture import node, plan
from test_document_renderer import compile_plan
from test_runtime_sessions import setup as _runtime_fixture, hashes
from test_service_providers import pair_generation, IDENTITY

setup = _runtime_fixture

STEPS = [
    ("replace", "starter"),
    ("continue", None),
    ("add", "data"),
    ("replace", "solution"),
]


def slides(key="sampling"):
    result = []
    for i, (action, step) in enumerate(STEPS):
        fields = dict(
            browser_source="code-server",
            project_source="project",
            project_key=key,
            project_action=action,
            browser_session="live",
            browser_page_key="sample",
            project_directory="../inactive",
        )
        if step:
            fields.update(project_step=step)
        result.append(
            node(
                "slide" + str(i),
                "slide",
                str(i),
                children=[node("pane" + str(i), "browser-pane", "Demo", fields)],
            )
        )
    return result


def instructions():
    return list(planned_pages(plan(slides()).roots))


def test_private_steps_and_invalid_keys(tmp_path):
    pages = instructions()
    assert [(p["action"], p["step"]) for p in pages] == STEPS
    assert len({p["occurrence"] for p in pages}) == 4
    result = PresentationRenderer(browser_renderer=browser_pane).render(plan(slides()), interactive=True)
    _, doc = compile_plan(plan(slides(), target="document"), tmp_path)
    for private in ("sampling", "solution", "inactive"):
        assert private not in result.html and private not in doc
    for invalid in ("../outside", "/folder", "NUL", "a" * 65):
        with pytest.raises(PlanErrors, match="PROJECT_KEY_INVALID"):
            plan(slides(invalid))


def prepare(tmp):
    path = tmp / "source"
    for name in ("starter", "solution", "data"):
        step = path / "steps" / name
        step.mkdir(parents=True)
        (step / "index.html").write_text("<h1>" + name + "</h1>")
    (path / "steps/data/samples.csv").write_text("measurements")
    return dict(mode="steps", identity=identity(path), path=str(path), approved=True)


def test_step_review_and_partial_rollback(tmp_path):
    binding = prepare(tmp_path)
    active = {}
    valid = [True]
    files = SessionFiles(tmp_path / "session", [])
    ctl = ProjectSteps(
        files,
        {str(i): p for i, p in enumerate(instructions())},
        {"sampling": binding},
        active,
        lambda: valid[0],
        active.__setitem__,
    )
    with pytest.raises(ValueError, match="starter"):
        ctl.review("1")
    token = ctl.review("0")["review"]
    assert not active
    assert ctl.apply(token) == ctl.apply(token)
    live = active["sampling"]
    (live / "index.html").write_text("edits")
    assert ctl.review("1")["done"]
    stale = ctl.review("2")
    assert stale["conflicts"] == ["index.html"]
    with pytest.raises(ValueError, match="conflict"):
        ctl.apply(stale["review"])
    stale = ctl.review("2")
    (live / "samples.csv").write_text("racing writer")
    with pytest.raises(ValueError, match="changed"):
        ctl.apply(stale["review"], omit=True)
    assert (live / "samples.csv").read_text() == "racing writer"
    valid[0] = False
    with pytest.raises(ValueError, match="expired"):
        ctl.apply(token)
    src = tmp_path / "source/steps/data"
    (src / "z").write_text("last")
    old = inventory(live)
    with pytest.raises(ValueError):
        files.add(
            src,
            live,
            inventory(src),
            old,
            ["index.html", "samples.csv"],
            lambda: not (live / "z").exists(),
        )
    assert inventory(live) == old
    with pytest.raises(ValueError, match="separate"):
        copy_project(src, src / "overlap")
    (src / "unsafe").symlink_to(tmp_path)
    with pytest.raises(ValueError, match="Links"):
        inventory(src)


@pytest.mark.skipif(
    not all(shutil.which(x) for x in ("code-server", "vite")),
    reason="Local editor pair unavailable",
)
def test_real_prepared_pair(setup, monkeypatch):
    publisher, service, tmp = setup
    service.start_timeout = 30
    pages = instructions()
    committed = pair_generation(publisher, service, tmp, instructions=pages)
    before = hashes(committed)
    binding = prepare(tmp)
    original = inventory(tmp / "source")
    entries = catalog({})
    profiles = {k: reviewed(entries[k], {"timeout": 30}) for k in ("code-server", "vite")}
    assert trial(
        list(entries.values()),
        "vite",
        profiles,
        threading.Event(),
        project_source=tmp / "source/steps/starter",
    ).startswith("Ready")
    context = dict(delivery=committed.manifest["generationId"], bindings={"sampling": binding})
    opening = Opening(("code-server", "vite"), profiles, workspace=context)
    session = service.open(committed, enabled=opening)
    assert not session.launches

    def step(index):
        result = control(
            service,
            session,
            dict(action="review-step", occurrence=pages[index]["occurrence"]),
        )
        if not result.get("done"):
            return control(
                service,
                session,
                dict(
                    action="apply-step",
                    review=result["review"],
                    confirmed=True,
                    omit=index == 2,
                ),
            )
        return result

    assert step(0)["done"]
    editor, preview = session.launches.values()
    path = session.projects["sampling"]
    assert b"starter" in urlopen(preview.base_url, timeout=4).read()
    if os.environ.get("LECTURER_TEST_LIVE_EDIT") == "1":
        subprocess.run(
            [
                "node",
                Path(__file__).with_name("service-edit.mjs"),
                session.browsers[pages[0]["sourceUuid"]]["url"],
                preview.base_url,
            ],
            check=True,
            timeout=90,
        )
    else:
        (path / "index.html").write_text("Edited live")
    assert step(1)["done"] and step(2)["done"]
    assert session.launches["vite"] is preview
    assert "Edited live" in (path / "index.html").read_text() and (path / "samples.csv").exists()
    with monkeypatch.context() as patch:

        def fail(*_):
            raise ValueError("Staged preview failed")

        patch.setattr(service, "_start", fail)
        with pytest.raises(ValueError, match="Staged preview"):
            step(3)
    assert session.projects["sampling"] == path and session.launches["vite"] is preview
    assert b"Edited live" in urlopen(preview.base_url, timeout=4).read()
    assert step(3)["done"]
    assert session.launches["code-server"] is editor
    assert session.projects["sampling"] != path
    assert b"solution" in urlopen(session.launches["vite"].base_url, timeout=4).read()
    assert preview.process.poll() is not None
    other = service.open(committed, enabled=opening)
    assert not other.projects
    review = control(service, other, dict(action="review-step", occurrence=pages[0]["occurrence"]))
    other.expires_at = 0
    with pytest.raises(ValueError, match="expired"):
        control(
            service,
            other,
            dict(action="apply-step", review=review["review"], confirmed=True),
        )
    assert not other.projects
    service.stop(session.id)
    assert not path.exists()
    assert inventory(tmp / "source") == original and hashes(committed) == before


@pytest.mark.skipif(not shutil.which("code-server"), reason="Local editor unavailable")
def test_detached_steps_are_private_and_bound_to_review(setup):
    import json
    from app.presentation.server_registry import (
        ensure_detached_server,
        open_publication,
        stop_registered_server,
    )
    from app.presentation.service_catalog import (
        controllers,
        control as send,
        project_request,
    )
    from app.presentation.sessions import RuntimeSessionService
    from test_preview import opener

    p, _, tmp = setup
    local = RuntimeSessionService(p.root.parent / ".lecturer-sessions", p)
    committed = pair_generation(p, local, tmp, instructions=instructions())
    delivery, keys = project_request(p.root, None, IDENTITY)
    assert keys == ["sampling"]
    context = dict(lecture=IDENTITY.key, delivery=delivery, bindings={"sampling": prepare(tmp)})
    profiles = {"code-server": reviewed(catalog({})["code-server"], {"timeout": 30})}
    server = ensure_detached_server(p.root, {})
    try:
        http = opener()
        url = open_publication(
            server,
            IDENTITY,
            enabled_runtimes=["code-server"],
            profiles=profiles,
            workspace=context,
        )
        shell = read_shell(http, url)
        route = (
            server["url"]
            + "/api/session/"
            + committed.manifest["graphKey"]
            + "/"
            + IDENTITY.publication_uuid
            + "/"
            + delivery
            + "?pin="
            + shell["clientId"]
        )
        config = json.load(http.open(route))
        assert not config["runtimes"] and config["projectSteps"]
        assert "solution" not in json.dumps(config)
        ((_, request),) = controllers(None, p.root, None, IDENTITY)
        sid = config["sessionId"]
        status = request({})["sessions"][sid]
        body = dict(session=sid, delivery=status["delivery"])
        token = send(
            request,
            dict(body, action="review-step", occurrence=status["steps"][0]["occurrence"]),
        )["review"]
        with pytest.raises(ValueError, match="Review"):
            send(request, dict(body, action="apply-step", review=token))
        assert send(request, dict(body, action="apply-step", review=token, confirmed=True))["done"]
        updated = json.load(http.open(route))
        assert updated["runtimes"]["code-server"]["healthy"]
        assert str(tmp / "source") not in json.dumps(updated)
        # Reopening the same Lecture must not reset live edits in the first tab.
        from urllib.parse import parse_qs, urlsplit

        editor = updated["browsers"][instructions()[0]["sourceUuid"]]["url"]
        directory = Path(parse_qs(urlsplit(editor).query)["folder"][0])
        (directory / "index.html").write_text("live attempt")
        second = read_shell(
            http,
            open_publication(
                server,
                IDENTITY,
                enabled_runtimes=["code-server"],
                profiles=profiles,
                workspace=dict(context, source="another-course"),
            ),
        )
        other = json.load(http.open(route.replace(shell["clientId"], second["clientId"])))
        assert other["sessionId"] != sid and not other["runtimes"]
        assert json.load(http.open(route))["sessionId"] == sid
        assert (directory / "index.html").read_text() == "live attempt"
    finally:
        stop_registered_server(p.root)
        local.close()


@pytest.mark.parametrize("mode", ["copy", "local"])
@pytest.mark.skipif(not shutil.which("code-server"), reason="Local editor unavailable")
def test_private_editor_modes(setup, mode):
    p, service, tmp = setup
    pages = [dict(instructions()[0], action=None, step=None)]
    committed = pair_generation(p, service, tmp, instructions=pages)
    original = tmp / "sample"
    original.mkdir()
    (original / "note").write_text("initial")
    profile = reviewed(catalog({})["code-server"], {"timeout": 30})
    binding = dict(mode=mode, path=str(original), identity=identity(original), approved=False)
    context = dict(delivery=committed.manifest["generationId"], bindings={"sampling": binding})
    opening = Opening(("code-server",), {"code-server": profile}, workspace=context)
    if mode == "local":
        denied = service.open(committed, enabled=opening)
        assert not denied.launches and not denied.projects
    binding["approved"] = True
    s = service.open(committed, enabled=opening)
    live = s.projects["sampling"]
    assert (live == original) == (mode == "local")
    (live / "note").write_text("edit")
    service.stop(s.id)
    assert (original / "note").read_text() == ("edit" if mode == "local" else "initial")
    assert live.exists() == (mode == "local")


def test_changed_live_delivery_revokes_pending_review(setup):
    publisher, service, tmp = setup
    pages = instructions()
    committed = pair_generation(publisher, service, tmp, instructions=pages)
    context = dict(delivery=committed.manifest["generationId"], bindings={"sampling": prepare(tmp)})
    session = service.open(committed, enabled=Opening(("code-server",), {}, workspace=context))
    session.live_delivery = True
    review = control(service, session, dict(action="review-step", occurrence=pages[0]["occurrence"]))
    pages[0]["step"] = "solution"
    pair_generation(publisher, service, tmp, instructions=pages)
    with pytest.raises(ValueError, match="delivery changed"):
        control(
            service,
            session,
            dict(action="apply-step", review=review["review"], confirmed=True),
        )
    assert not session.projects and not session.launches
    assert not session.project_files.base.exists()


def read_shell(http, url):
    import json
    import re

    with http.open(url) as response:
        return json.loads(re.search(rb"const context=(\{.*?\}),client=", response.read(), re.S)[1])


def test_live_workspace_openings_are_independent_with_one_browser_cookie(setup):
    import json
    from urllib.request import Request
    from app.presentation.native_preview import NativePreviewService
    from test_preview import opener

    publisher, service, tmp = setup
    committed = pair_generation(publisher, service, tmp, instructions=instructions())
    delivery = committed.manifest["generationId"]
    context = dict(delivery=delivery, bindings={"sampling": prepare(tmp)})
    server = NativePreviewService(publisher, sessions=service).start()
    http = opener()
    base = committed.manifest["graphKey"] + "/" + IDENTITY.publication_uuid
    endpoint = server.url + "/api/session/" + base + "/" + delivery
    try:
        grants, shells, ids = [], [], []
        for source in ("workshop", "course", "course"):
            grant, _ = server.prepare_opening(
                IDENTITY,
                enabled_runtimes=["code-server"],
                workspace=dict(context, source=source),
            )
            shell = read_shell(http, server.issue_opening(IDENTITY, grant))
            assert server.opening_received(IDENTITY, grant)
            grants.append(grant)
            shells.append(shell)
            scope = "?pin=" + shell["clientId"]
            assert scope[1:] in shell["initial"]["url"]
            config = json.load(http.open(endpoint + scope))
            assert config["projectSteps"]
            ids.append(config["sessionId"])
        assert len(set(ids)) == 3
        for shell, grant, sid in zip(shells, grants, ids):
            client = shell["clientId"]
            view = json.load(http.open(server.url + "/api/publication/" + base + "?client=" + client))
            assert view["url"] == shell["initial"]["url"]
            live = json.load(http.open(Request(endpoint + "/renew?pin=" + client, data=b"")))
            assert live["sessionId"] == sid
            assert server.opening_active(IDENTITY, grant, delivery)
        assert all(session.live_delivery for session in server.runtime_sessions.values())
    finally:
        server.close()


def test_prepared_session_without_replace_reports_the_required_instruction(setup):
    publisher, service, tmp = setup
    pages = instructions()[1:3]
    committed = pair_generation(publisher, service, tmp, instructions=pages)
    context = dict(delivery=committed.manifest["generationId"], bindings={"sampling": prepare(tmp)})
    session = service.open(committed, enabled=Opening(("code-server",), {}, workspace=context))
    assert "Add a Replace" in session.project_errors["sampling"]
    assert not session.steps.instructions and not session.projects and not session.launches
