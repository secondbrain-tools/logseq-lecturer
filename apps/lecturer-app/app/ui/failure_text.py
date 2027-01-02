"""Plain sentences for failures shown in the main window's status line (critique 2, N10 and N11).

A pure module without Tk (`scripts/architecture.py`, rule ``toolkit-in-pure-module``): the
technical message and traceback stay in the Log; the status line gets a cause in interface words.
"""

import re

from app.authoring.diagnostic_text import describe as describe_problem, message_spec
from app.authoring.diagnostics import PreflightError

LOG_ONLY = "See the Log for technical details."
TYPST = "Typst could not compile the PDF. The Log shows its message."
NOT_WRITABLE = "The output folder cannot be written. Choose another Output folder or check its permissions."

# Codes that reach the window as exceptions but have no entry in the diagnostic catalogue.
CODES = {
    "PRESENTATION_UNAVAILABLE": "No generated slides were found. Use Present.",
    "NO_NATIVE_PUBLICATIONS_SELECTED": "Select at least one Lecture first.",
    "NATIVE_GRAPH_CHANGED": "The active Logseq graph changed. Switch back to the original graph and reconnect.",
    "GENERATION_SESSION_CHANGED": "The Logseq session changed. Reconnect and generate again.",
    "NATIVE_SESSION_STALE": "The Logseq session changed. Reconnect and generate again.",
    "NATIVE_NOT_CONNECTED": "Logseq is not connected.",
    "AUTO_GENERATE_IN_USE": "Another Lecturer window is already watching a selected Lecture here. Turn off Auto-generate in that window first.",
    "GENERATION_SUPERSEDED": "A newer export took over this Lecture. Check its result in the Log or in the other Lecturer window.",
    "NATIVE_TIMEOUT": "Logseq did not respond in time. Check the connection and try again when Logseq is responsive.",
    "NATIVE_DISCONNECTED": "The connection to Logseq was lost. Check that Logseq and its HTTP API are running.",
    "SELECTION_GRAPH_MISMATCH": "The selection belongs to another graph. Refresh from Logseq.",
}

_CODE = re.compile(r"^[A-Z][A-Z0-9_]+$")


def _chain(error):
    seen = set()
    while error is not None and id(error) not in seen:
        seen.add(id(error))
        yield error
        error = error.__cause__ or error.__context__


def _code(error):
    code = getattr(error, "code", None)
    if isinstance(code, str):
        return code
    text = str(error).strip()
    return text if _CODE.match(text) else None


def describe(error):
    """The cause of ``error`` as one or two sentences, without codes or tracebacks."""
    if isinstance(error, PreflightError) and error.report.errors:
        problem = describe_problem(error.report.errors[0])
        return f"{problem.summary} {problem.action}"
    chain = list(_chain(error))
    if any(type(e).__name__ == "TypstError" for e in chain) or "typst exited" in str(error).lower():
        return TYPST
    if isinstance(error, PermissionError):
        return NOT_WRITABLE
    if isinstance(error, FileNotFoundError):
        return f"A file or folder was not found: {error.filename}." if error.filename else LOG_ONLY
    code = _code(error)
    if code is not None:
        if code in CODES:
            return CODES[code]
        spec, kind = message_spec(code)
        return f"{spec.summary} {spec.action}" if kind != "generic" else LOG_ONLY
    first = str(error).strip().splitlines()[0].rstrip(".") if str(error).strip() else ""
    return f"{first}. Details are in the Log." if first else LOG_ONLY


def failure(action, error):
    """``"Preview failed: port busy. Details are in the Log."`` or ``"Present failed. <cause>"``."""
    cause = describe(error)
    return f"{action} failed: {cause}" if cause.endswith("Details are in the Log.") else f"{action} failed. {cause}"
