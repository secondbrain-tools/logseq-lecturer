"""The Tk-free Publishing application boundary shared by the desktop app and the command line.

Both driving adapters (``app.ui``/``app.gui`` and ``app.cli``) call these use cases; this package
never imports a toolkit or a driving adapter (ADR-suite-014).
"""
