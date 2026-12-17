"""The main window fits the screen, never cuts off a control and reopens at its saved size (F40)."""
import tkinter as tk

import pytest

from app.ui.window_size import fit_window, plan

SCREEN = (1920, 1080)


def test_without_a_saved_size_the_default_is_centred_and_capped_by_the_screen():
    assert plan((700, 600), SCREEN) == ('960x760+480+160', (700, 600))
    assert plan((1100, 600), SCREEN).geometry == '1100x760+410+160'
    assert plan((700, 600), (1280, 720)).geometry == '960x648+160+36'


def test_the_minimum_size_is_the_requested_size_but_never_beyond_the_screen():
    assert plan((780, 690), SCREEN).minsize == (780, 690)
    assert plan((1500, 900), (1366, 768)).minsize == (1229, 691)


def test_a_saved_size_is_kept_and_enlarged_to_the_minimum():
    assert plan((700, 600), SCREEN, '1200x900+50+40').geometry == '1200x900+50+40'
    assert plan((780, 690), SCREEN, '640x480+50+40').geometry == '780x690+50+40'


def test_a_saved_position_off_the_screen_is_moved_back():
    assert plan((700, 600), SCREEN, '1000x800+3000+-200').geometry == '1000x800+920+0'


@pytest.mark.parametrize('saved', ['', 'maximised', '0x0+0+0', None])
def test_an_unusable_saved_size_falls_back_to_the_default(saved):
    assert plan((700, 600), SCREEN, saved).geometry == '960x760+480+160'


def test_fit_window_applies_the_plan():
    try:
        root = tk.Tk()
    except tk.TclError:
        pytest.skip('Tk display unavailable')
    try:
        tk.Frame(root, width=640, height=420).pack()
        fit_window(root, '700x500+10+10')
        assert root.minsize() == (640, 420)
        for _ in range(40):  # the window manager applies the size asynchronously
            root.update()
            if root.winfo_width() == 700:
                break
            root.after(25)
        assert (root.winfo_width(), root.winfo_height()) == (700, 500)
    finally:
        root.destroy()
