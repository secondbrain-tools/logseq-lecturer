"""The Log tab: a read-only, scrollable record of runs with Copy and Clear (F20, F24).

The application appends with ``insert`` as before; the reader can select and copy but
not type. Each run starts with a timestamped heading, and a failure shows a plain summary
whose technical details (a traceback) stay hidden until the reader asks for them.
"""

import tkinter as tk
from datetime import datetime
from tkinter import font as tkfont
from tkinter import ttk

from app.ui import theme

SHOW_DETAILS = "▸ Show technical details"
HIDE_DETAILS = "▾ Hide technical details"


class LogText(tk.Text):
    def __init__(self, master, **options):
        super().__init__(master, state="disabled", wrap="word", takefocus=1, font="TkFixedFont", **options)
        bold = tkfont.nametofont("TkFixedFont", self).copy()
        bold.configure(weight="bold")
        self._heading_font = bold  # a Font deletes its Tcl font when collected
        self.tag_configure("heading", font=bold, spacing1=4, spacing3=2)
        self.tag_configure("summary", foreground=theme.TOKENS["error"])
        self.tag_configure("toggle", foreground=theme.TOKENS["accent"], underline=True)
        self.tag_bind("toggle", "<Enter>", lambda _e: self.configure(cursor="hand2"))
        self.tag_bind("toggle", "<Leave>", lambda _e: self.configure(cursor=""))
        self._details = 0
        self.details_shown = False  # the Log tab's "Technical details" check box
        self.on_write = None  # called before each write, e.g. to end "Undo clear"

    # The widget stays disabled for the reader; the application writes through these.
    def insert(self, index, chars, *args):
        if self.on_write is not None:
            self.on_write()
        self.configure(state="normal")
        try:
            super().insert(index, chars, *args)
        finally:
            self.configure(state="disabled")
        self.see("end")

    def delete(self, index1, index2=None):
        self.configure(state="normal")
        try:
            super().delete(index1, index2)
        finally:
            self.configure(state="disabled")

    def heading(self, title):
        """Start a run: a blank line after earlier runs, then "<title> · <date and time>"."""
        separator = "\n" if self.get("1.0", "end-1c") else ""
        self.insert("end", separator)
        self.insert("end", f"{title} · {datetime.now():%Y-%m-%d %H:%M:%S}\n", ("heading",))

    def outcome(self, text):
        """End a run's section with its outcome, e.g. "Completed at 14:32:05 · 2 problems"."""
        self.insert("end", text.rstrip("\n") + "\n", ("outcome",))

    def details(self, summary, technical=""):
        """A plain summary line; ``technical`` follows it, hidden behind a toggle."""
        self.insert("end", summary.rstrip("\n") + "\n", ("summary",))
        if not technical:
            return
        self._details += 1
        toggle, body = f"toggle-{self._details}", f"details-{self._details}"
        self.tag_configure(body, elide=not self.details_shown)
        self.insert("end", HIDE_DETAILS if self.details_shown else SHOW_DETAILS, ("toggle", toggle))
        self.insert("end", "\n")
        self.insert("end", technical.rstrip("\n") + "\n", (body,))
        self.tag_bind(toggle, "<Button-1>", lambda _e: self._toggle(toggle, body))

    def show_all_details(self, shown):
        """Show or hide the technical details of every run, and of later ones."""
        self.details_shown = bool(shown)
        for number in range(1, self._details + 1):
            toggle, body = f"toggle-{number}", f"details-{number}"
            if self.tag_ranges(toggle) and bool(int(self.tag_cget(body, "elide") or 0)) == self.details_shown:
                self._toggle(toggle, body)

    def _toggle(self, toggle, body):
        hidden = bool(int(self.tag_cget(body, "elide") or 0))
        self.tag_configure(body, elide=not hidden)
        start, end = self.tag_ranges(toggle)
        self.configure(state="normal")
        try:
            super().delete(start, end)
            super().insert(start, HIDE_DETAILS if hidden else SHOW_DETAILS, ("toggle", toggle))
        finally:
            self.configure(state="disabled")
        return "break"


class LogView(ttk.Frame):
    """The Log tab: Copy and Clear above the text, a vertical scrollbar beside it."""

    def __init__(self, master):
        super().__init__(master, padding=(8, 8, 8, 8))
        bar = ttk.Frame(self)
        bar.pack(fill="x", pady=(0, 6))
        ttk.Label(bar, text="Runs stay until you clear them or quit the app.",
                  style="Hint.TLabel").pack(side="left")
        # Offered after Clear until the next write (critique 2, N23).
        self.undo_button = ttk.Button(bar, text="Undo clear", style="Link.TButton", command=self.undo_clear)
        self._cleared = None
        # A keyboard path to the technical details of every run (critique 2, N23).
        self._details_var = tk.BooleanVar(self, value=False)
        self.details_toggle = ttk.Checkbutton(bar, text="Technical details", variable=self._details_var,
                                              command=lambda: self.text.show_all_details(self._details_var.get()))
        self.buttons = [ttk.Button(bar, text="Copy", command=self.copy),
                        ttk.Button(bar, text="Clear", command=self.clear)]
        for button in reversed(self.buttons):
            button.pack(side="right", padx=(8, 0))
        self.details_toggle.pack(side="right", padx=(8, 0))
        body = ttk.Frame(self)
        body.pack(fill="both", expand=True)
        self.text = LogText(body)
        self.scrollbar = ttk.Scrollbar(body, orient="vertical", command=self.text.yview)
        self.text.configure(yscrollcommand=self.scrollbar.set)
        self.scrollbar.pack(side="right", fill="y")
        self.text.pack(side="left", fill="both", expand=True)

    def copy(self):
        """Copy the whole Log, including hidden technical details."""
        self.clipboard_clear()
        self.clipboard_append(self.text.get("1.0", "end-1c"))

    def clear(self):
        """Empty the Log; until the next write, Undo clear brings it back with its formatting."""
        if not self.text.get("1.0", "end-1c"):
            return
        self._cleared = self.text.dump("1.0", "end-1c", text=True, tag=True)
        self.text.delete("1.0", "end")
        self.undo_button.pack(side="left", padx=(8, 0))
        self.text.on_write = self._forget_clear

    def _forget_clear(self):
        self._cleared = None
        self.text.on_write = None
        self.undo_button.pack_forget()

    def undo_clear(self):
        cleared = self._cleared
        self._forget_clear()
        if not cleared:
            return
        tags = []
        for key, value, _index in cleared:
            if key == "tagon":
                tags.append(value)
            elif key == "tagoff" and value in tags:
                tags.remove(value)
            elif key == "text":
                self.text.insert("end", value, tuple(tags))
