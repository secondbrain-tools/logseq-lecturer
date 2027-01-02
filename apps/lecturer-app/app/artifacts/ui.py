"""The Artifacts tab: generated publications in one table with selection-based actions (F32-F35).

A driving adapter over ``ArtifactStore``. Display text is mapped here; the store and its
models stay unchanged. Failures appear in a message line on the page, not in dialogs.
"""
import os
import tkinter as tk
from collections.abc import Callable
from tkinter import messagebox, ttk
from typing import Any

from app.artifacts.models import ArtifactEntry, ArtifactStore
from app.config import YamlConfig

from app.artifacts.status import FRESHNESS, TARGET_LABEL, status_text  # noqa: F401 (re-exported)

EMPTY_TEXT = "No artifacts yet. Generated presentations and documents appear here."


from app.application.outputs import (  # noqa: E402,F401 (moved to the application boundary)
    open_with_system_default,
    publication_type,
    truncate_display_name as _truncate_display_name,
    updated_text,
)

UPDATED_PADDING = 20  # the cell padding of a Treeview column on both sides, with room to spare


class ArtifactsPage(ttk.Frame):
    """Actions above a table of Name, Type, Updated and Status; the runtime line below."""

    # Initial widths; Name and Status stretch. Their sum keeps the window's minimum width under 800 px.
    COLUMNS = (("name", "Name", 240, True), ("type", "Type", 100, False),
               ("updated", "Updated", 130, False), ("status", "Status", 220, True))

    def __init__(
        self,
        parent,
        config: dict[str, Any] | None = None,
        store: ArtifactStore | None = None,
        open_dir_func: Callable[[str], None] | None = None,
        yaml_config: YamlConfig | Any | None = None,
        *,
        open_settings: Callable[[str], None] = lambda page: None,
        show_publish: Callable[[], None] = lambda: None,
        open_path: Callable[[str], str | None] = open_with_system_default,
        present: Callable[[Any, str | None], None] | None = None,
    ):
        super().__init__(parent, padding=(8, 8, 8, 8))
        self.config = config or {}
        self.store = store or ArtifactStore()
        self.yaml_config = yaml_config
        self._open_dir_func = open_dir_func
        self._open_settings = open_settings
        self._show_publish = show_publish
        self._open_path = open_path
        self._present = present
        self._rows: dict[str, ArtifactEntry] = {}
        self.workspace_stores = []
        self._row_stores = {}
        self._max_name_len = 0
        if self.yaml_config is not None:
            self._max_name_len = self.yaml_config.get_output_filename_max_length()
        self._create_widgets()
        self.refresh()

    # ------------------------------------------------------------------ widgets

    def _create_widgets(self):
        bar = ttk.Frame(self)
        bar.pack(fill="x", pady=(0, 6))
        self.present_button = ttk.Button(bar, text="Present existing slides", command=self.present)
        self.open_pdf_button = ttk.Button(bar, text="Open PDF", command=self.open_pdf)
        self.folder_button = ttk.Button(bar, text="Show in folder", command=self.show_in_folder)
        self.remove_button = ttk.Button(bar, text="Remove from list", command=self.remove_selected)
        self.action_buttons = (self.present_button, self.open_pdf_button, self.folder_button, self.remove_button)
        for button in self.action_buttons:
            button.configure(style="Toolbar.TButton")
            button.pack(side="left", padx=(0, 6))
        self.refresh_button = ttk.Button(bar, text="Refresh", style="Toolbar.TButton", command=self.refresh)
        self.refresh_button.pack(side="right")

        self.message = tk.StringVar(value="")
        ttk.Label(self, textvariable=self.message, wraplength=760, justify="left").pack(fill="x")

        runtime = ttk.Frame(self)
        runtime.pack(side="bottom", fill="x", pady=(8, 0))
        self.runtime_text = tk.StringVar(value="")
        ttk.Label(runtime, textvariable=self.runtime_text).pack(side="left")
        self.runtime_button = ttk.Button(runtime, text="Change…", command=lambda: self._open_settings("runtime-options"))
        self.runtime_button.pack(side="left", padx=(8, 0))
        ttk.Button(runtime,text="Services…",command=self.services).pack(side="right")

        body = ttk.Frame(self)
        body.pack(fill="both", expand=True, pady=(4, 0))
        self.table = ttk.Treeview(body, columns=[c[0] for c in self.COLUMNS], show="headings", selectmode="browse")
        from tkinter import font as tkfont
        sample = tkfont.nametofont("TkDefaultFont", self).measure("2026-12-10 15:34")
        for key, heading, width, stretch in self.COLUMNS:
            if key == "updated":
                width = sample + UPDATED_PADDING  # measured, so the time is never cut (critique 2, N39)
            self.table.heading(key, text=heading, anchor="w")
            self.table.column(key, width=width, stretch=stretch, anchor="w")
        scrollbar = ttk.Scrollbar(body, orient="vertical", command=self.table.yview)
        self.table.configure(yscrollcommand=scrollbar.set)
        scrollbar.pack(side="right", fill="y")
        self.table.pack(side="left", fill="both", expand=True)
        self.table.bind("<<TreeviewSelect>>", lambda _event: self._update_actions())
        self.table.bind("<Return>", self.activate)
        self.table.bind("<Double-1>", self.activate)

        self.empty = ttk.Frame(body, padding=16)
        self.empty_text = ttk.Label(self.empty, text=EMPTY_TEXT, wraplength=420, justify="center")
        self.empty_text.pack(pady=(0, 8))
        self.empty_button = ttk.Button(self.empty, text="Go to Publish", command=self._show_publish)
        self.empty_button.pack()

    # ------------------------------------------------------------------ content

    def refresh(self, full=True):
        """Reload the table; ``full`` reconciles the whole index first."""
        selected = self.selected()
        previous = self._destination(self.selected_store()) if selected else None
        entries = []
        for label, store in self.workspace_stores or [("", self.store)]:
            if full:
                store.load()
            entries.extend((entry, label, store) for entry in store.get_all())
        self.table.delete(*self.table.get_children())
        self._rows.clear()
        self._row_stores.clear()
        entries.sort(key=lambda row: row[0].created_at or "", reverse=True)
        for entry, label, store in entries:
            if getattr(self,'lecture_filter',None) is not None and entry.identity.key not in self.lecture_filter:
                continue
            item = self.table.insert("", "end", values=(
                _truncate_display_name(entry.name, self._max_name_len) + (f" · {label}" if label else ""),
                publication_type(entry),
                updated_text(entry.created_at),
                status_text(entry)))
            self._rows[item] = entry
            self._row_stores[item] = store
            if selected is not None and entry.identity == selected.identity and previous == self._destination(store):
                self.table.selection_set(item)
        if self._rows:
            self.empty.place_forget()
        else:
            self.empty.place(relx=0.5, rely=0.4, anchor="center")
        self.runtime_text.set("Presentation runtimes: " + (", ".join(self._runtime_labels()) or "none enabled"))
        self._update_actions()

    def _runtime_labels(self):
        if self.yaml_config is None:
            return []
        enabled = self.yaml_config.get_artifact_enabled_runtimes()
        try:
            from app.presentation.runtime_manager import PresentationRuntimeManager
            catalog = PresentationRuntimeManager(self.config).catalog
        except Exception:
            return list(enabled)
        labels = []
        for runtime_id in enabled:
            runtime = catalog.get(runtime_id)
            labels.append((runtime.ui_label or runtime.name) if runtime else runtime_id)
        return labels

    def selected(self) -> ArtifactEntry | None:
        selection = self.table.selection()
        return self._rows.get(selection[0]) if selection else None

    @staticmethod
    def _destination(store):
        writer = store.publisher.build_writer
        return store.publisher.root, writer.root if writer else None

    def selected_store(self):
        selection = self.table.selection()
        return self._row_stores[selection[0]] if selection else self.store

    def _update_actions(self):
        entry = self.selected()
        enabled = {
            self.present_button: entry is not None and entry.has_html(),
            self.open_pdf_button: entry is not None and entry.has_pdf(),
            self.folder_button: entry is not None,
            self.remove_button: entry is not None,
        }
        for button, on in enabled.items():
            button.configure(state="normal" if on else "disabled")

    # ------------------------------------------------------------------ actions

    def activate(self, _event=None):
        """Return or double-click: Present a presentation, open a document's PDF."""
        entry = self.selected()
        if entry is not None:
            self.present() if entry.has_html() else self.open_pdf()
        return "break"

    def services(self):
        from app.ui.presentation_services import ServiceWindow
        entry=self.selected()
        if not entry or not self.yaml_config:
            self.message.set('Select a presentation first.')
            return
        publisher=self.selected_store().publisher
        output=publisher.build_writer.root.parent if publisher.build_writer else None
        server_ui=getattr(self.winfo_toplevel(),'live_server_ui',None)
        live=getattr(server_ui,'live_server',None)
        if live and live.publisher.build_writer.root.parent!=output:
            live=None
        if not live and server_ui:
            live=server_ui.parked.get(output)
        ServiceWindow(self,self.yaml_config,entry.identity,output,live=live,root=publisher.root)

    def present(self):
        entry = self.selected()
        if entry is None:
            return
        publisher = self.selected_store().publisher
        writer = publisher.build_writer
        output_directory = writer.root.parent if writer else None
        if self._present is not None:
            # The main window's Present command: status line, Log and opening state (critique 2, N15).
            self._present(entry.identity, output_directory)
            return
        from app.presentation.opening import open_detached_presentation
        enabled = self.yaml_config.get_artifact_enabled_runtimes() if self.yaml_config else ()
        try:
            open_detached_presentation(publisher.root, entry.identity, self.config,
                                       enabled_runtimes=enabled,
                                       output_directory=output_directory)
        except Exception as error:
            self.message.set(f"Could not present {entry.name}: {error}")
            return
        self.message.set("")

    def open_pdf(self):
        entry = self.selected()
        if entry is None:
            return
        action = self.selected_store().action(entry.identity, "document")
        if action is None:
            self.message.set(f"{entry.name} has no PDF any more. Generate it again.")
            self.refresh()
            return
        self._report(self._open_path(str(action.path)))

    def show_in_folder(self):
        entry = self.selected()
        if entry is None:
            return
        if not os.path.isdir(entry.output_dir):
            self.message.set(f"The folder of {entry.name} no longer exists: {entry.output_dir}")
            return
        if self._open_dir_func:
            self._open_dir_func(entry.output_dir)
        else:
            self._report(self._open_path(entry.output_dir))

    def remove_selected(self):
        entry = self.selected()
        if entry is None:
            return
        store = self.selected_store()
        if not messagebox.askyesno(
                "Remove from list",
                f"Remove “{entry.name}” from the Artifacts list?\n\nThe files stay in the output folder.",
                parent=self.winfo_toplevel()):
            return
        store.remove(entry)
        self.message.set(f"Removed {entry.name} from the list. Its files are unchanged.")
        self.refresh()

    def _report(self, error):
        self.message.set(error or "")
