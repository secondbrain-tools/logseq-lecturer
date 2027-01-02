"""The main window's keyboard shortcuts, listed in Help › Keyboard shortcuts (critique 2, N40).

The bindings themselves live in ``app.gui``; ``tests/native/test_publish_page.py`` checks that each
key listed here is bound and shown in the menus.
"""

SHORTCUTS = (
    ("Ctrl+Enter", "Generate the checked Lectures"),
    ("Ctrl+P", "Preview the selected Presentation"),
    ("Ctrl+Shift+P", "Update slides if needed and present"),
    ("Ctrl+Shift+Enter", "Generate and Present (same as Ctrl+Shift+P)"),
    ("Ctrl+O", "Open the PDF of the selected Lecture"),
    ("Ctrl+F", "Search the Lectures"),
    ("Space", "Check or uncheck the Lecture at the cursor"),
    ("Shift+click", "Check or uncheck every Lecture from the last clicked one"),
    ("F5", "Refresh from Logseq"),
    ("Ctrl+1 … Ctrl+4", "Show the Publish, Artifacts, Problems or Log tab"),
    ("Ctrl+5", "Manage Workspaces"),
    ("Ctrl+,", "Open Settings"),
    ("Ctrl+Q", "Quit"),
)
