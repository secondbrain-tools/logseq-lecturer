"""A focusable status item for the window header: a dot, readable text and a menu of actions.

The text always names the state ("Preview: running"), so the dot's colour is never the
only signal (suite-distribution, "Present desktop windows in one visual style").
"""

import tkinter as tk
from tkinter import ttk

from app.ui import theme

STATES = ("ok", "warn", "error", "off")


class StatusItem(ttk.Menubutton):
    def __init__(self, master, name):
        super().__init__(master, style="Status.TMenubutton", takefocus=True, compound="left")
        self.name = name
        self.menu = tk.Menu(self, tearoff=0)
        self.configure(menu=self.menu)
        self.state_name = "off"

    def set(self, state, text):
        """Show ``state`` (one of ``STATES``) as a dot and ``"<name>: <text>"``."""
        if state not in STATES:
            raise ValueError(state)
        self.state_name = state
        self.configure(text=f"{self.name}: {text}", image=theme.images(self)["dot-" + state])

    def set_actions(self, actions):
        """Replace the menu. ``actions`` holds ``(label, command, enabled)`` tuples or ``None`` for a separator."""
        self.menu.delete(0, "end")
        for action in actions:
            if action is None:
                self.menu.add_separator()
                continue
            label, command, enabled = action
            self.menu.add_command(label=label, command=command, state="normal" if enabled else "disabled")
