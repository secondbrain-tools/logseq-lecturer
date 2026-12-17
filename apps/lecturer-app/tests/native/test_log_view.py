"""The Log tab: read-only, scrollable, monospaced, run headings, Copy, Clear and hidden technical details (F20, F24)."""
import re
import tkinter as tk

import pytest


@pytest.fixture
def log_view():
    try:
        root = tk.Tk()
    except tk.TclError:
        pytest.skip('Tk display unavailable')
    from app.ui import theme
    from app.ui.log_view import LogView
    theme.apply(root)
    view = LogView(root)
    view.pack(fill='both', expand=True)
    root.update()
    yield view
    root.destroy()


def _shown(text):
    """The characters a reader sees: elided ranges excluded."""
    return text.tk.call(text._w, 'get', '-displaychars', '1.0', 'end-1c')


def test_the_log_is_read_only_scrollable_and_monospaced(log_view):
    text = log_view.text
    text.insert('end', 'first line\n')
    assert str(text.cget('state')) == 'disabled'
    text.focus_force()
    text.event_generate('<KeyPress>', keysym='a')
    log_view.update()
    assert text.get('1.0', 'end-1c') == 'first line\n'
    assert 'yview' in str(log_view.scrollbar.cget('command'))
    assert 'yscrollcommand' in text.keys() and str(text.cget('yscrollcommand'))
    assert str(text.cget('font')) == 'TkFixedFont'
    assert str(text.cget('takefocus')) == '1'


def test_runs_get_timestamped_headings_and_earlier_runs_stay(log_view):
    text = log_view.text
    text.insert('end', 'previous run\n')
    text.heading('Generate')
    text.insert('end', 'Exporting Lecture 1\n')
    content = text.get('1.0', 'end-1c')
    assert re.fullmatch(r'previous run\n\nGenerate · \d{4}-\d\d-\d\d \d\d:\d\d:\d\d\nExporting Lecture 1\n', content)
    start = text.search('Generate', '1.0')
    assert 'heading' in text.tag_names(start)


def test_technical_details_stay_hidden_until_asked(log_view):
    text = log_view.text
    text.details('Generation failed: renderer stopped', 'Traceback (most recent call last):\n  boom\n')
    assert 'Generation failed: renderer stopped' in _shown(text)
    assert 'Traceback' in text.get('1.0', 'end') and 'Traceback' not in _shown(text)
    toggle = text.search('Show technical details', '1.0')
    assert toggle
    x, y, _w, h = text.bbox(toggle)
    # Tag bindings follow the pointer's "current" character, which a real click moves over first.
    text.event_generate('<Motion>', x=x + 2, y=y + h // 2)
    text.event_generate('<Button-1>', x=x + 2, y=y + h // 2)
    text.event_generate('<ButtonRelease-1>', x=x + 2, y=y + h // 2)
    assert 'Traceback' in _shown(text)
    assert text.search('Hide technical details', '1.0')


def test_copy_takes_everything_and_clear_empties(log_view):
    text = log_view.text
    text.heading('Generate')
    text.details('Generation failed: renderer stopped', 'Traceback: boom')
    assert [str(button.cget('text')) for button in log_view.buttons] == ['Copy', 'Clear']
    log_view.buttons[0].invoke()
    copied = log_view.clipboard_get()
    assert 'Generation failed: renderer stopped' in copied and 'Traceback: boom' in copied
    log_view.buttons[1].invoke()
    assert text.get('1.0', 'end-1c') == ''


def test_clear_can_be_undone_until_the_next_write(log_view):
    """resolve-main-window-critique, task 4.2 (critique 2, N23)."""
    text = log_view.text
    text.heading('Generate')
    text.details('Generation failed: renderer stopped', 'Traceback: boom')
    before = text.get('1.0', 'end-1c')
    shown = _shown(text)
    assert log_view.undo_button.winfo_manager() == ''
    log_view.buttons[1].invoke()
    log_view.update()
    assert text.get('1.0', 'end-1c') == ''
    assert log_view.undo_button.winfo_manager() == 'pack'
    assert log_view.undo_button.cget('text') == 'Undo clear'
    log_view.undo_button.invoke()
    log_view.update()
    assert text.get('1.0', 'end-1c') == before
    assert _shown(text) == shown  # the technical details are hidden again
    assert 'heading' in text.tag_names('1.0')
    assert log_view.undo_button.winfo_manager() == ''
    # A write after Clear ends the chance to undo.
    log_view.buttons[1].invoke()
    text.heading('Preview')
    log_view.update()
    assert log_view.undo_button.winfo_manager() == ''


def test_technical_details_can_be_shown_for_every_run_from_the_keyboard(log_view):
    """resolve-main-window-critique, task 5.2 (critique 2, N23)."""
    text = log_view.text
    text.details('Generation failed: renderer stopped', 'Traceback: first')
    text.details('Preview failed: port busy', 'Traceback: second')
    toggle = log_view.details_toggle
    assert toggle.cget('text') == 'Technical details'
    assert str(toggle.cget('takefocus')) != '0'
    toggle.invoke()
    assert 'Traceback: first' in _shown(text) and 'Traceback: second' in _shown(text)
    assert text.search('Hide technical details', '1.0')
    # A later failure follows the choice.
    text.details('Generation failed again', 'Traceback: third')
    assert 'Traceback: third' in _shown(text)
    toggle.invoke()
    assert 'Traceback' not in _shown(text)


def test_the_hint_says_the_log_ends_with_the_app(log_view):
    hint = next(child for child in log_view.winfo_children()[0].winfo_children() if child.winfo_class() == 'TLabel')
    assert hint.cget('text') == 'Runs stay until you clear them or quit the app.'
