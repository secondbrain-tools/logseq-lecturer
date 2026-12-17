"""Takes the scenes of the Lecturer desktop app for the Demo graph.

The script starts the real app with a home directory and settings of its own,
connects it to the Logseq that holds the Demo graph, selects and generates the
tour, and writes one PNG per scene. demo/tools/capture-app.mjs runs it inside a
nested X server, so no other window of the desktop can appear in a picture.

    python capture_app.py --output <dir> --home <dir> --url <api url> --token-env <NAME>
                          --scheme light|dark --scenes a.png,b.png --publication <title>
"""
import argparse
import json
import os
import subprocess
import sys
import time
from pathlib import Path

WINDOW = "1100x800+0+0"
TIMEOUT = 600  # seconds for the whole run


def arguments():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True)
    parser.add_argument("--home", required=True)
    parser.add_argument("--url", required=True)
    parser.add_argument("--token-env", required=True)
    parser.add_argument("--scheme", choices=("light", "dark"), default="light")
    parser.add_argument("--scenes", required=True)
    parser.add_argument("--publication", required=True)
    return parser.parse_args()


def prepare(home, url, token, scheme):
    """Give the app a home directory of its own, so the user's settings neither change nor show."""
    import yaml
    config = home / ".config"
    (config / "logseq-lecturer").mkdir(parents=True, exist_ok=True)
    os.environ.update(HOME=str(home), XDG_CONFIG_HOME=str(config), XDG_CACHE_HOME=str(home / ".cache"),
                      XDG_DATA_HOME=str(home / ".local/share"))
    settings = {
        "output-dir": str(home / "Lecturer"),
        "logseq": {"url": url, "token": token},
        "output-layout": {"include-graph-name": False},
        "appearance": {"colour-scheme": scheme, "tray-icon": False, "minimize-to-tray": False},
    }
    (config / "logseq-lecturer" / "config.yaml").write_text(yaml.safe_dump(settings), encoding="utf-8")


def descendants(widget):
    yield widget
    for child in widget.winfo_children():
        yield from descendants(child)


def hide_tooltips(root):
    """Close the explanation of the control that has keyboard focus.

    The app shows it as a window of its own; without a compositing window manager
    the nested X server draws that window as a black box over the scene.
    """
    for widget in descendants(root):
        tip = getattr(widget, "_lecturer_tooltip", None)
        if tip is not None:
            tip.hide()


def shoot(widget, path):
    """Write the window that holds ``widget`` as a PNG; the X server holds what the window shows."""
    top = widget.winfo_toplevel()
    hide_tooltips(widget.nametowidget("."))
    top.update_idletasks()
    top.update()
    time.sleep(0.4)
    top.update()
    subprocess.run(["import", "-display", os.environ["DISPLAY"], "-window", hex(top.winfo_id()), f"PNG32:{path}"],
                   check=True, timeout=60)


def scenes(app, args, output, wanted, log):
    """The scenes in order; yields a condition to wait for, or a number of seconds."""
    want = lambda name: name in wanted  # noqa: E731

    def take(name, widget=app):
        if want(name):
            log(f"Scene {name}")
            shoot(widget, output / name)

    yield lambda: app.connection_status and app._view_selection is not None and app.publication_list.visible_keys()
    selection = app._view_selection
    labels = {selection.option(key).label: key for key in app.presentations}
    if args.publication not in labels:
        raise SystemExit(f"The app does not list the Lecture {args.publication!r}; it lists {sorted(labels)}.")
    app.group_by_parent_page.set(True)
    app.on_group_by_parent_page()
    yield 0.5
    app.expand_all_groups()
    yield 0.5
    app.publication_list.set_checked([labels[args.publication]])
    yield 1.0
    take("app-publish.png" if args.scheme == "light" else "app-publish-dark.png")
    if not ({"app-publish-running.png", "app-problems.png", "app-artifacts.png"} & wanted):
        generated = False
    else:
        app.start_generation()
        yield lambda: app._running
        # A step of the export is named and the bar has moved.
        yield lambda: (app._run_step is not None and time.monotonic() - app._run_started_at > 4) or not app._running
        if not app._running:
            raise SystemExit("The generation ended before the scene of a running generation was taken.")
        take("app-publish-running.png")
        yield lambda: not app._running
        generated = True
        yield 1.0
    if generated:
        app.show_tab("problems")
        yield 0.8
        take("app-problems.png")
        app.show_tab("artifacts")
        yield 1.0
        take("app-artifacts.png")
        app.show_tab("publish")
        yield 0.5
    if want("app-settings-connection.png") or want("app-settings-appearance.png"):
        editor = app.edit_config("connection")
        yield 0.8
        take("app-settings-connection.png", editor.edit_window)
        editor.show_page("appearance")
        yield 0.8
        take("app-settings-appearance.png", editor.edit_window)
        editor.edit_window.destroy()
        yield 0.3
    if want("app-http-api-help.png"):
        app.show_logseq_setup()
        yield 0.8
        take("app-http-api-help.png", app.help_dialog)
        app.help_dialog.destroy()
        yield 0.3


def main():
    args = arguments()
    output, home = Path(args.output).resolve(), Path(args.home).resolve()
    output.mkdir(parents=True, exist_ok=True)
    home.mkdir(parents=True, exist_ok=True)
    if not os.environ.get("DISPLAY"):
        raise SystemExit("The app scenes need a display.")
    prepare(home, args.url, os.environ.get(args.token_env, ""), args.scheme)
    wanted = {name for name in args.scenes.split(",") if name}
    log = lambda line: print(line, file=sys.stderr, flush=True)  # noqa: E731

    from app.gui import PresentationApp  # pyright: ignore[reportMissingImports]
    app = PresentationApp()
    app.geometry(WINDOW)
    steps = scenes(app, args, output, wanted, log)
    started = time.monotonic()
    state: dict = {"waiting": None, "error": None}

    def finish(error=None):
        state["error"] = error
        try:
            app.on_closing()
        except Exception:  # the window is closing either way
            app.destroy()

    def advance():
        try:
            if time.monotonic() - started > TIMEOUT:
                raise SystemExit(f"The app scenes did not finish within {TIMEOUT} seconds.")
            waiting = state["waiting"]
            if waiting is not None and not waiting():
                app.after(150, advance)
                return
            state["waiting"] = None
            step = next(steps)
            if callable(step):
                state["waiting"] = step
                app.after(150, advance)
            else:
                app.after(int(step * 1000), advance)
        except StopIteration:
            finish()
        except SystemExit as error:
            finish(str(error))
        except Exception as error:  # report, close the window and fail
            import traceback
            traceback.print_exc()
            finish(f"{type(error).__name__}: {error}")

    app.after(300, advance)
    app.run()
    if state["error"]:
        print(state["error"], file=sys.stderr)
        return 1
    print(json.dumps({"scenes": sorted(path.name for path in output.glob("*.png"))}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
