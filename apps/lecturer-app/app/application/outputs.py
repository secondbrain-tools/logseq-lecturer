"""Current builds as the desktop Artifacts tab lists them; shared with the command line."""
import os
import platform
import subprocess
import unicodedata
from datetime import datetime

from app.artifacts.status import status_text


def truncate_display_name(name: str, max_chars: int) -> str:
    """Truncate a name to *max_chars* display-width characters.

    Combining characters consume no width and East Asian wide characters count as 2.
    Appends ``"..."`` when truncation actually occurs; ``max_chars <= 0`` means no truncation.
    """
    if max_chars <= 0:
        return name
    display_width = 0
    kept: list[str] = []
    i = 0
    while i < len(name):
        ch = name[i]
        if unicodedata.category(ch) in ("Mn", "Mc", "Me"):
            kept.append(ch)
            i += 1
            continue
        char_width = 2 if unicodedata.east_asian_width(ch) in ("W", "F") else 1
        if display_width + char_width > max_chars:
            break
        kept.append(ch)
        display_width += char_width
        i += 1
    return "".join(kept) + "..." if i < len(name) else name


def publication_type(entry) -> str:
    """A Presentation keeps its type when only its PDF was generated (critique 2, N16)."""
    return "Document" if entry.target_states["presentation"]["status"] == "disabled" else "Presentation"


def updated_text(created_at: str) -> str:
    try:
        return datetime.fromisoformat(created_at).astimezone().strftime("%Y-%m-%d %H:%M")
    except (TypeError, ValueError):
        return str(created_at or "")


def open_with_system_default(path: str) -> str | None:
    """Open a file or folder with the system's default application; return an error text or None."""
    if not os.path.exists(path):
        return f"{path} no longer exists."
    try:
        if platform.system() == "Windows":
            os.startfile(path)
        elif platform.system() == "Darwin":
            subprocess.run(["open", path], check=True)
        else:
            subprocess.run(["gio", "open", path], check=True)
    except Exception as error:
        return f"Could not open {path}: {error}"
    return None


def entry_data(entry, *, max_name_length=0, hidden=False):
    """One Artifacts row with its paths, as plain data."""
    return {
        'key': entry.identity.key,
        'name': truncate_display_name(entry.name, max_name_length),
        'title': entry.name,
        'type': publication_type(entry),
        'updated': updated_text(entry.created_at),
        'createdAt': entry.created_at,
        'status': status_text(entry),
        'directory': entry.output_dir,
        'entrypoints': {target: str(path) for target in ('presentation', 'document')
                        if (path := entry.path(target)) is not None},
        'hidden': hidden,
    }


def entries(store, *, include_hidden=False, max_name_length=0):
    """Current builds in the Artifacts tab order: most recently updated first."""
    hidden = store.hidden_keys()
    items = store.load(include_hidden=include_hidden)
    return [entry_data(entry, max_name_length=max_name_length, hidden=entry.identity.key in hidden)
            for entry in sorted(items, key=lambda e: e.created_at or '', reverse=True)]
