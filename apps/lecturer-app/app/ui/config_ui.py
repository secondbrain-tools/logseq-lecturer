import os
import tkinter as tk
import tkinter.font as tkfont
from tkinter import filedialog, messagebox, simpledialog, ttk
from pathlib import Path

from app.template_architecture import ArtifactType, TemplateCatalog
from app.config import output_layout
from app.application import settings as settings_rules
from app.ui import theme


# Settings pages in navigation order: (key, navigation label, page description).
SETTINGS_PAGES = (
    ("connection", "Connection", "How the Lecturer app reaches your Logseq graph."),
    ("templates", "Templates", "Template catalogs and the fallback preset for lectures."),
    ("output", "Output", "Where builds are written and how their folders are named."),
    ("auto-generate", "Auto-generate", "How quickly page changes trigger a new generation."),
    ("presentation", "Presentation", "The live server and the window that shows presentations."),
    ("runtime-options", "Services", "Presentation services, local permissions and runtime tools."),
    ("appearance", "Appearance", "How the Lecturer app's windows look. Slides and PDFs keep their Theme."),
    ("advanced", "Advanced", "Checks for troubleshooting and development. Leave them off for normal use."),
)

PRESENTATION_RUNTIMES = ("chromium", "browser", "command", "pywebview")

RUNTIME_DESCRIPTIONS = {
    "chromium": "Opens a Chromium app window. With Executable set to auto, the default browser is used when no Chromium is found.",
    "browser": "Opens the presentation in the system's default browser. No further settings.",
    "command": "Runs your own command. {url} and {title} are replaced before it starts.",
    "pywebview": "Opens an embedded window. Requires pywebview and a GUI backend.",
}

MAX_SCREEN_SHARE = 0.85
HINT_WRAP = 560
HINT_INSET = 220  # page padding, group padding and the label column before a hint
MIN_DIALOG_SIZE = (640, 420)


def dialog_size(requested_width, requested_height, screen_width, screen_height):
    """Fit the dialog's requested size to the screen, keeping a usable minimum."""
    width = min(requested_width, int(screen_width * 0.9))
    height = min(requested_height, int(screen_height * MAX_SCREEN_SHARE))
    return max(width, MIN_DIALOG_SIZE[0]), max(height, MIN_DIALOG_SIZE[1])


class _ScrollablePage(ttk.Frame):
    """A settings page with a fixed header and a body that scrolls when it is too tall."""

    def __init__(self, master, title, description, background):
        super().__init__(master)
        header = ttk.Frame(self, padding=(18, 14, 18, 8))
        header.pack(fill="x")
        ttk.Label(header, text=title, style="Title.TLabel").pack(anchor="w")
        ttk.Label(
            header, text=description, style="Hint.TLabel", wraplength=540, justify="left"
        ).pack(anchor="w", pady=(2, 0))

        holder = ttk.Frame(self)
        holder.pack(fill="both", expand=True)
        holder.rowconfigure(0, weight=1)
        holder.columnconfigure(0, weight=1)
        self.canvas = tk.Canvas(holder, highlightthickness=0, borderwidth=0, background=background)
        self.canvas.grid(row=0, column=0, sticky="nsew")
        self.scrollbar = ttk.Scrollbar(holder, orient=tk.VERTICAL, command=self.canvas.yview)
        self.scrollbar.grid(row=0, column=1, sticky="ns")
        self.canvas.configure(yscrollcommand=self._set_scrollbar)

        self.body = ttk.Frame(self.canvas, padding=(18, 4, 18, 18))
        self.body.columnconfigure(0, weight=1)
        self._window = self.canvas.create_window(0, 0, window=self.body, anchor="nw")
        self.body.bind("<Configure>", lambda _e: self.canvas.configure(scrollregion=self.canvas.bbox("all")))
        self.canvas.bind("<Configure>", self._on_canvas_configure)
        self._wrap_width = None

    def _on_canvas_configure(self, event):
        self.canvas.itemconfigure(self._window, width=event.width)
        # Hints wrap within the visible width instead of being clipped on narrow windows.
        wrap = min(HINT_WRAP, max(event.width - HINT_INSET, 200))
        if wrap != self._wrap_width:
            self._wrap_width = wrap
            pending = list(self.body.winfo_children())
            while pending:
                widget = pending.pop()
                pending.extend(widget.winfo_children())
                if isinstance(widget, ttk.Label) and str(widget.cget("style")) == "Hint.TLabel":
                    widget.configure(wraplength=wrap)

    def _set_scrollbar(self, first, last):
        self.scrollbar.set(first, last)
        if float(first) <= 0.0 and float(last) >= 1.0:
            self.scrollbar.grid_remove()
        else:
            self.scrollbar.grid()

    @property
    def scrollable(self):
        first, last = self.canvas.yview()
        return first > 0.0 or last < 1.0

    def scroll(self, units):
        if self.scrollable:
            self.canvas.yview_scroll(units, "units")

    def requested_size(self):
        return self.body.winfo_reqwidth(), self.body.winfo_reqheight()

    def show_widget(self, widget):
        """Scroll the page so that a widget on it is visible."""
        self.update_idletasks()
        total = max(self.body.winfo_height(), 1)
        y = widget.winfo_rooty() - self.body.winfo_rooty()
        self.canvas.yview_moveto(max(0.0, (y - 24) / total))


class ConfigEditor:
    _last_page = "connection"

    def __init__(self, parent, yaml_config, save_callback, *, system_preference=None, tray_found=None):
        self.parent = parent
        self.yaml_config = yaml_config
        # The desktop's colour-scheme preference read at start, named next to Match system.
        self.system_preference = system_preference
        # Whether the desktop shows the tray icon; None while no icon exists.
        self.tray_found = tray_found
        self.save_callback = save_callback
        self.create_ui()

    # ------------------------------------------------------------------ layout

    def create_ui(self):
        self.edit_window = tk.Toplevel(self.parent)
        self.edit_window.title("Settings")
        self._current_page = None
        if self.parent.winfo_viewable():
            self.edit_window.transient(self.parent)
        self._configure_styles()

        # The footer is packed first so that it keeps its space when the
        # window is smaller than the content: Save and Cancel stay visible.
        self._build_footer()
        body = ttk.Frame(self.edit_window)
        body.pack(side=tk.TOP, fill=tk.BOTH, expand=True)
        body.rowconfigure(0, weight=1)
        body.columnconfigure(2, weight=1)

        self.navigation = ttk.Treeview(body, show="tree", selectmode="browse", style="Navigation.Treeview")
        self.navigation.column("#0", width=self._nav_font.measure("Runtime options") + 40, stretch=False)
        self.navigation.grid(row=0, column=0, sticky="ns", pady=(10, 0))
        ttk.Separator(body, orient=tk.VERTICAL).grid(row=0, column=1, sticky="ns")
        content = ttk.Frame(body)
        content.grid(row=0, column=2, sticky="nsew")
        content.rowconfigure(0, weight=1)
        content.columnconfigure(0, weight=1)

        self.pages = {}
        for key, label, description in SETTINGS_PAGES:
            page = _ScrollablePage(content, label, description, self._page_background)
            page.grid(row=0, column=0, sticky="nsew")
            self.pages[key] = page
            self.navigation.insert("", tk.END, iid=key, text=label)
        self.navigation.bind("<<TreeviewSelect>>", self._on_navigation_select)

        self._build_connection_page(self.pages["connection"].body)
        self._build_templates_page(self.pages["templates"].body)
        self._build_output_page(self.pages["output"].body)
        self._build_auto_generate_page(self.pages["auto-generate"].body)
        self._build_presentation_page(self.pages["presentation"].body)
        self._build_service_options(self.pages["runtime-options"].body)
        self._build_runtime_options_ui(self.pages["runtime-options"].body, row=1)
        self._build_appearance_page(self.pages["appearance"].body)
        self._build_advanced_page(self.pages["advanced"].body)

        self._refresh_root_dirs_listbox(self.yaml_config.config["templates"]["root-directories"])
        self.update_default_dir_menu()
        self._refresh_artifact_runtime_listbox()
        self._update_runtime_fields()

        self.edit_window.bind("<Escape>", lambda _e: self.cancel_and_close())
        self.edit_window.bind("<Control-s>", lambda _e: self.save_and_close())
        self.edit_window.bind("<Control-S>", lambda _e: self.save_and_close())
        # Bindings on the toplevel reach every widget inside the dialog.
        for sequence in ("<MouseWheel>", "<Button-4>", "<Button-5>"):
            self.edit_window.bind(sequence, self._on_mousewheel)
        self.edit_window.protocol("WM_DELETE_WINDOW", self.cancel_and_close)

        self.show_page(ConfigEditor._last_page if ConfigEditor._last_page in self.pages else "connection")
        self._fit_to_screen()

    def _configure_styles(self):
        # The shared desktop theme owns colours, fonts and named styles (app.ui.theme).
        theme.apply(self.edit_window)
        self._nav_font = tkfont.nametofont("LecturerNavigation", root=self.edit_window)
        self._page_background = theme.TOKENS["surface"]

    def _build_footer(self):
        footer = ttk.Frame(self.edit_window, padding=(14, 10))
        footer.pack(side=tk.BOTTOM, fill=tk.X)
        ttk.Separator(self.edit_window, orient=tk.HORIZONTAL).pack(side=tk.BOTTOM, fill=tk.X)
        ttk.Label(footer, text="Ctrl+S saves · Esc cancels", style="Hint.TLabel").pack(side=tk.LEFT)
        self.save_button = ttk.Button(
            footer, text="Save", command=self.save_and_close, default="active", style="Accent.TButton"
        )
        self.save_button.pack(side=tk.RIGHT)
        self.cancel_button = ttk.Button(footer, text="Cancel", command=self.cancel_and_close)
        self.cancel_button.pack(side=tk.RIGHT, padx=(0, 8))

    def _fit_to_screen(self):
        window = self.edit_window
        window.update_idletasks()
        # Replace the canvas' default size by the largest page body; the rest of
        # the window (navigation, page header, footer) keeps its requested size.
        canvas = self.pages[self._current_page].canvas
        page_width = max(page.requested_size()[0] for page in self.pages.values())
        page_height = max(page.requested_size()[1] for page in self.pages.values())
        width, height = dialog_size(
            window.winfo_reqwidth() - canvas.winfo_reqwidth() + page_width,
            window.winfo_reqheight() - canvas.winfo_reqheight() + page_height,
            window.winfo_screenwidth(), window.winfo_screenheight(),
        )
        x = y = None
        if self.parent.winfo_viewable():
            x = self.parent.winfo_rootx() + (self.parent.winfo_width() - width) // 2
            y = self.parent.winfo_rooty() + (self.parent.winfo_height() - height) // 3
        if x is None or y is None:
            x = (window.winfo_screenwidth() - width) // 2
            y = (window.winfo_screenheight() - height) // 3
        x = min(max(x, 0), max(window.winfo_screenwidth() - width, 0))
        y = min(max(y, 0), max(window.winfo_screenheight() - height, 0))
        window.geometry(f"{width}x{height}+{x}+{y}")
        window.minsize(*MIN_DIALOG_SIZE)

    def show_page(self, key):
        self._current_page = key
        ConfigEditor._last_page = key
        self.pages[key].tkraise()
        if self.navigation.selection() != (key,):
            self.navigation.selection_set(key)
        self.navigation.focus(key)
        self.navigation.see(key)

    def _on_navigation_select(self, _event=None):
        selection = self.navigation.selection()
        if selection and selection[0] != self._current_page:
            self.show_page(selection[0])

    def _on_mousewheel(self, event):
        if not self.edit_window.winfo_exists():
            return
        widget = event.widget
        if not isinstance(widget, tk.Misc) or widget.winfo_toplevel() is not self.edit_window:
            return
        if isinstance(widget, (tk.Listbox, tk.Text, ttk.Treeview, ttk.Combobox, ttk.Spinbox)):
            return
        if getattr(event, "num", None) == 4:
            units = -1
        elif getattr(event, "num", None) == 5:
            units = 1
        else:
            units = -1 if event.delta > 0 else 1
        self.pages[self._current_page].scroll(units)

    def _focus_field(self, page, widget):
        self.show_page(page)
        self.pages[page].show_widget(widget)
        widget.focus_set()

    # ---------------------------------------------------------- form helpers

    def _group(self, parent, title, row):
        group = ttk.LabelFrame(parent, text=title, style="Group.TLabelframe")
        group.grid(row=row, column=0, sticky="ew", pady=(0, 12))
        group.columnconfigure(1, weight=1)
        return group

    def _field(self, group, row, label, widget, hint=None, sticky="ew"):
        """Place a labelled field and an optional hint below it; return the row widgets."""
        label_widget = ttk.Label(group, text=label)
        label_widget.grid(row=row, column=0, sticky="w", padx=(0, 12), pady=(4, 0))
        widget.grid(row=row, column=1, sticky=sticky, pady=(4, 0))
        widgets = [label_widget, widget]
        if hint:
            hint_widget = self._hint(group, hint)
            hint_widget.grid(row=row + 1, column=1, sticky="w", pady=(1, 2))
            widgets.append(hint_widget)
        return widgets

    def _hint(self, parent, text):
        return ttk.Label(parent, text=text, style="Hint.TLabel", wraplength=HINT_WRAP, justify="left")

    def _check(self, group, row, text, variable, hint=None, command=None):
        check = ttk.Checkbutton(group, text=text, variable=variable, **({"command": command} if command else {}))
        check.grid(row=row, column=0, columnspan=3, sticky="w", pady=(4, 0))
        if hint:
            self._hint(group, hint).grid(row=row + 1, column=0, columnspan=3, sticky="w", padx=(24, 0), pady=(0, 2))
        return check

    # ----------------------------------------------------------------- pages

    def _build_connection_page(self, page):
        logseq = self.yaml_config.config["logseq"]
        group = self._group(page, "Logseq HTTP API", 0)
        self.url_entry = ttk.Entry(group, width=48)
        self.url_entry.insert(0, logseq["url"])
        self._field(group, 0, "Logseq URL", self.url_entry, "For example http://127.0.0.1:12315/api")

        token_row = ttk.Frame(group)
        token_row.columnconfigure(0, weight=1)
        self.token_entry = ttk.Entry(token_row, width=40, show="•")
        self.token_entry.grid(row=0, column=0, sticky="ew")
        self.token_entry.insert(0, logseq["token"])
        self.show_token_var = tk.BooleanVar(value=False)
        ttk.Checkbutton(
            token_row, text="Show", variable=self.show_token_var,
            command=lambda: self.token_entry.configure(show="" if self.show_token_var.get() else "•"),
        ).grid(row=0, column=1, padx=(8, 0))
        self._field(group, 2, "Token", token_row, "The authorization token set in Logseq's HTTP API server.")

    def _build_templates_page(self, page):
        catalogs = self._group(page, "Template catalogs", 0)
        catalogs.columnconfigure(0, weight=1)
        catalogs.columnconfigure(1, weight=0)
        self._hint(
            catalogs, "Custom catalog directories, searched from top to bottom."
        ).grid(row=0, column=0, columnspan=3, sticky="w", pady=(0, 4))
        self.root_dirs_listbox = tk.Listbox(catalogs, width=48, height=5, exportselection=False)
        self.root_dirs_listbox.grid(row=1, column=0, sticky="nsew")
        root_scrollbar = ttk.Scrollbar(catalogs, orient=tk.VERTICAL, command=self.root_dirs_listbox.yview)
        root_scrollbar.grid(row=1, column=1, sticky="ns")
        self.root_dirs_listbox.configure(yscrollcommand=root_scrollbar.set)

        root_buttons = ttk.Frame(catalogs)
        root_buttons.grid(row=1, column=2, padx=(10, 0), sticky="n")
        ttk.Button(root_buttons, text="Add Directory...", command=self.add_root_directory).pack(fill="x", pady=(0, 2))
        ttk.Button(root_buttons, text="Remove Selected", command=self.remove_selected_root_directory).pack(fill="x", pady=2)
        ttk.Button(root_buttons, text="Move Up", command=self.move_selected_root_up).pack(fill="x", pady=2)
        ttk.Button(root_buttons, text="Move Down", command=self.move_selected_root_down).pack(fill="x", pady=2)

        self.only_custom_var = tk.BooleanVar(
            value=self.yaml_config.config["templates"].get("only-custom-directories", False)
        )
        self.only_custom_check = self._check(
            catalogs, 2, "Use only custom directories", self.only_custom_var, command=self._only_custom_changed,
        )
        self.only_custom_hint = self._hint(catalogs, "")
        self.only_custom_hint.grid(row=3, column=0, columnspan=3, sticky="w", padx=(24, 0), pady=(0, 2))

        presets = self._group(page, "Fallback preset", 1)
        self.default_dir_var = tk.StringVar(value=self.yaml_config.config.get('templates', {}).get('default-preset') or '')
        self.default_dir_menu = ttk.Combobox(presets, textvariable=self.default_dir_var, width=40)
        self._field(
            presets, 0, "Preset", self.default_dir_menu,
            "Used by lectures that select no preset. Empty uses the catalog default.", sticky="w",
        )

        copy = self._group(page, "Own template copy", 2)
        copy.columnconfigure(0, weight=1)
        copy.columnconfigure(1, weight=0)
        self._hint(
            copy, "Copy a built-in template into a catalog directory to edit it. Updates of the app leave your copy intact."
        ).grid(row=0, column=0, sticky="w")
        ttk.Button(copy, text="Copy template…", command=self.copy_builtin_template).grid(row=0, column=1, padx=(10, 0))

    def _build_output_page(self, page):
        location = self._group(page, "Location", 0)
        directory_row = ttk.Frame(location)
        directory_row.columnconfigure(0, weight=1)
        self.output_dir_entry = ttk.Entry(directory_row, width=44)
        self.output_dir_entry.grid(row=0, column=0, sticky="ew")
        self.output_dir_entry.insert(0, self.yaml_config.config['output-dir'])
        ttk.Button(directory_row, text="Browse...", command=self.select_output_directory).grid(row=0, column=1, padx=(8, 0))
        self._field(location, 0, "Default output folder", directory_row,
                    "Used when the main window has no output folder. Choosing one there does not change this.")

        self.keep_generations_var = tk.BooleanVar(value=self.yaml_config.config.get('export', {}).get('keep-generations', False))
        self._check(
            location, 2, "Keep generation history", self.keep_generations_var,
            "Keeps immutable versions under artifacts/. Off updates builds/ directly.",
        )

        naming = self._group(page, "Folder names", 1)
        try:
            include_graph, depth = output_layout(self.yaml_config.config)
        except ValueError:
            include_graph, depth = True, 0
        self.include_graph_var = tk.BooleanVar(value=include_graph)
        self._check(naming, 0, "Include graph name in output folders", self.include_graph_var)
        self.hierarchy_depth_entry = ttk.Spinbox(naming, from_=0, to=128, width=8)
        self.hierarchy_depth_entry.set(str(depth))
        self._field(
            naming, 1, "Parent folders", self.hierarchy_depth_entry,
            "Number of named parent pages and blocks in the folder path (0 to 128).", sticky="w",
        )
        # Also caps the displayed artifact name with an ellipsis suffix when truncation kicks in.
        self.max_artifact_name_entry = ttk.Entry(naming, width=10)
        self.max_artifact_name_entry.insert(0, str(self.yaml_config.config.get('output-filename-max-length', 120)))
        self._field(
            naming, 3, "Max Display Name Length", self.max_artifact_name_entry,
            "0 = unlimited, >0 = max chars (default 120)", sticky="w",
        )

    def _build_auto_generate_page(self, page):
        group = self._group(page, "Change detection", 0)
        self.poll_interval_entry = ttk.Entry(group, width=10)
        self.poll_interval_entry.insert(0, str(settings_rules.watcher_ms(self.yaml_config.config, 'poll-interval-ms')))
        self._field(group, 0, "Poll Interval (ms)", self.poll_interval_entry,
                    "How often to check for page changes. Minimum 100.", sticky="w")
        self.debounce_delay_entry = ttk.Entry(group, width=10)
        self.debounce_delay_entry.insert(0, str(settings_rules.watcher_ms(self.yaml_config.config, 'debounce-delay-ms')))
        self._field(group, 2, "Debounce Delay (ms)", self.debounce_delay_entry,
                    "Delay before triggering generation after a change. Minimum 50.", sticky="w")
        problems = self._group(page, "Problems", 1)
        self.show_window_on_problems_var = tk.BooleanVar(value=self.yaml_config.flag("show-window-on-problems"))
        self.show_window_on_problems_check = self._check(
            problems, 0, "Show the window when an automatic update has problems", self.show_window_on_problems_var,
            "When an automatic update fails or reports an error while the window is hidden or minimized. "
            "Warnings only change the tray icon.")

    def _build_presentation_page(self, page):
        frontend_config = self.yaml_config.config.get("presentation-frontend", {})
        server_config = frontend_config.get("server", {})
        runtime_config = frontend_config.get("runtime", {})

        server = self._group(page, "Live server", 0)
        self.presentation_server_host_entry = ttk.Entry(server, width=20)
        self.presentation_server_host_entry.insert(0, server_config.get("host", "127.0.0.1"))
        self._field(server, 0, "Server Host", self.presentation_server_host_entry, sticky="w")
        self.presentation_server_port_entry = ttk.Entry(server, width=10)
        self.presentation_server_port_entry.insert(0, str(server_config.get("port", 0)))
        self._field(server, 1, "Server Port", self.presentation_server_port_entry,
                    "Use 0 for automatic port selection", sticky="w")
        self.auto_start_live_server_var = tk.BooleanVar(value=self.yaml_config.config.get('auto-start-live-server', False))
        self._check(server, 3, "Start live server automatically on launch", self.auto_start_live_server_var)

        window = self._group(page, "Presentation window", 1)
        self.presentation_runtime_var = tk.StringVar(value=runtime_config.get("name", "chromium"))
        self.presentation_runtime_menu = ttk.Combobox(
            window, textvariable=self.presentation_runtime_var, values=list(PRESENTATION_RUNTIMES),
            width=18, state="readonly",
        )
        self._field(window, 0, "Runtime", self.presentation_runtime_menu, sticky="w")
        self.presentation_runtime_menu.bind("<<ComboboxSelected>>", lambda _e: self._update_runtime_fields())
        self.runtime_description = self._hint(window, "")
        self.runtime_description.grid(row=1, column=1, sticky="w", pady=(1, 2))

        # Fields that only one runtime reads; the others are hidden but keep their values.
        self._runtime_rows = {"chromium": [], "command": [], "pywebview": []}
        self.presentation_runtime_executable_entry = ttk.Entry(window, width=44)
        self.presentation_runtime_executable_entry.insert(0, runtime_config.get("executable", "auto"))
        self._runtime_rows["chromium"] += self._field(
            window, 2, "Executable", self.presentation_runtime_executable_entry,
            "auto finds an installed Chromium-compatible browser.")
        self.presentation_runtime_args_entry = ttk.Entry(window, width=44)
        self.presentation_runtime_args_entry.insert(
            0, " ".join(runtime_config.get("args", ["--app={url}", "--new-window"]))
        )
        self._runtime_rows["chromium"] += self._field(
            window, 4, "Args", self.presentation_runtime_args_entry, "Supports {url}, {title}, {profile_dir}")

        self.presentation_runtime_command_entry = ttk.Entry(window, width=44)
        command = runtime_config.get("command", "")
        if isinstance(command, list):
            command = " ".join(command)
        self.presentation_runtime_command_entry.insert(0, command)
        self._runtime_rows["command"] += self._field(
            window, 6, "Command", self.presentation_runtime_command_entry, "Supports {url}, {title}")

        self.presentation_webview_gui_entry = ttk.Entry(window, width=20)
        self.presentation_webview_gui_entry.insert(0, runtime_config.get("gui", ""))
        self._runtime_rows["pywebview"] += self._field(
            window, 8, "Webview GUI", self.presentation_webview_gui_entry,
            "Optional: qt, gtk, edgechromium", sticky="w")

    def _build_service_options(self,page):
        from copy import deepcopy
        self.service_settings = deepcopy(self.yaml_config.config.get("presentation-frontend",{}))
        artifacts = self._group(page, "Presentation services", 0)
        artifacts.columnconfigure(0, weight=1)
        artifacts.columnconfigure(1, weight=0)
        self._hint(
            artifacts, "Enable services on this computer. Each presentation uses only its selected runtimes."
        ).grid(row=0, column=0, columnspan=2, sticky="w", pady=(0, 4))
        self.artifact_runtime_listbox = tk.Listbox(
            artifacts, selectmode="multiple", width=48, height=5, exportselection=False,
        )
        self.artifact_runtime_listbox.grid(row=1, column=0, sticky="ew")
        runtime_scrollbar = ttk.Scrollbar(artifacts, orient=tk.VERTICAL, command=self.artifact_runtime_listbox.yview)
        runtime_scrollbar.grid(row=1, column=1, sticky="ns")
        self.artifact_runtime_listbox.configure(yscrollcommand=runtime_scrollbar.set)

        ttk.Button(artifacts,text="Configure and check…",command=self._services).grid(row=2,column=0,sticky='w',pady=6)

    def _services(self):
        from copy import copy
        from app.ui.presentation_services import ServiceWindow
        def save(data):
            self.service_settings=data
            self.artifact_runtime_listbox.selection_clear(0,tk.END)
            for i,key in enumerate(self._artifact_runtime_ids):
                if key in data['artifact-enabled-runtimes']:
                    self.artifact_runtime_listbox.selection_set(i)
        draft=copy(self.yaml_config)
        draft.config={**draft.config, 'presentation-frontend':dict(self.service_settings)}
        draft.set_artifact_enabled_runtimes(self._selected_artifact_runtime_ids())
        window=ServiceWindow(self.edit_window,draft,save=save)
        window.grab_set()
        self.edit_window.wait_window(window)
        self.edit_window.grab_set()

    def _update_runtime_fields(self):
        selected = self.presentation_runtime_var.get() or "chromium"
        for runtime, widgets in self._runtime_rows.items():
            for widget in widgets:
                if runtime == selected:
                    widget.grid()
                else:
                    widget.grid_remove()
        self.runtime_description.configure(text=RUNTIME_DESCRIPTIONS.get(selected, ""))

    def _build_appearance_page(self, page):
        group = self._group(page, "Colour scheme", 0)
        self.colour_scheme_var = tk.StringVar(value=self.yaml_config.colour_scheme())
        current = "Dark" if self.system_preference == "dark" else "Light"
        labels = {"system": f"Match system (currently {current})", "light": "Light", "dark": "Dark"}
        self.colour_scheme_buttons = {}
        for row, value in enumerate(("system", "light", "dark")):
            button = ttk.Radiobutton(group, text=labels[value], value=value, variable=self.colour_scheme_var)
            button.grid(row=row, column=0, columnspan=3, sticky="w", pady=(4, 0))
            self.colour_scheme_buttons[value] = button
        self._hint(group, "Match system follows the light or dark setting of your Linux desktop, also while the "
                          "app runs. Without such a setting the windows are light.").grid(
            row=3, column=0, columnspan=3, sticky="w", pady=(6, 2))

        tray = self._group(page, "System tray", 1)
        self.tray_icon_var = tk.BooleanVar(value=self.yaml_config.flag("tray-icon"))
        self.tray_icon_check = self._check(
            tray, 0, "Show an icon in the system tray", self.tray_icon_var,
            "The icon shows the connection, auto-generate and the latest run's problems. Click it to show or hide "
            "the window.")
        self.minimize_to_tray_var = tk.BooleanVar(value=self.yaml_config.flag("minimize-to-tray"))
        self.minimize_to_tray_check = self._check(
            tray, 2, "Minimize to the tray", self.minimize_to_tray_var,
            "A minimized window leaves the task bar; the tray icon brings it back.")
        self.no_tray_hint = None
        if self.tray_found is False:
            self.no_tray_hint = ttk.Label(tray, text="No system tray was found on this desktop.")
            self.no_tray_hint.grid(row=4, column=0, columnspan=3, sticky="w", pady=(6, 2))

    def _build_advanced_page(self, page):
        export = self._group(page, "Export checks", 0)
        self.verify_consistency_var = tk.BooleanVar(value=self.yaml_config.config.get('export', {}).get('verify-consistency', False))
        self._check(
            export, 0, "Verify export consistency (read document twice)", self.verify_consistency_var,
            "Rereads and compares document and asset data. Slower.",
        )
        development = self._group(page, "Development", 1)
        self.verify_hashes_var = tk.BooleanVar(value=self.yaml_config.config.get('development', {}).get('verify-hashes', False))
        self._check(
            development, 0, "Development: verify application and template hashes", self.verify_hashes_var,
            "Only for checking implementation changes against development evidence.",
        )

    # --------------------------------------------------------- template roots

    def _refresh_root_dirs_listbox(self, roots):
        self.root_dirs_listbox.delete(0, tk.END)
        for root in roots:
            self.root_dirs_listbox.insert(tk.END, str(root))

    def _get_root_directories(self):
        return [self.root_dirs_listbox.get(index) for index in range(self.root_dirs_listbox.size())]

    def _selected_root_index(self):
        selection = self.root_dirs_listbox.curselection()
        return selection[0] if selection else None

    def add_root_directory(self):
        directory = filedialog.askdirectory(parent=self.edit_window)
        if not directory:
            return
        roots = self._get_root_directories()
        if directory not in roots:
            roots.append(directory)
            self._refresh_root_dirs_listbox(roots)
            self.update_default_dir_menu()

            self._refresh_artifact_runtime_listbox()

    def remove_selected_root_directory(self):
        index = self._selected_root_index()
        if index is None:
            return
        roots = self._get_root_directories()
        del roots[index]
        self._refresh_root_dirs_listbox(roots)
        self.update_default_dir_menu()

        self._refresh_artifact_runtime_listbox()

    def move_selected_root_up(self):
        index = self._selected_root_index()
        if index is None or index <= 0:
            return
        roots = self._get_root_directories()
        roots[index - 1], roots[index] = roots[index], roots[index - 1]
        self._refresh_root_dirs_listbox(roots)
        self.root_dirs_listbox.selection_set(index - 1)
        self.update_default_dir_menu()

        self._refresh_artifact_runtime_listbox()

    def move_selected_root_down(self):
        index = self._selected_root_index()
        if index is None:
            return
        roots = self._get_root_directories()
        if index >= len(roots) - 1:
            return
        roots[index + 1], roots[index] = roots[index], roots[index + 1]
        self._refresh_root_dirs_listbox(roots)
        self.root_dirs_listbox.selection_set(index + 1)
        self.update_default_dir_menu()


    def select_output_directory(self):
        directory = filedialog.askdirectory(parent=self.edit_window)
        if directory:
            self.output_dir_entry.delete(0, tk.END)
            self.output_dir_entry.insert(0, directory)

    def copy_builtin_template(self):
        from app.application import catalog as catalog_use_cases

        parent = self.edit_window
        try:
            source_ids = catalog_use_cases.builtin_template_ids()
            source = simpledialog.askstring(
                "Copy template", "Built-in template ID: " + ", ".join(source_ids),
                initialvalue="suite-default", parent=parent,
            )
            if not source:
                return
            root = filedialog.askdirectory(parent=parent)
            if not root:
                return
            new_id = simpledialog.askstring(
                "Copy template", "New template ID. Updates can change built-ins and leave your copy intact.",
                parent=parent,
            )
            if not new_id:
                return
            destination = catalog_use_cases.copy_template_into(
                source, new_id, root, self._effective_template_roots())
        except (KeyError, OSError, ValueError) as error:
            messagebox.showerror("Copy template", str(error), parent=parent)
            return
        if messagebox.askyesno(
            "Copy template",
            f"Created {destination}. Add its catalog alongside the built-ins? "
            f"Save Settings, then select the template ID {new_id} for a lecture.",
            parent=parent,
        ):
            roots = self._get_root_directories()
            if root not in roots:
                self._refresh_root_dirs_listbox([*roots, root])
            self.only_custom_var.set(False)
            self.update_default_dir_menu()

    def _only_custom_changed(self):
        self.update_default_dir_menu()
        self._refresh_artifact_runtime_listbox()

    def _update_only_custom(self):
        """Offer "Use only custom directories" only while these hold what every output needs.

        A box that is on stays available, so that a folder that is missing for a while does not change it.
        """
        from app.application.catalog import missing_for_custom_only

        roots = self._get_root_directories()
        missing = missing_for_custom_only(self._template_roots(only_custom=True)) if roots else None
        if not roots:
            self.only_custom_var.set(False)
            hint = "Available when a custom directory is listed."
        elif missing:
            hint = f"The custom directories contain no usable {' and no usable '.join(missing)}. Each output needs both."
        else:
            hint = "The built-in templates, themes, apps and plugins are then not available."
        available = bool(roots) and (not missing or self.only_custom_var.get())
        self.only_custom_check.configure(state="normal" if available else "disabled")
        self.only_custom_hint.configure(text=hint)

    def _effective_template_roots(self):
        return self._template_roots(only_custom=self.only_custom_var.get())

    def _template_roots(self, *, only_custom):
        from app.config import resolve_template_roots

        return resolve_template_roots({"templates": {
            "root-directories": self._get_root_directories(),
            "only-custom-directories": only_custom,
        }}, absolute=True)

    def update_default_dir_menu(self):
        """Update default-dir dropdown with template-module presets when available."""
        self._update_only_custom()
        roots = self._effective_template_roots()
        if not roots:
            self.default_dir_menu['values'] = []
            return

        try:
            catalog = TemplateCatalog.discover_native(roots)
            values = ['',*catalog.list_ids(ArtifactType.PRESET)]
        except Exception:
            values = []

        self.default_dir_menu['values'] = values
        if values and self.default_dir_var.get() not in values:
            self.default_dir_menu.set(values[0])

    def _presentation_runtime_options(self):
        roots = self._effective_template_roots()
        if not roots:
            return []

        try:
            catalog = TemplateCatalog.discover_native(roots)
            runtimes = [catalog.get(runtime_id, ArtifactType.RUNTIME) for runtime_id in catalog.list_ids(ArtifactType.RUNTIME)]
            runtimes = [runtime for runtime in runtimes if runtime.is_presentation_runtime]
        except Exception:
            return []

        options = []
        for runtime in runtimes:
            label = runtime.ui_label or runtime.name or runtime.id
            options.append((runtime.id, f"{label} ({runtime.id})"))
        return options

    def _refresh_artifact_runtime_listbox(self):
        if not hasattr(self, "artifact_runtime_listbox"):
            return
        options = self._presentation_runtime_options()
        self._artifact_runtime_ids = [runtime_id for runtime_id, _ in options]
        current_selected = set(self.yaml_config.get_artifact_enabled_runtimes())
        self.artifact_runtime_listbox.delete(0, tk.END)
        for index, (_, label) in enumerate(options):
            self.artifact_runtime_listbox.insert(tk.END, label)
            if self._artifact_runtime_ids[index] in current_selected:
                self.artifact_runtime_listbox.selection_set(index)

    def _selected_artifact_runtime_ids(self):
        if not hasattr(self, "artifact_runtime_listbox"):
            return []
        selected_indices = self.artifact_runtime_listbox.curselection()
        return [
            self._artifact_runtime_ids[index]
            for index in selected_indices
            if index < len(self._artifact_runtime_ids)
        ]

    def _build_runtime_options_ui(self, parent: tk.Misc, row: int):
        """Add the per-runtime options as Notebook tabs and the notes upload tool path."""
        from pathlib import Path
        from app.presentation.env_resolver import EnvResolver

        frame = self._group(parent, "Installed runtimes", row)
        frame.columnconfigure(0, weight=1)

        notebook = ttk.Notebook(frame)

        # Resolver for pre-filling values (same env sources as runtime_manager._get_env_resolver)
        config_env = self.yaml_config.config.get("env", {}) or {}
        from app.template_architecture import TemplateCatalog
        catalog = TemplateCatalog.discover_native(
            self.yaml_config.get_template_root_directories(absolute=True)
        )

        # Build env files list (mirrors runtime_manager._get_env_resolver)
        env_files: list[Path | str] = []
        for root_dir in self.yaml_config.config.get("templates", {}).get("root-directories", []):
            env_files.append(Path(root_dir) / ".env")
        env_files.append(Path(self.yaml_config.config_file).parent / ".env")
        env_files.append(Path.cwd() / ".env")
        resolver = EnvResolver(env_files=env_files, config_env=config_env)

        self._runtime_env_entries: dict[str, dict[str, tk.Entry]] = {}
        # One StringVar per unique env var name, shared across all tabs that
        # declare the same var. This keeps values in sync when an env var is
        # declared by multiple runtime manifests (e.g. REMOTE_NOTES_ACCESS_TOKEN
        # is declared by both remote-notes-client and remote-notes-server), and
        # ensures save writes each env var exactly once.
        self._env_var_strings: dict[str, tk.StringVar] = {}
        self._runtime_tool_vars: dict[str, dict[str, tk.BooleanVar]] = {}
        self._runtime_tool_entries: dict[str, dict[str, tk.Entry]] = {}

        for artifact in catalog.manifests.values():
            if not (artifact.is_presentation_runtime and (artifact.env or artifact.tools)):
                continue
            tab = ttk.Frame(notebook, padding=8)
            notebook.add(tab, text=artifact.ui_label or artifact.id)
            tab.columnconfigure(1, weight=1)

            self._runtime_env_entries[artifact.id] = {}
            row_count = 0
            for ri, (var_name, manifest_default) in enumerate(artifact.env.items()):
                label_text = var_name.replace("_", " ").title()
                ttk.Label(tab, text=label_text + ":").grid(
                    row=ri, column=0, sticky="e", padx=(0, 5), pady=2
                )
                # Reuse an existing StringVar if another artifact already
                # declared this env var, so editing either tab stays in sync
                # and we don't double-write the same var to config["env"].
                if var_name not in self._env_var_strings:
                    resolved = resolver.resolve(var_name, "")
                    initial = resolved if resolved else manifest_default
                    self._env_var_strings[var_name] = tk.StringVar(value=initial)
                entry = ttk.Entry(
                    tab, width=40, textvariable=self._env_var_strings[var_name]
                )
                entry.grid(row=ri, column=1, sticky="ew", pady=2)
                self._runtime_env_entries[artifact.id][var_name] = entry
                row_count = ri + 1

            # Per-tool auto-trigger toggles (driven by manifest)
            runtime_options = self.yaml_config.config.get("runtime-options", {}).get(artifact.id, {})
            if artifact.tools:
                ttk.Separator(tab, orient="horizontal").grid(
                    row=row_count, column=0, columnspan=2, sticky="ew", pady=4
                )
                row_count += 1
                self._runtime_tool_vars[artifact.id] = {}
                self._runtime_tool_entries[artifact.id] = {}
                for tool_name, tool in artifact.tools.items():
                    if tool.auto_trigger == "on-open":
                        # Read current config value (default on)
                        tool_cfg = {}
                        if isinstance(runtime_options, dict):
                            tools_cfg = runtime_options.get("tools", {})
                            if isinstance(tools_cfg, dict):
                                tc = tools_cfg.get(tool_name, {})
                                if isinstance(tc, dict):
                                    tool_cfg = tc
                        current_val = tool_cfg.get("auto-trigger", True)
                        if isinstance(current_val, str):
                            current_val = current_val.lower() not in ("false", "0", "no", "")
                        self._runtime_tool_vars[artifact.id][tool_name] = tk.BooleanVar(
                            value=bool(current_val)
                        )
                        ttk.Checkbutton(
                            tab,
                            text=tool.label or tool_name,
                            variable=self._runtime_tool_vars[artifact.id][tool_name],
                        ).grid(row=row_count, column=0, columnspan=2, sticky="w", pady=2)
                        row_count += 1

                    # Binary-path override entry
                    tool_cfg = {}
                    if isinstance(runtime_options, dict):
                        tools_cfg = runtime_options.get("tools", {})
                        if isinstance(tools_cfg, dict):
                            tc = tools_cfg.get(tool_name, {})
                            if isinstance(tc, dict):
                                tool_cfg = tc
                    if tool_cfg.get("binary-path"):
                        binary_path_label = f"{tool.label or tool_name} binary path:"
                        ttk.Label(tab, text=binary_path_label).grid(
                            row=row_count, column=0, sticky="e", padx=(0, 5), pady=2
                        )
                        entry = ttk.Entry(tab, width=40)
                        entry.grid(row=row_count, column=1, sticky="ew", pady=2)
                        entry.insert(0, str(tool_cfg["binary-path"]))
                        if artifact.id not in self._runtime_tool_entries:
                            self._runtime_tool_entries[artifact.id] = {}
                        self._runtime_tool_entries[artifact.id][f"{tool_name}-binary-path"] = entry
                        row_count += 1

        if notebook.tabs():
            notebook.grid(row=0, column=0, sticky="ew")
        else:
            self._hint(frame, "No installed presentation runtime declares options.").grid(row=0, column=0, sticky="w")

        # Upload tool path override (optional)
        notes_config = self.yaml_config.config.get("presentation-frontend", {}).get("notes-server", {})
        notes = self._group(parent, "Remote notes", row + 1)
        self.upload_tool_path_entry = ttk.Entry(notes, width=44)
        self.upload_tool_path_entry.insert(0, notes_config.get("upload-tool-path", ""))
        self._field(notes, 0, "Upload tool path", self.upload_tool_path_entry,
                    "Path to upload-presentation binary (leave empty for auto-detect)")

    # ------------------------------------------------------------------ save

    def save_and_close(self):
        try:
            layout = {'include-graph-name': self.include_graph_var.get(),
                      'hierarchy-depth': int(self.hierarchy_depth_entry.get())}
            problem = settings_rules.layout_error(layout)
        except ValueError:
            problem = settings_rules.layout_error({'hierarchy-depth': None})
        if problem:
            # The command line applies the same rule (app.application.settings).
            self._focus_field("output", self.hierarchy_depth_entry)
            messagebox.showerror("Output", problem, parent=self.edit_window)
            return
        self.yaml_config.config['output-layout'] = layout
        # Update config with new values
        self.yaml_config.config.setdefault('export', {})['keep-generations'] = self.keep_generations_var.get()
        self.yaml_config.config.setdefault('export',{})['verify-consistency'] = self.verify_consistency_var.get()
        self.yaml_config.config.setdefault('development',{})['verify-hashes'] = self.verify_hashes_var.get()
        self.yaml_config.config['logseq']['url'] = self.url_entry.get()
        self.yaml_config.config['logseq']['token'] = self.token_entry.get()

        self.yaml_config.set_template_root_directories(self._get_root_directories())
        self.yaml_config.config["templates"]["only-custom-directories"] = self.only_custom_var.get()
        self.yaml_config.config['templates']['default-preset'] = self.default_dir_var.get() or None

        self.yaml_config.config['output-dir'] = self.output_dir_entry.get()
        try:
            self.yaml_config.config['output-filename-max-length'] = int(self.max_artifact_name_entry.get() or "120")
        except ValueError:
            self.yaml_config.config['output-filename-max-length'] = 120
        self.yaml_config.config['auto-start-live-server'] = self.auto_start_live_server_var.get()
        self.yaml_config.set_colour_scheme(self.colour_scheme_var.get())
        self.yaml_config.set_flag("tray-icon", self.tray_icon_var.get())
        self.yaml_config.set_flag("minimize-to-tray", self.minimize_to_tray_var.get())
        self.yaml_config.set_flag("show-window-on-problems", self.show_window_on_problems_var.get())
        self.yaml_config.config['presentation-frontend'] = self._presentation_frontend_config()
        # Persist runtime options
        env_block = self.yaml_config.config.setdefault("env", {})
        # Use the shared StringVar dict so each env var is written exactly once,
        # regardless of how many runtime manifests declare it. Iterating
        # _runtime_env_entries here would cause later tabs to clobber earlier
        # ones when the same env var appears in multiple manifests.
        for var_name, str_var in getattr(self, "_env_var_strings", {}).items():
            env_block[var_name] = str_var.get().strip()
        # Persist per-tool auto-trigger toggles
        for artifact_id, tool_vars in getattr(self, "_runtime_tool_vars", {}).items():
            runtime_opts = self.yaml_config.config.setdefault("runtime-options", {})
            rid_opts = runtime_opts.setdefault(artifact_id, {})
            tools_opts = rid_opts.setdefault("tools", {})
            for tool_name, var in tool_vars.items():
                tool_cfg = tools_opts.setdefault(tool_name, {})
                tool_cfg["auto-trigger"] = var.get()

        # Persist per-tool binary-path entries
        for artifact_id, entries in getattr(self, "_runtime_tool_entries", {}).items():
            runtime_opts = self.yaml_config.config.setdefault("runtime-options", {})
            rid_opts = runtime_opts.setdefault(artifact_id, {})
            tools_opts = rid_opts.setdefault("tools", {})
            for key, entry in entries.items():
                # key format: "{tool_name}-binary-path"
                if key.endswith("-binary-path"):
                    tool_name = key[: -len("-binary-path")]
                    tool_cfg = tools_opts.setdefault(tool_name, {})
                    val = entry.get().strip()
                    if val:
                        tool_cfg["binary-path"] = val
                    else:
                        tool_cfg.pop("binary-path", None)
        selected_runtime_ids = self._selected_artifact_runtime_ids()
        self.yaml_config.set_artifact_enabled_runtimes(selected_runtime_ids)
        self.yaml_config.set_artifact_last_activation(selected_runtime_ids)

        watcher = self.yaml_config.config.setdefault('watcher', {})
        watcher['poll-interval-ms'] = settings_rules.watcher_form_ms('poll-interval-ms', self.poll_interval_entry.get())
        watcher['debounce-delay-ms'] = settings_rules.watcher_form_ms('debounce-delay-ms', self.debounce_delay_entry.get())

        # Save callback and close window
        self.save_callback()
        self._close()

    def _presentation_frontend_config(self):
        try:
            port = int(self.presentation_server_port_entry.get())
        except ValueError:
            port = 0
        if port < 0:
            port = 0

        runtime_name = self.presentation_runtime_var.get() or "chromium"
        runtime = {
            "name": runtime_name,
            "executable": self.presentation_runtime_executable_entry.get() or "auto",
            "args": self._split_args(self.presentation_runtime_args_entry.get()),
        }
        command = self.presentation_runtime_command_entry.get().strip()
        if command:
            runtime["command"] = command
        gui = self.presentation_webview_gui_entry.get().strip()
        if gui:
            runtime["gui"] = gui
        notes_cfg: dict = {}
        upload_tool = self.upload_tool_path_entry.get().strip()
        if upload_tool:
            notes_cfg["upload-tool-path"] = upload_tool

        return {
            **{k:v for k,v in self.service_settings.items() if k not in ('server','runtime','notes-server')},
            "server": {
                "mode": "detached-process",
                "host": self.presentation_server_host_entry.get() or "127.0.0.1",
                "port": port,
            },
            "runtime": runtime,
        } | ({"notes-server": notes_cfg} if notes_cfg else {})

    def _split_args(self, value):
        import shlex

        try:
            return shlex.split(value)
        except ValueError:
            return ["--app={url}", "--new-window"]

    def cancel_and_close(self):
        self._close()

    def _close(self):
        if self.edit_window.winfo_exists():
            self.edit_window.destroy()
