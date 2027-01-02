import sys
import time
from datetime import datetime
from functools import partial
from queue import Empty, SimpleQueue
from copy import deepcopy
import tkinter as tk
from tkinter import ttk, filedialog
import threading
import subprocess
import platform


from app.ui.config_ui import ConfigEditor
from app.ui.ui_calls import UiCalls
from app.ui.publish_page import EMPTY_DISCONNECTED
from app.logseq.presentation_selection import group_presentations
from app.ui.live_server_ui import LiveServerUI
from app.ui.auto_generate_ui import AutoGenerateUI
from app.config import ConfigurationIssue, YamlConfig
from app.watcher.auto_generator import AutoGenerator
from app.logseq.change_notice import listen
from app.state import AppState
from app.presentation.opening import committed_generation
from app.ui.failure_text import describe as describe_failure, failure
from app.presentation.server_registry import (
    get_registered_server,
    stop_registered_server,
    trigger_registered_reload,
)
from app.presentation.runtime_manager import PresentationRuntimeManager
from app.artifacts.ui import ArtifactsPage, open_with_system_default
from app.ui.configuration_banner import ConfigurationBanner, settings_page_for  # noqa: F401 (re-export)
from app.ui.window_size import fit_window
from app.ui.run_progress import bar as step_bar, step_line
from app.ui.problem_list import ProblemList
from app.authoring.diagnostics import PreflightError
import os
import traceback

import json
from app.logseq.native_identity import is_property_ident

CONNECTION_CHECK_INTERVAL = 1


def _walk_exception_chain(exc: BaseException):
    seen = set()
    current: BaseException | None = exc
    while current is not None and id(current) not in seen:
        yield current
        seen.add(id(current))
        current = current.__cause__ or current.__context__


CANCEL_GUARD_SECONDS = 0.5


def _extract_typst_human_error(exc: BaseException) -> str | None:
    try:
        import typst  # type: ignore
    except Exception:
        return None

    typst_error = next(
        (e for e in _walk_exception_chain(exc) if isinstance(e, typst.TypstError)),
        None,
    )
    if typst_error is None:
        return None

    notes = getattr(typst_error, "__notes__", None)
    if notes:
        return "\n".join(str(n) for n in notes if n)

    for attr in ("diagnostic", "diagnostics", "stderr", "stdout", "help", "hints", "trace"):
        value = getattr(typst_error, attr, None)
        if value:
            return str(value)

    return str(typst_error)


def _open_url(url):
    import webbrowser
    return webbrowser.open(url)


from app.application.desktop_slides import presentation_outcome  # noqa: E402
from app.application.diagnostics import problem_groups as _problem_groups  # noqa: E402
from app.application.environment import app_version as _app_version  # noqa: E402


class PresentationApp(tk.Tk):
    def __init__(self):
        # fontconfig reads its configuration once, when Tk starts (ADR-suite-013).
        from app.ui import fonts
        fonts.prepare_environment()
        super().__init__()
        fonts.configure_tkinter(self)
        self.yaml_config = YamlConfig(tolerate_errors=True)
        # The first window opens in the colour scheme in use (add-dark-colour-scheme).
        from app.ui import system_appearance, theme
        setting = self.yaml_config.colour_scheme()
        self.system_preference = system_appearance.read_preference() if setting == "system" else None
        theme.apply(self, scheme=system_appearance.resolve(setting, self.system_preference))
        self._stop_watch = None
        if setting == "system":
            self._start_colour_scheme_watch()
        self.set_icon()
        self.title("Logseq Lecturer")

        # Initialize centralized state management
        default_export_dir = self.yaml_config.config.get("output-dir", "")
        try:
            app_state = AppState.load_from_file(default_export_dir)
        except (OSError, ValueError, TypeError) as error:
            self.yaml_config.add_issue(
                "output state", f"Cannot load output state ({type(error).__name__}); starting with an empty selection.",
                "The saved selection cannot be read; this session starts with an empty selection.")
            app_state = AppState()

        try:
            self.uiCalls = UiCalls(self.yaml_config, app_state)
        except (OSError, ValueError) as error:
            # A bad/unwritable output root must not prevent access to Settings.
            import tempfile
            session_output = tempfile.mkdtemp(prefix="logseq-lecturer-session-")
            self.yaml_config.add_issue(
                "output storage",
                f"Cannot open configured output storage ({type(error).__name__}). "
                f"Session output is {session_output}; choose an output directory in Settings.",
                f"The default output folder cannot be used; this session writes to {session_output}.")
            self.yaml_config.config['output-dir'] = session_output
            self.yaml_config.config['artifact-root'] = os.path.join(session_output, 'artifacts')
            app_state.export_directory = session_output
            self.uiCalls = UiCalls(self.yaml_config, app_state)
        self.connection_status = None  # Initialize connection status
        self.stop_thread = False
        from app.ui.background_loader import BackgroundLoader
        self._view_selection=None
        self._selection_loader=BackgroundLoader(self.after,lambda:self.uiCalls.gateway.session)
        self._group_loader=BackgroundLoader(self.after,lambda:self.uiCalls.gateway.session)
        self.connection_thread = None
        self._restoring_state = False

        self.preview_destination = tk.StringVar(value=self.app_state.preview_destination)
        self.create_menu()
        self.create_header()

        # One navigation: tabs at the top (design, "Main window structure").
        self.notebook = ttk.Notebook(self)
        self.notebook.pack(fill="both", expand=True, padx=8, pady=(6, 0))
        self.main_frame = ttk.Frame(self.notebook)
        self.artifacts_tab = ttk.Frame(self.notebook)
        self.log_frame = ttk.Frame(self.notebook)
        self.notebook.add(self.main_frame, text="Publish")
        self.notebook.add(self.artifacts_tab, text="Artifacts")
        self.problem_list = ProblemList(
            self.notebook,
            open_url=_open_url,
            set_clipboard=self._set_clipboard,
            version=_app_version(),
            graph_name=self.uiCalls.logseq_graph_name,
            show_publish=lambda: self.show_tab("publish"),
        )
        self.notebook.add(self.problem_list, text="Problems")
        self.notebook.add(self.log_frame, text="Log")
        self.notebook.bind("<<NotebookTabChanged>>", self._on_tab_changed)

        self.artifacts_page = ArtifactsPage(
            self.artifacts_tab,
            config=self.yaml_config.config,
            store=self.uiCalls.artifact_store,
            open_dir_func=self.open_export_dir,
            yaml_config=self.yaml_config,
            open_settings=lambda page: self.edit_config(page),
            show_publish=lambda: self.show_tab("publish"),
            present=lambda identity, output_directory: self.present_identity(
                identity, output_directory, artifact_root=self.artifacts_page.selected_store().publisher.root,
                workspace_context=self.workspaces.artifact_choice),
        )
        self.artifacts_page.pack(fill="both", expand=True)

        # Log TextArea
        from app.ui.log_view import LogView
        self.log_view = LogView(self.log_frame)
        self.log_view.pack(fill="both", expand=True)
        self.log_text = self.log_view.text
        self.configuration_notice = None
        self._banner_dismissed = False
        issues = getattr(self.yaml_config, 'startup_issues', [])
        if issues:
            # The technical sentences go to the Log (F41); the banner names each issue (critique 2, N19).
            self.log_text.heading("Configuration issues")
            self.log_text.insert(tk.END, "\n".join(issues) + "\n")
        self._show_configuration_issues(list(getattr(self.yaml_config, 'issues', [])))

        # Create Tkinter variables linked to app state
        self.choice = tk.StringVar(value=self.app_state.selected_type)
        self.publish_type = tk.StringVar(value=self.app_state.get_publish_type())
        # The committed output folder; the entry edits ``output_text`` until it is committed.
        self.export_dir = tk.StringVar(value=self.app_state.export_directory)
        self.output_text = tk.StringVar(value=self.display_path(self.app_state.export_directory))
        self.export_dir.trace_add("write", self._on_output_folder_set)
        self._committing_folder = False

        self._running = False
        # "preview" or "present" while that action opens on its worker (critique 2, F6).
        self._opening = None
        self._progress_job = None
        self._run_step = None
        self._step_started_at = self._progress_started_at = 0.0
        self._cancel = None
        self._outcome = None
        self._run_started_at = 0.0


        # Daten
        self.presentation_groups = []
        self.themes = {"presentation": [], "document": []}
        self.app_presets = []
        self.presentations = []
        self.presentation_templates = []
        self.document_templates = []

        self.create_widgets()

        self.auto_generator = AutoGenerator(
            self.uiCalls,
            self.yaml_config,
            change_feed=listen, live_server=None,  # Will be set by LiveServerUI
            is_live_server_running_func=lambda: self.live_server_ui.is_live_server_running(),
        )

        self.live_server_ui = LiveServerUI(
            self,
            self.export_dir,
            self.log_text,
            self.auto_generator,
            on_status=self._show_preview_status,
        )
        self._show_preview_status(False, None)

        self.auto_generate_ui = AutoGenerateUI(
            self,
            self.auto_generator,
            self.publish_page,
            self.export_dir,
            self.publish_type,
            self.app_state,
            self.uiCalls,
        )

        # Set up callback to update button state immediately when auto-generator status changes
        self.auto_generator.status_change_callback = (
            self.auto_generate_ui._on_auto_generator_status_change
        )


        from app.ui.workspaces import WorkspacesPage
        self.workspaces = WorkspacesPage(self.notebook, self)
        self.notebook.insert(1, self.workspaces, text="Workspaces")

        # Restore UI from saved state
        self.restore_ui_from_state()
        self.update_override_lists()
        self.publish_page.show_empty("Connecting to Logseq…")
        # A remembered Auto-generate switch turns on once Generate is ready (update_readiness).
        self._resume_auto_generate = bool(self.app_state.auto_generate and self.app_state.active_workspace not in self.workspaces.failures)
        self._restore_grouping()
        self._attach_tooltips()
        self.update_readiness()

        self.protocol("WM_DELETE_WINDOW", self.on_closing)
        fit_window(self, self.app_state.window_geometry)
        # The tray icon and minimize to the tray (add-tray-icon).
        self.tray = None
        self._tray_check = None
        self.bind("<Unmap>", self._on_unmap, add="+")
        self._create_tray()
        self.after(0, self._auto_start_live_server_if_configured)

    @property
    def app_state(self):
        """Access the centralized app state from UiCalls"""
        return self.uiCalls.app_state

    def sync_ui_to_state(self):
        """Sync the output folder to app state; the lists and Look controls write their choices directly."""
        if not self.connection_status:
            return
        self.app_state.update_export_directory(self.export_dir.get())

    def restore_ui_from_state(self):
        """Restore UI selections from app state"""
        self._restoring_state = True
        try:
            self.choice.set(self.app_state.selected_type)
            self.update_choice()
            self.update_template_choice(trigger_selection_changed=False)
            state = self.app_state
            self.publish_page.outputs.set("slides" if state.presentation_only else "pdf" if state.document_only else "both")
            # Clear the search so that every checked row is visible.
            self.publish_page.search_var.set("")
        finally:
            self._restoring_state = False

    def restore_selections_when_ready(self):
        """Show the saved selections after the lists are populated."""
        self._restoring_state = True
        try:
            if self.choice.get() == "Publication Group":
                known = set(self.presentation_groups)
                self.app_state.update_selected_groups([key for key in self.app_state.selected_groups if key in known])
            self.update_group_listbox()
            self.update_presentation_listbox()
            self.update_override_lists()
            self.update_template_choice(trigger_selection_changed=False)
        finally:
            self._restoring_state = False
        self.on_selection_changed(sync_state=False, source="restore")

    def create_widgets(self):
        from app.ui.publish_page import PublishPage
        page = self.publish_page = PublishPage(self.main_frame, self)
        page.pack(fill="both", expand=True)
        self.publication_list, self.group_list = page.publication_list, page.group_list
        self.group_by_parent_page = page.group_by_parent_page
        self.group_by_parent_page_toggle = page.group_by_parent_page_toggle
        self.refresh_presentations_button = page.refresh_button
        self.presentation_search_var = page.search_var
        self.presentation_selection_count = page.count_label
        self.effective_template_text = page.effective_template_text
        self.generate_button, self.progress = page.generate_button, page.progress
        self.preview_presentation_button = page.preview_button
        self.bind("<Control-f>", page.focus_search)
        self.bind("<Control-Return>", self.generate_shortcut)
        self.bind("<Control-KP_Enter>", self.generate_shortcut)
        self.after_idle(page.initial_focus.focus_set)

    # The grouped list (presentation-selection, "Select presentations by parent page"): the view
    # and the groups the user opened are remembered in the state, saved when the window closes.

    def _restore_grouping(self):
        self.publication_list.set_expanded(self.app_state.expanded_groups)
        self.group_by_parent_page.set(bool(self.app_state.group_by_parent_page))
        self.publish_page.show_group_buttons(self.group_by_parent_page.get())

    def on_group_by_parent_page(self):
        grouped = bool(self.group_by_parent_page.get())
        self.app_state.group_by_parent_page = grouped
        self.publish_page.show_group_buttons(grouped)
        self.update_presentation_listbox()

    def on_groups_expanded(self, rows):
        self.app_state.expanded_groups = list(rows)

    def expand_all_groups(self):
        self.publication_list.expand_all()

    def collapse_all_groups(self):
        self.publication_list.collapse_all()

    def update_choice(self):
        # The group picker spans the entire graph, independently of a Lecture source.
        if (not self._restoring_state and self.choice.get() == "Publication Group"
                and self.app_state.active_workspace and self.app_state.workspace_source):
            try:
                self.workspaces.activate(self.app_state.active_workspace, "")
            except (OSError, ValueError) as error:
                self.choice.set(self.app_state.selected_type)
                self.show_status(str(error))
                return
            self.choice.set("Publication Group")
        self.app_state.update_selected_type(self.choice.get())
        self.publish_type.set(self.app_state.get_publish_type())
        self.publish_page.show_mode(self.choice.get())
        if self.choice.get() == "Publication Group":
            self.update_group_listbox()
            visible = self.group_list.visible_keys()
            if not self._restoring_state and not self.app_state.selected_groups and visible:
                self.group_list.set_checked(visible[:1])  # select the first group, as before
                return
        self.update_presentation_listbox()

    def update_group_listbox(self):
        if self._view_selection is None:
            return
        search = self.publish_page.search_var.get().casefold()
        label = lambda key: self._view_selection.option(key, group=True).label  # noqa: E731
        keys = [key for key in self.presentation_groups if search in label(key).casefold()]
        self.group_list.render_flat(keys, label, self.app_state.selected_groups, eligible=self.presentation_groups)
        self.update_presentation_selection_count()

    def update_presentation_listbox(self):
        selection = self._view_selection
        if selection is None:
            return
        target = self.publish_type.get()
        group_mode = target == "group"
        groups = self.app_state.selected_groups if group_mode else None
        if groups and any(key not in selection.members for key in groups):
            groups = tuple(groups)
            self.publication_list.render_flat((), str, ())  # no stale rows while the members load
            self.publish_page.show_count("Loading…")
            self._group_loader.submit(selection.session,
                lambda: selection.publications(target, groups),
                lambda _: self.update_presentation_listbox(), self._selection_load_failed)
            return
        self._group_loader.invalidate()
        self.presentations = selection.publications(target, groups, validate=False)
        # In a Lecture group the search filters the groups; the members are shown in full.
        search = "" if group_mode else self.publish_page.search_var.get().casefold()
        label = lambda key: selection.option(key).label  # noqa: E731
        if hasattr(self, "workspaces") and not group_mode:
            self.presentations, label = self.workspaces.filtered(self.presentations, label)
        checked = self.app_state.selected_presentations
        if self.group_by_parent_page.get():
            options = (selection.option(key) for key in self.presentations)
            tree = group_presentations(
                ((option.identity.key, option.label, option.page_ancestry) for option in options), search
            )
            self.publication_list.render_groups(tree, label, checked, eligible=self.presentations,
                                                searching=bool(search))
        else:
            keys = [key for key in self.presentations if search in label(key).casefold()]
            self.publication_list.render_flat(keys, label, checked, eligible=self.presentations)
        self.update_presentation_selection_count()
        self._explain_empty_list(search)
        self._refresh_row_states()

    def _explain_empty_list(self, search):
        noun = {"presentation": "Presentations", "document": "Documents", "group": "Lectures"}[self.publish_type.get()]
        if self.publish_type.get() == "group" and not self.app_state.selected_groups:
            text = "Select a Lecture group to see its lectures." if self.presentation_groups \
                else "No Lecture groups in this graph."
        elif not self.presentations:
            text = f"No {noun} in this graph."
        elif not self.publication_list.visible_keys() and not self.publication_list.get_children():
            text = f"No {noun} match “{search}”."
        else:
            text = ""
        self.publish_page.show_empty(text)

    def on_publication_checks(self, keys):
        if self._restoring_state or self.publish_type.get() == "group":
            return
        self.app_state.update_selected_presentations(list(keys))
        self.update_presentation_selection_count()
        self.on_selection_changed()

    def on_group_checks(self, keys):
        if self._restoring_state:
            return
        self.app_state.update_selected_groups(list(keys))
        self.update_presentation_listbox()
        self.on_selection_changed()

    def _active_list(self):
        return self.group_list if self.publish_type.get() == "group" else self.publication_list

    def select_all_publications(self):
        self._active_list().check_visible()

    def select_no_publications(self):
        self._active_list().clear_visible()

    def update_presentation_selection_count(self):
        if self.publish_type.get() == "group":
            chosen = set(self.app_state.selected_groups).intersection(self.presentation_groups)
            text = f"{len(chosen)} of {len(self.presentation_groups)} selected"
        else:
            chosen = set(self.app_state.selected_presentations).intersection(self.presentations)
            text = f"{len(chosen)} of {len(self.presentations)} selected"
        self.publish_page.show_count(text if self._view_selection is not None else "")

    def _current_selected_presentation_name(self):
        selected = self.app_state.selected_presentations or []
        return selected[0] if len(selected) == 1 else None

    def _current_presentation_properties(self):
        name = self._current_selected_presentation_name()
        if not name:
            return {}
        try:
            page_data = self.uiCalls.get_publication_raw(name)
            if not page_data:
                return {}
            return {str(key): value for key,value in page_data.items()
                    if is_property_ident(key)}
        except Exception:
            return {}
        return {}

    def filter_presentations(self, event):
        if self.publish_type.get() == "group":
            self.update_group_listbox()
        else:
            self.update_presentation_listbox()

    def update_template_choice(self, trigger_selection_changed=True):
        self.publish_page.show_templates(self.presentation_templates, self.document_templates)
        if hasattr(self, "auto_generate_ui") and trigger_selection_changed:
            self.on_selection_changed(source="template-choice")

    def update_override_lists(self, *_):
        self.publish_page.show_look(self.themes, self.app_presets)

    def clear_composition_overrides(self):
        self.publish_page.reset_look()

    @staticmethod
    def display_path(path):
        """The folder as an absolute path with the home directory shown as ``~``."""
        if not path:
            return ""
        absolute = os.path.abspath(os.path.expanduser(path))
        home = os.path.expanduser("~")
        if absolute == home or absolute.startswith(home.rstrip(os.sep) + os.sep):
            return "~" + absolute[len(home.rstrip(os.sep)):]
        return absolute

    def _on_output_folder_set(self, *_args):
        folder = self.export_dir.get()
        self.app_state.update_export_directory(folder)
        self.output_text.set(self.display_path(folder))
        if hasattr(self, "publish_page"):
            self.after_idle(self._refresh_row_states)

    @staticmethod
    def _row_states(store, keys, problems):
        """The row text of each key: one manifest read per Lecture; runs on a worker."""
        from app.artifacts.status import row_state
        from app.logseq.selection import NativeSelection
        states = {}
        for key in keys:
            try:
                entry = store.get(NativeSelection.identity(key))
            except Exception:
                entry = None
            states[key] = row_state(entry.target_states if entry is not None else None, problems.get(key, 0))
        return states

    def _refresh_row_states(self):
        """Compute the list rows' states on a worker and show them on the main thread."""
        keys = list(self.presentations)
        store = getattr(self.uiCalls, "artifact_store", None)
        if not keys or store is None:
            return
        self._row_state_token = token = getattr(self, "_row_state_token", 0) + 1
        problems = dict(getattr(self, "_row_problems", {}))

        def work():
            try:
                states = self._row_states(store, keys, problems)
            except Exception:
                return
            if self.stop_thread:
                return
            try:
                self.after(0, apply, states)
            except (RuntimeError, tk.TclError):
                pass  # The main loop has ended (window closed); there is nothing left to show.

        def apply(states):
            if token == self._row_state_token:
                self.publication_list.set_states(states)
        threading.Thread(target=work, daemon=True).start()

    def commit_output_folder(self, _event=None, path=None):
        """Make the typed or chosen folder the output folder (suite-distribution,
        "Commit the output folder deliberately"). Returns True when the folder changed."""
        if self._committing_folder:
            return False
        text = (path if path is not None else self.output_text.get()).strip()
        current = self.export_dir.get()
        if not text:
            self.output_text.set(self.display_path(current))
            return False
        folder = os.path.abspath(os.path.expanduser(text))
        if current and folder == os.path.abspath(os.path.expanduser(current)):
            self.output_text.set(self.display_path(current))
            return False
        if hasattr(self, 'workspaces'):
            try:
                self.workspaces.validate_output(folder)
            except (OSError,ValueError) as error:
                self.output_text.set(self.display_path(current))
                self.show_status(str(error))
                return False
        self._committing_folder = True
        try:
            if not os.path.isdir(folder):
                from tkinter import messagebox
                if os.path.exists(folder):
                    self.show_status(f"{self.display_path(folder)} is a file, not a folder. Choose a folder.")
                    self.output_text.set(self.display_path(current))
                    return False
                if not messagebox.askyesno(
                        "Create output folder",
                        f"The folder {self.display_path(folder)} does not exist. Create it?", parent=self):
                    self.output_text.set(self.display_path(current))
                    return False
                try:
                    os.makedirs(folder)
                except OSError as error:
                    self.show_status(failure("Creating the folder", error))
                    self.output_text.set(self.display_path(current))
                    return False
        finally:
            self._committing_folder = False
        self.export_dir.set(folder)
        self.on_selection_changed()
        return True

    def browse_export_dir(self):
        directory = filedialog.askdirectory(initialdir=self.export_dir.get() or None, parent=self)
        if directory:
            self.commit_output_folder(path=directory)

    def open_export_dir(self, path: str | None = None):
        """Opens the export directory in the system's file explorer.

        Args:
            path: Optional specific path to open. Defaults to self.export_dir.get().
        """
        if path is None:
            path = self.export_dir.get()
        if not path:
            return

        if platform.system() == "Windows":
            os.startfile(path)
        elif platform.system() == "Darwin":
            subprocess.run(["open", path])
        else:
            subprocess.run(["gio", "open", path])

    # ------------------------------------------------------------------ #
    # Actions: readiness, Generate, Preview, Present, Open PDF
    # ------------------------------------------------------------------ #

    def show_status(self, text, action=None):
        """Show an outcome in the footer's status line until the user changes the selection.

        ``action`` is an optional ``(label, command)`` pair for the next step (critique 2, N38)."""
        self._outcome = text
        self._outcome_action = action
        self.publish_page.status_text.set(text)
        self.publish_page.set_status_action(*(action or (None, None)))

    def on_outputs_changed(self):
        outputs = self.publish_page.outputs.get()
        self.app_state.update_presentation_only(outputs == "slides")
        self.app_state.update_document_only(outputs == "pdf")
        self.on_selection_changed()

    def _selected_count(self):
        state = self.app_state
        return len(state.selected_groups if self.publish_type.get() == "group" else state.selected_presentations)

    def _has_pdf(self):
        return self._pdf_action() is not None

    def _pdf_action(self):
        return self._artifact_action("document")

    def _slides_action(self):
        """The generated slides of the one selected Presentation, or ``None`` (status ``fresh`` or ``stale``)."""
        if self.publish_type.get() != "presentation":
            return None
        return self._artifact_action("presentation")

    def _artifact_action(self, target):
        selected = self.app_state.selected_presentations
        if self.publish_type.get() == "group" or len(selected) != 1:
            return None
        try:
            from app.logseq.selection import NativeSelection
            return self.uiCalls.artifact_store.action(NativeSelection.identity(selected[0]), target)
        except Exception:
            return None

    def update_readiness(self):
        """Enable the footer actions that can start and show why the others cannot (F5)."""
        if not hasattr(self, "publish_page"):
            return
        from app.ui.publish_readiness import readiness
        page = self.publish_page
        publish_type = self.publish_type.get()
        count = self._selected_count()
        connected = bool(self.connection_status)
        single = connected and count == 1
        result = readiness(connected, publish_type, count, single and self._slides_action() is not None,
                           single and self._has_pdf())
        self._readiness = result
        buttons = {"generate": page.generate_button, "preview": page.preview_button,
                   "present": page.present_button}
        for name, button in buttons.items():
            # While a run is going, Generate is its Cancel button and the other actions wait;
            # while Preview or Present opens, every action waits.
            if self._running:
                enabled = name == "generate"
            else:
                enabled = not self._opening and result.actions[name].enabled
            button.state(["!disabled"] if enabled else ["disabled"])
        page.present_arrow.state(["disabled"] if page.present_button.instate(["disabled"]) else ["!disabled"])
        auto_on = bool(page.auto_generate_var.get())
        page.auto_generate_switch.state(["!disabled"] if auto_on or result.actions["generate"].enabled else ["disabled"])
        busy = self._running or self._opening
        if not busy:
            page.status_text.set(self._outcome or result.summary)
            action = getattr(self, "_outcome_action", None) if self._outcome else None
            page.set_status_action(*(action or (None, None)))
        else:
            page.set_status_action()
        if getattr(self, "_resume_auto_generate", False) and result.actions["generate"].enabled \
                and not busy and not self.auto_generator.is_enabled:
            self._resume_auto_generate = False
            workspaces = getattr(self, "workspaces", None)
            epoch = getattr(workspaces, "epoch", None)
            def resume():
                if epoch != getattr(workspaces, "epoch", None) or self.auto_generator.is_enabled:
                    return
                if epoch:
                    self.auto_generate_ui.toggle_auto_generate(watch_only=True)
                else:
                    self.toggle_auto_generate()
            self.after_idle(resume)
        for menu, index, name in self.publish_entries:
            action = result.actions[name]
            enabled = not busy and action.enabled
            entry = {"state": "normal" if enabled else "disabled"}
            if name == "present_existing":
                entry["label"] = "Present existing slides" + (f" — {action.reason}" if action.reason else "")
            menu.entryconfigure(index, **entry)
        self._update_tray()

    def toggle_auto_generate(self):
        self.auto_generate_ui.toggle_auto_generate()

    def generate_shortcut(self, _event=None):
        if not self._running and self.generate_button.instate(["!disabled"]):
            self.start_generation()
        return "break"

    # Footer actions: what they do when enabled; why not when disabled (suite-distribution, tooltips).
    ACTION_TIPS = {
        "generate": "Generate the chosen outputs for the checked Lectures (Ctrl+Enter).",
        "preview": "Preview in {destination} (Ctrl+P). The first Preview in a session generates slides.",
        "present": "Update slides if needed, then present them (Ctrl+Shift+P).",
        "open_pdf": "Open the generated PDF of the selected Lecture.",
    }

    def _action_tip(self, name):
        if self._opening:
            return "Wait until the preview opens." if self._opening == "preview" \
                else "Wait until the presentation opens."
        if self._running:
            return "Stop the run after the current step." if name == "generate" else "Wait until the run ends."
        result = getattr(self, "_readiness", None)
        action = result.actions[name] if result is not None else None
        if action and not action.enabled:
            return action.reason
        destination = "Browser" if self.preview_destination.get() == "browser" else "Single Window"
        return self.ACTION_TIPS[name].format(destination=destination)

    def _attach_tooltips(self):
        """Short explanations where a label alone does not say enough (design, "Tooltips")."""
        from app.ui.tooltip import tooltip
        page = self.publish_page
        for name, button in (("generate", page.generate_button), ("preview", page.preview_button),
                             ("present", page.present_button)):
            tooltip(button, lambda n=name: self._action_tip(n))
        tips = [
            (page.preview_arrow, "Choose Single Window or Browser for future previews."),
            (page.present_arrow, "Choose Generate and Present or Present existing slides."),
            (self.logseq_status, "The connection to the Logseq HTTP API. Click for details, Refresh and Settings."),
            (self.preview_status, "The local server behind Preview. Idle means it starts with the first Preview; "
                                  "click to start or stop it yourself."),
            (self.presentation_status, "Whether a presentation window is showing slides, and which. "
                                       "Click for its actions."),
            (page.search_entry, "Filter the list by name (Ctrl+F)."),
            (page.select_all_button, "Check every item shown in the list."),
            (page.select_none_button, "Remove all checks."),
            (page.refresh_button, "Load the Lectures from Logseq again (F5)."),
            (page.group_by_parent_page_toggle, "Show Presentations under the Logseq pages that contain them."),
            (page.expand_all_button, "Open all groups"),
            (page.collapse_all_button, "Close all groups"),
            (page.look_boxes["presentation"], "Use another theme for the slides than the one set in Logseq."),
            (page.look_boxes["document"], "Use another theme for the PDF than the one set in Logseq."),
            (page.look_boxes["preset"], "An App preset is a named bundle of apps, plugins and runtimes that "
                                        "interactive slides can use."),
            (page.same_theme_toggle, "Apply the slides theme to the PDF too. Available when the theme supports both."),
            (page.reset_look_button, "Clear the theme and App preset choices made here and use those set in Logseq."),
            (page.advanced_toggle, "Choose other templates for the slides or the PDF."),
            (page.output_buttons[0], "Choose the folder that receives the generated files."),
            (page.output_buttons[1], "Open the output folder in the file manager."),
            (page.auto_generate_switch, "Generate the checked Lectures again when they change in Logseq. "
                                        "The switch is remembered for the next start."),
        ]
        tips += list(zip(page.type_buttons, (
            "List the Lectures of type Document.",
            "List the Lectures of type Presentation.",
            "List groups; Generate covers every Lecture in the checked groups.")))
        tips += list(zip(page.output_choice_buttons, (
            "Generate the slides (HTML) and the PDF.",
            "Generate only the slides (HTML).",
            "Generate only the PDF.")))
        artifacts = self.artifacts_page
        tips += list(zip(artifacts.action_buttons, (
            "Show the selected presentation in the presentation window.",
            "Open the PDF of the selected entry.",
            "Open the entry's folder in the file manager.",
            "Remove the entry from this list. Its files stay in the output folder.")))
        tips.append((artifacts.runtime_button, "Configure presentation services and local permissions in Settings."))
        tips.append((page.service_button, "Check the selected Lecture's services and manage running instances."))
        tips += list(zip(self.log_view.buttons, (
            "Copy the whole Log, including hidden technical details.",
            "Empty the Log. Generated files are not affected.")))
        problems = self.problem_list
        tips += [
            (problems.open_button, "Copy the block reference and ask Logseq to show the block."),
            (problems.copy_button, "Copy the problem and its location, including titles."),
            (problems.support_button, "Copy codes and identifiers only, no titles or text. Review before sharing."),
            (problems.details_toggle, "Also show the problem code and identifiers of the selected entry."),
        ]
        for widget, text in tips:
            tooltip(widget, text)

    def preview_shortcut(self, _event=None):
        if self.preview_presentation_button.instate(["!disabled"]):
            self.start_preview_selected_presentation()
        return "break"

    def present_shortcut(self, event=None):
        # With Caps Lock on, Ctrl+P arrives as <Control-P>; only a held Shift means Present (critique 2, N39).
        if event is not None and not getattr(event, "state", 0) & 0x1:
            return self.preview_shortcut(event)
        return self.generate_and_present_shortcut()

    def open_pdf_shortcut(self, _event=None):
        if not (self._running or self._opening) and self._readiness.actions["open_pdf"].enabled:
            self.open_selected_pdf()
        return "break"

    def generate_and_present_shortcut(self, _event=None):
        if self.publish_page.present_button.instate(["!disabled"]):
            self.start_generate_and_present()
        return "break"

    def on_generate_button(self):
        if self._running:
            # A double click on Generate must not cancel the run it just started (critique 2, N22).
            if time.monotonic() - self._run_started_at < CANCEL_GUARD_SECONDS:
                return
            self._cancel.set()
            self.generate_button.state(["disabled"])
            self.publish_page.step_text.set("Cancelling after the current step…")
        else:
            self.start_generation()

    def start_generation(self):
        """Validate on the main thread, then run the generation on a worker thread (F21)."""
        if self._running:
            return
        self.sync_ui_to_state()
        self._outcome = None
        self.update_readiness()
        if not self.generate_button.instate(["!disabled"]):
            return
        is_valid, error_message = self.app_state.is_valid_for_generation()
        if not is_valid:
            self.show_status(error_message)
            return
        self._begin_run()
        self._start_export_worker(self.generate)

    def start_generate_and_present(self):
        """Generate the one selected Presentation's slides incrementally, then present them
        (suite-distribution, "Generate and present one Presentation")."""
        if self._running or self._opening:
            return
        self.sync_ui_to_state()
        self._outcome = None
        self.update_readiness()
        if not self._readiness.actions["present"].enabled:
            return
        state = deepcopy(self.app_state)
        state.export_directory = self.export_dir.get()
        state.update_presentation_only(True)
        state.change_typst_template = False
        is_valid, error_message = state.is_valid_for_generation()
        if not is_valid:
            self.show_status(error_message)
            return
        artifact_root = self.yaml_config.get_artifact_root(state.export_directory)
        self._begin_run()
        self._start_export_worker(self.generate, state, True, artifact_root)

    def _begin_run(self):
        self._running = True
        self._run_started_at = time.monotonic()
        self._cancel = threading.Event()
        page = self.publish_page
        self.generate_button.config(text="Cancel")
        self._start_progress()
        page.status_text.set("Generating…")
        page.show_progress(True)
        self.log_text.heading("Generate")
        self.update_readiness()

    # Progress of a generation (suite-distribution, "Show the progress of a desktop generation"):
    # the bar and the step line follow the export's steps and move on between them.
    PROGRESS_TICK_MS = 250

    def _start_progress(self):
        self._stop_progress()
        self._run_step = None
        self._step_started_at = self._progress_started_at = time.monotonic()
        self.progress["value"] = 0
        self.publish_page.step_text.set("Starting…")
        self._progress_job = self.after(self.PROGRESS_TICK_MS, self._tick_progress)

    def _stop_progress(self):
        job = getattr(self, "_progress_job", None)
        if job is not None:
            self.after_cancel(job)
        self._progress_job = None

    def _raise_progress(self, percent):
        """The bar moves only forwards during a run."""
        self.progress.configure(value=max(float(self.progress["value"]), percent))

    def _show_run_step(self, step):
        self._run_step = step
        self._step_started_at = time.monotonic()
        self._show_progress_now()

    def _cancelling(self):
        return self._running and self._cancel is not None and self._cancel.is_set()

    def _show_progress_now(self):
        step = self._run_step
        if step is None:
            return
        now = time.monotonic()
        self._raise_progress(step_bar(step, now - self._step_started_at))
        if not self._cancelling():
            self.publish_page.step_text.set(step_line(step, now - self._progress_started_at))

    def _tick_progress(self):
        self._progress_job = None
        self._show_progress_now()
        if self._running or self._opening:
            self._progress_job = self.after(self.PROGRESS_TICK_MS, self._tick_progress)

    def _finish_run(self, outcome, action=None):
        self._stop_progress()
        self._running = False
        self.generate_button.config(text="Generate")
        self.publish_page.show_progress(False)
        self.show_status(outcome, action)
        self.update_readiness()

    def _show_problems(self, groups, finished_at=None, failed=False):
        """Show the latest run's problems and their number in the Problems tab label (F7)."""
        from collections import Counter
        # Per Lecture for the list rows (suite-distribution, "Show the state of each Lecture").
        self._row_problems = Counter(f"{d.graph_uuid}/{d.publication_uuid}" for diagnostics in groups.values()
                                     for d in diagnostics if d.severity in ("error", "warning"))
        self._refresh_row_states()
        self.problem_list.show(groups, finished_at=finished_at, failed=failed)
        count = len(self.problem_list.entries)
        self.notebook.tab(self.problem_list, text=f"Problems ({count})" if count else "Problems")
        # The latest run for the tray: its errors, warnings and whether it failed.
        severities = [view.severity for _diagnostic, view in self.problem_list.entries.values()]
        self._last_run = (severities.count("error"), severities.count("warning"), failed)
        self._update_tray()
        return count

    def _start_export_worker(self, target, *args):
        """Keep Generate and Preview progress independent of Tk while publishing.

        Even after() waits for the Tk thread. That thread can be reading the
        same output whose lock the worker holds during the final graph check.
        """
        updates = SimpleQueue()

        def post(callback, *values, **kwargs):
            updates.put(partial(callback, *values, **kwargs))

        def work():
            try:
                target(post, *args)
            finally:
                updates.put(None)

        def drain():
            # Only poll during this run. Finish in order, even after an error.
            for _ in range(100):
                try:
                    callback = updates.get_nowait()
                except Empty:
                    self.after(25, drain)
                    return
                if callback is None:
                    return
                try:
                    callback()
                except Exception:
                    self.report_callback_exception(*sys.exc_info())
            self.after(0, drain)

        worker = threading.Thread(target=work, daemon=True)
        worker.start()
        self.after(0, drain)
        return worker

    def generate(self, on_main, state=None, then_present=False, artifact_root=None):
        """Generate the selection or run Generate and Present with a frozen state."""
        cancel = self._cancel if self._cancel is not None else threading.Event()

        def log(message):
            on_main(self.log_text.insert, tk.END, message)

        def progress_callback(percent, log_message):
            # Raw messages go to the Log; the step line shows the steps (``_show_run_step``).
            on_main(self._raise_progress, percent)
            if log_message:
                log(log_message + "\n")
                if log_message.startswith("Presentation template:"):
                    on_main(self.effective_template_text.set,
                            "Slides template:" + log_message.removeprefix("Presentation template:"))

        def finish(outcome, groups=None, *, finished_at=None, select_problems=False, refresh=False,
                   failed=False, log_line=None):
            action = None
            if groups is not None:
                count = self._show_problems(groups, finished_at, failed=failed)
                outcome = outcome.format(problems=f"{count} problem{'' if count == 1 else 's'}" if count else "no problems")
                if select_problems:
                    self.notebook.select(self.problem_list)
                if count:
                    action = ("Show problems", lambda: self.show_tab("problems"))
            if failed:
                action = ("Show Log", lambda: self.show_tab("log"))
            # Each run's Log section ends with its outcome (critique 2, N46).
            self.log_text.outcome(log_line or outcome)
            self._finish_run(outcome, action)
            if refresh:
                self.refresh_artifacts()

        def at():
            return datetime.now().strftime("%H:%M:%S")

        try:
            if state is not None:
                results = self.uiCalls.generate_incremental(progress_callback, app_state=state, cancel=cancel,
                                                            steps=lambda step: on_main(self._show_run_step, step))
            else:
                results = self.uiCalls.generate(progress_callback, cancel=cancel,
                                                steps=lambda step: on_main(self._show_run_step, step))
            if self.live_server_ui.is_live_server_running():
                # The manifest server observes committed pointer changes.
                log("Live server reload triggered.\n")
            try:
                if trigger_registered_reload():
                    log("Detached presentation server reload triggered.\n")
            except Exception as e:
                log(f"Detached presentation server reload failed: {str(e)}\n")

        except PreflightError as e:
            when = at()
            on_main(finish, f"Stopped at {when}: {{problems}} prevented the run. See Problems.",
                    _problem_groups(e.report.diagnostics), finished_at=when, select_problems=True)
            return
        except Exception as e:
            if cancel.is_set():
                log("Cancelled.\n")
                on_main(finish, f"Cancelled at {at()}. Lectures finished before the cancel are kept.",
                        refresh=True)
                return
            # A plain summary in the Log; the traceback stays behind "technical details" (F20).
            # The status line names the cause in interface words (critique 2, N10).
            typst_message = _extract_typst_human_error(e)
            message = (typst_message or str(e) or type(e).__name__).strip()
            on_main(self.log_text.details, "Generation failed: " + message, traceback.format_exc())
            when = at()
            on_main(finish, f"Failed at {when}. {describe_failure(e)}", {}, finished_at=when, failed=True,
                    log_line=f"Failed at {when}")
            if not typst_message:
                traceback.print_exc()
            return

        diagnostics = [d for result in (results or ())
                       for d in getattr(getattr(result, "report", None), "diagnostics", ())]
        groups = _problem_groups(diagnostics)
        when = at()

        def complete():
            # Check Cancel again on Tk and hand off without yielding to another action.
            outcome = presentation_outcome(cancelled=cancel.is_set(), diagnostics=diagnostics) if then_present else None
            if outcome == "cancelled":
                finish(f"Cancelled at {when}.", refresh=True)
                return
            if outcome == "failed":
                finish(f"Stopped at {when}: {{problems}} prevented the run. See Problems.",
                       groups, finished_at=when, select_problems=True)
                return
            finish(f"Completed at {when} · {{problems}}", groups, finished_at=when, refresh=True)
            if outcome == "present":
                self.present_identity(state.selected_presentations[0], state.export_directory, artifact_root)

        on_main(complete)

    def _set_clipboard(self, text):
        self.clipboard_clear()
        self.clipboard_append(text)


    def refresh_artifacts(self):
        self.uiCalls.processor()
        if hasattr(self, "workspaces") and self.workspaces.artifact_choice:
            self.workspaces.filter_artifacts()
            return
        self.artifacts_page.store=self.uiCalls.artifact_store
        # Completion already refreshed the affected entries once; the Tk event
        # loop only rebuilds the view.
        self.artifacts_page.refresh(full=False)

    def start_open_selected_presentation(self):
        """Present: read the selection on the main thread, open the presentation on a worker."""
        if self._running or self._opening:
            return
        self.sync_ui_to_state()
        selected = list(self.app_state.selected_presentations or [])
        export_dir = self.export_dir.get()
        if len(selected) != 1 or not export_dir:
            self.update_readiness()
            return
        self.present_identity(selected[0], export_dir)

    def present_identity(self, identity, export_dir, artifact_root=None, workspace_context=None):
        """The one Present command of the main window, for the Publish footer and the Artifacts tab
        (suite-distribution, "Present the generated slides")."""
        if self._opening or self._running:
            return
        self._begin_opening("present", "Opening the presentation…")
        self.log_text.heading("Present")
        self._presenting_candidate = self._publication_title(identity)
        threading.Thread(
            target=self.open_selected_presentation_window, args=(identity, export_dir, artifact_root) + ((workspace_context,) if workspace_context else ()), daemon=True
        ).start()

    def _publication_title(self, identity):
        """The label of ``identity`` in the loaded selection, or ``None``."""
        try:
            return self._view_selection.option(getattr(identity, "key", identity)).label
        except Exception:
            return None

    def _presented(self):
        self._presenting_title = getattr(self, "_presenting_candidate", None)

    def open_selected_pdf(self):
        action = self._pdf_action()
        if action is None:
            self.update_readiness()
            return
        self._open_path(str(action.path))

    def _open_path(self, path):
        error = open_with_system_default(path)
        if error:
            self.show_status(error)

    def start_preview_selected_presentation(self):
        if self._running or self._opening:
            return
        self.sync_ui_to_state()
        state = deepcopy(self.app_state)
        state.export_directory = self.export_dir.get()
        if len(state.selected_presentations) != 1 or not state.export_directory:
            self.update_readiness()
            return

        self._begin_opening("preview", "Opening the preview…")
        self.log_text.heading("Preview")
        self._start_export_worker(self.preview_selected_presentation_window, state)

    def _begin_opening(self, action, status):
        self._opening = action
        self.update_readiness()
        self.show_status(status)

    def _end_opening(self):
        self._stop_progress()
        self._opening = None
        self.publish_page.show_progress(False)
        self.update_readiness()

    def _show_preview_step(self, percent, message):
        page = self.publish_page
        if not page.progress_frame.winfo_manager():
            self._start_progress()
            page.show_progress(True)
        self._raise_progress(percent)

    def preview_selected_presentation_window(self, on_main, state):
        identity = state.selected_presentations[0]

        def progress_callback(percent, message):
            # The first Preview's generation shows its steps like a run (critique 2, F7).
            on_main(self._show_preview_step, percent, message)
            if message:
                on_main(self.log_text.insert, tk.END, message + "\n")

        # A first Preview needs a generation in this session. A matching
        # automatic export can supply it without a competing job reservation.
        previewed = getattr(self, "_previewed", None)
        if previewed is None:
            previewed = self._previewed = set()
        try:
            artifact_root = self.yaml_config.get_artifact_root(state.export_directory)
            available = committed_generation(artifact_root, identity, allow_missing=True,
                                             output_directory=state.export_directory) is not None
            needs_generation = identity not in previewed or not available
            automatic = getattr(self, "auto_generator", None)
            if needs_generation and automatic is not None and automatic.wait_for_presentation(
                    state, lambda: progress_callback(0, "Waiting for Auto-generate to publish the Presentation.")):
                committed_generation(artifact_root, identity, output_directory=state.export_directory)
                needs_generation = False
            if needs_generation:
                progress_callback(0, "Generating Presentation for preview.")
                results = self.uiCalls.generate_for_preview(
                    identity, progress_callback, state,
                    steps=lambda step: on_main(self._show_run_step, step))
                warnings = _problem_groups(d for result in results for d in result.report.diagnostics)
                on_main(self._show_problems, warnings)
                on_main(self.refresh_artifacts)
                committed_generation(artifact_root, identity, output_directory=state.export_directory)

            if self.export_dir.get() != state.export_directory or self.yaml_config.get_artifact_root(self.export_dir.get()) != artifact_root:
                raise ValueError("The export directory changed. Select Preview again.")
            message = self.live_server_ui.preview_presentation(
                identity, self.yaml_config.config, state.preview_destination)
            on_main(previewed.add, identity)
            on_main(self.live_server_ui.update_live_server_status)
            on_main(self.log_text.insert, tk.END, f"{message} ({identity})\n")
            on_main(self.show_status, message)
        except PreflightError as error:
            on_main(self._show_problems, _problem_groups(error.report.diagnostics))
            on_main(self.show_status, "Preview stopped: problems prevented it. See Problems.")
            on_main(self.notebook.select, self.problem_list)
        except Exception as error:
            message = str(error)
            on_main(self.log_text.details, f"Preview failed: {message}", traceback.format_exc())
            on_main(self.show_status, failure("Preview", error), ("Show Log", lambda: self.show_tab("log")))
        finally:
            on_main(self._end_opening)

    def open_selected_presentation_window(self, identity, export_dir, artifact_root=None, workspace_context=None):
        """Worker body of Present: only ``after`` touches Tk (F21, F39)."""
        try:
            from app.presentation.opening import open_detached_presentation
            artifact_root = artifact_root or self.yaml_config.get_artifact_root(export_dir)
            stale = self._slides_out_of_date(artifact_root, identity, export_dir)
            config = self.yaml_config.config
            if hasattr(self, "workspaces"):
                config = self.workspaces.opening(identity, export_dir, config, artifact_root, workspace_context)
            open_detached_presentation(artifact_root, identity, config,
                                       output_directory=export_dir,
                                       enabled_runtimes=self.yaml_config.get_artifact_enabled_runtimes())
        except Exception as error:
            message = str(error) or type(error).__name__
            self.after(0, self.log_text.details, f"Present failed: {message}", traceback.format_exc())
            self.after(0, self.show_status, failure("Present", error), ("Show Log", lambda: self.show_tab("log")))
        else:
            if stale:
                # Recorded as out of date: say so and offer the combined action (critique 2, N12).
                message = "Presentation opened. Its slides are out of date."
                action = ("Generate and Present", partial(self._regenerate_presented, identity, export_dir, artifact_root))
            else:
                message, action = "Presentation opened in the browser.", None
            self.after(0, self.log_text.insert, tk.END, message + "\n")
            self.after(0, self.show_status, message, action)
            self.after(0, self._presented)
            self.after(0, self.update_presentation_server_status)
        finally:
            self.after(0, self._end_opening)

    def _regenerate_presented(self, identity, directory, root):
        key = getattr(identity, "key", identity)
        if (self.publish_type.get() != "presentation" or self.app_state.selected_presentations != [key]
                or self.export_dir.get() != str(directory) or self.yaml_config.get_artifact_root(directory) != root
                or not self.connection_status):
            title = self._publication_title(identity) or "the displayed Presentation"
            self.show_tab("publish")
            self.show_status(f"Connect to Logseq and select only {title} in {directory} to update its slides.")
            return
        self.start_generate_and_present()

    @staticmethod
    def _slides_out_of_date(artifact_root, identity, export_dir):
        """Whether the latest generation records its slides as ``stale``; ``False`` when unknown."""
        try:
            generation = committed_generation(artifact_root, identity, allow_missing=True, output_directory=export_dir)
            return generation is not None and generation.manifest["targets"]["presentation"]["status"] == "stale"
        except Exception:
            return False

    # ------------------------------------------------------------------ #
    # Navigation
    # ------------------------------------------------------------------ #

    TABS = ("publish", "artifacts", "problems", "log", "workspaces")

    def show_tab(self, name):
        pages = {"publish": self.main_frame, "workspaces": self.workspaces, "artifacts": self.artifacts_tab,
                 "problems": self.problem_list, "log": self.log_frame}
        self.notebook.select(pages[name])

    def _on_tab_changed(self, _event=None):
        if self.notebook.select() == str(self.artifacts_tab):
            self.artifacts_page.refresh()

    def _show_configuration_issues(self, issues):
        """Replace, hide or remove the configuration banner (suite-distribution, "Keep the configuration banner current")."""
        if self.configuration_notice is not None:
            self.configuration_notice.destroy()
            self.configuration_notice = None
        if not issues or self._banner_dismissed:
            return
        self.configuration_notice = ConfigurationBanner(
            self, issues, open_settings=self.edit_config, show_log=lambda: self.show_tab("log"),
            dismiss=self.dismiss_configuration_banner)
        self.configuration_notice.pack(fill="x", padx=8, pady=(6, 0), before=self.notebook)

    def dismiss_configuration_banner(self):
        """Hide the banner until the next start; the Log keeps the issues."""
        self._banner_dismissed = True
        self._show_configuration_issues([])

    def update_configuration_banner(self):
        """Validate the saved settings again and show what is still wrong."""
        try:
            issues = self.yaml_config.revalidate()
        except Exception as error:  # the banner must never block Settings
            issues = [ConfigurationIssue.from_text(f"The settings cannot be checked again ({type(error).__name__}).")]
        self._show_configuration_issues(issues)

    # ------------------------------------------------------------ colour scheme

    def _start_colour_scheme_watch(self):
        from app.ui import system_appearance
        if self._stop_watch is None:
            self._stop_watch = system_appearance.watch(self._report_system_preference)

    def _stop_colour_scheme_watch(self):
        stop, self._stop_watch = self._stop_watch, None
        if stop is not None:
            stop()

    def _report_system_preference(self, preference):
        """Called on the watch's reader thread: hand the preference to the main thread."""
        if getattr(self, "stop_thread", False):
            return
        try:
            self.after(0, self._on_system_preference, preference)
        except (RuntimeError, tk.TclError):
            pass  # The main loop has ended (window closed).

    def _on_system_preference(self, preference):
        self.system_preference = preference
        if self.yaml_config.colour_scheme() == "system":
            self._apply_colour_scheme()

    def _apply_colour_scheme(self):
        """Recolour the open windows for the saved setting and the desktop's preference."""
        from app.ui import system_appearance, theme
        setting = self.yaml_config.colour_scheme()
        if setting == "system":
            if self._stop_watch is None:
                # The desktop may have changed while a fixed scheme was set.
                self.system_preference = system_appearance.read_preference()
            self._start_colour_scheme_watch()
        else:
            self._stop_colour_scheme_watch()
        theme.use_scheme(self, system_appearance.resolve(setting, self.system_preference))

    # ------------------------------------------------------------------ #
    # Tray icon (add-tray-icon; suite-distribution, "Show the application state in the system tray")
    # ------------------------------------------------------------------ #

    TRAY_CHECK_MS = 5000  # how often a window hidden in the tray checks that the tray is still there

    def _create_tray(self):
        from app.ui import tray_icon
        if not self.yaml_config.flag("tray-icon") or getattr(self, "tray", None) is not None:
            return
        try:
            self.tray = tray_icon.TrayIcon(self, on_activate=self.toggle_window, on_menu=self._post_tray_menu)
        except tk.TclError as error:
            self.tray = None
            self.log_text.insert(tk.END, f"The tray icon could not be created: {error}\n")
            return
        self._update_tray()

    def _destroy_tray(self, show_window=True):
        self._stop_tray_check()
        tray, self.tray = getattr(self, "tray", None), None
        if tray is not None:
            tray.destroy()
            if show_window and self.state() == "withdrawn":
                self.show_window()

    def _apply_tray_setting(self):
        if self.yaml_config.flag("tray-icon"):
            self._create_tray()
        else:
            self._destroy_tray()

    def _tray_input(self):
        from app.ui.tray_state import TrayInput
        status = self.auto_generator.status
        auto = "off" if status == "disabled" else "generating" if status == "generating" else "watching"
        last_run = getattr(self, "_last_run", None)
        errors, warnings, failed = last_run or (0, 0, False)
        return TrayInput(connected=bool(self.connection_status), auto_generate=auto, running=self._running,
                         errors=errors, warnings=warnings, failed=failed, ran=last_run is not None)

    def _update_tray(self):
        if getattr(self, "tray", None) is None:
            return
        from app.ui.tray_state import tray_state
        self.tray.show(tray_state(self._tray_input()))

    def toggle_window(self):
        """The tray icon's left click: show a hidden or minimized window, otherwise hide it."""
        if self.state() in ("withdrawn", "iconic"):
            self.show_window()
        elif self.tray is not None and self.tray.docked():
            self._hide_in_tray()
        else:
            self.iconify()

    def show_window(self):
        self._stop_tray_check()
        self.deiconify()
        self.lift()

    def _hide_in_tray(self):
        """Hide the window; only while a tray shows the icon, so the window can always come back."""
        self.withdraw()
        self._tray_check = self.after(self.TRAY_CHECK_MS, self._check_tray)

    def _check_tray(self):
        """While the window is hidden, show it again if the tray went away ("Minimize the main window to the tray")."""
        self._tray_check = None
        if self.state() != "withdrawn":
            return
        if self.tray is None or not self.tray.docked():
            self.show_window()
        else:
            self._tray_check = self.after(self.TRAY_CHECK_MS, self._check_tray)

    def _stop_tray_check(self):
        check, self._tray_check = getattr(self, "_tray_check", None), None
        if check is not None:
            try:
                self.after_cancel(check)
            except tk.TclError:
                pass

    def _on_unmap(self, event):
        """Minimize to the tray: a minimized main window leaves the task bar while a tray shows the icon."""
        if event.widget is not self or self.state() != "iconic":
            return
        if self.yaml_config.flag("minimize-to-tray") and getattr(self, "tray", None) is not None \
                and self.tray.docked():
            self._hide_in_tray()

    def after_automatic_run(self, failed):
        """suite-distribution, "Bring the window forward when an automatic update has problems"."""
        if not self.yaml_config.flag("show-window-on-problems") or self.state() not in ("withdrawn", "iconic"):
            return
        errors = (getattr(self, "_last_run", None) or (0, 0, False))[0]
        if failed:
            tab = "log"
        elif errors:
            tab = "problems"
        else:
            return
        self.show_window()
        self.show_tab(tab)

    def _tray_menu(self):
        """The tray menu, built when it opens so that its entries follow the window's state."""
        from app.ui.tray_state import tray_state
        old = getattr(self, "_tray_menu_widget", None)
        if old is not None:
            old.destroy()
        menu = self._tray_menu_widget = tk.Menu(self, tearoff=0)
        menu.add_command(label=tray_state(self._tray_input()).tooltip, state="disabled")
        menu.add_separator()
        hidden = self.state() in ("withdrawn", "iconic")
        menu.add_command(label="Show window" if hidden else "Hide window", command=lambda: self.toggle_window())
        readiness = getattr(self, "_readiness", None)
        ready = readiness is not None and readiness.actions["generate"].enabled
        busy = self._running or self._opening
        menu.add_command(label="Generate", command=lambda: self.start_generation(),
                         state="normal" if ready and not busy else "disabled")
        auto_on = bool(self.publish_page.auto_generate_var.get())
        self._tray_auto_var = tk.BooleanVar(master=self, value=auto_on)
        menu.add_checkbutton(label="Auto-generate on change", variable=self._tray_auto_var,
                             command=lambda: self.toggle_auto_generate(),
                             state="normal" if auto_on or ready else "disabled")
        self._tray_problems_var = tk.BooleanVar(master=self, value=self.yaml_config.flag("show-window-on-problems"))
        menu.add_checkbutton(label="Show the window when an automatic update has problems",
                             variable=self._tray_problems_var, command=self._set_show_window_on_problems)
        menu.add_separator()
        menu.add_command(label="Settings…", command=self._settings_from_tray)
        menu.add_command(label="Quit", command=lambda: self.on_closing())
        return menu

    def _post_tray_menu(self):
        menu = self._tray_menu()
        try:
            menu.tk_popup(*self.winfo_pointerxy())
        finally:
            menu.grab_release()

    def _set_show_window_on_problems(self):
        self.yaml_config.set_flag("show-window-on-problems", self._tray_problems_var.get())
        self.yaml_config.save_config()

    def _settings_from_tray(self):
        self.show_window()
        self.edit_config()

    def edit_config(self, page=None):
        def save_callback():
            self.yaml_config.save_config()
            self._apply_colour_scheme()
            self._apply_tray_setting()
            self.update_configuration_banner()
            # Settings holds the default output folder; the folder chosen here stays (F6).
            if not self.export_dir.get():
                self.export_dir.set(self.yaml_config.config["output-dir"])
            if self.connection_status:self._load_selection()
            # Reload auto-generator watcher configuration
            threading.Thread(target=self.auto_generator.reload_config,daemon=True).start()

        if self._stop_watch is None:
            # A fixed colour scheme does not watch the desktop; read it now for "Match system (currently …)".
            from app.ui import system_appearance
            self.system_preference = system_appearance.read_preference()
        tray = getattr(self, "tray", None)
        editor = ConfigEditor(self, self.yaml_config, save_callback, system_preference=self.system_preference,
                              tray_found=tray.docked() if tray is not None else None)
        if page == "presentation":
            # The Artifacts tab's Change…: the runtime choice lives only in Settings (F35).
            editor._focus_field(page, editor.artifact_runtime_listbox)
        elif page:
            editor.show_page(page)
        return editor

    def preview_choices(self, parent):
        menu = tk.Menu(parent, tearoff=False)
        for label, value in (("Single Window", "single-window"), ("Browser", "browser")):
            menu.add_radiobutton(label=label, variable=self.preview_destination, value=value,
                                 command=self._remember_preview_destination)
        return menu

    def _remember_preview_destination(self):
        self.app_state.preview_destination = self.preview_destination.get()
        if not self.uiCalls.save_state():
            self.show_status("Could not save the Preview choice. It applies only to this session.")

    def _publish_command(self, menu, name, label, command, shortcut=""):
        menu.add_command(label=label, command=command, accelerator=shortcut)
        self.publish_entries.append((menu, menu.index("end"), name))

    def add_present_choices(self, menu):
        self._publish_command(menu, "present", "Generate and Present",
                              self.generate_and_present_shortcut, "Ctrl+Shift+Enter")
        self._publish_command(menu, "present_existing", "Present existing slides",
                              self.start_open_selected_presentation)

    def create_menu(self):
        """Window menu bar with accelerators (design, "Main window structure")."""
        menubar = tk.Menu(self)
        file_menu = tk.Menu(menubar, tearoff=0)
        file_menu.add_command(label="Settings…", accelerator="Ctrl+,", command=self.edit_config)
        file_menu.add_separator()
        file_menu.add_command(label="Quit", accelerator="Ctrl+Q", command=self.on_closing)
        view_menu = tk.Menu(menubar, tearoff=0)
        for number, (name, label) in enumerate(zip(self.TABS, ("Publish", "Artifacts", "Problems", "Log", "Workspaces")), 1):
            view_menu.add_command(label=label, accelerator=f"Ctrl+{number}", command=lambda n=name: self.show_tab(n))
            self.bind(f"<Control-Key-{number}>", lambda _e, n=name: self.show_tab(n))
        logseq_menu = tk.Menu(menubar, tearoff=0)
        logseq_menu.add_command(label="Refresh", accelerator="F5", command=self.refresh_from_logseq)
        logseq_menu.add_command(label="Reload schema", command=self.reload_schema_from_logseq)
        logseq_menu.add_command(label="Connection details…", command=self.on_connection_status_click)
        # The footer actions with their shortcuts (F38); update_readiness keeps the states.
        self.publish_menu = publish_menu = tk.Menu(menubar, tearoff=0)
        self.publish_entries = []
        self._publish_command(publish_menu, "generate", "Generate", self.generate_shortcut, "Ctrl+Enter")
        self._publish_command(publish_menu, "preview", "Preview", self.preview_shortcut, "Ctrl+P")
        self._publish_command(publish_menu, "present", "Present", self.present_shortcut, "Ctrl+Shift+P")
        self._publish_command(publish_menu, "open_pdf", "Open PDF", self.open_selected_pdf, "Ctrl+O")
        publish_menu.add_separator()
        publish_menu.add_cascade(label="Preview destination", menu=self.preview_choices(publish_menu))
        self.add_present_choices(publish_menu)
        help_menu = tk.Menu(menubar, tearoff=0)
        help_menu.add_command(label="Keyboard shortcuts", command=self.show_shortcuts)
        help_menu.add_command(label="Set up the Logseq HTTP API…", command=self.show_logseq_setup)
        help_menu.add_command(label="Third-party licenses", command=self.show_licenses)
        help_menu.add_command(label="About Logseq Lecturer", command=self.show_about)
        for label, menu in (("File", file_menu), ("Publish", publish_menu), ("View", view_menu),
                            ("Logseq", logseq_menu), ("Help", help_menu)):
            menubar.add_cascade(label=label, menu=menu, underline=0)
        self.config(menu=menubar)
        self.bind("<Control-comma>", lambda _e: self.edit_config())
        self.bind("<Control-q>", lambda _e: self.on_closing())
        self.bind("<F5>", lambda _e: self.refresh_from_logseq())
        self.bind("<Control-p>", self.preview_shortcut)
        self.bind("<Control-P>", self.present_shortcut)
        self.bind("<Control-Shift-p>", self.present_shortcut)
        self.bind("<Control-o>", self.open_pdf_shortcut)
        self.bind("<Control-O>", self.open_pdf_shortcut)
        self.bind("<Control-Shift-Return>", self.generate_and_present_shortcut)
        self.bind("<Control-Shift-KP_Enter>", self.generate_and_present_shortcut)

    def create_header(self):
        """Logo, graph name and the status items for Logseq and both servers."""
        from app.ui.status_item import StatusItem
        header = ttk.Frame(self, padding=(12, 8, 12, 6))
        header.pack(fill="x")
        self._logo = tk.PhotoImage(
            master=self, file=os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "lecturer.svg"),
            format="svg -scaletoheight %d" % round(22 * float(self.tk.call("tk", "scaling")) * 72 / 96),
        )
        ttk.Label(header, image=self._logo).pack(side="left", padx=(0, 8))
        self.context_header = ttk.Frame(header)
        self.context_header.pack(side="left")
        self.graph_label = ttk.Label(self.context_header, text="Graph: not connected", style="Section.TLabel")
        self.graph_label.pack(anchor="w")
        # Named for what runs, not for the Lecture type (critique 2, N13, N48).
        self.presentation_status = StatusItem(header, "Presenting")
        self.preview_status = StatusItem(header, "Preview server")
        self.logseq_status = StatusItem(header, "Logseq")
        for item in (self.presentation_status, self.preview_status, self.logseq_status):
            item.pack(side="right", padx=(4, 0))
        self._show_logseq_status("off", "disconnected")
        self._show_presentation_status(None)
        ttk.Separator(self).pack(fill="x")

    def _show_logseq_status(self, state, text):
        connected = state in ("ok", "warn")
        self.logseq_status.set(state, text)
        self.logseq_status.set_actions([
            ("Connection details…", self.on_connection_status_click, True),
            ("Refresh", self.refresh_from_logseq, connected),
            ("Reload schema", self.reload_schema_from_logseq, connected),
            None,
            ("Settings…", self.edit_config, True),
        ])

    def _show_preview_status(self, running, url):
        ui = self.live_server_ui if hasattr(self, "live_server_ui") else None
        self.preview_status.set("ok" if running else "off", "running" if running else "idle")
        self.preview_status.set_actions([
            ("Stop preview server" if running else "Start preview server",
             (ui.stop_live_server if running else ui.start_live_server) if ui else (lambda: None), ui is not None),
            ("Open in browser", ui.open_in_browser if ui else (lambda: None), bool(running)),
            ("Copy URL", ui.copy_server_url if ui else (lambda: None), bool(running)),
        ])

    def _show_presentation_status(self, server):
        running = server is not None
        title = getattr(self, "_presenting_title", None)
        self.presentation_status.set("ok" if running else "off", (title or "running") if running else "no")
        self.presentation_status.set_actions([
            ("Open in browser", self.on_presentation_server_click, running),
            ("Copy URL", self.copy_presentation_server_url, running),
            ("Reload", self.reload_presentation_server, running),
            ("Stop server", self.stop_presentation_server, running),
        ])

    def refresh_from_logseq(self):
        if self.connection_status:
            self._load_selection()
            return
        # Disconnected, F5 checks the connection at once instead of waiting for the next check (critique 2, N21).
        self.show_status("Checking the connection to Logseq…")

        def check():
            try:
                connected = bool(self.uiCalls.is_connected())
            except Exception:
                connected = False
            self.after(0, self._connection_checked, connected)
        threading.Thread(target=check, daemon=True).start()

    def _connection_checked(self, connected):
        if connected:
            self.connection_status = True
            self.on_connection_status_changed(True)
            self.show_status("Connected to Logseq.")
        else:
            url = self.yaml_config.config.get("logseq", {}).get("url", "") or "its configured address"
            self.show_status(f"Logseq is not reachable at {url}. The app keeps trying; "
                             "Help › Set up the Logseq HTTP API… explains the setup.")

    def show_logseq_setup(self):
        """Help › Set up the Logseq HTTP API…: the connection steps of the user guide, in the app."""
        existing = getattr(self, "help_dialog", None)
        if existing is not None and existing.winfo_exists():
            existing.lift()
            return
        url = self.yaml_config.config.get("logseq", {}).get("url", "")
        dialog = self.help_dialog = tk.Toplevel(self)
        dialog.title("Set up the Logseq HTTP API")
        if self.winfo_viewable():
            dialog.transient(self)
        body = ttk.Frame(dialog, padding=16)
        body.pack(fill="both", expand=True)
        ttk.Label(body, text="Connect the Lecturer app to Logseq", style="Section.TLabel").pack(anchor="w")
        steps = (
            "1. Open a DB graph in Logseq 2.x and keep it open.",
            "2. Enable the Logseq HTTP API server in Logseq and create an authorization token there.",
            "3. In Settings › Connection, enter the server address and the token."
            + (f" The app now uses {url}." if url else ""),
            "4. Choose Logseq › Refresh (F5). The Logseq status in the header then reads \"connected\".",
        )
        for step in steps:
            ttk.Label(body, text=step, wraplength=520, justify="left").pack(anchor="w", pady=(8, 0))
        buttons = ttk.Frame(body)
        buttons.pack(fill="x", pady=(16, 0))

        def open_connection():
            dialog.destroy()
            self.edit_config("connection")
        ttk.Button(buttons, text="Close", command=dialog.destroy).pack(side="right")
        ttk.Button(buttons, text="Open Settings › Connection", style="Accent.TButton",
                   command=open_connection).pack(side="right", padx=(0, 8))
        dialog.bind("<Escape>", lambda _e: dialog.destroy())

    def show_shortcuts(self):
        """Help › Keyboard shortcuts: every shortcut of the main window in one table."""
        from app.ui.shortcuts import SHORTCUTS
        existing = getattr(self, "shortcuts_dialog", None)
        if existing is not None and existing.winfo_exists():
            existing.lift()
            return existing
        dialog = self.shortcuts_dialog = tk.Toplevel(self)
        dialog.title("Keyboard shortcuts")
        if self.winfo_viewable():
            dialog.transient(self)
        body = ttk.Frame(dialog, padding=16)
        body.pack(fill="both", expand=True)
        table = dialog.table = ttk.Treeview(body, columns=("keys", "action"), show="headings",
                                            height=len(SHORTCUTS), selectmode="none")
        table.heading("keys", text="Keys", anchor="w")
        table.heading("action", text="Action", anchor="w")
        table.column("keys", width=150, stretch=False)
        table.column("action", width=380)
        for keys, action in SHORTCUTS:
            table.insert("", "end", values=(keys, action))
        table.pack(fill="both", expand=True)
        ttk.Button(body, text="Close", command=dialog.destroy).pack(anchor="e", pady=(12, 0))
        dialog.bind("<Escape>", lambda _e: dialog.destroy())
        return dialog

    def show_licenses(self):
        from app.ui.licenses import show_licenses
        return show_licenses(self)

    def show_about(self):
        tk.messagebox.showinfo("About Logseq Lecturer", f"Logseq Lecturer {_app_version()}", parent=self)

    def set_icon(self):
        # do later
        # https://pythonassets.com/posts/window-icon-in-tk-tkinter/
        path = os.path.abspath(__file__)
        small_icon_path = os.path.join(os.path.dirname(path), "assets", "icon16.png")
        large_icon_path = os.path.join(os.path.dirname(path), "assets", "icon64.png")

        icon_small = tk.PhotoImage(file=small_icon_path)
        icon_large = tk.PhotoImage(file=large_icon_path)
        self.wm_iconphoto(False, icon_large, icon_small)

    def _auto_start_live_server_if_configured(self):
        """Start the live server automatically when configured to do so."""
        if not self.yaml_config.config.get("auto-start-live-server", False):
            return

        export_dir = self.export_dir.get()
        if not export_dir:
            self.log_text.insert(
                tk.END, "Auto-start live server skipped: no export directory selected.\n"
            )
            return

        if not os.path.exists(export_dir):
            self.log_text.insert(
                tk.END,
                f"Auto-start live server skipped: export directory not found ({export_dir}).\n",
            )
            return

        if self.live_server_ui.is_live_server_running():
            return

        try:
            self.live_server_ui.start_live_server()
        except Exception as e:
            self.log_text.insert(
                tk.END, f"Auto-start live server failed: {str(e)}\n"
            )





    def on_presentation_server_click(self, event=None):
        server = get_registered_server(self.yaml_config.get_artifact_root(self.export_dir.get()), output_directory=self.export_dir.get())
        if not server:
            self.update_presentation_server_status()
            return
        try:
            import webbrowser

            webbrowser.open(server["url"])
        except Exception as e:
            self.log_text.insert(
                tk.END, f"Error opening presentation server URL: {str(e)}\n"
            )

    def copy_presentation_server_url(self, menu=None):
        server = get_registered_server(self.yaml_config.get_artifact_root(self.export_dir.get()), output_directory=self.export_dir.get())
        if not server:
            self.update_presentation_server_status()
            return
        self.clipboard_clear()
        self.clipboard_append(server["url"])
        self.update()
        self.log_text.insert(
            tk.END, f"Presentation server URL copied: {server['url']}\n"
        )
        if menu:
            menu.unpost()

    def reload_presentation_server(self, menu=None):
        if trigger_registered_reload():
            self.log_text.insert(tk.END, "Presentation server reload triggered.\n")
        else:
            self.log_text.insert(tk.END, "No running presentation server to reload.\n")
        self.update_presentation_server_status()
        if menu:
            menu.unpost()

    def stop_presentation_server(self, menu=None):
        if stop_registered_server(self.yaml_config.get_artifact_root(self.export_dir.get()), output_directory=self.export_dir.get()):
            self.log_text.insert(tk.END, "Presentation server stopped.\n")
        else:
            self.log_text.insert(tk.END, "No presentation server was running.\n")
        self.update_presentation_server_status()
        if menu:
            menu.unpost()

    def update_presentation_server_status(self):
        self._show_presentation_status(get_registered_server(
            self.yaml_config.get_artifact_root(self.export_dir.get()), output_directory=self.export_dir.get()))

    def on_connection_status_click(self, event=None):
        """Logseq › Connection details…: the status, the address and the last error, with next steps."""
        status = "Connected" if self.connection_status else "Disconnected"
        details = [
            f"Status: {status}",
            f"Logseq URL: {self.yaml_config.config.get('logseq', {}).get('url', '')}",
        ]
        last_error = self.uiCalls.get_last_connection_error()
        if last_error:
            details.extend(["", "Last connection error:", last_error])
        elif self.connection_status:
            details.extend(["", "Last connection check succeeded."])
        else:
            details.extend(["", "No connection error details are currently available."])
        text = "\n".join(details)

        dialog = tk.Toplevel(self)
        dialog.title("Logseq Connection")
        dialog.geometry("640x300")
        if self.winfo_viewable():
            dialog.transient(self)
        body = ttk.Frame(dialog, padding=12)
        body.pack(fill="both", expand=True)
        area = ttk.Frame(body)
        area.pack(fill="both", expand=True)
        text_widget = tk.Text(area, wrap="word", font="TkFixedFont", height=8)
        scrollbar = ttk.Scrollbar(area, orient="vertical", command=text_widget.yview)
        text_widget.configure(yscrollcommand=scrollbar.set)
        scrollbar.pack(side="right", fill="y")
        text_widget.pack(side="left", fill="both", expand=True)
        text_widget.insert("1.0", text)
        text_widget.configure(state="disabled")

        def copy():
            dialog.clipboard_clear()
            dialog.clipboard_append(text)

        def open_settings():
            dialog.destroy()
            self.edit_config("connection")

        def try_again():
            dialog.destroy()
            self.refresh_from_logseq()

        buttons = ttk.Frame(body)
        buttons.pack(fill="x", pady=(12, 0))
        ttk.Button(buttons, text="Close", command=dialog.destroy).pack(side="right")
        ttk.Button(buttons, text="Open Settings › Connection", command=open_settings).pack(side="right", padx=(0, 8))
        ttk.Button(buttons, text="Try again", style="Accent.TButton", command=try_again).pack(side="right", padx=(0, 8))
        ttk.Button(buttons, text="Copy", command=copy).pack(side="left")
        dialog.bind("<Escape>", lambda _e: dialog.destroy())
        return dialog

    def run(self):
        self.connection_thread = threading.Thread(
            target=self.perform_connection_check, daemon=True
        )
        self.connection_thread.start()
        self.mainloop()

    def perform_connection_check(self):
        last_epoch=None
        while not self.stop_thread:
            try:
                connected = self.uiCalls.is_connected(observation_interval=CONNECTION_CHECK_INTERVAL)
                epoch=self.uiCalls.gateway.session.epoch if connected else None
            except Exception:
                connected = False
            # Schedule the GUI update on the main thread
            try:
                if self.connection_status != connected or connected and epoch!=last_epoch:
                    self.after(0, self.on_connection_status_changed, connected)
                    self.connection_status = connected
                    last_epoch=epoch
                # Also update live server status
                self.after(0, self.live_server_ui.update_live_server_status)
                self.after(0, self.update_presentation_server_status)
                # Update auto-generate button state
                self.after(0, self.auto_generate_ui.update_auto_generate_button_state)
                time.sleep(CONNECTION_CHECK_INTERVAL)
            except Exception:
                pass

    def on_connection_status_changed(self, connected):
        if connected:
            self._show_logseq_status("ok", "connected")
            try:
                graph = self.uiCalls.logseq_graph_name()
            except Exception:
                graph = None
            self.graph_label.config(text="Graph: " + (graph or "unknown"))
            self._load_selection()
        else:
            self._selection_loader.invalidate();self._group_loader.invalidate()
            self._view_selection=None
            self._show_logseq_status("error", "disconnected")
            self.graph_label.config(text="Graph: not connected")
            self.publication_list.render_flat((), str, ())
            self.group_list.render_flat((), str, ())
            self.publish_page.show_count("")
            url = self.yaml_config.config.get("logseq", {}).get("url", "") or "its configured address"
            self.publish_page.show_empty(EMPTY_DISCONNECTED.format(url=url), actions=True)
            self.refresh_presentations_button.config(state="disabled")
            self.update_readiness()
        self._update_tray()

    def _selection_load_failed(self,error):
        self.log_text.insert(tk.END,'Could not load lectures: '+str(error)+'\n')
        self._show_logseq_status("warn", "load failed")
        self.publish_page.show_empty("Loading lectures from Logseq failed. "
                                     "Choose Logseq › Refresh (F5) to try again; the Log has the details.")

    def reload_schema_from_logseq(self):
        if not self.connection_status:
            self.log_text.insert(tk.END,'Connect to Logseq before reloading the schema.\n')
            return
        self.log_text.insert(tk.END,'Reloading schema from Logseq…\n')
        self._load_selection(reload_schema=True)

    def _load_selection(self,*,reload_schema=False):
        from app.logseq.selection import NativeSelection
        session=self.uiCalls.gateway.session
        def load():
            if reload_schema:self.uiCalls.reload_schema()
            selection=NativeSelection(self.uiCalls.repository).refresh(include_page_ancestry=True)
            return selection, self.uiCalls.get_desktop_composition_choices()
        def loaded(result):
            self._selection_loaded(result)
            if reload_schema:self.log_text.insert(tk.END,'Schema reloaded from Logseq.\n')
        if self._view_selection is None:
            self.publish_page.show_empty("Loading lectures from Logseq…")
        self._selection_loader.submit(session,load,loaded,self._selection_load_failed)

    def _selection_loaded(self,result):
        selection, (self.themes, self.app_presets, templates) = result
        self.uiCalls.install_selection(selection)
        self._view_selection = selection
        self.workspaces.scan()
        self._show_logseq_status("ok", "connected")
        self.app_state.migrate_theme_selection(self.themes)
        self.presentation_templates = templates["presentation"]
        self.document_templates = templates["document"]
        self.refresh_presentations_button.config(state="normal")
        # Fill list contents
        self.presentation_groups=list(selection.groups)
        self.update_group_listbox()
        self.update_presentation_listbox()
        self.update_override_lists()
        self.update_template_choice(trigger_selection_changed=False)

        # Restore selections from saved state now that data is loaded
        self.restore_selections_when_ready()


    def on_selection_changed(self, event=None, sync_state=True, source="user"):
        """Called when user changes presentation/template selection"""
        if self._restoring_state and sync_state:
            return
        if sync_state:
            self.sync_ui_to_state()
        if hasattr(self, 'effective_template_text'):
            self.effective_template_text.set("Slides template: chosen when you generate")
        if hasattr(self, "auto_generate_ui"):
            self.auto_generate_ui.on_selection_changed()
        if hasattr(self, "live_server_ui"):
            self.live_server_ui.update_live_server_for_new_directory()
        if source != "restore":
            self._outcome = None
        self.update_readiness()

    def on_closing(self):
        self.stop_thread=True
        self._stop_progress()
        self.workspaces.loader.close()
        self.workspaces.operations.shutdown(wait=False,cancel_futures=True)
        self._selection_loader.close();self._group_loader.close()
        # Reopen at this size and place (F40); fit_window keeps it on the screen.
        self.app_state.window_geometry = self.wm_geometry()
        self.app_state.expanded_groups = self.publication_list.expanded_groups()
        # Save current state before closing
        try:
            self.sync_ui_to_state()
            self.uiCalls.save_state()
        except Exception:
            pass

        # Stop auto-generation if running
        if self.auto_generator.is_enabled:
            self.auto_generator.disable()
        self._stop_colour_scheme_watch()
        self._destroy_tray(show_window=False)

        self.live_server_ui.preview_window.close()
        # Stop the live server even if startup is still in progress
        try:
            self.live_server_ui.stop_live_server()
            self.live_server_ui.close_workspaces()
        except Exception:
            pass
        # Stop presentation runtimes
        try:
            from app.presentation.runtime_manager import PresentationRuntimeManager
            config = self.yaml_config.config
            if config:
                mgr = PresentationRuntimeManager(config)
                mgr.stop_all()
        except Exception:
            pass
        # Set the flag to stop the background thread
        self.stop_thread = True
        if self.connection_thread and self.connection_thread.is_alive():
            self.connection_thread.join(timeout=2)
        self.destroy()


if __name__ == "__main__":
    app = PresentationApp()
    app.run()
