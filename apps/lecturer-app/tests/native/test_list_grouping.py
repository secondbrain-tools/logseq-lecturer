"""The grouped publication list: closed groups, remembered groups, open all and close all, and the
saved view (presentation-selection, "Select presentations by parent page")."""
import json
import tkinter as tk

import pytest

from app.logseq.presentation_selection import group_presentations
from app.state import AppState
from app.ui.check_list import CheckList

COURSES, DESIGN, PHYSICS = ('courses', 'Courses'), ('design', 'Software Design'), ('physics', 'Physics')
OPTIONS = (
    ('g/intro', 'Intro', (COURSES, DESIGN)),
    ('g/quiz', 'Quiz', (COURSES, DESIGN)),
    ('g/overview', 'Overview', (COURSES,)),
    ('g/waves', 'Waves', (PHYSICS,)),
    ('g/welcome', 'Welcome', ()),
)
KEYS = [key for key, *_ in OPTIONS]
COURSES_ROW, DESIGN_ROW = '/page:courses', '/page:courses/page:design'
PHYSICS_ROW, UNGROUPED_ROW = '/page:physics', '/page:ungrouped'
ALL_ROWS = {COURSES_ROW, DESIGN_ROW, PHYSICS_ROW, UNGROUPED_ROW}


@pytest.fixture
def root():
    try:
        window = tk.Tk()
    except tk.TclError:
        pytest.skip('Tk display unavailable')
    window.withdraw()
    yield window
    window.destroy()


@pytest.fixture
def tree(root):
    reports = []
    widget = CheckList(root, lambda keys: None, on_expand=reports.append)
    widget.pack()
    widget.reports = reports
    return widget


def _render(tree, search=''):
    labels = {key: label for key, label, _ in OPTIONS}
    tree.render_groups(group_presentations(OPTIONS, search), labels.get, [], eligible=KEYS, searching=bool(search))
    tree.update()


def _open_rows(tree):
    rows, stack = set(), list(tree.get_children())
    while stack:
        row = stack.pop()
        if tree.get_children(row):
            stack.extend(tree.get_children(row))
            if tree.item(row, 'open'):
                rows.add(row)
    return rows


def test_groups_start_closed(tree):
    _render(tree)
    assert {tree.item(row, 'text') for row in tree.get_children()} == {'Courses', 'Physics', 'Ungrouped'}
    assert _open_rows(tree) == set()
    assert tree.expanded_groups() == []


def test_remembered_groups_open_and_survive_a_new_render(tree):
    tree.set_expanded([COURSES_ROW, DESIGN_ROW, '/page:gone'])
    _render(tree)
    assert _open_rows(tree) == {COURSES_ROW, DESIGN_ROW}
    _render(tree)
    assert _open_rows(tree) == {COURSES_ROW, DESIGN_ROW}


def test_opening_a_group_with_the_mouse_or_return_is_remembered(tree):
    _render(tree)
    tree.winfo_toplevel().deiconify()  # key events need a focused, mapped window
    tree.focus_force()
    tree.update()
    tree.item(PHYSICS_ROW, open=True)
    tree.event_generate('<<TreeviewOpen>>')
    tree.update()
    assert tree.reports[-1] == [PHYSICS_ROW]
    tree.focus(COURSES_ROW)
    tree.event_generate('<Return>')
    tree.update()
    assert sorted(tree.reports[-1]) == sorted([COURSES_ROW, PHYSICS_ROW])
    tree.focus(PHYSICS_ROW)
    tree.event_generate('<Return>')
    tree.update()
    assert tree.reports[-1] == [COURSES_ROW]
    _render(tree)
    assert _open_rows(tree) == {COURSES_ROW}


def test_a_search_opens_branches_without_changing_the_memory(tree):
    """Scenario "A search does not change the remembered groups"."""
    tree.set_expanded([COURSES_ROW])
    _render(tree)
    _render(tree, 'quiz')
    assert DESIGN_ROW in _open_rows(tree)
    assert tree.expanded_groups() == [COURSES_ROW]
    _render(tree)
    assert _open_rows(tree) == {COURSES_ROW}


def test_open_all_and_close_all(tree):
    """Scenario "Open and close all groups"."""
    _render(tree)
    tree.expand_all()
    assert _open_rows(tree) == ALL_ROWS
    assert set(tree.reports[-1]) == ALL_ROWS
    _render(tree)
    assert _open_rows(tree) == ALL_ROWS
    tree.collapse_all()
    assert _open_rows(tree) == set() and tree.reports[-1] == []
    _render(tree)
    assert _open_rows(tree) == set()


def test_open_all_during_a_search_keeps_the_memory(tree):
    tree.set_expanded([COURSES_ROW])
    _render(tree)
    _render(tree, 'waves')
    tree.collapse_all()
    assert _open_rows(tree) == set()
    assert tree.expanded_groups() == [COURSES_ROW]
    _render(tree)
    assert _open_rows(tree) == {COURSES_ROW}


def test_the_view_and_the_opened_groups_are_saved(tmp_path, monkeypatch):
    state_file = tmp_path / 'state.json'
    monkeypatch.setattr(AppState, 'get_state_file_path', lambda self: state_file)
    state = AppState()
    assert state.group_by_parent_page is False and state.expanded_groups == []
    state.group_by_parent_page = True
    state.expanded_groups = [COURSES_ROW, DESIGN_ROW]
    assert state.save_to_file()
    restored = AppState.load_from_file()
    assert restored.group_by_parent_page is True
    assert restored.expanded_groups == [COURSES_ROW, DESIGN_ROW]


def test_an_older_state_file_loads_the_defaults(tmp_path, monkeypatch):
    state_file = tmp_path / 'state.json'
    monkeypatch.setattr(AppState, 'get_state_file_path', lambda self: state_file)
    state_file.write_text(json.dumps({'state_version': 2, 'auto_generate': True, 'presentation_only': True}))
    restored = AppState.load_from_file()
    assert restored.group_by_parent_page is False and restored.expanded_groups == []
    assert restored.auto_generate is True and restored.presentation_only is True


# ---------------------------------------------------------------- the main window

from contextlib import contextmanager  # noqa: E402
from time import monotonic, sleep  # noqa: E402
from unittest.mock import patch  # noqa: E402

import test_selection as selection_fixture  # noqa: E402


@contextmanager
def _main_window(tmp_path, state):
    """The real main window on the selection fixture's graph: Lab › Intro and Lab › Quiz."""
    try:
        tk.Tk().destroy()
    except tk.TclError:
        pytest.skip('Tk display unavailable')
    from app.config import YamlConfig
    from app.gui import PresentationApp
    from app.ui.ui_calls import UiCalls
    case = selection_fixture.SelectionTests()
    case.setUp()
    roles = case.host.fixture['roles']
    page = case.host.by_uuid[roles['publication']]
    quiz = case.host.by_uuid[roles['blockPublication']]
    lab = {'id': 900001, 'uuid': '90000000-0000-0000-0000-000000000001', 'name': 'lab', 'title': 'Lab'}
    case.host.rows[lab['id']] = lab
    page['parent'] = {'id': lab['id']}
    quiz['page'] = {'id': lab['id']}
    graph = case.gateway.session.graph_uuid
    config = YamlConfig(tmp_path / 'config.yaml')
    config.config['output-dir'] = str(tmp_path / 'output')
    state.export_directory = str(tmp_path / 'output')
    ui = UiCalls(config, state)
    ui.gateway, ui.repository = case.gateway, case.repo
    app = None
    try:
        with patch('app.gui.YamlConfig', return_value=config), patch('app.gui.UiCalls', return_value=ui), \
                patch('app.gui.AppState.load_from_file', return_value=state), patch('app.ui.fonts.prepare_environment'):
            app = PresentationApp()
        errors = []
        app.report_callback_exception = lambda *args: errors.append(args)
        app.connection_status = True
        app.on_connection_status_changed(True)
        deadline = monotonic() + 5
        while app._view_selection is None and monotonic() < deadline:
            app.update()
            sleep(0.01)
        assert app._view_selection is not None and not errors
        app.lab_row = f"/page:{lab['uuid']}"
        app.page_key = f"{graph}/{page['uuid']}"
        app.errors = errors
        yield app
    finally:
        if app is not None:
            app._selection_loader.close()
            app._group_loader.close()
            app.destroy()
        case.doCleanups()


def _refresh(app):
    previous = app._view_selection
    app.refresh_presentations_button.invoke()
    deadline = monotonic() + 5
    while app._view_selection is previous and monotonic() < deadline:
        app.update()
        sleep(0.01)
    app.update()


def test_restart_in_the_grouped_view(tmp_path):
    """Scenario "Restart in the grouped view"."""
    state = AppState(group_by_parent_page=True)
    with _main_window(tmp_path, state) as app:
        tree = app.publication_list
        lab = app.lab_row
        assert app.group_by_parent_page.get() is True
        assert tree.parent(app.page_key) == lab and not tree.item(lab, 'open')
        tree.item(lab, open=True)
        tree.event_generate('<<TreeviewOpen>>')
        app.update()
        app.app_state.update_selected_presentations([app.page_key])
        with patch.object(app.uiCalls, 'save_state'), patch.object(app, 'destroy'):
            app.on_closing()
        assert state.group_by_parent_page is True and state.expanded_groups == [lab]
    # The next session starts from the saved state.
    with _main_window(tmp_path, AppState(group_by_parent_page=True, expanded_groups=[lab],
                                         selected_presentations=[app.page_key])) as again:
        tree = again.publication_list
        assert again.group_by_parent_page.get() is True
        assert tree.item(lab, 'open')
        assert again.page_key in tree.checked()


def test_first_grouping_starts_closed_and_shows_the_buttons(tmp_path):
    """Scenario "Groups start closed"."""
    with _main_window(tmp_path, AppState()) as app:
        page = app.publish_page
        app.deiconify()
        app.geometry('781x764')  # the width the planning measured
        app.update()
        assert not page.expand_all_button.winfo_ismapped() and not page.collapse_all_button.winfo_ismapped()
        app.group_by_parent_page_toggle.invoke()
        app.update()
        tree = app.publication_list
        assert all(not tree.item(row, 'open') for row in tree.get_children())
        assert page.expand_all_button.winfo_ismapped() and page.collapse_all_button.winfo_ismapped()
        assert app.app_state.group_by_parent_page is True
        # The buttons sit right after the toggle, before Refresh, and the search field stays usable.
        toggle = page.group_by_parent_page_toggle
        assert toggle.winfo_x() < page.expand_all_button.winfo_x() < page.collapse_all_button.winfo_x() \
            < page.refresh_button.winfo_x()
        assert page.search_entry.winfo_width() >= 120
        bar = page.search_entry.master
        assert page.refresh_button.winfo_x() + page.refresh_button.winfo_width() <= bar.winfo_width()
        assert page.refresh_button.winfo_width() >= page.refresh_button.winfo_reqwidth()


def test_open_all_survives_a_refresh_and_the_flat_view_hides_the_buttons(tmp_path):
    """Scenario "Open and close all groups"."""
    with _main_window(tmp_path, AppState(group_by_parent_page=True)) as app:
        page = app.publish_page
        tree = app.publication_list
        app.deiconify()
        assert tree.exists(app.lab_row)  # all() below must not pass on an empty list
        page.expand_all_button.invoke()
        app.update()
        assert app.lab_row in app.app_state.expanded_groups
        assert tree.item(app.lab_row, 'open')
        _refresh(app)
        assert tree.exists(app.lab_row) and tree.item(app.lab_row, 'open')
        assert app.lab_row in app.app_state.expanded_groups
        page.collapse_all_button.invoke()
        app.update()
        assert not any(tree.item(row, 'open') for row in tree.get_children())
        assert app.app_state.expanded_groups == []
        app.group_by_parent_page_toggle.invoke()
        app.update()
        assert not page.expand_all_button.winfo_ismapped()
        assert app.app_state.group_by_parent_page is False


def test_the_buttons_have_icons_and_tooltips(tmp_path):
    with _main_window(tmp_path, AppState(group_by_parent_page=True)) as app:
        page = app.publish_page
        assert str(page.expand_all_button.cget('image')[0]) == 'lecturer-expand-all'
        assert str(page.collapse_all_button.cget('image')[0]) == 'lecturer-collapse-all'
        from app.ui.tooltip import tooltip_text
        assert tooltip_text(page.expand_all_button) == 'Open all groups'
        assert tooltip_text(page.collapse_all_button) == 'Close all groups'


def test_the_icons_follow_the_colour_scheme():
    from app.ui import theme
    light = theme._mark_sources()
    theme.TOKENS.update(theme.PALETTES['dark'])
    dark = theme._mark_sources()
    for name in ('expand-all', 'collapse-all'):
        assert name in light and light[name] != dark[name]
