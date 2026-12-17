"""Desktop typefaces for the Tk adapter.

The application ships DejaVu Sans and DejaVu Sans Mono in ``app/fonts``. On Linux,
Tk renders through Xft and finds fonts through fontconfig (ADR-suite-013).
:func:`prepare_environment` gives fontconfig an application configuration that adds
the packaged directory to the host configuration. It copies no font files into the
user's home directory and does not run ``fc-cache``. It must run before the first
``tk.Tk()`` of the process, because fontconfig reads its configuration only once.

:func:`configure_tkinter` then assigns the packaged typefaces to Tk's named fonts.
"""

import os
import sys
import tkinter.font as tkfont
from pathlib import Path
from typing import Literal, MutableMapping, Optional
from xml.sax.saxutils import escape

SANS = "DejaVu Sans"
MONO = "DejaVu Sans Mono"

# Named Tk font -> (family role, size in points, weight). Sizes follow design's type scale.
NAMED_FONTS: dict[str, tuple[str, int, Literal["normal", "bold"]]] = {
    "TkDefaultFont": ("sans", 10, "normal"),
    "TkTextFont": ("sans", 10, "normal"),
    "TkMenuFont": ("sans", 10, "normal"),
    "TkHeadingFont": ("sans", 10, "bold"),
    "TkCaptionFont": ("sans", 11, "bold"),
    "TkSmallCaptionFont": ("sans", 9, "normal"),
    "TkIconFont": ("sans", 10, "normal"),
    "TkTooltipFont": ("sans", 9, "normal"),
    "TkFixedFont": ("mono", 10, "normal"),
}

_HOST_CONFIG = "/etc/fonts/fonts.conf"
_CONFIG_PARTS = ("logseq-lecturer", "fontconfig", "fonts.conf")


def packaged_fonts_dir() -> Path:
    """Directory of the packaged DejaVu typefaces (``app/fonts``)."""
    return Path(__file__).resolve().parent.parent / "fonts"


def _config_path(environ) -> Path:
    cache_home = environ.get("XDG_CACHE_HOME") or str(Path(environ.get("HOME") or Path.home()) / ".cache")
    return Path(cache_home).joinpath(*_CONFIG_PARTS)


def _render(base: str, cache_dir: Path) -> str:
    return (
        '<?xml version="1.0"?>\n'
        '<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">\n'
        "<!-- Written by Logseq Lecturer: the host configuration plus the packaged typefaces. -->\n"
        "<fontconfig>\n"
        f'  <include ignore_missing="yes">{escape(base)}</include>\n'
        f"  <dir>{escape(str(packaged_fonts_dir()))}</dir>\n"
        f"  <cachedir>{escape(str(cache_dir))}</cachedir>\n"
        "</fontconfig>\n"
    )


def prepare_environment(environ: Optional[MutableMapping[str, str]] = None) -> Optional[Path]:
    """Point fontconfig at the host configuration plus the packaged typefaces.

    Writes ``$XDG_CACHE_HOME/logseq-lecturer/fontconfig/fonts.conf`` and sets
    ``FONTCONFIG_FILE`` in ``environ`` (default: ``os.environ``). An operator's own
    ``FONTCONFIG_FILE`` is included instead of the host default. Returns the
    configuration path, or ``None`` when the platform does not use fontconfig or the
    cache directory cannot be written; the environment is then left unchanged.
    """
    environ = os.environ if environ is None else environ
    if not sys.platform.startswith("linux"):
        return None
    path = _config_path(environ)
    current = environ.get("FONTCONFIG_FILE")
    base = current if current and Path(current) != path else _HOST_CONFIG
    content = _render(base, path.parent / "cache")
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.is_file() or path.read_text(encoding="utf-8") != content:
            path.write_text(content, encoding="utf-8")
    except OSError:
        return None
    environ["FONTCONFIG_FILE"] = str(path)
    return path


def configure_tkinter(root) -> bool:
    """Assign the packaged typefaces to Tk's named fonts.

    Returns False and keeps the platform's fonts when Tk cannot see both DejaVu
    families, for example on a platform without fontconfig.
    """
    available = set(tkfont.families(root))
    if SANS not in available or MONO not in available:
        return False
    families = {"sans": SANS, "mono": MONO}
    for name, (role, size, weight) in NAMED_FONTS.items():
        tkfont.nametofont(name, root).configure(family=families[role], size=size, weight=weight)
    return True
