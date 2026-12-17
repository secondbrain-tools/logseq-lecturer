"""Short explanations on hover (suite-distribution, "Explain desktop controls in tooltips").

A tooltip appears ``DELAY_MS`` after the pointer enters its widget or keyboard focus moves to it,
and disappears when the pointer leaves, focus moves on, a button is pressed or a key is typed. Its text is a string or a callable, so a
disabled action can state why it is unavailable. Tooltips repeat or extend what labels say;
nothing a user needs to proceed lives only in a tooltip.
"""
import tkinter as tk
from collections.abc import Callable
from tkinter import ttk

DELAY_MS = 500
WRAP = 320


class Tooltip:
    def __init__(self, widget, text: str | Callable[[], str | None]):
        self.widget = widget
        self._text = text
        self._after = None
        self.window = None
        for sequence in ("<Enter>", "<FocusIn>"):
            widget.bind(sequence, self._schedule, add="+")
        for sequence in ("<Leave>", "<FocusOut>", "<ButtonPress>", "<KeyPress>", "<Destroy>"):
            widget.bind(sequence, self.hide, add="+")
        widget._lecturer_tooltip = self

    def text(self) -> str:
        value = self._text() if callable(self._text) else self._text
        return value or ""

    def _schedule(self, _event=None):
        self._cancel()
        self._after = self.widget.after(DELAY_MS, self.show)

    def _cancel(self):
        if self._after is not None:
            try:
                self.widget.after_cancel(self._after)
            except tk.TclError:
                pass
            self._after = None

    def show(self):
        self._after = None
        text = self.text()
        if not text or not self.widget.winfo_exists():
            return
        self.hide()
        window = tk.Toplevel(self.widget)
        window.wm_overrideredirect(True)
        try:
            window.wm_attributes("-type", "tooltip")
        except tk.TclError:
            pass  # only X11 window managers know window types
        ttk.Label(window, text=text, style="Tooltip.TLabel", wraplength=WRAP, justify="left").pack()
        x = self.widget.winfo_rootx() + 8
        y = self.widget.winfo_rooty() + self.widget.winfo_height() + 4
        window.wm_geometry(f"+{x}+{y}")
        self.window = window

    def hide(self, _event=None):
        self._cancel()
        if self.window is not None:
            try:
                self.window.destroy()
            except tk.TclError:
                pass
            self.window = None


def tooltip(widget, text) -> Tooltip:
    return Tooltip(widget, text)


def tooltip_text(widget) -> str | None:
    """The text a tooltip of ``widget`` would show now; None when it has none."""
    tip = getattr(widget, "_lecturer_tooltip", None)
    return tip.text() if tip is not None else None
