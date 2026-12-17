"""The desktop theme ``lecturer``: tokens, ttk styles, option-database rules and marks.

One calm, light theme on ttk's ``clam`` for every window of the Tk adapter, with one
accent taken from the Lecturer logo (design, "Visual system"). Windows use the named
styles below instead of local colours:

* ``Accent.TButton``: the window's single primary action.
* ``Title.TLabel`` (14 pt bold), ``Section.TLabel`` (11 pt bold), ``Hint.TLabel`` (9 pt, muted).
* ``Group.TLabelframe``, ``Navigation.Treeview``, ``Switch.TCheckbutton``.

Classic Tk widgets (Listbox, Text, Menu, Canvas, Frame) take their colours from the
option database, so they need no ``bg`` arguments. Check marks, switches and status
dots are SVG images that Tk 9 rasterises at the size ``tk scaling`` asks for.
"""

import tkinter as tk
import tkinter.font as tkfont
from tkinter import ttk
from typing import Literal

THEME = "lecturer"

# Two colour schemes with the same tokens (add-dark-colour-scheme). The dark scheme keeps the
# roles: its accent is light, so text on the accent is dark and pressed states get lighter.
PALETTES = {
    "light": {
        "surface": "#F6F7F7",      # window and page background
        "sunken": "#ECEFEF",       # navigation column
        "field": "#FFFFFF",        # entries, lists, trees, Log
        "border": "#D3D9DA",       # separators and section borders (decorative)
        "control": "#7A898E",      # outlines that identify a control: fields, check boxes, switch track
        "text": "#15282E",         # body text, from the logo navy
        "muted": "#4A5A5F",        # hints and secondary labels
        "disabled": "#8C989C",     # disabled text (exempt from contrast minimums)
        "accent": "#1F6F73",       # primary button, focus ring, checked marks
        "accent_active": "#185A5D",
        "accent_pressed": "#134749",
        "accent_soft": "#DCEFEF",  # selection and hover background, from the logo teal
        "on_accent": "#FFFFFF",
        "ok": "#2E7D32",
        "warn": "#9A5B00",
        "error": "#B3261E",
        "warn_soft": "#FBF0DC",   # configuration banner background
        "pressed": "#C8E3E3",     # a pressed button
    },
    "dark": {
        "surface": "#161C1E",
        "sunken": "#111618",
        "field": "#1D2528",
        "border": "#2F3B3F",
        "control": "#7F9094",
        "text": "#E4EBEC",
        "muted": "#A9B6BA",
        "disabled": "#66757A",
        "accent": "#5BBDBA",
        "accent_active": "#76CAC7",
        "accent_pressed": "#93D6D3",
        "accent_soft": "#20413F",
        "on_accent": "#0C2022",
        "ok": "#73C977",
        "warn": "#E3AA52",
        "error": "#F2948B",
        "warn_soft": "#3A2F19",
        "pressed": "#2A5452",
    },
}
SCHEMES = tuple(PALETTES)

# The active colour scheme's tokens. Module state: one Tk interpreter per process uses it, and
# ``use_scheme`` replaces its contents, so code that reads ``TOKENS[...]`` gets the active colours.
TOKENS = dict(PALETTES["light"])

# Text and the background it is drawn on: WCAG AA for normal text, 4.5:1.
TEXT_PAIRS = (
    ("text", "surface"), ("text", "field"), ("text", "sunken"), ("text", "accent_soft"),
    ("muted", "surface"), ("muted", "field"), ("muted", "sunken"),
    ("on_accent", "accent"), ("on_accent", "accent_active"), ("on_accent", "accent_pressed"),
    ("accent", "surface"), ("accent", "field"),
    ("ok", "surface"), ("ok", "field"), ("warn", "surface"), ("warn", "field"),
    ("error", "surface"), ("error", "field"), ("text", "warn_soft"), ("text", "pressed"),
)

# Marks that identify a control or a state: WCAG 1.4.11, 3:1 against their background.
CONTROL_PAIRS = (
    ("accent", "surface"), ("accent", "field"), ("control", "surface"), ("control", "field"),
    ("muted", "surface"),  # the scrollbar thumb under the pointer
    ("ok", "surface"), ("ok", "field"), ("warn", "surface"), ("warn", "field"),
    ("error", "surface"), ("error", "field"),
)

# Named fonts: family from TkDefaultFont (see app.ui.fonts), sizes from the type scale.
NAMED_FONTS: dict[str, tuple[int, Literal["normal", "bold"]]] = {
    "LecturerTitle": (14, "bold"),
    "LecturerSection": (11, "bold"),
    "LecturerNavigation": (11, "normal"),
    "LecturerHint": (9, "normal"),
    "LecturerLink": (10, "normal"),
}
# Fonts drawn underlined: a link differs from text by more than its colour (WCAG 1.4.1).
UNDERLINED_FONTS = {"LecturerLink"}


def _luminance(colour):
    colour = colour.lstrip("#")
    if len(colour) == 3:
        colour = "".join(c * 2 for c in colour)
    channels = []
    for i in (0, 2, 4):
        c = int(colour[i:i + 2], 16) / 255
        channels.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    red, green, blue = channels
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue


def contrast_ratio(first, second):
    """WCAG 2 contrast ratio of two ``#RRGGBB`` colours."""
    lighter, darker = sorted((_luminance(first), _luminance(second)), reverse=True)
    return (lighter + 0.05) / (darker + 0.05)


# ---------------------------------------------------------------- marks

def _svg(width, height, body, size):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size[0]}" height="{size[1]}" '
            f'viewBox="0 0 {width} {height}">{body}</svg>')


def _mark_sources():
    t = TOKENS
    check = '<path d="M3.5 7.2 6 9.6 10.6 4.6" fill="none" stroke="{}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
    box = '<rect x="0.75" y="0.75" width="12.5" height="12.5" rx="2.5" fill="{}" stroke="{}" stroke-width="1.5"/>'
    track = '<rect x="0.75" y="0.75" width="26.5" height="14.5" rx="7.25" fill="{}" stroke="{}" stroke-width="1.5"/>'
    knob = '<circle cx="{}" cy="8" r="5" fill="{}"/>'
    dot = '<circle cx="5" cy="5" r="{}" fill="{}" stroke="{}" stroke-width="1.5"/>'
    chevron = '<path d="{}" fill="none" stroke="{}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'
    return {
        "check-off": (14, 14, box.format(t["field"], t["control"])),
        "check-on": (14, 14, box.format(t["accent"], t["accent"]) + check.format(t["on_accent"])),
        "check-disabled": (14, 14, box.format(t["surface"], t["border"])),
        "check-on-disabled": (14, 14, box.format(t["border"], t["border"]) + check.format(t["field"])),
        "switch-off": (28, 16, track.format(t["field"], t["control"]) + knob.format(8, t["control"])),
        "switch-on": (28, 16, track.format(t["accent"], t["accent"]) + knob.format(20, t["on_accent"])),
        "switch-disabled": (28, 16, track.format(t["surface"], t["border"]) + knob.format(8, t["border"])),
        "dot-ok": (10, 10, dot.format(4.25, t["ok"], t["ok"])),
        "dot-warn": (10, 10, dot.format(4.25, t["warn"], t["warn"])),
        "dot-error": (10, 10, dot.format(4.25, t["error"], t["error"])),
        "dot-off": (10, 10, dot.format(4.25, t["field"], t["control"])),
        # List rows: the check box plus the gap before the row text, which Treeview does not add.
        "row-check-off": (20, 14, box.format(t["field"], t["control"])),
        "row-check-on": (20, 14, box.format(t["accent"], t["accent"]) + check.format(t["on_accent"])),
        # Problem rows: an error is a diamond, a warning a triangle, so the shape tells them apart (N37).
        "severity-error": (14, 12, f'<polygon points="5,1 9.5,6 5,11 0.5,6" fill="{t["error"]}"/>'),
        "severity-warning": (14, 12, f'<path d="M5 1.2 9.6 10.6H0.4Z" fill="{t["warn"]}"/>'),
        "chevron-right": (12, 12, chevron.format("M4.5 2.5 8 6 4.5 9.5", t["muted"])),
        "chevron-down": (12, 12, chevron.format("M2.5 4.5 6 8 9.5 4.5", t["muted"])),
        # Open and close all groups of the grouped list: two chevrons pointing down or up.
        "expand-all": (14, 14, chevron.format("M3.5 2.5 7 6 10.5 2.5M3.5 7.5 7 11 10.5 7.5", t["text"])),
        "collapse-all": (14, 14, chevron.format("M3.5 6 7 2.5 10.5 6M3.5 11 7 7.5 10.5 11", t["text"])),
    }


def images(widget):
    """The theme's marks for ``widget``'s interpreter, created once and kept alive there."""
    root = widget._root()
    cached = getattr(root, "_lecturer_images", None)
    if cached is not None:
        return cached
    # tk scaling is pixels per point; the marks are drawn for 96 dpi (0.75 pt per pixel).
    factor = float(root.tk.call("tk", "scaling")) * 72 / 96
    cached = {}
    for name, (width, height, body) in _mark_sources().items():
        size = (max(1, round(width * factor)), max(1, round(height * factor)))
        cached[name] = tk.PhotoImage(master=root, name=f"lecturer-{name}", format="svg",
                                     data=_svg(width, height, body, size))
    root._lecturer_images = cached
    return cached


# ---------------------------------------------------------------- theme

def _named_fonts(root):
    family = tkfont.nametofont("TkDefaultFont", root).actual("family")
    # A tkfont.Font deletes its Tcl font when it is collected, so the root keeps them.
    kept = root.__dict__.setdefault("_lecturer_fonts", {})
    for name, (size, weight) in NAMED_FONTS.items():
        underline = name in UNDERLINED_FONTS
        if name in tkfont.names(root):
            tkfont.nametofont(name, root).configure(family=family, size=size, weight=weight, underline=underline)
        else:
            kept[name] = tkfont.Font(root, name=name, family=family, size=size, weight=weight, underline=underline)


# Classic Tk widget classes. Rules name them explicitly: a bare ``*Font`` or ``*Background``
# would also set the widget options of ttk widgets and override their styles.
_CLASSIC = ("Frame", "Toplevel", "Canvas", "Label", "Message", "Listbox", "Text", "Entry",
            "Button", "Checkbutton", "Radiobutton", "Menubutton", "Menu", "Scale", "Spinbox",
            "LabelFrame", "PanedWindow")


def _options(root):
    t = TOKENS
    common = {
        "background": t["surface"], "foreground": t["text"], "highlightBackground": t["surface"],
        "highlightColor": t["accent"], "activeBackground": t["accent_soft"], "activeForeground": t["text"],
        "disabledForeground": t["disabled"], "selectBackground": t["accent_soft"],
        "selectForeground": t["text"], "inactiveSelectBackground": t["accent_soft"],
        "insertBackground": t["text"], "troughColor": t["border"], "font": "TkDefaultFont",
    }
    for widget_class in _CLASSIC:
        for option, value in common.items():
            root.option_add(f"*{widget_class}.{option}", value)
    rules = {
        "*Listbox.background": t["field"],
        "*Listbox.borderWidth": 0,
        "*Listbox.highlightThickness": 1,
        "*Listbox.highlightBackground": t["control"],
        "*Listbox.activeStyle": "none",
        "*Text.background": t["field"],
        "*Text.borderWidth": 0,
        "*Text.highlightThickness": 1,
        "*Text.highlightBackground": t["control"],
        "*Text.font": "TkFixedFont",
        "*Entry.background": t["field"],
        "*Canvas.highlightThickness": 0,
        "*Menu.background": t["field"],
        "*Menu.relief": "flat",
        "*Menu.borderWidth": 1,
        "*Menu.activeBorderWidth": 0,
        "*Menu.selectColor": t["accent"],
    }
    for pattern, value in rules.items():
        root.option_add(pattern, value)


def _configure(style, marks, root):
    t = TOKENS
    linespace = tkfont.nametofont("TkDefaultFont", root).metrics("linespace")
    style.configure(
        ".", background=t["surface"], foreground=t["text"], fieldbackground=t["field"],
        bordercolor=t["control"], lightcolor=t["surface"], darkcolor=t["surface"],
        troughcolor=t["border"], selectbackground=t["accent_soft"], selectforeground=t["text"],
        insertcolor=t["text"], focuscolor=t["accent"], arrowcolor=t["text"], font="TkDefaultFont",
        borderwidth=1, relief="flat",
    )
    # A derived theme inherits clam's elements but not its style settings, so the
    # clam defaults that shape controls are restated here.
    style.map(".", foreground=[("disabled", t["disabled"])])

    style.configure("TButton", padding=(12, 4), width=-9, relief="raised", background=t["field"],
                    bordercolor=t["control"], lightcolor=t["field"], darkcolor=t["field"], anchor="center")
    style.configure("TMenubutton", padding=(10, 4), relief="raised", background=t["field"],
                    bordercolor=t["control"], lightcolor=t["field"], darkcolor=t["field"])
    style.map("TMenubutton", background=[("active", t["accent_soft"])], bordercolor=[("focus", t["accent"])])
    style.configure("Status.TMenubutton", relief="flat", background=t["surface"], bordercolor=t["surface"],
                    lightcolor=t["surface"], darkcolor=t["surface"], padding=(8, 3), arrowcolor=t["muted"])
    style.map("Status.TMenubutton", background=[("active", t["accent_soft"])],
              bordercolor=[("focus", t["accent"])], lightcolor=[("active", t["accent_soft"])],
              darkcolor=[("active", t["accent_soft"])])
    style.map("TButton",
              background=[("disabled", t["surface"]), ("pressed", t["pressed"]), ("active", t["accent_soft"])],
              lightcolor=[("pressed", t["pressed"]), ("active", t["accent_soft"])],
              darkcolor=[("pressed", t["pressed"]), ("active", t["accent_soft"])],
              bordercolor=[("disabled", t["border"]), ("focus", t["accent"])])
    style.configure("Accent.TButton", background=t["accent"], foreground=t["on_accent"],
                    bordercolor=t["accent"], lightcolor=t["accent"], darkcolor=t["accent"])
    style.map("Accent.TButton",
              background=[("disabled", t["surface"]), ("pressed", t["accent_pressed"]), ("active", t["accent_active"])],
              lightcolor=[("disabled", t["surface"]), ("pressed", t["accent_pressed"]), ("active", t["accent_active"])],
              darkcolor=[("disabled", t["surface"]), ("pressed", t["accent_pressed"]), ("active", t["accent_active"])],
              bordercolor=[("disabled", t["border"]), ("focus", t["accent_pressed"])],
              foreground=[("disabled", t["disabled"])])

    for field in ("TEntry", "TCombobox", "TSpinbox"):
        style.configure(field, padding=4, bordercolor=t["control"], lightcolor=t["field"],
                        darkcolor=t["field"], fieldbackground=t["field"], background=t["surface"],
                        insertwidth=1)
        style.map(field, bordercolor=[("disabled", t["border"]), ("focus", t["accent"])],
                  lightcolor=[("focus", t["accent"])],
                  fieldbackground=[("disabled", t["surface"]), ("readonly", t["field"])])
    style.map("TCombobox", selectbackground=[("readonly", t["field"])],
              selectforeground=[("readonly", t["text"])])

    style.configure("TLabel", background=t["surface"])
    style.configure("Title.TLabel", font="LecturerTitle")
    style.configure("Section.TLabel", font="LecturerSection")
    style.configure("Hint.TLabel", font="LecturerHint", foreground=t["muted"])
    # A text action in the status line: accent text, no frame, underlined on hover and focus.
    style.configure("Link.TButton", relief="flat", padding=(0, 2), width=0, anchor="w",
                    background=t["surface"], foreground=t["accent"], bordercolor=t["surface"],
                    lightcolor=t["surface"], darkcolor=t["surface"], font="LecturerLink")
    style.map("Link.TButton", background=[("active", t["surface"]), ("pressed", t["surface"])],
              lightcolor=[("active", t["surface"])], darkcolor=[("active", t["surface"])],
              foreground=[("active", t["accent_active"]), ("pressed", t["accent_pressed"])],
              bordercolor=[("focus", t["accent"])])
    style.configure("Banner.TFrame", background=t["warn_soft"], relief="solid", borderwidth=1, bordercolor=t["warn"])
    style.configure("Banner.TLabel", background=t["warn_soft"], foreground=t["text"])
    style.configure("BannerLink.TButton", relief="flat", padding=(0, 0), width=0, anchor="w",
                    background=t["warn_soft"], foreground=t["text"], bordercolor=t["warn_soft"],
                    lightcolor=t["warn_soft"], darkcolor=t["warn_soft"], font="LecturerLink")
    style.map("BannerLink.TButton", background=[("active", t["warn_soft"]), ("pressed", t["warn_soft"])],
              lightcolor=[("active", t["warn_soft"])], darkcolor=[("active", t["warn_soft"])],
              bordercolor=[("focus", t["text"])])
    style.configure("Tooltip.TLabel", font="LecturerHint", background=t["field"], foreground=t["text"],
                    relief="solid", borderwidth=1, bordercolor=t["control"], padding=(8, 4))
    style.configure("TLabelframe", bordercolor=t["border"], lightcolor=t["surface"], darkcolor=t["surface"])
    style.configure("TLabelframe.Label", font="LecturerSection")
    style.configure("Group.TLabelframe", padding=(12, 8, 12, 10))
    style.configure("TSeparator", background=t["border"])

    style.configure("Treeview", background=t["field"], fieldbackground=t["field"], foreground=t["text"],
                    bordercolor=t["control"], lightcolor=t["field"], darkcolor=t["field"],
                    rowheight=linespace + 8)
    # The keyboard cursor row of a focused list is marked like a native active selection, 3:1 against
    # the list (critique 2, N3); without focus the selection stays quiet.
    style.map("Treeview",
              background=[("selected", "focus", t["accent"]), ("selected", t["accent_soft"])],
              foreground=[("selected", "focus", t["on_accent"]), ("selected", t["text"])],
              bordercolor=[("focus", t["accent"])])
    style.configure("Treeview.Heading", background=t["surface"], font="TkHeadingFont", relief="flat",
                    bordercolor=t["border"], lightcolor=t["surface"], darkcolor=t["surface"], padding=(6, 4))
    style.map("Treeview.Heading", background=[("active", t["accent_soft"])])
    nav_linespace = tkfont.nametofont("LecturerNavigation", root).metrics("linespace")
    style.configure("Navigation.Treeview", font="LecturerNavigation", rowheight=nav_linespace + 14,
                    background=t["sunken"], fieldbackground=t["sunken"], borderwidth=0, indent=0)
    style.layout("Navigation.Treeview", [("Treeview.treearea", {"sticky": "nswe"})])

    style.configure("TNotebook", bordercolor=t["border"], lightcolor=t["surface"], darkcolor=t["surface"],
                    tabmargins=(8, 4, 8, 0))
    style.configure("TNotebook.Tab", padding=(14, 6), background=t["surface"], bordercolor=t["border"],
                    lightcolor=t["surface"], darkcolor=t["surface"])
    style.map("TNotebook.Tab",
              background=[("selected", t["field"]), ("active", t["accent_soft"])],
              lightcolor=[("selected", t["accent"])],
              expand=[("selected", (1, 1, 1, 0))])

    # The thumb is a control mark, 3:1 against its trough (critique 2, N31).
    style.configure("TScrollbar", background=t["control"], troughcolor=t["surface"], bordercolor=t["surface"],
                    lightcolor=t["control"], darkcolor=t["control"], arrowcolor=t["muted"], gripcount=0)
    style.map("TScrollbar", background=[("active", t["muted"])], lightcolor=[("active", t["muted"])],
              darkcolor=[("active", t["muted"])])
    style.configure("TProgressbar", background=t["accent"], troughcolor=t["border"],
                    bordercolor=t["border"], lightcolor=t["accent"], darkcolor=t["accent"])

    # Segmented control: Toolbutton elements, one bordered segment per choice.
    style.layout("Segment.TRadiobutton", [("Toolbutton.border", {"sticky": "nswe", "children": [
        ("Toolbutton.focus", {"sticky": "nswe", "children": [
            ("Toolbutton.padding", {"sticky": "nswe", "children": [
                ("Toolbutton.label", {"sticky": "nswe"})]})]})]})])
    style.configure("Segment.TRadiobutton", padding=(14, 4), relief="raised", borderwidth=1, anchor="center",
                    background=t["field"], bordercolor=t["control"], lightcolor=t["field"], darkcolor=t["field"],
                    focuscolor=t["accent"])
    style.map("Segment.TRadiobutton",
              # The chosen segment is filled with the accent, 3:1 against the others (critique 2, N4).
              background=[("selected", t["accent"]), ("active", t["sunken"])],
              lightcolor=[("selected", t["accent"]), ("active", t["sunken"])],
              darkcolor=[("selected", t["accent"]), ("active", t["sunken"])],
              foreground=[("selected", t["on_accent"])],
              bordercolor=[("selected", t["accent"])])
    # Compact buttons for the list toolbar, so the toolbar fits the window's minimum width.
    style.configure("Toolbar.TButton", padding=(8, 3), width=0)
    style.configure("Disclosure.TButton", relief="flat", padding=(2, 4), anchor="w", width=0,
                    background=t["surface"], bordercolor=t["surface"], lightcolor=t["surface"],
                    darkcolor=t["surface"], font="LecturerSection")
    style.map("Disclosure.TButton", background=[("active", t["sunken"])], lightcolor=[("active", t["sunken"])],
              darkcolor=[("active", t["sunken"])], bordercolor=[("focus", t["accent"])])

    style.configure("TRadiobutton", indicatorbackground=t["field"], indicatorforeground=t["accent"],
                    upperbordercolor=t["control"], lowerbordercolor=t["control"], indicatormargin=(0, 0, 6, 0))
    style.map("TRadiobutton", background=[("active", t["surface"])],
              indicatorbackground=[("disabled", t["surface"])])

    style.configure("TCheckbutton", padding=(0, 2))
    style.map("TCheckbutton", background=[("active", t["surface"])])


def _create_elements(style, marks, root):
    """The image elements of check boxes and switches: created once per theme; the marks recolour in place."""
    # The element is wider than its image, which leaves the gap before the label.
    gap = round(6 * float(root.tk.call("tk", "scaling")) * 72 / 96)
    style.element_create("Lecturer.Checkbutton.indicator", "image", marks["check-off"],
                         ("disabled", "selected", marks["check-on-disabled"]),
                         ("disabled", marks["check-disabled"]),
                         ("selected", marks["check-on"]), width=marks["check-off"].width() + gap, sticky="w")
    style.element_create("Lecturer.Switch.indicator", "image", marks["switch-off"],
                         ("disabled", marks["switch-disabled"]),
                         ("selected", marks["switch-on"]), width=marks["switch-off"].width() + gap + 2, sticky="w")
    for name, indicator in (("TCheckbutton", "Lecturer.Checkbutton.indicator"),
                            ("Switch.TCheckbutton", "Lecturer.Switch.indicator")):
        style.layout(name, [("Checkbutton.padding", {"sticky": "nswe", "children": [
            (indicator, {"side": "left", "sticky": ""}),
            ("Checkbutton.focus", {"side": "left", "sticky": "w", "children": [
                ("Checkbutton.label", {"sticky": "nswe"})]})]})])


def apply(widget, scheme=None):
    """Use the ``lecturer`` theme in ``widget``'s interpreter and return its ``ttk.Style``.

    Safe to call from every window: the theme, fonts, marks and option rules are
    created once per interpreter. ``scheme`` (``"light"`` or ``"dark"``) chooses the colour
    scheme; before the theme exists it is set directly, so the first window opens in it.
    """
    root = widget._root()
    style = ttk.Style(root)
    if scheme is not None and THEME not in style.theme_names():
        TOKENS.clear()
        TOKENS.update(PALETTES[scheme])
    elif scheme is not None:
        use_scheme(root, scheme)
    if THEME not in style.theme_names():
        _named_fonts(root)
        marks = images(root)
        _options(root)
        style.theme_create(THEME, parent="clam")
        style.theme_use(THEME)
        _configure(style, marks, root)
        _create_elements(style, marks, root)
    elif style.theme_use() != THEME:
        style.theme_use(THEME)
    root.configure(background=TOKENS["surface"])
    return style


# ---------------------------------------------------------------- colour schemes

# Colour options of classic Tk widgets; the ones that paint an area take background tokens.
COLOUR_OPTIONS = ("background", "foreground", "highlightbackground", "highlightcolor", "activebackground",
                  "activeforeground", "disabledforeground", "selectbackground", "selectforeground",
                  "inactiveselectbackground", "insertbackground", "troughcolor", "selectcolor",
                  "readonlybackground", "disabledbackground")
BACKGROUND_OPTIONS = {"background", "highlightbackground", "activebackground", "selectbackground",
                      "inactiveselectbackground", "troughcolor", "readonlybackground", "disabledbackground"}
BACKGROUND_TOKENS = {"surface", "sunken", "field", "border", "accent_soft", "warn_soft", "pressed"}
_TAG_OPTIONS = ("foreground", "background")


def current_scheme():
    """The colour scheme whose tokens are active."""
    return next((name for name, palette in PALETTES.items() if palette == TOKENS), "light")


def colour_mapping(old, new):
    """``recolour(option, value)``: the ``new`` colour of the token whose ``old`` colour ``value`` is, or ``None``.

    Where two tokens share a colour (light ``field`` and ``on_accent``), an option that paints an
    area takes the background token and any other option the foreground token.
    """
    tokens_by_colour = {}
    for token, colour in old.items():
        tokens_by_colour.setdefault(colour.upper(), []).append(token)

    def recolour(option, value):
        tokens = tokens_by_colour.get(str(value).upper())
        if not tokens:
            return None
        if len(tokens) > 1:
            area = option.lower() in BACKGROUND_OPTIONS
            tokens = [token for token in tokens if (token in BACKGROUND_TOKENS) == area] or tokens
        return new[tokens[0]]
    return recolour


def _recolour_widgets(root, recolour):
    """Give every classic widget, ``Text`` tag, ``Treeview`` tag and menu entry the new token colours."""
    pending = [root]
    while pending:
        widget = pending.pop()
        pending.extend(widget.winfo_children())
        changes = {}
        for option in COLOUR_OPTIONS:
            try:
                value = widget.cget(option)
            except tk.TclError:
                continue
            colour = recolour(option, value)
            if colour is not None:
                changes[option] = colour
        if changes:
            widget.configure(**changes)
        if isinstance(widget, tk.Text):
            for tag in widget.tag_names():
                tag_changes = {option: recolour(option, widget.tag_cget(tag, option)) for option in _TAG_OPTIONS}
                tag_changes = {option: colour for option, colour in tag_changes.items() if colour}
                if tag_changes:
                    widget.tag_configure(tag, **tag_changes)
        elif isinstance(widget, ttk.Treeview):
            for tag in widget.tk.splitlist(widget.tk.call(widget, "tag", "names")):
                tag_changes = {option: recolour(option, widget.tag_configure(tag, option)) for option in _TAG_OPTIONS}
                tag_changes = {option: colour for option, colour in tag_changes.items() if colour}
                if tag_changes:
                    widget.tag_configure(tag, **tag_changes)
        elif isinstance(widget, tk.Menu):
            last = widget.index("end")
            for index in range(0 if last is None else last + 1):
                if widget.type(index) in ("separator", "tearoff"):
                    continue
                entry_changes = {}
                for option in ("background", "foreground", "activebackground", "activeforeground"):
                    colour = recolour(option, widget.entrycget(index, option))
                    if colour is not None:
                        entry_changes[option] = colour
                if entry_changes:
                    widget.entryconfigure(index, **entry_changes)


def use_scheme(widget, scheme):
    """Switch ``widget``'s interpreter to the colour scheme ``scheme``; ``False`` when it is already in use.

    Open windows are recoloured in place: ttk styles are configured again, the marks are
    rendered again into the same images, the option database gets the new rules for later
    windows, and classic widgets get the new colours of their tokens.
    """
    root = widget._root()
    new = PALETTES[scheme]
    if TOKENS == new:
        return False
    old = dict(TOKENS)
    TOKENS.clear()
    TOKENS.update(new)
    marks = images(root)
    for name, (width, height, body) in _mark_sources().items():
        image = marks[name]
        image.configure(data=_svg(width, height, body, (image.width(), image.height())))
    style = ttk.Style(root)
    if THEME in style.theme_names():
        _configure(style, marks, root)
    _options(root)
    _recolour_widgets(root, colour_mapping(old, new))
    root.configure(background=TOKENS["surface"])
    return True
