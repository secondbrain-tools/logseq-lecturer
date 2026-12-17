"""A Treeview whose rows carry check marks, for every list on the Publish tab (F30, F31).

One click or Space toggles a row; the highlighted row is only the keyboard cursor.
Checked keys that a search hides stay checked. Branch rows (pages in the grouped
view) carry no check mark; Return or Space opens and closes them. Groups start closed; the list
remembers the groups the user opened, while a search opens matching branches only for its duration.
"""

from tkinter import ttk

from app.ui import theme


STATE_WIDTH = 230  # "Slides up to date, PDF out of date · 12 problems" at the default size


class CheckList(ttk.Treeview):
    def __init__(self, parent, on_change, *, height=10, checkable=True, states=False, on_expand=None):
        # The second column holds each row's recorded state, e.g. "up to date" (critique 2, N17).
        super().__init__(parent, show="tree", columns=("state",) if states else (), selectmode="browse", height=height)
        if states:
            self.column("state", width=STATE_WIDTH, stretch=False, anchor="e")
        self._states = {}
        self._on_change = on_change
        self.checkable = checkable
        self._images = theme.images(self)
        self._branches = set()
        self._open = set()  # the groups the user opened, kept across renders
        self._on_expand = on_expand
        self._leaf_keys = []
        self._eligible = ()
        self._checked = []
        self._searching = False
        self._anchor = None  # the last row clicked without Shift, for range checking
        self.bind("<Button-1>", self._click)
        self.bind("<space>", self._toggle_focused)
        self.bind("<Return>", self._toggle_focused_branch)
        # Tk sends these before it changes the row, so the memory is read when idle.
        self.bind("<<TreeviewOpen>>", lambda _event: self.after_idle(self._record_open))
        self.bind("<<TreeviewClose>>", lambda _event: self.after_idle(self._record_open))

    # ------------------------------------------------------------ rendering

    def render_flat(self, keys, label_for, checked, *, eligible=None):
        self._begin(checked, eligible if eligible is not None else keys)
        for key in keys:
            self._insert_leaf("", key, label_for(key))
        self._end()

    def render_groups(self, groups, label_for, checked, *, eligible, searching=False):
        self._sync_open()
        self._begin(checked, eligible)
        self._searching = searching

        def insert_groups(parent, children):
            for page, group in children.items():
                branch = f"{parent}/page:{page}"
                self.insert(parent, "end", branch, text=group.label,
                            open=searching or branch in self._open)
                self._branches.add(branch)
                insert_groups(branch, group.groups)
                for key in group.publications:
                    self._insert_leaf(branch, key, label_for(key))

        insert_groups("", groups)
        self._end()

    # ------------------------------------------------------------ groups

    def _sync_open(self):
        """Take the open state of the groups shown into the memory, unless a search opened them."""
        if self._searching:
            return
        for row in self._branches:
            if not self.exists(row):
                continue
            if self.item(row, "open"):
                self._open.add(row)
            else:
                self._open.discard(row)

    def set_expanded(self, rows):
        """Replace the remembered open groups, e.g. with those of the previous session."""
        self._open = set(rows)

    def expanded_groups(self):
        self._sync_open()
        return sorted(self._open)

    def _record_open(self):
        if self._searching:
            return
        if self._on_expand is not None:
            self._on_expand(self.expanded_groups())

    def _set_all(self, is_open):
        for row in self._branches:
            if self.exists(row):
                self.item(row, open=is_open)
        self._record_open()

    def expand_all(self):
        self._set_all(True)

    def collapse_all(self):
        self._set_all(False)

    def _begin(self, checked, eligible):
        self._focused = self.focus()
        self.delete(*self.get_children())
        self._branches.clear()
        self._leaf_keys = []
        self._eligible = tuple(eligible)
        allowed = set(self._eligible)
        self._checked = [key for key in checked if key in allowed]
        self._searching = False

    def _insert_leaf(self, parent, key, label):
        values = (self._states.get(key, ""),) if self.cget("columns") else ()
        self.insert(parent, "end", key, text=label, image=self._mark(key), values=values)
        self._leaf_keys.append(key)

    def _end(self):
        if self._focused and self.exists(self._focused):
            self.focus(self._focused)
            self.selection_set(self._focused)

    def _mark(self, key):
        if not self.checkable:
            return ""
        return self._images["row-check-on" if key in self._checked else "row-check-off"]

    # ------------------------------------------------------------ state

    def set_states(self, states):
        """Show ``states`` (key → text) in the state column; rows without a state stay empty."""
        self._states = dict(states)
        if not self.cget("columns"):
            return
        for key in self._leaf_keys:
            if self.exists(key):
                self.set(key, "state", self._states.get(key, ""))

    def checked(self):
        """Checked keys among the eligible ones, in the order they were checked."""
        return tuple(self._checked)

    def visible_keys(self):
        return tuple(self._leaf_keys)

    def set_checked(self, keys, *, notify=True):
        allowed = set(self._eligible)
        self._checked = [key for key in dict.fromkeys(keys) if key in allowed]
        for key in self._leaf_keys:
            self.item(key, image=self._mark(key))
        if notify:
            self._on_change(self.checked())

    def toggle(self, key):
        if not self.checkable or key not in self._leaf_keys:
            return
        keys = [k for k in self._checked if k != key]
        if key not in self._checked:
            keys.append(key)
        self.set_checked(keys)

    def check_visible(self):
        self.set_checked([*self._checked, *self._leaf_keys])

    def clear(self):
        self.set_checked([])

    def clear_visible(self):
        """Uncheck the shown rows; checks that a search hides stay."""
        shown = set(self._leaf_keys)
        self.set_checked([key for key in self._checked if key not in shown])

    # ------------------------------------------------------------ events

    def _click(self, event):
        row = self.identify_row(event.y)
        if not row or row in self._branches:
            return None  # the class binding opens branches and moves the cursor
        self.focus_set()
        self.focus(row)
        self.selection_set(row)
        anchor = self._anchor
        if event.state & 0x1 and anchor in self._leaf_keys and row in self._leaf_keys and self.checkable:
            # Shift-click: give every row from the anchor to this one the anchor's state (critique 2, N42).
            first, last = sorted((self._leaf_keys.index(anchor), self._leaf_keys.index(row)))
            span = self._leaf_keys[first:last + 1]
            if anchor in self._checked:
                self.set_checked([*self._checked, *span])
            else:
                self.set_checked([key for key in self._checked if key not in span])
            return "break"
        self._anchor = row
        self.toggle(row)
        return "break"

    def _toggle_focused(self, _event):
        row = self.focus()
        if row in self._branches:
            self.item(row, open=not self.item(row, "open"))
        elif row:
            self.toggle(row)
        return "break"

    def _toggle_focused_branch(self, _event):
        row = self.focus()
        if row in self._branches:
            self.item(row, open=not self.item(row, "open"))
            self._record_open()
            return "break"
        return None
