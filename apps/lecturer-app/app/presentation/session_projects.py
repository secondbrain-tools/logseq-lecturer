"""Bind only desktop-reviewed roots. No client-supplied path participates in a step."""

import shutil
import time
from uuid import uuid4

from app.application.project_steps import ProjectSteps
from app.application.workspaces import project_mode_problem
from app.authoring.projects import valid_key
from .project_files import SessionFiles, copy_project, directory


def editor_service(runtime):
    return runtime["id"] == "code-server" or runtime.get("service", {}).get("project-from") == "code-server"


def prepare(service, session, context):
    pages = [p for p in session.spec.get("browsers", []) if p.get("projectKey")]
    if not pages:
        return
    from app.artifacts.publisher import presentation_delivery_id

    target = session.committed.manifest["targets"]["presentation"]
    if not context or context.get("delivery") not in (
        session.generation_id,
        presentation_delivery_id(target),
    ):
        context = {}
    if context.get("lecture", session.identity.key) != session.identity.key:
        context = {}
    protected = [service.root, service.publisher.root, session.presentation]
    writer = getattr(service.publisher, "build_writer", None)
    if writer:
        protected.append(writer.root.parent)
    files = SessionFiles(session.directory / "projects", protected)
    session.project_files = files
    bindings = {}
    for page in pages:
        key = page["projectKey"]
        if key in bindings or key in session.project_errors:
            continue
        try:
            if not valid_key(key) or not context.get("bindings", {}).get(key):
                raise ValueError("Select a Workspace and configure this Project. Reopen Preview.")
            binding = context["bindings"][key]
            mode = binding["mode"]
            problem = project_mode_problem(mode, [p for p in pages if p["projectKey"] == key])
            if problem:
                raise ValueError(problem)
            if not binding.get("approved"):
                raise ValueError("Review the selected Project folder in Workspaces.")
            if session.profiles.get("code-server", {}).get("provider", "local") != "local":
                raise ValueError("Choose Local execution for this Project.")
            source = files.checked(binding)
            if mode == "local" and binding.get("approved") is True:
                session.projects[key] = source
            elif mode == "copy":
                session.projects[key] = copy_project(source, files.base / str(uuid4()))
            elif mode != "steps":
                raise ValueError("Review access to the original folder in Workspaces.")
            bindings[key] = binding
        except (ValueError, OSError) as exc:
            session.project_errors[key] = str(exc)
    session.project_bindings = bindings
    instructions = {p["occurrence"]: p for p in pages if p.get("action") and p["projectKey"] in bindings}
    session.steps = ProjectSteps(
        files,
        instructions,
        bindings,
        session.projects,
        lambda: session.state == "active"
        and session.expires_at > time.time()
        and not session.cancelled.is_set(),
        lambda key, folder: activate(service, session, key, folder),
    )


def assigned(session, runtime):
    keys = {p["projectKey"] for p in session.spec.get("browsers", ()) if p.get("projectKey")}
    if not keys or not editor_service(runtime):
        return None
    if session.profiles.get(runtime["id"], {}).get("provider", "local") != "local":
        raise ValueError("Workspace Projects require local execution.")
    if len(keys) > 1 and runtime["id"] != "code-server":
        raise ValueError("Use one Project for a paired preview.")
    if not session.projects:
        raise ValueError("Configure the Project or apply Replace in Services.")
    for key, path in session.projects.items():
        binding = session.project_bindings[key]
        if binding["mode"] == "local":
            session.project_files.checked(binding)
        directory(path)
    path = next(iter(session.projects.values()))
    if runtime["id"] != "code-server":
        if not (path / "index.html").is_file() or any(
            p.is_symlink() or p.name.startswith(".env") or p.name in (".git", "serve.sh")
            for p in path.rglob("*")
        ):
            raise ValueError("Use a dedicated web folder with index.html and no links or private files.")
    return path


def ready(session, runtime):
    if not editor_service(runtime) or session.steps is None:
        return True
    if not session.projects:
        return False
    if runtime["id"] != "code-server" and "code-server" not in session.launches:
        return False
    try:
        assigned(session, runtime)
        return True
    except (OSError, ValueError) as error:
        session.project_errors[runtime["id"]] = str(error)
        return False


def activate(service, s, key, path):
    """Keep the editor process. Stage a dependent preview before changing the binding."""
    old = s.projects.get(key)
    previous = s.launches.copy()
    previous_browsers = s.browsers
    started = {}
    s.projects[key] = path
    try:
        from app.application.presentation_services import ordered

        for runtime in ordered(s.spec["runtimes"]):
            name = runtime["id"]
            if name not in s.enabled or not editor_service(runtime):
                continue
            if name == "code-server" and name in s.launches:
                if not s.launches[name].ready:
                    raise ValueError("Restart the editor before applying a step.")
                continue
            launch = service._start(s, runtime, s.directory / "work/runtimes" / name)
            started[name] = launch
            s.launches[name] = launch
        if "code-server" not in s.launches or not s.steps.valid():
            raise ValueError("Enable code-server and reopen the presentation.")
        service._verify(s)
        browsers = service._browser_config(s, s.spec["browsers"])
        s.browsers = browsers
        service._save(s)
    except Exception:
        s.launches = previous
        s.browsers = previous_browsers
        if old is None:
            del s.projects[key]
        else:
            s.projects[key] = old
        for launch in reversed(list(started.values())):
            service._stop_launch(launch)
        raise
    for name in started:
        if name in previous:
            try:
                service._stop_launch(previous[name])
            except (OSError, ValueError):
                service._cleanup_failed(s.identity, s.id, name)


def step_status(session):
    if not session.steps:
        return {}
    return {
        "steps": [
            dict(
                occurrence=k,
                label=f"{i} · {p['slideTitle']} · {p['projectKey']} · {p['action'].title()} {p.get('step') or ''}",
            )
            for i, (k, p) in enumerate(session.steps.instructions.items(), 1)
        ],
        "projectErrors": list(session.project_errors.values()),
    }


def control(service, session, body):
    with service.publisher.lock(session.identity):
        service._verify(session)
        if getattr(session, "live_delivery", False):
            current = service.publisher.published(session.identity, verify_files=False)
            from app.artifacts.publisher import presentation_delivery_id

            if not current or session.generation_id not in (
                current.manifest["generationId"],
                presentation_delivery_id(current.manifest["targets"]["presentation"]),
            ):
                raise ValueError("This delivery changed. Reopen Preview and review the step again.")
        if not session.steps or "code-server" not in session.enabled:
            raise ValueError("No authorized Project session.")
        if session.projects and (
            "code-server" not in session.launches or not session.launches["code-server"].ready
        ):
            raise ValueError("Start Code Server again before applying a step.")
        if body["action"] == "review-step":
            return session.steps.review(body["occurrence"])
        if body["action"] == "apply-step" and body.get("confirmed") is True:
            result = session.steps.apply(body["review"], omit=body.get("omit") is True)
            return result
        raise ValueError("Review this step before applying it.")


def cleanup(session):
    if session.project_files and session.project_files.base.exists():
        shutil.rmtree(session.project_files.base)
