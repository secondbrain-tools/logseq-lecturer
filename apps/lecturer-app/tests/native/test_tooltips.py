"""Tooltips appear after a pause on hover and disappear on leave (suite-distribution, "Explain desktop controls in tooltips")."""
import tkinter as tk
from tkinter import ttk
from unittest.mock import patch

import pytest

from app.ui import tooltip as tooltips


@pytest.fixture
def root():
    try:
        window = tk.Tk()
    except tk.TclError:
        pytest.skip('Tk display unavailable')
    from app.ui import theme
    theme.apply(window)
    yield window
    window.destroy()


def _labels(window):
    return [str(w.cget('text')) for w in window.winfo_children() if 'text' in w.keys()]


def test_a_tooltip_appears_after_the_pointer_rests_and_leaves_with_it(root):
    button = ttk.Button(root, text='Refresh')
    button.pack()
    root.update()
    tip = tooltips.tooltip(button, 'Reload the Lectures from Logseq (F5).')
    with patch.object(tooltips, 'DELAY_MS', 1):
        button.event_generate('<Enter>')
        root.after(20)
        root.update()
    assert tip.window is not None and _labels(tip.window) == ['Reload the Lectures from Logseq (F5).']
    assert str(tip.window.winfo_children()[0].cget('style')) == 'Tooltip.TLabel'
    button.event_generate('<Leave>')
    assert tip.window is None


def test_a_click_cancels_a_pending_tooltip(root):
    button = ttk.Button(root, text='Generate')
    button.pack()
    root.update()
    tip = tooltips.tooltip(button, 'Generate the checked Lectures.')
    button.event_generate('<Enter>')
    button.event_generate('<ButtonPress>', button=1)
    root.after(tooltips.DELAY_MS + 50)
    root.update()
    assert tip.window is None


def test_a_callable_text_is_read_when_shown(root):
    reasons = ['Logseq is not connected.']
    button = ttk.Button(root, text='Preview', state='disabled')
    tooltips.tooltip(button, lambda: reasons[-1])
    assert tooltips.tooltip_text(button) == 'Logseq is not connected.'
    reasons.append('Preview and Present need exactly one Presentation.')
    assert tooltips.tooltip_text(button) == 'Preview and Present need exactly one Presentation.'
    assert tooltips.tooltip_text(ttk.Button(root)) is None


def test_a_tooltip_follows_keyboard_focus(root):
    """Scenario "Move focus to the Auto-generate switch" (resolve-main-window-critique, task 5.2)."""
    first = ttk.Button(root, text='Refresh')
    switch = ttk.Checkbutton(root, text='Auto-generate on change')
    first.pack()
    switch.pack()
    root.update()
    tip = tooltips.tooltip(switch, 'Generate the selected Lectures again when they change in Logseq.')
    first.focus_force()
    root.update()
    with patch.object(tooltips, 'DELAY_MS', 1):
        first.tk_focusNext().focus_set()  # what Tab does
        root.update()
        root.after(20)
        root.update()
    assert root.focus_get() == switch
    assert tip.window is not None
    assert _labels(tip.window) == ['Generate the selected Lectures again when they change in Logseq.']
    first.focus_set()
    root.update()
    assert tip.window is None
