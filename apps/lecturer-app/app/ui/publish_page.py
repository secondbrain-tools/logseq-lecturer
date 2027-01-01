"""The Publish tab: what to publish, how it looks and where it goes (task 4.3).

The page builds its widgets in visual order, so keyboard focus follows the layout (F45).
It owns the widget logic of the Look and Advanced controls and writes their choices to
``AppState``; loading publications and keeping the lists current stays with the window,
which calls ``show_*`` and reads ``publication_list``, ``group_list`` and the variables here.
"""

import tkinter as tk
from tkinter import ttk

from app.ui import theme

DEFAULT = "From Logseq (default)"
TYPES = (("Document", "Document"), ("Presentation", "Presentation"), ("Publication Group", "Lecture group"))
# Explicit labels per publication type (F4): headings never derive from internal keys.
HEADINGS = {
    "Document": ("Documents", None),
    "Presentation": ("Presentations", None),
    "Publication Group": ("Groups", "Lectures in the selected groups"),
}
LOOK = (("presentation", "Slides theme"), ("document", "PDF theme"), ("preset", "App preset"))
TEMPLATES = (("presentation", "Slides template"), ("document", "PDF template"))
OUTPUTS = (("both", "Slides + PDF"), ("slides", "Slides only"), ("pdf", "PDF only"))
EMPTY_DISCONNECTED = ("Logseq is not connected. The app connects automatically once the Logseq HTTP API "
                      "server runs at {url}.")


def _choice_labels(choices, selected):
    """Combobox labels mapped to the value they select: the default first, a missing saved value last."""
    labels = {DEFAULT: None}
    labels.update((choice, choice) for choice in choices)
    if selected is not None and selected not in choices:
        labels[f"{selected} (not available)"] = selected
    return labels


def _label_for(labels, selected):
    return next(label for label, value in labels.items() if value == selected)


SECTION_GAP = 10  # space above each section of the configuration area


def has_overrides(state):
    """Whether ``state`` overrides a theme or the App preset, the choices Reset to Logseq clears."""
    return any(value is not None for value in state.selected_themes.values()) or state.selected_preset is not None


class PublishPage(ttk.Frame):
    def __init__(self, parent, app):
        super().__init__(parent, padding=(12, 10, 12, 0))
        self.app = app
        self._app_state = lambda: app.app_state
        self.columnconfigure(0, weight=1)
        self.search_var = tk.StringVar()
        self.group_by_parent_page = tk.BooleanVar(value=False)
        self.same_theme = tk.BooleanVar(value=False)
        self.effective_template_text = tk.StringVar(value="Slides template: chosen when you generate")
        self._look_labels = {}
        self._template_labels = {}
        self._advanced_open = False
        self._build_type(0)
        self._build_toolbar(1)
        self._build_lists(2)
        self._build_look(3)
        self._build_advanced(4)
        self._build_outputs(6)
        self._build_output(7)
        self._build_footer(8)
        self.initial_focus = self.search_entry

    # ------------------------------------------------------------ layout

    def _build_type(self, row):
        frame = ttk.Frame(self)
        frame.grid(row=row, column=0, sticky="w", pady=(0, 8))
        self.type_heading = ttk.Label(frame, text="Lecture type", style="Section.TLabel")
        self.type_heading.pack(side="left", padx=(0, 10))
        self.type_buttons = []
        for value, label in TYPES:
            button = ttk.Radiobutton(frame, text=label, value=value, variable=self.app.choice,
                                     command=self.app.update_choice, style="Segment.TRadiobutton")
            button.pack(side="left")
            self.type_buttons.append(button)

    def _build_toolbar(self, row):
        bar = ttk.Frame(self)
        bar.grid(row=row, column=0, sticky="ew", pady=(0, 6))
        self.search_label = ttk.Label(bar, text="Search")
        self.search_label.pack(side="left", padx=(0, 6))
        # A small requested width: the field takes the space the buttons leave (expand), so the
        # grouped view's two extra buttons never push Refresh out of the window.
        self.search_entry = ttk.Entry(bar, textvariable=self.search_var, width=8)
        self.search_entry.pack(side="left", fill="x", expand=True)
        self.search_var.trace_add("write", lambda *_: self.app.filter_presentations(None))
        self.select_all_button = ttk.Button(bar, text="Select all", style="Toolbar.TButton",
                                            command=self.app.select_all_publications)
        self.select_none_button = ttk.Button(bar, text="Select none", style="Toolbar.TButton",
                                             command=self.app.select_no_publications)
        self.group_by_parent_page_toggle = ttk.Checkbutton(
            bar, text="Group by parent page", variable=self.group_by_parent_page,
            command=self.app.on_group_by_parent_page)
        # Open and close all groups; shown only in the grouped view (presentation-selection).
        images = theme.images(self)
        self.expand_all_button = ttk.Button(bar, image=images["expand-all"], style="Toolbar.TButton",
                                            command=self.app.expand_all_groups)
        self.collapse_all_button = ttk.Button(bar, image=images["collapse-all"], style="Toolbar.TButton",
                                              command=self.app.collapse_all_groups)
        self.refresh_button = ttk.Button(bar, text="Refresh", style="Toolbar.TButton",
                                         command=self.app.refresh_from_logseq, state="disabled")
        for widget in (self.select_all_button, self.select_none_button, self.group_by_parent_page_toggle,
                       self.refresh_button):
            widget.pack(side="left", padx=(8, 0))

    def show_group_buttons(self, shown):
        """Show Open all groups and Close all groups right after Group by parent page."""
        if shown:
            self.expand_all_button.pack(side="left", padx=(6, 0), after=self.group_by_parent_page_toggle)
            self.collapse_all_button.pack(side="left", padx=(2, 0), after=self.expand_all_button)
        else:
            self.expand_all_button.pack_forget()
            self.collapse_all_button.pack_forget()

    def _build_lists(self, row):
        from app.ui.check_list import CheckList
        area = ttk.Frame(self)
        area.grid(row=row, column=0, sticky="nsew")
        self.rowconfigure(row, weight=1)
        area.rowconfigure(1, weight=1)
        area.columnconfigure((0, 1), weight=1, uniform="lists")
        self.list_area = area
        self.heading_frame = ttk.Frame(area)
        self.list_heading = ttk.Label(self.heading_frame, style="Section.TLabel")
        self.list_heading.pack(side="left")
        self.count_label = ttk.Label(self.heading_frame, style="Hint.TLabel")
        self.count_label.pack(side="right")
        self.group_frame, self.group_list = self._scrolled(area, CheckList, self.app.on_group_checks)
        self.members_frame = ttk.Frame(area)
        self.members_heading = ttk.Label(self.members_frame, style="Section.TLabel")
        self.members_heading.pack(side="left")
        self.publication_frame, self.publication_list = self._scrolled(
            area, CheckList, self.app.on_publication_checks, states=True, on_expand=self.app.on_groups_expanded)
        self.empty_frame = tk.Frame(area, background=theme.TOKENS["field"])
        self.empty_label = ttk.Label(self.empty_frame, style="Hint.TLabel", anchor="center", justify="center",
                                     wraplength=420, background=theme.TOKENS["field"])
        self.empty_label.pack(fill="x")
        # Next steps while Logseq is not connected (critique 2, N21).
        self.empty_buttons = tk.Frame(self.empty_frame, background=theme.TOKENS["field"])
        self.empty_actions = [
            ttk.Button(self.empty_buttons, text="How to connect…", command=lambda: self.app.show_logseq_setup()),
            ttk.Button(self.empty_buttons, text="Settings › Connection",
                       command=lambda: self.app.edit_config("connection")),
        ]
        for button in self.empty_actions:
            button.pack(side="left", padx=4)

    @staticmethod
    def _scrolled(parent, kind, on_change, **options):
        """A list with its scrollbar whose height is a whole number of rows (critique 2, N30)."""
        frame = ttk.Frame(parent)
        inner = ttk.Frame(frame)
        inner.pack(side="top", fill="x")
        widget = kind(inner, on_change, height=8, **options)
        scrollbar = ttk.Scrollbar(inner, orient="vertical", command=widget.yview)
        widget.configure(yscrollcommand=scrollbar.set)
        scrollbar.pack(side="right", fill="y")
        widget.pack(side="left", fill="x", expand=True)

        def fit(event):
            rowheight = int(str(ttk.Style(widget).lookup("Treeview", "rowheight")))
            rows = int(str(widget.cget("height")))
            chrome = widget.winfo_reqheight() - rows * rowheight
            wanted = max(3, (event.height - chrome) // rowheight)
            if wanted != rows:
                widget.configure(height=wanted)
        frame.bind("<Configure>", fit)
        return frame, widget

    def _section(self, row, title):
        """A section of the configuration area: a heading and its controls on the page's left edge (N29)."""
        frame = ttk.Frame(self)
        frame.grid(row=row, column=0, sticky="ew", pady=(SECTION_GAP, 0))
        frame.columnconfigure(0, weight=1)
        heading = ttk.Label(frame, text=title, style="Section.TLabel")
        heading.grid(row=0, column=0, sticky="w", pady=(0, 4))
        body = ttk.Frame(frame)
        body.grid(row=1, column=0, sticky="ew")
        return frame, heading, body

    def _build_look(self, row):
        self.look_frame, self.look_heading, frame = self._section(row, "Look")
        frame.columnconfigure((0, 1, 2), weight=1, uniform="look")
        self.look_boxes = {}
        for column, (target, label) in enumerate(LOOK):
            ttk.Label(frame, text=label).grid(row=0, column=column, sticky="w", padx=(0 if column == 0 else 8, 0))
            box = ttk.Combobox(frame, state="readonly", values=(DEFAULT,))
            box.set(DEFAULT)
            box.grid(row=1, column=column, sticky="ew", padx=(0 if column == 0 else 8, 0), pady=(2, 0))
            box.bind("<<ComboboxSelected>>", lambda _e, target=target: self._look_selected(target))
            self.look_boxes[target] = box
        self.same_theme_toggle = ttk.Checkbutton(frame, text="Use the same theme for the PDF",
                                                 variable=self.same_theme, command=self._same_theme_changed)
        self.same_theme_toggle.grid(row=2, column=0, columnspan=2, sticky="w", pady=(8, 0))
        self.reset_look_button = ttk.Button(frame, text="Reset to Logseq", command=self.reset_look)
        self.reset_look_button.grid(row=2, column=2, sticky="e", pady=(8, 0))
        self.look_notice = ttk.Label(frame, style="Hint.TLabel")
        self.look_notice.grid(row=3, column=0, columnspan=3, sticky="w", pady=(4, 0))
        self.look_notice.grid_remove()

    def _build_advanced(self, row):
        images = theme.images(self)
        self.advanced_toggle = ttk.Button(self, text="Advanced", style="Disclosure.TButton", compound="left",
                                          image=images["chevron-right"], command=self.toggle_advanced)
        self.advanced_toggle.grid(row=row, column=0, sticky="w", pady=(6, 0))
        body = ttk.Frame(self, padding=(18, 0, 0, 0))
        body.columnconfigure((0, 1), weight=1, uniform="advanced")
        self.template_boxes = {}
        for column, (target, label) in enumerate(TEMPLATES):
            ttk.Label(body, text=label).grid(row=0, column=column, sticky="w", padx=(0 if column == 0 else 8, 0))
            box = ttk.Combobox(body, state="readonly", values=(DEFAULT,))
            box.set(DEFAULT)
            box.grid(row=1, column=column, sticky="ew", padx=(0 if column == 0 else 8, 0), pady=(2, 0))
            box.bind("<<ComboboxSelected>>", lambda _e, target=target: self._template_selected(target))
            self.template_boxes[target] = box
        ttk.Label(body, textvariable=self.effective_template_text, style="Hint.TLabel").grid(
            row=2, column=0, columnspan=2, sticky="w", pady=(4, 0))
        self.advanced_body = body
        self._advanced_row = row + 1

    def _build_outputs(self, row):
        """Outputs and Auto-generate, in the configuration area below Look (critique 2, N27)."""
        _frame, self.outputs_heading, body = self._section(row, "Outputs")
        self.outputs = tk.StringVar(value="both")
        self.output_choice_buttons = []
        for value, label in OUTPUTS:
            button = ttk.Radiobutton(body, text=label, value=value, variable=self.outputs,
                                     command=self.app.on_outputs_changed, style="Segment.TRadiobutton")
            button.pack(side="left")
            self.output_choice_buttons.append(button)
        self.auto_generate_var = tk.BooleanVar(value=False)
        self.auto_generate_status = ttk.Label(body, text="Off", style="Hint.TLabel", width=20)
        self.auto_generate_status.pack(side="right")
        # Shown after a failed automatic generation (critique 2, N1).
        self.auto_generate_log_link = ttk.Button(body, text="Show Log", style="Link.TButton",
                                                 command=lambda: self.app.show_tab("log"))
        self.auto_generate_switch = ttk.Checkbutton(
            body, text="Auto-generate on change", style="Switch.TCheckbutton",
            variable=self.auto_generate_var, command=self.app.toggle_auto_generate)
        self.auto_generate_switch.pack(side="right", padx=(0, 6))

    def _build_output(self, row):
        self.output_frame, self.output_heading, frame = self._section(row, "Output folder")
        # The typed text takes effect on Return, focus-out or Change… (critique 2, N5).
        self.output_entry = ttk.Entry(frame, textvariable=self.app.output_text)
        self.output_entry.pack(side="left", fill="x", expand=True)
        self.output_entry.bind("<Return>", self.app.commit_output_folder)
        self.output_entry.bind("<FocusOut>", self.app.commit_output_folder)
        from app.ui.presentation_services import publish_services
        self.service_button=ttk.Button(frame,text="Services…",command=lambda:publish_services(self.app))
        self.service_button.pack(side="left",padx=(8,0))
        self.output_buttons = [
            ttk.Button(frame, text="Change…", command=self.app.browse_export_dir),
            ttk.Button(frame, text="Open folder", command=self.app.open_export_dir),
        ]
        for button in self.output_buttons:
            button.pack(side="left", padx=(8, 0))

    def _build_footer(self, row):
        """The status line with its next step, and the actions (critique 2, N27)."""
        ttk.Separator(self).grid(row=row, column=0, sticky="ew", pady=(SECTION_GAP, 0))
        footer = ttk.Frame(self, padding=(0, 8, 0, 8))
        footer.grid(row=row + 1, column=0, sticky="ew")
        footer.columnconfigure(0, weight=1)

        second = ttk.Frame(footer)
        second.grid(row=0, column=0, sticky="ew")
        second.columnconfigure(0, weight=1)
        status = ttk.Frame(second)
        status.grid(row=0, column=0, sticky="ew")
        self.status_text = tk.StringVar()
        self.status_label = ttk.Label(status, textvariable=self.status_text, wraplength=300, justify="left")
        self.status_label.pack(fill="x")
        # The next step after an outcome, e.g. "Show Log" or "Generate and Present" (critique 2, N38).
        self.status_action = ttk.Button(status, style="Link.TButton")
        # Wrap at the width the buttons leave, so no text hides behind them.
        status.bind("<Configure>", self._wrap_status)
        self.progress_frame = ttk.Frame(status)
        self.progress = ttk.Progressbar(self.progress_frame, orient="horizontal", mode="determinate", maximum=100)
        self.progress.pack(fill="x", pady=(4, 0))
        self.step_text = tk.StringVar()
        self.step_label = ttk.Label(self.progress_frame, textvariable=self.step_text, style="Hint.TLabel", justify="left")
        self.step_label.pack(anchor="w")
        buttons = ttk.Frame(second)
        buttons.grid(row=0, column=1, sticky="ne", padx=(12, 0))
        self.preview_button = ttk.Button(buttons, text="Preview", command=self.app.start_preview_selected_presentation)
        self.preview_arrow = ttk.Menubutton(buttons, takefocus=True, width=0, padding=(4, 4))
        self.preview_menu = self.app.preview_choices(self.preview_arrow)
        self.preview_arrow.configure(menu=self.preview_menu)
        self.present_button = ttk.Button(buttons, text="Present", command=self.app.start_generate_and_present)
        self.present_arrow = ttk.Menubutton(buttons, takefocus=True, width=0, padding=(4, 4))
        self.present_menu = tk.Menu(self.present_arrow, tearoff=False)
        self.app.add_present_choices(self.present_menu)
        self.present_arrow.configure(menu=self.present_menu)
        self.generate_button = ttk.Button(buttons, text="Generate", style="Accent.TButton", default="active",
                                          command=self.app.on_generate_button)
        # Open PDF is in the Publish menu and the Artifacts tab, so the footer fits 800 px (critique 2, N27).
        for button, arrow in ((self.preview_button, self.preview_arrow), (self.present_button, self.present_arrow)):
            button.pack(side="left", padx=(8, 0))
            arrow.pack(side="left", fill="y")
        self.generate_button.pack(side="left", padx=(8, 0))

    def set_status_action(self, label=None, command=None):
        """Show a link-style action under the status line, or hide it when ``label`` is ``None``."""
        if label is None:
            self.status_action.pack_forget()
            return
        self.status_action.configure(text=label, command=command)
        self.status_action.pack(anchor="w", before=self.progress_frame if self.progress_frame.winfo_manager() else None)

    def _wrap_status(self, event):
        width = max(120, event.width - 4)
        self.status_label.config(wraplength=width)
        self.step_label.config(wraplength=width)

    def show_progress(self, running):
        if running:
            self.progress_frame.pack(fill="x")
        else:
            self.progress_frame.pack_forget()
            self.step_text.set("")

    def show_empty(self, text, actions=False):
        """Explain an empty publication list (F18); an empty ``text`` hides the explanation.
        ``actions`` adds How to connect… and Settings › Connection."""
        if text:
            self.empty_label.config(text=text)
            if actions:
                self.empty_buttons.pack(pady=(10, 0))
            else:
                self.empty_buttons.pack_forget()
            self.empty_frame.place(in_=self.publication_frame, relx=0.5, rely=0.4, anchor="center", relwidth=0.9)
            self.empty_frame.lift()
        else:
            self.empty_frame.place_forget()

    # ------------------------------------------------------------ publication lists

    def show_mode(self, choice):
        heading, members = HEADINGS[choice]
        self.list_heading.config(text=heading)
        for widget in (self.heading_frame, self.group_frame, self.members_frame, self.publication_frame):
            widget.grid_forget()
        self.heading_frame.grid(row=0, column=0, columnspan=1 if members else 2, sticky="ew", pady=(0, 4))
        if members:
            self.members_heading.config(text=members)
            self.members_frame.grid(row=0, column=1, sticky="ew", padx=(12, 0), pady=(0, 4))
            self.group_frame.grid(row=1, column=0, sticky="nsew")
            self.publication_frame.grid(row=1, column=1, sticky="nsew", padx=(12, 0))
        else:
            self.publication_frame.grid(row=1, column=0, columnspan=2, sticky="nsew")
        # In a Lecture group the members follow the groups; they are shown, not chosen.
        self.publication_list.checkable = members is None

    def show_count(self, text):
        self.count_label.config(text=text)

    def focus_search(self, _event=None):
        self.search_entry.focus_set()
        self.search_entry.select_range(0, "end")
        return "break"

    # ------------------------------------------------------------ look

    def show_look(self, themes, presets):
        """Show the theme and App preset choices and the current overrides of ``AppState``."""
        state = self._app_state()
        selected = {"presentation": state.selected_themes.get("presentation"),
                    "document": state.selected_themes.get("document"), "preset": state.selected_preset}
        choices = {"presentation": themes["presentation"], "document": themes["document"], "preset": presets}
        missing = []
        for target, box in self.look_boxes.items():
            labels = _choice_labels(choices[target], selected[target])
            self._look_labels[target] = labels
            box.configure(values=tuple(labels))
            box.set(_label_for(labels, selected[target]))
            if selected[target] is not None and selected[target] not in choices[target]:
                missing.append(selected[target])
        if missing:
            self.look_notice.config(text="Saved choice not offered by this graph: " + ", ".join(missing))
            self.look_notice.grid()
        else:
            self.look_notice.grid_remove()
        slides = selected["presentation"]
        shared = slides is not None and slides in themes["document"]
        self.same_theme.set(shared and selected["document"] == slides)
        self.same_theme_toggle.state(["!disabled"] if shared else ["disabled"])
        self.look_boxes["document"].configure(state="disabled" if self.same_theme.get() else "readonly")
        # Reset to Logseq is offered only while the window overrides the Look (critique 2, N24).
        self.reset_look_button.state(["!disabled"] if has_overrides(state) else ["disabled"])

    def _look_selected(self, target):
        state = self._app_state()
        value = self._look_labels[target][self.look_boxes[target].get()]
        if target == "preset":
            state.update_selected_preset(value)
        elif target == "presentation" and self.same_theme.get():
            if value is not None and value in self.app.themes["document"]:
                state.select_theme_for_both_outputs(value)
            else:
                state.update_selected_theme("presentation", value)
                state.update_selected_theme("document", None)
        else:
            state.update_selected_theme(target, value)
        self._look_changed()

    def _same_theme_changed(self):
        state = self._app_state()
        slides = state.selected_themes.get("presentation")
        if self.same_theme.get() and slides is not None:
            state.select_theme_for_both_outputs(slides)
        else:
            state.update_selected_theme("document", None)
        self._look_changed()

    def reset_look(self):
        state = self._app_state()
        state.clear_theme_selections()
        state.update_selected_preset(None)
        self._look_changed(source="native-composition")

    def _look_changed(self, source="composition-override"):
        self.show_look(self.app.themes, self.app.app_presets)
        self.app.on_selection_changed(sync_state=False, source=source)

    # ------------------------------------------------------------ advanced

    def show_templates(self, presentation_templates, document_templates):
        state = self._app_state()
        overrides = {
            "presentation": state.selected_presentation_template if state.change_presentation_template else None,
            "document": state.selected_document_template if state.change_typst_template else None,
        }
        choices = {"presentation": presentation_templates, "document": document_templates}
        for target, box in self.template_boxes.items():
            labels = _choice_labels(choices[target], overrides[target])
            self._template_labels[target] = labels
            box.configure(values=tuple(labels))
            box.set(_label_for(labels, overrides[target]))
        count = sum(value is not None for value in overrides.values())
        suffix = "" if not count else f" ({count} override{'s' if count > 1 else ''})"
        self.advanced_toggle.config(text="Advanced" + suffix)

    def _template_selected(self, target):
        state = self._app_state()
        value = self._template_labels[target][self.template_boxes[target].get()]
        if target == "presentation":
            state.update_change_presentation_template(value is not None)
            state.update_presentation_template(value)
        else:
            state.update_change_typst_template(value is not None)
            state.update_document_template(value)
        self.show_templates(self.app.presentation_templates, self.app.document_templates)
        self.app.on_selection_changed(sync_state=False, source="template-choice")

    def toggle_advanced(self):
        self._advanced_open = not self._advanced_open
        images = theme.images(self)
        if self._advanced_open:
            self.advanced_body.grid(row=self._advanced_row, column=0, sticky="ew", pady=(2, 0))
        else:
            self.advanced_body.grid_forget()
        self.advanced_toggle.config(image=images["chevron-down" if self._advanced_open else "chevron-right"])
