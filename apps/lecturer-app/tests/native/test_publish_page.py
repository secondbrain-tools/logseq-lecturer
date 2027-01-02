"""Publishing from the main window with real Tk: thread confinement and run outcome (F21)."""
import contextlib
import re
import threading
import time
import tkinter as tk
from tkinter import ttk
from types import SimpleNamespace
from unittest.mock import Mock, patch

import pytest

from app.authoring.diagnostics import DiagnosticReport
from test_problem_list import outside
from app.ui.tooltip import tooltip_text


class ThreadRecordingTk:
    """Wraps the Tcl interpreter and records every call made outside the main thread.

    A worker may only schedule work on the main thread: ``after`` and the
    ``createcommand`` that registers the scheduled callback.
    """

    ALLOWED = {'after'}

    def __init__(self, tkapp):
        self._tkapp = tkapp
        self.foreign_calls = []

    def _record(self, name, args):
        if threading.current_thread() is not threading.main_thread():
            if not (name == 'call' and args and str(args[0]) in self.ALLOWED) and name != 'createcommand':
                self.foreign_calls.append((name, args[:3]))

    def __getattr__(self, name):
        attribute = getattr(self._tkapp, name)
        if not callable(attribute):
            return attribute

        def wrapper(*args, **kwargs):
            self._record(name, args)
            return attribute(*args, **kwargs)
        return wrapper


def _install(app, recorder):
    def walk(widget):
        widget.tk = recorder
        for child in widget.children.values():
            walk(child)
    walk(app)
    for owner in (app, getattr(app, 'publish_page', None)):
        for value in list(vars(owner).values()) if owner is not None else ():
            if isinstance(value, tk.Variable):
                value._tk = recorder


@pytest.fixture
def app(tmp_path):
    yield from _window(tmp_path)


@pytest.fixture
def app_remembering_auto_generate(tmp_path):
    yield from _window(tmp_path, auto_generate=True)


@pytest.fixture
def app_with_issues(tmp_path):
    yield from _window(tmp_path, issues=(
        'Invalid configuration value for output-dir; using its default for this session.',
        'Invalid template catalog: no such folder. Using bundled artifacts for this session.'))


def _window(tmp_path, issues=(), config_text=None, **state_fields):
    try:
        probe = tk.Tk()
        probe.destroy()
    except tk.TclError:
        pytest.skip('Tk display unavailable')
    from app.config import YamlConfig
    from app.gui import PresentationApp
    from app.state import AppState
    from app.ui.ui_calls import UiCalls
    from app.config import ConfigurationIssue
    if config_text is not None:
        (tmp_path / 'config.yaml').write_text(config_text)
        config = YamlConfig(tmp_path / 'config.yaml', tolerate_errors=True)
    else:
        config = YamlConfig(tmp_path / 'config.yaml')
        config.config['output-dir'] = str(tmp_path / 'output')
        config.startup_issues = list(issues)
        config.issues = [ConfigurationIssue.from_text(issue) for issue in issues]
    state = AppState(export_directory=str(tmp_path / 'output'), **state_fields)
    ui = UiCalls(config, state)
    window = None
    try:
        with patch('app.gui.YamlConfig', return_value=config), patch('app.gui.UiCalls', return_value=ui), \
                patch('app.gui.AppState.load_from_file', return_value=state), \
                patch('app.ui.fonts.prepare_environment'):
            window = PresentationApp()
            window.withdraw()
        yield window, ui
    finally:
        if window is not None:
            for loader in ('_selection_loader', '_group_loader'):
                if hasattr(window, loader):
                    getattr(window, loader).close()
            window.destroy()


def _run_worker(window):
    """Run generate() on a worker while the main thread is in the Tk event loop, as in the app.
    _tkinter accepts calls from other threads only while the main thread runs mainloop()."""
    worker = window._start_export_worker(window.generate)
    errors = []
    window.report_callback_exception = lambda *exc: errors.append(exc[1])

    def poll():
        if worker.is_alive() or window._running:
            window.after(10, poll)
        else:
            window.after(50, window.quit)

    window.after(10, poll)
    window.after(10000, window.quit)
    window.mainloop()
    assert not worker.is_alive()
    assert errors == []


@pytest.mark.parametrize("action", ["preview", "generate"])
def test_locked_publication_can_report_progress_while_tk_waits_for_output(app, action):
    window, ui = app
    _connected(window)
    entered, reading, released, shown = (threading.Event() for _ in range(4))
    observed = {}

    def export(progress, *, steps, **kwargs):
        # The unchanged-output path calls both while holding the publication lock.
        entered.set()
        if not reading.wait(5):
            raise AssertionError("The readiness check did not start")
        progress(90, "Check Logseq graph before commit")
        steps("commit")
        released.set()
        observed["shown_before_completion"] = shown.wait(5)
        return []

    def step_visible(_step):
        observed["on_main"] = threading.current_thread() is threading.main_thread()
        observed["progress_visible"] = bool(window.publish_page.progress_frame.winfo_manager())
        observed["busy"] = window.generate_button.instate(["disabled"]) if action == "preview" else window._running
        shown.set()

    def read_output():
        if not entered.is_set():
            window.after(10, read_output)
            return
        reading.set()
        observed["released_without_tk"] = released.wait(2)

    def done():
        if window._opening or window._running:
            window.after(10, done)
        else:
            window.quit()

    ui.generate = export
    ui.generate_for_preview = lambda key, progress, state, **kw: export(progress, **kw)
    with patch('app.gui.committed_generation', return_value=object()), \
            patch('app.gui.trigger_registered_reload', return_value=False), \
            patch.object(window.live_server_ui, 'preview_presentation', return_value='http://localhost/'), \
            patch.object(window, '_show_run_step', side_effect=step_visible) as step:
        if action == "preview":
            window.start_preview_selected_presentation()
        else:
            window.start_generation()
        window.after(0, read_output)
        window.after(10, done)
        window.after(10000, window.quit)
        window.mainloop()
    assert observed == {
        "released_without_tk": True, "on_main": True, "progress_visible": True,
        "busy": True, "shown_before_completion": True,
    }
    step.assert_called_once_with("commit")
    assert "Check Logseq graph before commit" in window.log_text.get("1.0", "end")
    assert not window._opening and not window._running


def test_generation_touches_tk_only_from_the_main_thread(app):
    window, ui = app
    warnings = DiagnosticReport((outside(severity='warning'), outside(severity='warning', node='00000000-0000-0000-0000-000000000043')))

    def generate(progress_callback, *args, **kwargs):
        progress_callback(40, 'Rendering slides')
        progress_callback(80, 'Presentation template: suite-default')
        return [SimpleNamespace(report=warnings)]

    ui.generate = generate
    _connected(window)
    window._begin_run()
    recorder = ThreadRecordingTk(window.tk)
    _install(window, recorder)

    _run_worker(window)

    assert recorder.foreign_calls == []
    assert window.progress['value'] == 80
    assert 'Rendering slides' in window.log_text.get('1.0', 'end')
    assert window.effective_template_text.get() == 'Slides template: suite-default'
    assert len(window.problem_list.entries) == 2
    assert window.generate_button.cget('text') == 'Generate'
    assert str(window.generate_button['state']) == 'normal'


def test_a_failed_generation_reports_from_the_main_thread(app):
    window, ui = app

    def generate(progress_callback, *args, **kwargs):
        progress_callback(10, 'Starting')
        raise RuntimeError('renderer stopped')

    ui.generate = generate
    _connected(window)
    window._begin_run()
    recorder = ThreadRecordingTk(window.tk)
    _install(window, recorder)

    with patch('traceback.print_exc'):
        _run_worker(window)

    assert recorder.foreign_calls == []
    assert 'renderer stopped' in window.log_text.get('1.0', 'end')
    # The outcome is stated in the footer; the window stays on the Publish tab (F7).
    assert re.fullmatch(r'Failed at \d\d:\d\d:\d\d\. renderer stopped\. Details are in the Log\.',
                        window.publish_page.status_text.get())
    assert window.notebook.select() == str(window.main_frame)
    assert str(window.generate_button['state']) == 'normal'
    shown = window.log_text.tk.call(window.log_text._w, 'get', '-displaychars', '1.0', 'end-1c')
    assert 'Generation failed: renderer stopped' in shown
    assert 'Traceback' in window.log_text.get('1.0', 'end') and 'Traceback' not in shown


def test_an_invalid_selection_is_reported_before_the_worker_starts(app):
    window, _ui = app
    started = []
    _connected(window)
    with patch.object(window.app_state, 'is_valid_for_generation', return_value=(False, 'Export directory not set')), \
            patch.object(window, 'sync_ui_to_state'), patch('tkinter.messagebox.showerror') as error, \
            patch('threading.Thread', side_effect=lambda **kwargs: started.append(kwargs)):
        window.start_generation()
    error.assert_not_called()
    assert window.publish_page.status_text.get() == 'Export directory not set'
    assert started == []
    assert str(window.generate_button['state']) == 'normal'


# --------------------------------------------------------------- window frame (4.2)

def _menu_labels(menu):
    return [menu.entrycget(i, 'label') for i in range(menu.index('end') + 1) if menu.type(i) != 'separator']


def test_menu_bar_offers_every_window_action_with_accelerators(app):
    window, _ui = app
    menubar = window.nametowidget(window.cget('menu'))
    assert _menu_labels(menubar) == ['File', 'Publish', 'View', 'Logseq', 'Help']
    menus = {label: window.nametowidget(menubar.entrycget(i, 'menu')) for i, label in enumerate(_menu_labels(menubar))}
    assert _menu_labels(menus['File']) == ['Settings…', 'Quit']
    assert menus['File'].entrycget(0, 'accelerator') == 'Ctrl+,'
    assert _menu_labels(menus['View']) == ['Publish', 'Artifacts', 'Problems', 'Log', 'Workspaces']
    assert [menus['View'].entrycget(i, 'accelerator') for i in range(4)] == ['Ctrl+1', 'Ctrl+2', 'Ctrl+3', 'Ctrl+4']
    assert _menu_labels(menus['Logseq']) == ['Refresh', 'Reload schema', 'Connection details…']
    assert _menu_labels(menus['Publish']) == ['Generate', 'Preview', 'Present', 'Open PDF',
                                               'Preview destination', 'Generate and Present',
                                               'Present existing slides — Logseq is not connected.']
    assert [menus['Publish'].entrycget(i, 'accelerator') for i in (0, 1, 2, 3, 6)] == \
        ['Ctrl+Enter', 'Ctrl+P', 'Ctrl+Shift+P', 'Ctrl+O', 'Ctrl+Shift+Enter']
    assert _menu_labels(menus['Help']) == ['Keyboard shortcuts', 'Set up the Logseq HTTP API…', 'Third-party licenses', 'About Logseq Lecturer']
    for sequence in ('<Control-comma>', '<Control-q>', '<F5>', '<Control-Key-1>', '<Control-Key-4>',
                     '<Control-p>', '<Control-P>', '<Control-o>', '<Control-O>', '<Control-Shift-Return>'):
        assert window.bind(sequence), sequence


def test_tabs_at_the_top_include_artifacts(app):
    window, _ui = app
    tabs = [window.notebook.tab(tab, 'text') for tab in window.notebook.tabs()]
    assert tabs == ['Publish', 'Workspaces', 'Artifacts', 'Problems', 'Log']
    assert str(window.notebook.cget('style')) in ('', 'TNotebook')
    for name in ('toggle_artifacts_btn', 'live_server_button', 'content_container'):
        assert not hasattr(window, name), name
    with patch.object(window.artifacts_page, 'refresh') as refresh:
        window.show_tab('artifacts')
        window.update()
    assert window.notebook.select() == str(window.artifacts_tab)
    refresh.assert_called()


def _text(item):
    return str(item.cget('text'))


def test_status_items_read_without_colour_and_offer_their_actions(app):
    window, _ui = app
    items = (window.logseq_status, window.preview_status, window.presentation_status)
    assert all(str(item.winfo_class()) == 'TMenubutton' for item in items)
    assert all(str(item.cget('takefocus')) in ('1', 'ttk::takefocus', '') for item in items)
    assert _text(window.logseq_status) == 'Logseq: disconnected'
    assert _text(window.preview_status) == 'Preview server: idle'
    assert _text(window.presentation_status) == 'Presenting: no'
    from app.ui.tooltip import tooltip_text
    assert 'starts with the first Preview' in tooltip_text(window.preview_status)
    with patch.object(window, '_load_selection'):
        window.on_connection_status_changed(True)
    assert _text(window.logseq_status) == 'Logseq: connected'
    window._selection_load_failed(RuntimeError('schema'))
    assert _text(window.logseq_status) == 'Logseq: load failed'


class FakePreview:
    def __init__(self, publisher, sessions=None):
        self.publisher = publisher
        self.server = None
        self.url = 'http://127.0.0.1:8123/'

    def start(self):
        self.server = object()
        return self

    def close(self):
        self.server = None


def test_preview_status_follows_the_preview_server(app):
    window, ui = app
    processor = SimpleNamespace(publisher=SimpleNamespace(), sessions=None)
    with patch('app.ui.live_server_ui.NativePreviewService', FakePreview), \
            patch.object(ui, 'processor', return_value=processor):
        window.live_server_ui.start_live_server()
        assert _text(window.preview_status) == 'Preview server: running'
        labels = _menu_labels(window.preview_status.menu)
        assert labels[0] == 'Stop preview server' and 'Copy URL' in labels
        window.live_server_ui.stop_live_server()
    assert _text(window.preview_status) == 'Preview server: idle'
    assert _menu_labels(window.preview_status.menu)[0] == 'Start preview server'


def test_preview_worker_leaves_status_menu_and_log_to_tk(app):
    """The connection timer can refresh the same menu while Preview starts."""
    window, ui = app
    processor = SimpleNamespace(publisher=SimpleNamespace(), sessions=None)
    server = window.live_server_ui
    callbacks = []
    calls = []

    def schedule(delay, command, *args):
        callbacks.append((command, args))

    def observe(*args):
        calls.append(threading.current_thread())

    with patch('app.ui.live_server_ui.NativePreviewService', FakePreview), \
            patch.object(ui, 'processor', return_value=processor), \
            patch.object(window, 'after', side_effect=schedule), \
            patch.object(window.preview_status, 'set', side_effect=observe), \
            patch.object(window.preview_status, 'set_actions', side_effect=observe), \
            patch.object(window.log_text, 'insert', side_effect=observe) as log:
        for action in (server.start_live_server, server.stop_live_server):
            calls.clear()
            worker = threading.Thread(target=action)
            worker.start()
            worker.join(timeout=3)
            assert not worker.is_alive()
            assert not calls
            # Run the connection timer before handling the worker notification.
            server.update_live_server_status()
            assert callbacks
            for command, args in callbacks:
                command(*args)
            callbacks.clear()
            assert all(thread is threading.current_thread() for thread in calls)
            assert len(calls) >= 4
        log.assert_called_once_with(tk.END, 'Live preview started: ' + FakePreview(processor.publisher).url + '\n')


def test_presentation_status_follows_the_registered_server(app):
    window, _ui = app
    with patch('app.gui.get_registered_server', return_value={'url': 'http://127.0.0.1:9000/'}):
        window.update_presentation_server_status()
    assert _text(window.presentation_status) == 'Presenting: running'
    assert _menu_labels(window.presentation_status.menu) == ['Open in browser', 'Copy URL', 'Reload', 'Stop server']
    with patch('app.gui.get_registered_server', return_value=None):
        window.update_presentation_server_status()
    assert _text(window.presentation_status) == 'Presenting: no'
    assert str(window.presentation_status.menu.entrycget(0, 'state')) == 'disabled'


def test_header_names_the_graph(app):
    window, ui = app
    assert window.graph_label.cget('text') == 'Graph: not connected'
    with patch.object(ui, 'logseq_graph_name', return_value='Course notes'), patch.object(window, '_load_selection'):
        window.on_connection_status_changed(True)
    assert window.graph_label.cget('text') == 'Graph: Course notes'


# --------------------------------------------------------------- Publish tab (4.3)

def _labels(widgets):
    return [str(widget.cget('text')) for widget in widgets]


def test_publication_type_is_a_segmented_control_with_plain_labels(app):
    window, _ui = app
    window.deiconify()
    page = window.publish_page
    assert _labels(page.type_buttons) == ['Document', 'Presentation', 'Lecture group']
    assert {str(button.cget('style')) for button in page.type_buttons} == {'Segment.TRadiobutton'}
    expected = {'Document': ('Documents', None), 'Presentation': ('Presentations', None),
                'Publication Group': ('Groups', 'Lectures in the selected groups')}
    for value, (heading, members) in expected.items():
        window.choice.set(value)
        window.update_choice()
        window.update()
        assert page.list_heading.cget('text') == heading
        assert page.members_frame.winfo_ismapped() == (members is not None)
        if members:
            assert page.members_heading.cget('text') == members
        for widget in (page.search_entry, page.select_all_button, page.select_none_button,
                       page.group_by_parent_page_toggle, page.refresh_button, page.count_label):
            assert widget.winfo_ismapped(), (value, widget)


def test_widgets_take_focus_in_visual_order_starting_at_search(app):
    window, _ui = app
    _connected(window)  # disabled buttons take no focus
    window.deiconify()
    window.update()
    page = window.publish_page
    assert page.initial_focus is page.search_entry
    order, widget = [], page.type_buttons[0]
    for _ in range(40):
        order.append(widget)
        widget = widget.tk_focusNext()
        if widget is None or widget in order:
            break
    landmarks = [page.type_buttons[0], page.search_entry, page.publication_list, page.look_boxes['presentation'],
                 page.advanced_toggle, page.output_entry, page.preview_button, page.preview_arrow,
                 page.present_button, page.present_arrow, window.generate_button]
    positions = [order.index(widget) for widget in landmarks]
    assert positions == sorted(positions)
    window.generate_button.focus_set()
    # Key events reach a window only with window-manager focus, which a test run lacks;
    # tkinter names the bound command after the method, so check the binding and call it.
    assert 'focus_search' in window.bind('<Control-f>')
    page.focus_search()
    assert window.focus_lastfor() is page.search_entry


def test_look_uses_one_combobox_per_choice(app):
    window, _ui = app
    page = window.publish_page
    window.themes = {'presentation': ['harbour', 'chalk'], 'document': ['harbour', 'paper']}
    window.app_presets = ['quiz']
    window.update_override_lists()
    boxes = page.look_boxes
    assert [str(box.winfo_class()) for box in boxes.values()] == ['TCombobox'] * 3
    assert all(str(box.cget('state')) == 'readonly' for box in boxes.values())
    assert list(boxes['presentation'].cget('values')) == ['From Logseq (default)', 'harbour', 'chalk']
    assert list(boxes['preset'].cget('values')) == ['From Logseq (default)', 'quiz']
    assert boxes['document'].get() == 'From Logseq (default)'

    # Reset to Logseq is offered only while an override exists (task 4.2).
    assert page.reset_look_button.instate(['disabled'])
    boxes['presentation'].set('chalk')
    boxes['presentation'].event_generate('<<ComboboxSelected>>')
    assert window.app_state.selected_themes == {'presentation': 'chalk'}
    assert page.reset_look_button.instate(['!disabled'])
    assert str(page.same_theme_toggle.instate(['disabled'])) == 'True'

    boxes['presentation'].set('harbour')
    boxes['presentation'].event_generate('<<ComboboxSelected>>')
    assert page.same_theme_toggle.instate(['!disabled'])
    page.same_theme_toggle.invoke()
    assert window.app_state.selected_themes == {'presentation': 'harbour', 'document': 'harbour'}
    assert str(boxes['document'].cget('state')) == 'disabled'

    boxes['preset'].set('quiz')
    boxes['preset'].event_generate('<<ComboboxSelected>>')
    assert window.app_state.selected_preset == 'quiz'
    page.reset_look_button.invoke()
    assert window.app_state.selected_themes == {} and window.app_state.selected_preset is None
    assert [box.get() for box in boxes.values()] == ['From Logseq (default)'] * 3
    assert page.reset_look_button.instate(['disabled'])


def test_a_saved_look_outside_the_list_stays_visible(app):
    window, _ui = app
    window.themes = {'presentation': ['harbour'], 'document': []}
    window.app_state.update_selected_theme('presentation', 'retired')
    window.update_override_lists()
    window.update()
    box = window.publish_page.look_boxes['presentation']
    assert box.get() == 'retired (not available)'
    assert 'retired' in window.publish_page.look_notice.cget('text')


def test_advanced_section_is_collapsed_and_names_active_overrides(app):
    window, _ui = app
    window.deiconify()
    page = window.publish_page
    window.presentation_templates = ['lecture', 'workshop']
    window.document_templates = ['handout']
    window.update_template_choice(trigger_selection_changed=False)
    window.update()
    assert not page.advanced_body.winfo_ismapped()
    assert page.advanced_toggle.cget('text') == 'Advanced'
    page.advanced_toggle.invoke()
    window.update()
    assert page.advanced_body.winfo_ismapped()
    slides, pdf = page.template_boxes['presentation'], page.template_boxes['document']
    assert list(slides.cget('values')) == ['From Logseq (default)', 'lecture', 'workshop']
    assert list(pdf.cget('values')) == ['From Logseq (default)', 'handout']
    slides.set('workshop')
    slides.event_generate('<<ComboboxSelected>>')
    state = window.app_state
    assert (state.change_presentation_template, state.selected_presentation_template) == (True, 'workshop')
    slides.set('From Logseq (default)')
    slides.event_generate('<<ComboboxSelected>>')
    assert state.change_presentation_template is False
    pdf.set('handout')
    pdf.event_generate('<<ComboboxSelected>>')
    page.advanced_toggle.invoke()
    window.update()
    assert not page.advanced_body.winfo_ismapped()
    assert page.advanced_toggle.cget('text') == 'Advanced (1 override)'
    assert window.effective_template_text.get() == 'Slides template: chosen when you generate'


def test_output_folder_row_uses_plain_labels(app):
    window, _ui = app
    page = window.publish_page
    assert page.output_heading.cget('text') == 'Output folder'
    assert _labels(page.output_buttons) == ['Change…', 'Open folder']


def test_check_list_toggles_rows_and_keeps_hidden_checks():
    try:
        root = tk.Tk()
    except tk.TclError:
        pytest.skip('Tk display unavailable')
    from app.ui import theme
    from app.ui.check_list import CheckList
    try:
        theme.apply(root)
        changes = []
        keys = ['a', 'b', 'c']
        check = CheckList(root, changes.append)
        check.pack()
        check.render_flat(keys, str.upper, ['b'])
        root.update()
        assert check.checked() == ('b',)
        x, y, width, height = check.bbox('a')
        check.event_generate('<Button-1>', x=x + 5, y=y + height // 2)
        assert check.checked() == ('b', 'a') and changes[-1] == ('b', 'a')
        check.focus_force()
        check.focus('c')
        check.event_generate('<space>')
        root.update()
        assert check.checked() == ('b', 'a', 'c')
        check.render_flat(['a'], str.upper, check.checked(), eligible=keys)  # a search hides b and c
        check.clear()
        assert check.checked() == ()
        check.render_flat(['a'], str.upper, ['b', 'c'], eligible=keys)
        check.check_visible()
        assert check.checked() == ('b', 'c', 'a')
        images = theme.images(root)
        assert str(check.item('a', 'image')[0]) == str(images['row-check-on'])
        check.render_flat(keys, str.upper, ['zz', 'a'])
        assert check.checked() == ('a',)
        assert str(check.item('b', 'image')[0]) == str(images['row-check-off'])
    finally:
        root.destroy()


# --------------------------------------------------------------- footer, readiness and outcome (4.4)

KEY = '00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002'


def _inline_export(target, *args):
    """Advance the UI synchronously for tests sampling steps inside a scripted export."""
    target(lambda callback, *values, **kwargs: callback(*values, **kwargs), *args)


class SyncThread:
    """Runs the worker body on the calling thread; its ``after`` callbacks run on ``update``."""

    def __init__(self, target, args=(), daemon=None):
        self.target, self.args = target, args

    def start(self):
        self.target(*self.args)


def _connected(window, keys=(KEY,)):
    window.connection_status = True
    window.app_state.selected_presentations = list(keys)
    window.update_readiness()


class _MenuEntry:
    """A Publish menu entry read like a button; Open PDF left the footer (task 2.3)."""

    def __init__(self, menu, index):
        self.menu, self.index = menu, index

    def instate(self, spec):
        disabled = str(self.menu.entrycget(self.index, 'state')) == 'disabled'
        return disabled if spec == ['disabled'] else not disabled


def _buttons(window):
    page = window.publish_page
    return {'preview': page.preview_button, 'present': page.present_button,
            'open_pdf': _MenuEntry(window.publish_menu, 3), 'generate': window.generate_button}


def _enabled(window):
    return {name for name, button in _buttons(window).items() if button.instate(['!disabled'])}


def test_footer_holds_outputs_auto_generate_and_the_actions(app):
    window, _ui = app
    page = window.publish_page
    assert _labels(page.output_choice_buttons) == ['Slides + PDF', 'Slides only', 'PDF only']
    footer = [page.preview_button, page.preview_arrow, page.present_button, page.present_arrow, page.generate_button]
    assert _labels(footer) == ['Preview', '', 'Present', '', 'Generate']
    assert [str(w) for w in footer[0].master.pack_slaves()] == [str(w) for w in footer]
    assert str(window.generate_button.cget('style')) == 'Accent.TButton'
    assert str(page.auto_generate_switch.cget('style')) == 'Switch.TCheckbutton'
    assert page.auto_generate_switch.cget('text') == 'Auto-generate on change'
    assert not hasattr(page, 'shortcut_hint')  # Help › Keyboard shortcuts lists them (task 5.3)
    assert 'generate_shortcut' in window.bind('<Control-Return>')
    page.output_choice_buttons[2].invoke()
    assert (window.app_state.presentation_only, window.app_state.document_only) == (False, True)
    page.output_choice_buttons[1].invoke()
    assert (window.app_state.presentation_only, window.app_state.document_only) == (True, False)
    page.output_choice_buttons[0].invoke()
    assert (window.app_state.presentation_only, window.app_state.document_only) == (False, False)


def test_disconnected_window_disables_actions_and_explains_the_empty_list(app):
    window, _ui = app
    window.deiconify()
    window.on_connection_status_changed(False)
    window.update()
    page = window.publish_page
    assert _enabled(window) == set()
    assert page.status_text.get() == 'Logseq is not connected.'
    assert page.empty_label.winfo_ismapped()
    assert 'Logseq' in page.empty_label.cget('text') and 'HTTP API' in page.empty_label.cget('text')
    assert page.auto_generate_switch.instate(['disabled'])


def test_two_presentations_enable_only_generate(app):
    window, _ui = app
    with patch.object(window, '_has_pdf', return_value=True), \
            patch.object(window, '_slides_action', return_value=object()):
        _connected(window, (KEY, KEY[:-1] + '3'))
        assert _enabled(window) == {'generate'}
        assert window.publish_page.status_text.get().endswith('Preview and Present need exactly one Presentation.')
        _connected(window)
        assert _enabled(window) == {'generate', 'preview', 'present', 'open_pdf'}


def test_generate_with_warnings_reports_the_outcome_without_a_dialog(app):
    window, ui = app
    page = window.publish_page
    _connected(window)
    window.log_text.insert('end', 'previous run\n')
    seen = {}
    warnings = DiagnosticReport((outside(severity='warning'), outside(severity='warning', node='00000000-0000-0000-0000-000000000043')))

    def generate(progress_callback, *args, cancel=None, **kwargs):
        progress_callback(50, 'Exporting Lecture 1')
        window.update()
        seen['progress'] = page.progress_frame.winfo_ismapped()
        seen['step'] = page.step_text.get()
        seen['button'] = window.generate_button.cget('text')
        return [SimpleNamespace(report=warnings)]

    ui.generate = generate
    window.deiconify()
    window.update()
    assert not page.progress_frame.winfo_ismapped()
    with patch('app.gui.threading.Thread', SyncThread), patch('tkinter.messagebox.showerror') as dialog:
        window.start_generation()
        window.update()
    assert seen == {'progress': 1, 'step': 'Starting…', 'button': 'Cancel'}
    assert re.fullmatch(r'Completed at \d\d:\d\d:\d\d · 2 problems', page.status_text.get())
    assert window.notebook.tab(window.problem_list, 'text') == 'Problems (2)'
    log = window.log_text.get('1.0', 'end')
    assert log.index('previous run') < log.index('Generate · ') < log.index('Exporting Lecture 1')
    assert not page.progress_frame.winfo_ismapped()
    assert window.generate_button.cget('text') == 'Generate'
    dialog.assert_not_called()


def test_cancel_stops_the_run_between_publications(app):
    window, ui = app
    _connected(window)

    def generate(progress_callback, *args, cancel=None, **kwargs):
        window._run_started_at -= 1  # a deliberate Cancel, after the double-click guard (task 4.2)
        window.generate_button.invoke()
        assert cancel.is_set()
        raise RuntimeError('GENERATION_CANCELLED')

    ui.generate = generate
    with patch('app.gui.threading.Thread', SyncThread):
        window.start_generation()
        window.update()
    assert window.publish_page.status_text.get().startswith('Cancelled at ')
    assert window.notebook.select() != str(window.log_frame)
    assert window.generate_button.cget('text') == 'Generate'


def test_present_reports_a_failure_in_the_status_line(app):
    window, _ui = app
    _connected(window)
    with patch('app.gui.threading.Thread', SyncThread), patch('tkinter.messagebox.showerror') as dialog, \
            patch('app.presentation.opening.open_detached_presentation', side_effect=RuntimeError('port busy')):
        window.start_open_selected_presentation()
        window.update()
    assert window.publish_page.status_text.get() == 'Present failed: port busy. Details are in the Log.'
    assert 'preflight' not in window.log_text.get('1.0', 'end')
    dialog.assert_not_called()


def test_open_pdf_opens_the_generated_document(app):
    window, ui = app
    _connected(window)
    action = SimpleNamespace(path='/tmp/lecture.pdf')
    with patch.object(ui.artifact_store, 'action', return_value=action) as lookup, \
            patch.object(window, '_open_path') as opened:
        window.update_readiness()
        assert 'open_pdf' in _enabled(window)
        window.publish_menu.invoke(3)
    assert lookup.call_args.args[1] == 'document'
    opened.assert_called_once_with('/tmp/lecture.pdf')


def test_auto_generate_switch_states_its_status_in_text(app):
    window, _ui = app
    page = window.publish_page
    for status, on, text in (('disabled', False, 'Off'), ('monitoring 1 publication', True, 'Watching for changes'),
                             ('monitoring (polling only)', True, 'Polling for changes'),
                             ('generating', True, 'Generating…')):
        with patch.object(type(window.auto_generator), 'status', status, create=True):
            window.auto_generate_ui.update_auto_generate_button_state()
        assert (page.auto_generate_var.get(), page.auto_generate_status.cget('text')) == (on, text)


# --------------------------------------------------------------- layout at the minimum width (4.2 to 4.4)

CONTROL_CLASSES = {'TButton', 'TRadiobutton', 'TCheckbutton', 'TMenubutton', 'TEntry', 'TCombobox'}


def _controls(widget):
    for child in widget.winfo_children():
        if str(child.winfo_class()) in CONTROL_CLASSES and child.winfo_ismapped():
            yield child
        yield from _controls(child)


def _resize(window, width, height):
    """Show the window at ``width`` x ``height``; the window manager applies sizes asynchronously."""
    window.deiconify()
    window.update()
    for attempt in range(80):
        if attempt % 20 == 0:  # a request made while the window is being mapped can be dropped
            window.geometry(f'{width}x{height}+0+0')
        window.update()
        if (window.winfo_width(), window.winfo_height()) == (width, height):
            return
        window.after(25)
    assert (window.winfo_width(), window.winfo_height()) == (width, height)


@pytest.mark.parametrize('choice', ['Presentation', 'Publication Group'])
def test_every_control_is_whole_at_800_pixels(app, choice):
    """Found by looking at the window: Refresh, the selected segment and the footer were cut off at 800 px."""
    window, _ui = app
    _connected(window)
    window.choice.set(choice)
    window.update_choice()
    window.publish_page.toggle_advanced()
    window.update_idletasks()
    assert window.minsize()[0] <= 800  # fit_window allows 800 px, so 800 px must work
    _resize(window, 800, max(760, window.minsize()[1]))
    right = window.winfo_rootx() + window.winfo_width()
    controls = list(_controls(window))
    assert len(controls) > 25
    for control in controls:
        name = control.cget('text') if 'text' in control.keys() else str(control)
        assert control.winfo_rootx() + control.winfo_width() <= right, name
        assert control.winfo_width() >= control.winfo_reqwidth(), name
    for segment in window.publish_page.type_buttons:  # the selected segment keeps its full label
        segment.invoke()
        window.update()
        assert segment.winfo_width() >= segment.winfo_reqwidth()


def test_the_status_line_wraps_before_the_actions(app):
    """Found by looking at the window: a long readiness summary ran under the Preview button."""
    window, _ui = app
    page = window.publish_page
    _connected(window, (KEY, KEY[:-1] + '3'))
    _resize(window, 800, max(760, window.minsize()[1]))
    assert len(page.status_text.get()) > 60
    assert page.status_label.winfo_rootx() + page.status_label.winfo_width() <= page.preview_button.winfo_rootx()
    assert page.status_label.winfo_reqwidth() <= page.status_label.winfo_width()


# --------------------------------------------------------------- Log and Problems (4.5)

def test_a_clean_run_says_so_in_problems(app):
    window, ui = app
    _connected(window)
    ui.generate = lambda progress_callback, *args, **kwargs: []
    assert window.problem_list.summary.get().startswith('No run yet.')
    with patch('app.gui.threading.Thread', SyncThread):
        window.start_generation()
        window.update()
    assert re.fullmatch(r'The latest run at \d\d:\d\d:\d\d reported no problems\.', window.problem_list.summary.get())
    assert window.notebook.tab(window.problem_list, 'text') == 'Problems'


def test_preview_and_present_start_timestamped_log_runs(app):
    window, _ui = app
    _connected(window)
    window.export_dir.set('/tmp/lecturer-output')
    with patch('app.gui.threading.Thread', SyncThread), \
            patch.object(window, 'preview_selected_presentation_window'), \
            patch('app.presentation.opening.open_detached_presentation'):
        window.start_preview_selected_presentation()
        window._end_opening()  # the patched Preview worker never ends the opening itself
        window.start_open_selected_presentation()
        window.update()
    log = window.log_text.get('1.0', 'end')
    assert re.search(r'Preview · \d{4}-\d\d-\d\d \d\d:\d\d:\d\d\n', log)
    assert re.search(r'Present · \d{4}-\d\d-\d\d \d\d:\d\d:\d\d\n', log)
    assert log.index('Preview · ') < log.index('Present · ')


# --------------------------------------------------------------- Artifacts tab (4.6)

def test_artifacts_tab_leads_to_publish_and_to_the_runtime_setting(app):
    window, _ui = app
    page = window.artifacts_page
    window.show_tab('artifacts')
    window.update()
    if not page.table.get_children():
        page.empty_button.invoke()
        assert window.notebook.select() == str(window.main_frame)
    page.runtime_button.invoke()
    window.update()
    editors = [w for w in window.winfo_children() if isinstance(w, tk.Toplevel) and w.title() == 'Settings']
    assert editors
    from app.ui.config_ui import ConfigEditor
    assert ConfigEditor._last_page == 'runtime-options'
    for editor in editors:
        editor.destroy()


def test_a_missing_pdf_is_reported_in_the_status_line(app):
    window, _ui = app
    window._open_path('/nonexistent/lecture.pdf')
    assert window.publish_page.status_text.get() == '/nonexistent/lecture.pdf no longer exists.'


# --------------------------------------------------------------- Help, banner, window, keyboard (4.7)

def _menu(window, label):
    menubar = window.nametowidget(window.cget('menu'))
    index = _menu_labels(menubar).index(label)
    return window.nametowidget(menubar.entrycget(index, 'menu'))


def test_publish_menu_entries_follow_readiness(app):
    window, _ui = app
    menu = _menu(window, 'Publish')

    def states():
        return [str(menu.entrycget(i, 'state')) for i in range(4)]
    assert states() == ['disabled'] * 4
    _connected(window)
    assert states() == ['normal', 'normal', 'normal', 'disabled']
    assert menu.entrycget(7, 'state') == 'disabled'
    assert 'No slides yet' in menu.entrycget(7, 'label')
    with patch.object(window, '_slides_action', return_value=object()):
        window.update_readiness()
        assert states() == ['normal', 'normal', 'normal', 'disabled']
    with patch.object(window, 'start_preview_selected_presentation') as preview:
        assert window.preview_shortcut() == 'break'
    preview.assert_called_once()
    assert 'preview_shortcut' in window.bind('<Control-p>')
    assert 'present_shortcut' in window.bind('<Control-P>')


def test_help_lists_every_keyboard_shortcut(app):
    window, _ui = app
    _menu(window, 'Help').invoke(0)
    window.update()
    dialog = window.shortcuts_dialog
    rows = [dialog.table.item(row, 'values') for row in dialog.table.get_children()]
    from app.ui.shortcuts import SHORTCUTS
    assert [tuple(row) for row in rows] == [tuple(entry) for entry in SHORTCUTS]
    keys = [key for key, _action in SHORTCUTS]
    for key in ('Ctrl+Enter', 'Ctrl+P', 'Ctrl+Shift+P', 'Ctrl+O', 'Ctrl+Shift+Enter', 'Ctrl+F', 'F5', 'Ctrl+,',
                'Shift+click'):
        assert key in keys, key
    dialog.destroy()


def test_help_explains_the_logseq_api_and_opens_connection_settings(app):
    window, _ui = app
    menu = _menu(window, 'Help')
    menu.invoke(1)
    window.update()
    dialog = window.help_dialog
    assert dialog.title() == 'Set up the Logseq HTTP API'
    text = ' '.join(str(w.cget('text')) for w in _descendants(dialog) if 'text' in w.keys())
    assert 'http://127.0.0.1:12315/api' in text and 'token' in text
    open_settings = next(w for w in _descendants(dialog) if 'text' in w.keys() and w.cget('text') == 'Open Settings › Connection')
    open_settings.invoke()
    window.update()
    from app.ui.config_ui import ConfigEditor
    assert ConfigEditor._last_page == 'connection'
    assert not dialog.winfo_exists()
    for editor in [w for w in window.winfo_children() if isinstance(w, tk.Toplevel)]:
        editor.destroy()


def test_no_issues_no_banner(app):
    window, _ui = app
    assert window.configuration_notice is None


def test_the_configuration_banner_names_each_issue_and_its_page(app_with_issues):
    window, _ui = app_with_issues
    banner = window.configuration_notice
    assert banner.winfo_manager() == 'pack'
    assert banner.message.cget('text') == '2 configuration issues. Safe defaults are active for this session.'
    assert [label.cget('text') for label in banner.issue_labels] == [
        'Invalid configuration value for output-dir; using its default for this session.',
        'Invalid template catalog: no such folder. Using bundled artifacts for this session.']
    assert [link.cget('text') for link in banner.links] == ['Open Output settings', 'Open Templates settings']
    log = window.log_text.get('1.0', 'end')
    assert 'Invalid configuration value for output-dir' in log and 'Invalid template catalog' in log
    banner.show_log.invoke()
    assert window.notebook.select() == str(window.log_frame)
    from app.ui.config_ui import ConfigEditor
    banner.links[1].invoke()
    window.update()
    assert ConfigEditor._last_page == 'templates'
    for editor in [w for w in window.winfo_children() if isinstance(w, tk.Toplevel)]:
        editor.destroy()
    banner.links[0].invoke()
    window.update()
    assert ConfigEditor._last_page == 'output'
    for editor in [w for w in window.winfo_children() if isinstance(w, tk.Toplevel)]:
        editor.destroy()


@pytest.mark.parametrize('issue, page', [
    ('Invalid Logseq connection settings; using the default unauthenticated endpoint.', 'connection'),
    ('Invalid configuration value for output-dir; using its default for this session.', 'output'),
    ('Invalid template catalog: missing. Using bundled artifacts for this session.', 'templates'),
    ('Invalid configuration value for watcher; using its default for this session.', 'auto-generate'),
    ('Invalid configuration value for presentation-frontend; using its default.', 'presentation'),
    ('Cannot load settings from config.yaml (YAMLError).', 'connection'),
])
def test_each_issue_opens_its_settings_page(issue, page):
    from app.gui import settings_page_for
    assert settings_page_for(issue) == page


def test_closing_remembers_the_window_geometry(app):
    window, ui = app
    window.deiconify()
    window.geometry('1000x820+20+30')
    window.update()
    with patch.object(window, 'destroy'), patch.object(ui, 'save_state') as save:
        window.on_closing()
    save.assert_called_once()
    assert window.app_state.window_geometry.startswith('1000x820')


def _descendants(widget):
    for child in widget.winfo_children():
        yield child
        yield from _descendants(child)


# --------------------------------------------------------------- Output folder (4.8)

def _label_texts(widget):
    return [str(w.cget('text')) for w in _descendants(widget) if 'text' in w.keys()]


def test_watcher_form_uses_defaults_only_for_missing_or_invalid_fields(app):
    window, _ = app
    window.yaml_config.config.pop('watcher', None)
    editor = window.edit_config('auto-generate')
    assert editor.poll_interval_entry.get() == '200'
    assert editor.debounce_delay_entry.get() == '100'
    editor.poll_interval_entry.delete(0, 'end')
    editor.poll_interval_entry.insert(0, 'invalid')
    editor.debounce_delay_entry.delete(0, 'end')
    editor.debounce_delay_entry.insert(0, '350')
    with patch.object(window.yaml_config, 'save_config'), patch('app.gui.threading.Thread', SyncThread), \
            patch.object(window.auto_generator, 'reload_config'), patch.object(window, '_load_selection'):
        editor.save_and_close()
    watcher = window.yaml_config.config['watcher']
    assert watcher['poll-interval-ms'] == 200
    assert watcher['debounce-delay-ms'] == 350


def test_saving_settings_keeps_the_chosen_output_folder(app, tmp_path):
    """Spec scenario "Save another Settings change" (suite-distribution)."""
    window, ui = app
    _connected(window)
    window.yaml_config.config['output-dir'] = 'builds'
    chosen = str(tmp_path / 'lectures' / 'out')
    window.export_dir.set(chosen)
    editor = window.edit_config('connection')
    assert 'Default output folder' in _label_texts(editor.edit_window)
    assert 'Output Directory' not in _label_texts(editor.edit_window)
    editor.token_entry.delete(0, 'end')
    editor.token_entry.insert(0, 'new-token')
    with patch.object(window.yaml_config, 'save_config'), patch('app.gui.threading.Thread', SyncThread), \
            patch.object(window.auto_generator, 'reload_config'), patch.object(window, '_load_selection'):
        editor.save_and_close()
    assert window.yaml_config.config['logseq']['token'] == 'new-token'
    assert window.yaml_config.config['output-dir'] == 'builds'
    assert window.export_dir.get() == chosen
    written = []
    ui.generate = lambda progress_callback, *args, **kwargs: written.append(ui.app_state.export_directory) or []
    with patch('app.gui.threading.Thread', SyncThread):
        window.start_generation()
        window.update()
    assert written == [chosen]


def test_without_a_chosen_folder_settings_supplies_the_default(app, tmp_path):
    window, _ui = app
    window.export_dir.set('')
    editor = window.edit_config('output')
    editor.output_dir_entry.delete(0, 'end')
    editor.output_dir_entry.insert(0, str(tmp_path / 'default'))
    with patch.object(window.yaml_config, 'save_config'), patch('app.gui.threading.Thread', SyncThread), \
            patch.object(window.auto_generator, 'reload_config'):
        editor.save_and_close()
    assert window.export_dir.get() == str(tmp_path / 'default')


# --------------------------------------------------------------- Additions during Apply (4.9 to 4.11)

def test_the_first_preview_of_a_session_generates_an_available_presentation(app):
    """suite-foundation delta, scenario "Generate on the first Preview of a session"."""
    window, ui = app
    _connected(window)
    ui.generate_for_preview = Mock(return_value=[])
    with patch('app.gui.threading.Thread', SyncThread), \
            patch('app.gui.committed_generation', return_value=object()), \
            patch.object(window.live_server_ui, 'preview_presentation', return_value='Preview opened in the browser.') as opened:
        window.start_preview_selected_presentation()
        window.update()
        window.start_preview_selected_presentation()
        window.update()
    ui.generate_for_preview.assert_called_once()
    assert opened.call_count == 2
    assert window.publish_page.status_text.get() == 'Preview opened in the browser.'


def test_a_failed_first_preview_generates_again_next_time(app):
    window, ui = app
    _connected(window)
    ui.generate_for_preview = Mock(return_value=[])
    with patch('app.gui.threading.Thread', SyncThread), \
            patch('app.gui.committed_generation', return_value=object()), \
            patch.object(window.live_server_ui, 'preview_presentation', side_effect=[RuntimeError('port busy'), 'http://x']):
        window.start_preview_selected_presentation()
        window.update()
        assert window.publish_page.status_text.get() == 'Preview failed: port busy. Details are in the Log.'
        window.start_preview_selected_presentation()
        window.update()
    assert ui.generate_for_preview.call_count == 2


class HeldThread:
    """A thread that starts only when the test releases it."""
    held = []

    def __init__(self, target, args=(), daemon=None, **_kwargs):
        self.target, self.args = target, args

    def start(self):
        HeldThread.held.append(self)

    @classmethod
    def release(cls):
        while cls.held:
            thread = cls.held.pop(0)
            thread.target(*thread.args)


@pytest.mark.parametrize('action', ['preview', 'present'])
def test_actions_stay_disabled_while_preview_or_present_opens(app, action):
    """Critique 2, F6: a readiness update during the opening must not enable a second click."""
    window, ui = app
    _connected(window)
    ui.generate_for_preview = Mock(return_value=[])
    page = window.publish_page
    start = {'preview': window.start_preview_selected_presentation,
             'present': window.start_open_selected_presentation}[action]
    HeldThread.held = []
    with patch('app.gui.threading.Thread', HeldThread), \
            patch('app.gui.committed_generation', return_value=object()), \
            patch('app.presentation.opening.open_detached_presentation'), \
            patch.object(window.live_server_ui, 'preview_presentation', return_value='http://x'):
        start()
        window.update_readiness()
        for button in (page.preview_button, page.present_button, page.generate_button):
            assert button.instate(['disabled'])
        assert window.publish_menu.entrycget(0, 'state') == 'disabled'
        assert 'Wait until' in tooltip_text(page.generate_button)
        assert window.publish_page.status_text.get().startswith('Opening the')
        HeldThread.release()
        window.update()
    assert page.preview_button.instate(['!disabled'])
    assert page.generate_button.instate(['!disabled'])


def test_the_generation_of_a_first_preview_shows_its_progress(app):
    """Critique 2, F7: the first Preview's generation is visible and blocks Generate."""
    window, ui = app
    _connected(window)
    page = window.publish_page
    seen = {}

    def generate_for_preview(_identity, progress_callback, _state, **_kwargs):
        progress_callback(50, 'Exporting Lecture 3')
        window.update()
        seen['progress'] = page.progress_frame.winfo_manager() == 'pack'
        seen['step'] = page.step_text.get()
        seen['generate'] = page.generate_button.instate(['disabled'])
        return []

    ui.generate_for_preview = generate_for_preview
    with patch.object(window, '_start_export_worker', _inline_export), \
            patch('app.gui.committed_generation', return_value=object()), \
            patch.object(window.live_server_ui, 'preview_presentation', return_value='http://x'):
        window.start_preview_selected_presentation()
        window.update()
    assert seen == {'progress': True, 'step': 'Starting…', 'generate': True}
    assert page.progress_frame.winfo_manager() == ''


# --------------------------------------------------------------- resolve-main-window-critique, task 2.2

def test_present_from_the_artifacts_tab_reports_like_publish(app):
    """Scenario "Present from the Artifacts tab"."""
    window, _ui = app
    _connected(window)
    from app.logseq.selection import NativeSelection
    identity = NativeSelection.identity(KEY)
    page = window.publish_page
    HeldThread.held = []
    with patch('app.gui.threading.Thread', HeldThread), \
            patch('app.gui.committed_generation', return_value=None), \
            patch('app.presentation.opening.open_detached_presentation') as opened, \
            patch.object(window.artifacts_page, 'selected',
                         return_value=SimpleNamespace(identity=identity, name='Lecture 3')):
        window.artifacts_page.present()
        assert page.status_text.get() == 'Opening the presentation…'
        for button in (page.preview_button, page.present_button, page.generate_button):
            assert button.instate(['disabled'])
        HeldThread.release()
        window.update()
    opened.assert_called_once()
    assert re.search(r'Present · \d{4}-\d\d-\d\d \d\d:\d\d:\d\d\n', window.log_text.get('1.0', 'end'))
    assert page.status_text.get() == 'Presentation opened in the browser.'


def test_presenting_out_of_date_slides_says_so(app):
    """Scenario "Present out-of-date slides"."""
    window, _ui = app
    _connected(window)
    window.export_dir.set('/tmp/lecturer-output')
    stale = SimpleNamespace(manifest={'targets': {'presentation': {'status': 'stale'}}})
    page = window.publish_page
    with patch('app.gui.threading.Thread', SyncThread), \
            patch('app.gui.committed_generation', return_value=stale), \
            patch('app.presentation.opening.open_detached_presentation'), \
            patch.object(window, '_slides_action', return_value=object()):
        window.start_open_selected_presentation()
        window.update()
    assert page.status_text.get() == 'Presentation opened. Its slides are out of date.'
    assert page.status_action.winfo_manager() == 'pack'
    assert page.status_action.cget('text') == 'Generate and Present'


# --------------------------------------------------------------- resolve-main-window-critique, task 2.3

def _generate_and_present(window, generate_incremental):
    window.uiCalls.generate_incremental = generate_incremental
    window.export_dir.set('/tmp/lecturer-output')
    with patch('app.gui.threading.Thread', SyncThread), \
            patch('app.gui.committed_generation', return_value=None), \
            patch('app.presentation.opening.open_detached_presentation') as opened, \
            patch('tkinter.messagebox.showerror') as dialog:
        window.start_generate_and_present()
        window.update()
    dialog.assert_not_called()
    return opened


def test_generate_and_present_generates_then_presents(app):
    """Scenario "Present a never-generated Presentation"."""
    window, _ui = app
    _connected(window)
    calls = []

    def generate_incremental(progress_callback, app_state=None, *, cancel=None, steps=None):
        calls.append((list(app_state.selected_presentations), app_state.presentation_only))
        progress_callback(100, 'Lecture committed')
        return []

    opened = _generate_and_present(window, generate_incremental)
    assert calls == [([KEY], True)]
    opened.assert_called_once()
    log = window.log_text.get('1.0', 'end')
    assert log.index('Generate · ') < log.index('Lecture committed') < log.index('Present · ')
    assert window.publish_page.status_text.get() == 'Presentation opened in the browser.'


def test_generate_and_present_presents_an_unchanged_presentation(app):
    """Scenario "Present an unchanged Presentation"."""
    window, _ui = app
    _connected(window)

    def generate_incremental(progress_callback, app_state=None, *, cancel=None, steps=None):
        progress_callback(100, 'Lecture unchanged')
        return []

    opened = _generate_and_present(window, generate_incremental)
    opened.assert_called_once()
    assert 'Lecture unchanged' in window.log_text.get('1.0', 'end')


def test_generate_and_present_does_not_present_after_a_failure(app):
    """Scenario "Generation fails before presenting"."""
    window, _ui = app
    _connected(window)
    opened = _generate_and_present(window, Mock(side_effect=RuntimeError('typst exited with status 1')))
    opened.assert_not_called()
    assert window.publish_page.status_text.get().startswith('Failed at')
    assert 'Present · ' not in window.log_text.get('1.0', 'end')


def test_existing_choice_uses_checked_identity_without_export_and_recovery_cannot_switch_lectures(app):
    window, _ui = app
    _connected(window)
    page = window.publish_page
    stale = SimpleNamespace(manifest={'targets': {'presentation': {'status': 'stale'}}})
    with patch('app.gui.threading.Thread', SyncThread), \
            patch('app.gui.committed_generation', return_value=stale), \
            patch('app.presentation.opening.open_detached_presentation') as opened, \
            patch.object(window, '_slides_action', return_value=object()), \
            patch.object(window, '_start_export_worker') as export:
        window.update_readiness()
        page.present_menu.invoke(1)
        window.update()
        assert opened.call_args.args[1] == KEY
        _connected(window, (KEY[:-1] + '3',))
        page.status_action.invoke()
        assert 'select only' in page.status_text.get()
        export.assert_not_called()


def test_present_defaults_to_generation_and_keeps_existing_slides_in_menu(app):
    window, _ui = app
    _connected(window)
    page = window.publish_page
    assert page.present_button.instate(['!disabled'])
    assert page.present_arrow.instate(['!disabled'])
    assert str(page.present_button.cget('style')) != 'Accent.TButton'
    assert page.present_menu.entrycget(0, 'label') == 'Generate and Present'
    assert page.present_menu.entrycget(1, 'state') == 'disabled'
    assert 'No slides yet' in page.present_menu.entrycget(1, 'label')
    with patch.object(window, '_start_export_worker') as start:
        page.output_choice_buttons[2].invoke()
        page.present_button.invoke()
        start.assert_called_once()
        assert start.call_args.args[1].presentation_only
        assert window.app_state.document_only


def test_preview_choice_persists_without_opening_and_is_shared_with_menu(app, tmp_path):
    from app.state import AppState
    window, _ui = app
    _connected(window)
    page = window.publish_page
    assert _menu_labels(page.preview_menu) == ['Single Window', 'Browser']
    assert window.preview_destination.get() == 'single-window'
    with patch.object(AppState, 'get_state_file_path', return_value=tmp_path / 'state.json'), \
            patch.object(window, '_start_export_worker') as start:
        page.preview_menu.invoke(1)
        assert AppState.load_from_file().preview_destination == 'browser'
        assert 'Browser' in tooltip_text(page.preview_button)
        destination = window.nametowidget(window.publish_menu.entrycget(5, 'menu'))
        destination.invoke(0)
        assert window.preview_destination.get() == 'single-window'
        start.assert_not_called()
        window.preview_shortcut()
        assert start.call_args.args[1].preview_destination == 'single-window'


def test_present_does_not_open_after_errors_or_late_cancel(app):
    window, _ui = app
    _connected(window)
    def cancel(*args, **kwargs):
        kwargs['cancel'].set()
        return []
    _generate_and_present(window, cancel).assert_not_called()
    report = DiagnosticReport((outside(severity='error'),))
    _generate_and_present(window, Mock(return_value=[SimpleNamespace(report=report)])).assert_not_called()


# --------------------------------------------------------------- resolve-main-window-critique, task 3.2

def _run(window, generate):
    window.uiCalls.generate = generate
    window.export_dir.set('/tmp/lecturer-output')
    with patch('app.gui.threading.Thread', SyncThread), patch('tkinter.messagebox.showerror') as dialog:
        window.start_generation()
        window.update()
    dialog.assert_not_called()


def test_a_completed_run_offers_its_problems_and_closes_its_log_section(app):
    window, _ui = app
    _connected(window)
    warnings = DiagnosticReport((outside(severity='warning'), outside(severity='warning', node='00000000-0000-0000-0000-000000000043')))
    _run(window, lambda *args, **kwargs: [SimpleNamespace(report=warnings)])
    page = window.publish_page
    assert page.status_action.cget('text') == 'Show problems'
    page.status_action.invoke()
    assert window.notebook.select() == str(window.problem_list)
    assert re.search(r'Completed at \d\d:\d\d:\d\d · 2 problems\n$', window.log_text.get('1.0', 'end-1c') + '\n')


def test_a_failed_run_after_problems_resets_problems_and_offers_the_log(app):
    """Scenario "Generate fails after an earlier run with problems"."""
    window, _ui = app
    _connected(window)
    warnings = DiagnosticReport((outside(severity='warning'), outside(severity='warning', node='00000000-0000-0000-0000-000000000043')))
    _run(window, lambda *args, **kwargs: [SimpleNamespace(report=warnings)])
    assert window.notebook.tab(window.problem_list, 'text') == 'Problems (2)'

    def fail(*args, **kwargs):
        raise RuntimeError('typst exited with status 1')

    _run(window, fail)
    page = window.publish_page
    assert re.fullmatch(r'Failed at \d\d:\d\d:\d\d\. Typst could not compile the PDF\. The Log shows its message\.',
                        page.status_text.get())
    assert page.status_action.cget('text') == 'Show Log'
    page.status_action.invoke()
    assert window.notebook.select() == str(window.log_frame)
    assert window.notebook.tab(window.problem_list, 'text') == 'Problems'
    assert 'failed before problems were reported' in window.problem_list.summary.get()
    assert window.problem_list.entries == {}
    log = window.log_text.get('1.0', 'end-1c')
    assert re.search(r'Failed at \d\d:\d\d:\d\d\n?$', log)
    assert 'typst exited with status 1' in log


def _fake_watcher(window):
    """Enable and disable the generator without starting its monitors."""
    generator = window.auto_generator

    def enable():
        generator.is_enabled = True

    def disable():
        generator.is_enabled = False
    fakes = {'enable': Mock(side_effect=enable), 'disable': Mock(side_effect=disable)}

    @contextlib.contextmanager
    def installed():
        with patch.multiple(generator, **fakes):
            yield fakes
    return installed()


# --------------------------------------------------------------- resolve-main-window-critique, task 3.3

def _automatic_run(window, *events):
    for event, payload in events:
        window.auto_generator.run_callback(event, payload)
    # The worker enqueues events without calling Tk. Let the scheduled UI
    # callback deliver the entire batch before inspecting the log or tray.
    deadline = time.monotonic() + 2
    while not window.auto_generate_ui._events.empty():
        assert time.monotonic() < deadline, 'Auto Generate events did not reach the UI'
        window.update()
        if not window.auto_generate_ui._events.empty():
            window.after(5)
    window.update()


def test_automatic_progress_logs_without_rechecking_outputs(app):
    window, ui = app
    _connected(window)
    with patch.object(ui.artifact_store, 'action', wraps=ui.artifact_store.action) as action:
        _automatic_run(window, ('started', None), ('progress', 'Prepare presentation — started'),
                       ('progress', 'Prepare presentation — completed in 0.02 s'))
        action.assert_not_called()
        log = window.log_text.get('1.0', 'end-1c')
        assert 'Prepare presentation — started\nPrepare presentation — completed in 0.02 s' in log
        _automatic_run(window, ('completed', []))
        assert {call.args[1] for call in action.call_args_list} == {'presentation', 'document'}


def test_an_automatic_generation_failure_is_shown_beside_the_switch(app):
    """Scenario "An automatic generation fails"."""
    window, _ui = app
    _connected(window)
    page = window.publish_page
    with _fake_watcher(window), patch('app.ui.auto_generate_ui.Thread', SyncThread):
        window.toggle_auto_generate()
        window.update()
        _automatic_run(window, ('started', None), ('progress', 'Exporting Lecture 3'),
                       ('failed', RuntimeError('typst exited with status 1')))
        assert re.fullmatch(r'Last update failed at \d\d:\d\d', page.auto_generate_status.cget('text'))
        assert page.auto_generate_log_link.winfo_manager() == 'pack'
        page.auto_generate_log_link.invoke()
        assert window.notebook.select() == str(window.log_frame)
        log = window.log_text.get('1.0', 'end-1c')
        section = log[log.rindex('Auto-generate · '):]
        assert 'Exporting Lecture 3' in section and 'typst exited with status 1' in section
        assert re.search(r'Failed at \d\d:\d\d:\d\d$', section)
        assert 'failed before problems were reported' in window.problem_list.summary.get()
        # A later successful run clears the failure.
        _automatic_run(window, ('started', None), ('completed', []))
        assert page.auto_generate_status.cget('text') == 'Watching for changes'
        assert page.auto_generate_log_link.winfo_manager() == ''
        # Turning the switch off also clears a failure.
        _automatic_run(window, ('started', None), ('failed', RuntimeError('stopped')))
        assert page.auto_generate_log_link.winfo_manager() == 'pack'
        window.toggle_auto_generate()
        window.update()
        assert page.auto_generate_status.cget('text') == 'Off'
        assert page.auto_generate_log_link.winfo_manager() == ''


def test_automatic_generation_problems_reach_the_problems_tab(app):
    """Scenario "An automatic generation reports problems"."""
    window, _ui = app
    _connected(window)
    warnings = DiagnosticReport((outside(severity='warning'), outside(severity='warning', node='00000000-0000-0000-0000-000000000043')))
    with _fake_watcher(window), patch('app.ui.auto_generate_ui.Thread', SyncThread):
        window.toggle_auto_generate()
        window.update()
        _automatic_run(window, ('started', None), ('completed', [SimpleNamespace(report=warnings)]))
        assert window.notebook.tab(window.problem_list, 'text') == 'Problems (2)'
        assert window.publish_page.auto_generate_status.cget('text') == 'Watching for changes'
    assert re.search(r'Completed at \d\d:\d\d:\d\d · 2 problems$', window.log_text.get('1.0', 'end-1c'))


def test_automatic_run_events_touch_tk_only_from_the_main_thread(app):
    window, _ui = app
    _connected(window)
    recorder = ThreadRecordingTk(window.tk)
    _install(window, recorder)

    def run():
        for event, payload in (('started', None), ('progress', 'Exporting'), ('failed', RuntimeError('stopped'))):
            window.auto_generator.run_callback(event, payload)

    worker = threading.Thread(target=run)
    deadline = time.monotonic() + 5

    def quit_when_reported():
        # The events reach Tk through `after`; under load that takes longer than a fixed delay.
        reported = 'Auto-generate · ' in window.log_text.get('1.0', 'end') and not worker.is_alive()
        if reported or time.monotonic() > deadline:
            window.quit()
        else:
            window.after(20, quit_when_reported)
    window.after(10, worker.start)
    window.after(30, quit_when_reported)
    window.mainloop()
    worker.join(2)
    assert recorder.foreign_calls == []
    assert 'Auto-generate · ' in window.log_text.get('1.0', 'end')


# --------------------------------------------------------------- resolve-main-window-critique, task 4.1

def _type(entry, text):
    entry.delete(0, 'end')
    for character in text:
        entry.insert('end', character)


def _press_return(window, entry):
    """Key events go to the focus widget, so the window is shown and the entry focused."""
    window.deiconify()
    entry.focus_force()
    window.update()
    entry.event_generate('<Return>')
    window.update()


def test_typing_a_folder_takes_effect_only_on_return(app, tmp_path, monkeypatch):
    """Scenario "Type a folder while Auto-generate is on"."""
    window, _ui = app
    _connected(window)
    monkeypatch.setenv('HOME', str(tmp_path))
    (tmp_path / 'lectures' / 'out').mkdir(parents=True)
    (tmp_path / 'lectures' / 'new').mkdir()
    window.export_dir.set(str(tmp_path / 'lectures' / 'out'))
    page = window.publish_page
    assert window.output_text.get() == '~/lectures/out'
    window.auto_generator.is_enabled = True
    with patch.object(window.auto_generator, 'update_monitored_presentations') as invalidated:
        _type(page.output_entry, '~/lectures/new')
        window.update()
        invalidated.assert_not_called()
        assert window.app_state.export_directory == str(tmp_path / 'lectures' / 'out')
        _press_return(window, page.output_entry)
        invalidated.assert_called_once()
        assert window.export_dir.get() == window.app_state.export_directory == str(tmp_path / 'lectures' / 'new')
        assert window.output_text.get() == '~/lectures/new'
        # Negative control: the entry bound to the committed folder, as before this change,
        # changes the folder and invalidates the watcher on every keystroke.
        invalidated.reset_mock()
        page.output_entry.configure(textvariable=window.export_dir)
        window.export_dir.trace_add('write', lambda *args: window.auto_generate_ui.on_selection_changed())
        _type(page.output_entry, '/tmp/x')
        window.update()
        assert invalidated.call_count == len('/tmp/x') + 1
    window.auto_generator.is_enabled = False


def test_a_missing_folder_is_created_only_after_confirmation(app, tmp_path):
    """Scenario "Commit a folder that does not exist"."""
    window, _ui = app
    _connected(window)
    window.export_dir.set(str(tmp_path))
    page = window.publish_page
    missing = tmp_path / 'new-output'
    _type(page.output_entry, str(missing))
    with patch('tkinter.messagebox.askyesno', return_value=False) as asked:
        _press_return(window, page.output_entry)
    assert 'new-output' in asked.call_args.args[1]
    assert not missing.exists()
    assert window.export_dir.get() == str(tmp_path)
    assert window.output_text.get() == window.display_path(str(tmp_path))
    _type(page.output_entry, str(missing))
    with patch('tkinter.messagebox.askyesno', return_value=True):
        page.output_entry.event_generate('<FocusOut>')
        window.update()
    assert missing.is_dir()
    assert window.export_dir.get() == window.app_state.export_directory == str(missing)


def test_change_commits_the_chosen_folder(app, tmp_path):
    window, _ui = app
    _connected(window)
    with patch('app.gui.filedialog.askdirectory', return_value=str(tmp_path)), \
            patch.object(window.live_server_ui, 'update_live_server_for_new_directory') as moved:
        window.publish_page.output_buttons[0].invoke()
    assert window.export_dir.get() == window.app_state.export_directory == str(tmp_path)
    moved.assert_called_once()


# --------------------------------------------------------------- resolve-main-window-critique, task 4.2

def test_a_double_click_on_generate_does_not_cancel_the_run(app):
    window, _ui = app
    _connected(window)
    window.export_dir.set('/tmp/lecturer-output')
    with patch('app.gui.threading.Thread', HeldThread), patch('app.gui.time.monotonic', return_value=100.0):
        window.on_generate_button()
    assert window._running
    with patch('app.gui.time.monotonic', return_value=100.3):
        window.on_generate_button()
    assert not window._cancel.is_set()
    assert window.generate_button.instate(['!disabled'])
    with patch('app.gui.time.monotonic', return_value=100.6):
        window.on_generate_button()
    assert window._cancel.is_set()
    HeldThread.held.clear()


# --------------------------------------------------------------- resolve-main-window-critique, task 4.3

@pytest.fixture
def app_with_a_wrong_output_setting(tmp_path):
    yield from _window(tmp_path, config_text='output-dir: 5\n')


def _close_settings(window):
    for editor in [w for w in window.winfo_children() if isinstance(w, tk.Toplevel)]:
        editor.destroy()


def test_fixing_the_issue_in_settings_removes_the_banner(app_with_a_wrong_output_setting, tmp_path):
    """Scenario "Fix the issue in Settings"."""
    window, _ui = app_with_a_wrong_output_setting
    banner = window.configuration_notice
    assert [label.cget('text') for label in banner.issue_labels] == [
        'The default output folder “5” is not a folder name; this session uses “output”.']
    from app.ui.config_ui import ConfigEditor
    opened = []

    class RecordingEditor(ConfigEditor):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            opened.append(self)

    with patch('app.gui.ConfigEditor', RecordingEditor):
        banner.links[0].invoke()
    window.update()
    editor = opened[0]
    assert ConfigEditor._last_page == 'output'
    editor.output_dir_entry.delete(0, 'end')
    editor.output_dir_entry.insert(0, str(tmp_path / 'lectures'))
    with patch('app.gui.threading.Thread', SyncThread), patch.object(window.auto_generator, 'reload_config'):
        editor.save_and_close()
    window.update()
    assert window.configuration_notice is None
    assert not [w for w in window.pack_slaves() if w.winfo_class() == 'TFrame' and str(w.cget('style')) == 'Banner.TFrame']
    _close_settings(window)


def test_saving_while_the_file_still_has_the_issue_keeps_the_banner(app_with_a_wrong_output_setting):
    window, _ui = app_with_a_wrong_output_setting
    first = window.configuration_notice
    window.yaml_config.save_config = lambda: None  # the file keeps "output-dir: 5"
    with patch('app.gui.threading.Thread', SyncThread), patch.object(window.auto_generator, 'reload_config'):
        window.edit_config().save_callback()
    window.update()
    banner = window.configuration_notice
    assert banner is not None and banner is not first and banner.winfo_manager() == 'pack'
    assert [label.cget('text') for label in banner.issue_labels] == [
        'The default output folder “5” is not a folder name; this session uses “output”.']
    _close_settings(window)


def test_dismissing_the_banner_keeps_the_issue_in_the_log(app_with_a_wrong_output_setting):
    """Scenario "Dismiss the banner"."""
    window, _ui = app_with_a_wrong_output_setting
    window.configuration_notice.dismiss_button.invoke()
    window.update()
    assert window.configuration_notice is None
    assert 'Invalid configuration value for output-dir' in window.log_text.get('1.0', 'end')
    # It stays hidden for the session, also after saving Settings with the issue still in the file.
    window.yaml_config.save_config = lambda: None
    with patch('app.gui.threading.Thread', SyncThread), patch.object(window.auto_generator, 'reload_config'):
        window.edit_config().save_callback()
    window.update()
    assert window.configuration_notice is None
    _close_settings(window)


# --------------------------------------------------------------- resolve-main-window-critique, task 5.1

def test_the_focused_publication_list_marks_its_cursor_row_strongly(app):
    window, _ui = app
    _connected(window)
    page = window.publish_page
    window.deiconify()
    page.publication_list.focus_force()
    window.update()
    assert page.publication_list.instate(['focus'])
    from tkinter import ttk
    style = ttk.Style(window)
    background = dict((tuple(entry[:-1]) if len(entry) > 2 else (entry[0],), entry[-1])
                      for entry in style.map('Treeview', 'background'))
    from app.ui import theme
    assert theme.contrast_ratio(str(background[('selected', 'focus')]), theme.TOKENS['field']) >= 3


# --------------------------------------------------------------- resolve-main-window-critique, task 5.2

def test_the_connection_details_dialog_is_themed_and_offers_next_steps(app):
    window, ui = app
    window.connection_status = False
    with patch.object(ui, 'get_last_connection_error', return_value='Connection refused'):
        dialog = window.on_connection_status_click()
    window.update()

    def widgets(widget):
        for child in widget.winfo_children():
            yield child
            yield from widgets(child)
    classes = {child.winfo_class() for child in widgets(dialog)}
    assert {'Frame', 'Scrollbar', 'Button'}.isdisjoint(classes)  # classic Tk widgets look out of place
    assert 'Text' in classes and 'TScrollbar' in classes
    buttons = {child.cget('text'): child for child in widgets(dialog) if child.winfo_class() == 'TButton'}
    assert list(buttons) == ['Close', 'Open Settings › Connection', 'Try again', 'Copy']
    buttons['Copy'].invoke()
    assert 'Connection refused' in window.clipboard_get()
    with patch.object(window, 'refresh_from_logseq') as refreshed:
        buttons['Try again'].invoke()
    refreshed.assert_called_once()
    assert not dialog.winfo_exists()
    dialog = window.on_connection_status_click()
    window.update()
    dialog.focus_force()
    window.update()
    dialog.event_generate('<Escape>')
    window.update()
    assert not dialog.winfo_exists()


# --------------------------------------------------------------- resolve-main-window-critique, task 5.3

def test_shift_click_checks_a_range_of_presentations(app):
    """Scenario "Select a range of Presentations"."""
    window, _ui = app
    _connected(window, keys=())
    keys = [f'00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000010{n}' for n in range(1, 9)]
    lecture = dict(zip(range(1, 9), keys))
    window.presentations = keys
    window._view_selection = SimpleNamespace()  # the count is shown once a selection has loaded
    page = window.publish_page
    page.publication_list.render_flat(keys, str, (), eligible=keys)
    window.deiconify()
    window.update()

    def click(key, state=0):
        x, y, _width, height = page.publication_list.bbox(key)
        page.publication_list.event_generate('<Button-1>', x=x + 5, y=y + height // 2, state=state)
        window.update()

    click(lecture[2])
    click(lecture[5], state=0x1)
    assert page.publication_list.checked() == (lecture[2], lecture[3], lecture[4], lecture[5])
    assert page.count_label.cget('text') == '4 of 8 selected'
    # From an unchecked anchor, Shift-click unchecks the range.
    click(lecture[3])
    click(lecture[4], state=0x1)
    assert page.publication_list.checked() == (lecture[2], lecture[5])


def test_select_none_clears_only_the_visible_rows(app):
    window, _ui = app
    errors = []
    window.report_callback_exception = lambda *exc: errors.append(exc[1])
    a, b, c = (f'00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000020{n}' for n in range(3))
    window.presentations = [a, b, c]
    page = window.publish_page
    page.publication_list.render_flat([a], str, [a, b], eligible=[a, b, c])  # a search shows only a
    page.select_none_button.invoke()
    assert page.publication_list.checked() == (b,)
    page.select_all_button.invoke()
    assert page.publication_list.checked() == (b, a)
    assert errors == []


def test_ctrl_p_with_caps_lock_previews_and_does_not_present(app):
    """Scenario "Present with Caps Lock on"."""
    window, _ui = app
    _connected(window)
    caps_lock, shift, control = 0x2, 0x1, 0x4
    with patch.object(window, '_slides_action', return_value=object()):
        window.update_readiness()
        with patch.object(window, 'start_preview_selected_presentation') as preview, \
                patch.object(window, 'start_generate_and_present') as present:
            assert window.present_shortcut(SimpleNamespace(state=caps_lock | control)) == 'break'
            preview.assert_called_once()
            present.assert_not_called()
            window.present_shortcut(SimpleNamespace(state=caps_lock | shift | control))
            present.assert_called_once()


def test_ctrl_o_and_ctrl_shift_enter_run_their_actions(app):
    window, _ui = app
    _connected(window)
    with patch.object(window, 'open_selected_pdf') as opened, \
            patch.object(window, '_pdf_action', return_value=SimpleNamespace(path='/tmp/x.pdf')):
        window.update_readiness()
        assert window.open_pdf_shortcut() == 'break'
    opened.assert_called_once()
    with patch.object(window, 'start_generate_and_present') as started:
        assert window.generate_and_present_shortcut() == 'break'
    started.assert_called_once()
    assert 'open_pdf_shortcut' in window.bind('<Control-o>')
    assert 'generate_and_present_shortcut' in window.bind('<Control-Shift-Return>')


# --------------------------------------------------------------- resolve-main-window-critique, task 6.1

def test_presenting_names_the_presented_publication(app):
    window, _ui = app
    _connected(window)
    window._view_selection = SimpleNamespace(option=lambda key: SimpleNamespace(label='Lecture 3'))
    window.export_dir.set('/tmp/lecturer-output')
    with patch('app.gui.threading.Thread', SyncThread), patch('app.gui.committed_generation', return_value=None), \
            patch('app.presentation.opening.open_detached_presentation'), \
            patch('app.gui.get_registered_server', return_value={'url': 'http://127.0.0.1:9000/'}):
        window.start_open_selected_presentation()
        window.update()
        window.update_presentation_server_status()
    assert _text(window.presentation_status) == 'Presenting: Lecture 3'


def test_preview_and_present_tooltips_say_how_they_differ(app):
    window, _ui = app
    _connected(window)
    with patch.object(window, '_slides_action', return_value=object()):
        window.update_readiness()
        preview, present = window._action_tip('preview'), window._action_tip('present')
    assert 'Single Window' in preview and 'Ctrl+P' in preview
    assert 'Update slides if needed' in present and 'Ctrl+Shift+P' in present
    from app.ui.tooltip import tooltip_text
    assert 'apps, plugins and runtimes' in tooltip_text(window.publish_page.look_boxes['preset'])
    assert 'presentation services' in tooltip_text(window.artifacts_page.runtime_button)


def test_the_disconnected_list_explains_the_automatic_connection_and_offers_help(app):
    window, _ui = app
    window.yaml_config.config['logseq']['url'] = 'http://127.0.0.1:12315'
    window.on_connection_status_changed(False)
    window.update()
    page = window.publish_page
    text = page.empty_label.cget('text')
    assert 'connects automatically' in text and 'http://127.0.0.1:12315' in text
    assert 'F5' not in text
    assert [button.cget('text') for button in page.empty_actions] == ['How to connect…', 'Settings › Connection']
    with patch.object(window, 'show_logseq_setup') as setup:
        page.empty_actions[0].invoke()
    setup.assert_called_once()
    with patch.object(window, 'edit_config') as settings:
        page.empty_actions[1].invoke()
    settings.assert_called_once_with('connection')
    with patch.object(window, '_load_selection'):
        window.on_connection_status_changed(True)
    assert all(not button.winfo_ismapped() for button in page.empty_actions)


def test_f5_while_disconnected_checks_the_connection_at_once(app):
    window, ui = app
    window.connection_status = False
    with patch('app.gui.threading.Thread', SyncThread), patch.object(ui, 'is_connected', return_value=False):
        window.refresh_from_logseq()
        window.update()
    assert window.publish_page.status_text.get().startswith('Logseq is not reachable at ')
    with patch('app.gui.threading.Thread', SyncThread), patch.object(ui, 'is_connected', return_value=True), \
            patch.object(window, 'on_connection_status_changed') as changed:
        window.refresh_from_logseq()
        window.update()
    changed.assert_called_once_with(True)


def test_help_step_three_without_an_address_reads_well(app):
    window, _ui = app
    window.yaml_config.config['logseq']['url'] = ''
    window.show_logseq_setup()
    window.update()

    def texts(widget):
        for child in widget.winfo_children():
            if child.winfo_class() == 'TLabel':
                yield str(child.cget('text'))
            yield from texts(child)
    step = next(text for text in texts(window.help_dialog) if text.startswith('3.'))
    assert 'uses .' not in step and 'now uses' not in step
    window.help_dialog.destroy()


# --------------------------------------------------------------- resolve-main-window-critique, task 6.2

def test_outputs_sit_with_the_configuration_and_the_footer_holds_the_actions(app):
    window, _ui = app
    _connected(window)
    _resize(window, 800, max(760, window.minsize()[1]))
    page = window.publish_page
    y = lambda widget: widget.winfo_rooty()  # noqa: E731
    assert page.outputs_heading.cget('text') == 'Outputs'
    assert y(page.look_boxes['presentation']) < y(page.outputs_heading) < y(page.output_heading)
    assert y(page.output_choice_buttons[0]) == y(page.auto_generate_switch) or \
        abs(y(page.output_choice_buttons[0]) - y(page.auto_generate_switch)) < 12
    assert y(page.output_entry) < y(page.status_label)
    footer_buttons = page.preview_button.master.pack_slaves()
    assert [b.cget('text') for b in footer_buttons] == ['Preview', '', 'Present', '', 'Generate']
    assert page.auto_generate_switch.winfo_toplevel() == window
    assert page.auto_generate_switch.master.master is not page.status_label.master.master


def test_sections_share_one_left_edge(app):
    """Critique 2, N29: section headings and their controls start at the same x."""
    window, _ui = app
    _connected(window)
    page = window.publish_page
    page.toggle_advanced()
    _resize(window, 800, max(760, window.minsize()[1]))
    edge = page.list_heading.winfo_rootx()
    starts = {
        'Lecture type': page.type_heading, 'Search': page.search_label, 'Look': page.look_heading,
        'Slides theme box': page.look_boxes['presentation'], 'Advanced': page.advanced_toggle,
        'Outputs': page.outputs_heading, 'first Outputs segment': page.output_choice_buttons[0],
        'Output folder': page.output_heading, 'Output folder entry': page.output_entry,
        'status line': page.status_label,
    }
    assert {name: widget.winfo_rootx() - edge for name, widget in starts.items()} == dict.fromkeys(starts, 0)
    page.toggle_advanced()


def test_the_publication_list_shows_whole_rows(app):
    """Critique 2, N30: the last visible row is not cut in half."""
    window, _ui = app
    _connected(window)
    tree = window.publish_page.publication_list
    for height in (760, 803, 851):
        _resize(window, 800, max(height, window.minsize()[1]))
        window.update()
        assert tree.winfo_height() == tree.winfo_reqheight(), height
        rows = int(str(tree.cget('height')))
        assert rows >= 3
        # The space below the list is less than one row: no row more would fit.
        rowheight = int(str(ttk.Style(window).lookup('Treeview', 'rowheight')))
        assert tree.master.master.winfo_height() - tree.winfo_height() < rowheight


# --------------------------------------------------------------- resolve-main-window-critique, task 7.1

def test_rows_show_the_state_of_each_publication_after_a_run(app, tmp_path):
    """Scenario "Rows after a run"."""
    from uuid import uuid4
    from app.artifacts.models import ArtifactStore
    from app.artifacts.publisher import GenerationPublisher
    from app.authoring.diagnostics import Diagnostic
    from app.logseq.native import PublicationIdentity
    from test_artifact_store import publish
    window, ui = app
    graph = str(uuid4())
    lecture_2, lecture_3 = PublicationIdentity(graph, str(uuid4())), PublicationIdentity(graph, str(uuid4()))
    publisher = GenerationPublisher(tmp_path / 'rows', session_validator=lambda *args: True)
    publish(publisher, lecture_2, title='Lecture 2')
    ui.artifact_store = ArtifactStore(publisher=publisher)
    keys = [lecture_2.key, lecture_3.key]
    labels = {lecture_2.key: 'Lecture 2', lecture_3.key: 'Lecture 3'}
    window._view_selection = SimpleNamespace(option=lambda key: SimpleNamespace(label=labels[key]))
    window.presentations = keys
    _connected(window, keys=(lecture_2.key,))
    tree = window.publish_page.publication_list
    tree.render_flat(keys, labels.get, [lecture_2.key], eligible=keys)
    with patch('app.gui.threading.Thread', SyncThread):
        window._refresh_row_states()
        window.update()
    assert tree.set(lecture_2.key, 'state') == 'up to date'
    assert tree.set(lecture_3.key, 'state') == 'not generated'
    warning = Diagnostic('PRESENTATION_SLIDE_REQUIRED', graph, lecture_2.publication_uuid,
                         '00000000-0000-0000-0000-000000000042', None, 'presentation', 'warning')
    ui.generate = lambda progress_callback, *args, **kwargs: [SimpleNamespace(report=DiagnosticReport((warning,)))]
    with patch('app.gui.threading.Thread', SyncThread), patch.object(ui.artifact_store, 'load'):
        window.start_generation()
        window.update()
    assert tree.set(lecture_2.key, 'state') == 'up to date · 1 problem'
    assert tree.set(lecture_3.key, 'state') == 'not generated'
    # The state is text in its own column, not colour alone.
    assert 'state' in tree.cget('columns')


def test_row_states_finished_after_the_main_loop_ended_are_dropped_quietly(app):
    """A row-state worker that ends when no main loop runs (window closing, tests) shows nothing and raises nothing."""
    window, ui = app
    window.presentations = [KEY]
    ui.artifact_store = SimpleNamespace(get=lambda identity: None)
    HeldThread.held.clear()
    with patch('app.gui.threading.Thread', HeldThread):
        window._refresh_row_states()
    errors = []
    worker = threading.Thread(target=HeldThread.release)
    with patch.object(threading, 'excepthook', lambda hook_args: errors.append(hook_args.exc_value)):
        worker.start()
        worker.join(5)
    assert errors == []


# --------------------------------------------------------------- add-dark-colour-scheme, task 2.2

def test_the_whole_main_window_turns_dark_and_back_without_losing_its_state(app):
    from app.ui import theme
    from test_desktop_theme import light_leftovers
    window, _ui = app
    _connected(window)
    window.publish_page.search_var.set('Lecture')
    window.log_text.heading('Generate')
    window.log_text.details('Typst could not compile the PDF.', 'Traceback …')
    window.on_connection_status_changed(False)  # the empty state with its own frame
    window.update()
    selected = list(window.app_state.selected_presentations)
    assert theme.use_scheme(window, 'dark')
    window.update()
    assert light_leftovers(window) == []
    assert window.publish_page.search_var.get() == 'Lecture'
    assert window.app_state.selected_presentations == selected
    assert 'Typst could not compile the PDF.' in window.log_text.get('1.0', 'end')
    assert str(window.publish_page.empty_frame.cget('background')) == theme.PALETTES['dark']['field']
    assert theme.use_scheme(window, 'light')
    assert str(window.publish_page.empty_frame.cget('background')) == theme.PALETTES['light']['field']


# --------------------------------------------------------------- add-dark-colour-scheme, task 4.2

class FakeWatch:
    """Stands in for ``system_appearance.watch``: keeps the callback and counts stops."""
    def __init__(self):
        self.callbacks, self.stops = [], 0

    def __call__(self, callback):
        self.callbacks.append(callback)
        return self.stop

    def stop(self):
        self.stops += 1


@contextlib.contextmanager
def _window_with(tmp_path, preference, config_text=None):
    from app.ui import theme
    watch = FakeWatch()
    with patch('app.ui.system_appearance.read_preference', return_value=preference), \
            patch('app.ui.system_appearance.watch', watch), \
            patch.object(theme, 'use_scheme', wraps=theme.use_scheme) as use_scheme:
        windows = _window(tmp_path, config_text=config_text)
        window, ui = next(windows)
        switched_during_start = use_scheme.call_count
        try:
            yield window, ui, watch, switched_during_start
        finally:
            windows.close()


def test_a_dark_desktop_opens_a_dark_window_without_a_light_first(tmp_path):
    """Scenario "Start with a dark system preference"."""
    from app.ui import theme
    with _window_with(tmp_path, 'dark') as (window, _ui, watch, switched):
        assert str(window.cget('background')) == theme.PALETTES['dark']['surface']
        assert theme.current_scheme() == 'dark'
        # The theme was built dark; nothing had to be recoloured from light.
        assert switched == 0
        assert len(watch.callbacks) == 1


def test_without_a_readable_preference_the_window_is_light(tmp_path):
    """Scenario "No readable system preference"."""
    from app.ui import theme
    with _window_with(tmp_path, None) as (window, _ui, _watch, _switched):
        assert str(window.cget('background')) == theme.PALETTES['light']['surface']


def test_a_fixed_light_scheme_ignores_the_desktop(tmp_path):
    from app.ui import theme
    with _window_with(tmp_path, 'dark', 'appearance: {colour-scheme: light}\n') as (window, _ui, watch, _switched):
        assert theme.current_scheme() == 'light'
        assert watch.callbacks == []


def test_saving_dark_in_settings_recolours_the_open_window(tmp_path):
    """Scenario "Choose Dark in Settings"."""
    from app.ui import theme
    from test_desktop_theme import light_leftovers
    with _window_with(tmp_path, None, 'appearance: {colour-scheme: light}\n') as (window, _ui, watch, _switched):
        window.publish_page.search_var.set('Lecture')
        editor = window.edit_config('appearance')
        editor.colour_scheme_buttons['dark'].invoke()
        editor.save_and_close()
        window.update()
        assert theme.current_scheme() == 'dark'
        assert light_leftovers(window) == []
        assert window.publish_page.search_var.get() == 'Lecture'
        assert watch.callbacks == []  # a fixed scheme needs no watch


def test_a_desktop_switch_recolours_while_match_system_is_set(tmp_path):
    """Scenarios "The system switches while the app runs" and "Light overrides a dark system"."""
    from app.ui import theme
    with _window_with(tmp_path, 'light') as (window, _ui, watch, _switched):
        recorder = ThreadRecordingTk(window.tk)
        _install(window, recorder)
        report = watch.callbacks[0]
        worker = threading.Thread(target=report, args=('dark',))
        window.after(10, worker.start)
        deadline = time.monotonic() + 5

        def quit_when_dark():
            if theme.current_scheme() == 'dark' or time.monotonic() > deadline:
                window.quit()
            else:
                window.after(20, quit_when_dark)
        window.after(30, quit_when_dark)
        window.mainloop()
        worker.join(2)
        assert recorder.foreign_calls == []
        assert theme.current_scheme() == 'dark'
        # Light fixed in Settings: the watch stops and later desktop changes do nothing.
        editor = window.edit_config('appearance')
        editor.colour_scheme_buttons['light'].invoke()
        editor.save_and_close()
        assert theme.current_scheme() == 'light' and watch.stops == 1
        window._on_system_preference('dark')
        window.update()
        assert theme.current_scheme() == 'light'
        # Back to Match system: the desktop is read again and watched again.
        with patch('app.ui.system_appearance.read_preference', return_value='dark'):
            editor = window.edit_config('appearance')
            editor.colour_scheme_buttons['system'].invoke()
            editor.save_and_close()
        assert theme.current_scheme() == 'dark' and len(watch.callbacks) == 2


def test_settings_name_the_desktop_scheme_even_while_a_fixed_scheme_is_set(tmp_path):
    """With Light or Dark fixed the desktop is not watched, so Settings reads it when it opens."""
    with _window_with(tmp_path, None, 'appearance: {colour-scheme: dark}\n') as (window, _ui, _watch, _switched):
        with patch('app.ui.system_appearance.read_preference', return_value='dark'):
            editor = window.edit_config('appearance')
        assert editor.colour_scheme_buttons['system'].cget('text') == 'Match system (currently Dark)'
        editor.cancel_and_close()


def test_closing_the_window_stops_the_watch(tmp_path):
    with _window_with(tmp_path, 'light') as (window, _ui, watch, _switched):
        window._stop_colour_scheme_watch()
        assert watch.stops == 1


def test_the_auto_generate_switch_is_remembered_by_the_users_toggle(app):
    window, _ui = app
    _connected(window)
    assert window.app_state.auto_generate is False
    with _fake_watcher(window), patch('app.ui.auto_generate_ui.Thread', SyncThread):
        window.toggle_auto_generate()
        window.update()
        assert window.app_state.auto_generate is True
        assert window.publish_page.auto_generate_status.cget('text') == 'Watching for changes'
        window.toggle_auto_generate()
        window.update()
        assert window.app_state.auto_generate is False
        window.toggle_auto_generate()
        window.update()
        with patch.object(window, 'destroy'), patch.object(window.uiCalls, 'save_state') as save:
            window.on_closing()
        save.assert_called_once()
    assert not window.auto_generator.is_enabled
    assert window.app_state.auto_generate is True  # closing turns the generator off, not the choice


def test_restart_with_auto_generate_on(app_remembering_auto_generate):
    """suite-distribution, scenario "Restart with Auto-generate on"."""
    window, _ui = app_remembering_auto_generate
    with _fake_watcher(window) as fakes, patch('app.ui.auto_generate_ui.Thread', SyncThread):
        window.update_readiness()
        window.update()
        assert not window.auto_generator.is_enabled  # not before Generate is ready
        _connected(window)
        window.update()
        _connected(window)
        window.update()
    assert window.auto_generator.is_enabled and fakes['enable'].call_count == 1
    assert window.publish_page.auto_generate_var.get() is True
    assert window.publish_page.auto_generate_status.cget('text') == 'Watching for changes'


def test_restart_with_auto_generate_off(app):
    """suite-distribution, scenario "Restart with Auto-generate off"."""
    window, _ui = app
    with _fake_watcher(window) as fakes, patch('app.ui.auto_generate_ui.Thread', SyncThread):
        _connected(window)
        window.update()
    fakes['enable'].assert_not_called()
    assert window.publish_page.auto_generate_status.cget('text') == 'Off'


def _tooltip_controls(window):
    page = window.publish_page
    controls = [window.logseq_status, window.preview_status, window.presentation_status,
                *page.type_buttons, page.search_entry, page.select_all_button, page.select_none_button,
                page.refresh_button, page.group_by_parent_page_toggle, *page.look_boxes.values(),
                page.same_theme_toggle, page.reset_look_button, page.advanced_toggle, *page.output_buttons,
                *page.output_choice_buttons, page.auto_generate_switch, page.preview_button,
                page.preview_arrow, page.present_button, page.present_arrow, page.generate_button,
                *window.artifacts_page.action_buttons, window.artifacts_page.runtime_button,
                *window.log_view.buttons, window.problem_list.open_button, window.problem_list.copy_button,
                window.problem_list.support_button, window.problem_list.details_toggle]
    return controls


def test_controls_explain_themselves_in_short_tooltips(app):
    from app.ui.tooltip import tooltip_text
    window, _ui = app
    _connected(window)
    for control in _tooltip_controls(window):
        name = control.cget('text') if 'text' in control.keys() else str(control)
        text = tooltip_text(control)
        assert text, name
        assert len(text) <= 160 and text.endswith('.'), (name, text)
    assert 'Ctrl+Enter' in tooltip_text(window.publish_page.generate_button)
    assert 'Ctrl+F' in tooltip_text(window.publish_page.search_entry)


def test_a_disabled_action_tooltip_gives_the_reason(app):
    """suite-distribution, scenario "Rest on a disabled Preview"."""
    from app.ui import tooltip as tooltips
    window, _ui = app
    page = window.publish_page
    assert tooltips.tooltip_text(page.generate_button) == 'Logseq is not connected.'
    _connected(window, (KEY, KEY[:-1] + '3'))
    assert page.preview_button.instate(['disabled'])
    assert tooltips.tooltip_text(page.preview_button) == 'Preview and Present need exactly one Presentation.'
    _connected(window)
    assert 'first Preview in a session generates' in tooltips.tooltip_text(page.preview_button)
    window.deiconify()
    window.update()
    with patch.object(tooltips, 'DELAY_MS', 1):
        _connected(window, (KEY, KEY[:-1] + '3'))
        page.preview_button.event_generate('<Enter>')
        window.after(30)
        window.update()
        tip = page.preview_button._lecturer_tooltip
        assert tip.window is not None
        assert [str(w.cget('text')) for w in tip.window.winfo_children()] == ['Preview and Present need exactly one Presentation.']
        page.preview_button.event_generate('<Leave>')
        assert tip.window is None


def test_the_auto_generate_tooltip_says_it_is_remembered(app):
    """suite-distribution, scenario "Rest on the Auto-generate switch"."""
    from app.ui.tooltip import tooltip_text
    window, _ui = app
    text = tooltip_text(window.publish_page.auto_generate_switch)
    assert 'when they change in Logseq' in text and 'next start' in text


# suite-distribution, "Show the progress of a desktop generation".

class _Clock:
    """``time.monotonic`` for the window, moved by the test."""

    def __init__(self, now=1000.0):
        self.now = now

    def __call__(self):
        return self.now


def _step_run(window, ui, clock, script, targets=('presentation', 'document'), publications=1):
    """Run Generate with a fake export that reports ``script``: labels that start steps, or numbers
    of seconds to wait, during which the window's timer ticks four times a second."""
    from app.ui.run_progress import RunProgress
    seen = {'values': [], 'lines': []}

    def look():
        window.update()
        seen['values'].append(float(window.progress['value']))
        seen['lines'].append(window.publish_page.step_text.get())

    def generate(progress_callback, *args, cancel=None, steps=None, **kwargs):
        run = RunProgress(publications, targets)
        for index in range(publications):
            run.begin(index)
            progress_callback(run.percent, 'Exporting Lecture')
            for item in script:
                if isinstance(item, (int, float)):
                    for _ in range(int(item * 4)):
                        clock.now += 0.25
                        window._tick_progress()
                        look()
                    continue
                message = f'{item} — started'
                step = run.report(message)
                progress_callback(run.percent, message)
                if step is not None:
                    steps(step)
                look()
            progress_callback(run.finish(index), 'Lecture committed')
            look()
        return [SimpleNamespace(report=DiagnosticReport(()))]

    ui.generate = generate
    with patch('app.gui.time.monotonic', clock), patch.object(window, '_start_export_worker', _inline_export):
        window.start_generation()
        window.update()
    return seen


FIRST_STEPS = ['Read publication settings', 1, 'Load exporter information and compiler', 2.75]


def test_a_step_shows_its_words_its_number_and_the_time(app):
    """Scenario "One Presentation with slides and PDF"."""
    window, ui = app
    _connected(window)
    seen = _step_run(window, ui, _Clock(), FIRST_STEPS + ['Prepare presentation'])
    at_prepare = seen['lines'].index('Preparing the slides… · step 3 of 8 · 3 s')
    assert 20 < seen['values'][at_prepare] < 50
    assert 'Exporting Lecture' not in seen['lines'] and not any('— started' in line for line in seen['lines'])
    log = window.log_text.get('1.0', 'end')
    assert 'Prepare presentation — started' in log and 'Exporting Lecture' in log


def test_a_long_step_keeps_moving_below_its_end(app):
    """Scenario "A long step keeps moving"."""
    from app.ui.run_progress import RunProgress
    window, ui = app
    _connected(window)
    run = RunProgress(1, ('presentation', 'document'))
    run.begin(0)
    compile_step = [run.report(f'{label} — started') for label in
                    ['Read publication settings', 'Compile PDF']][-1]
    seen = _step_run(window, ui, _Clock(), ['Read publication settings', 'Compile PDF', 10])
    during = seen['values'][2:-1]
    assert len(during) == 40
    assert all(b > a for a, b in zip(during, during[1:]))
    assert compile_step.start < during[0] and during[-1] < compile_step.end
    assert seen['lines'][-2] == 'Compiling the PDF… · step 8 of 8 · 10 s'


def test_slides_only_counts_five_steps(app):
    """Scenario "Slides only"."""
    window, ui = app
    _connected(window)
    seen = _step_run(window, ui, _Clock(), ['Read publication settings', 'Prepare presentation'],
                     targets=('presentation',))
    assert seen['lines'][-2] == 'Preparing the slides… · step 3 of 5 · 0 s'


def test_several_publications_name_the_publication(app):
    """Scenario "Several Lectures"."""
    window, ui = app
    _connected(window)
    seen = _step_run(window, ui, _Clock(), ['Prepare presentation', 0.5], targets=('presentation',), publications=3)
    second = [i for i, line in enumerate(seen['lines']) if line.startswith('Lecture 2 of 3 · Preparing the slides…')]
    # The last such line is seen after the Lecture completed, at the boundary of its part.
    assert len(second) == 4 and all(100 / 3 < seen['values'][i] < 200 / 3 for i in second[:-1])
    assert seen['values'][second[-1]] == pytest.approx(200 / 3)


def test_the_bar_never_falls_and_is_full_only_at_the_end(app):
    """Scenario "A run ends"."""
    window, ui = app
    _connected(window)
    seen = _step_run(window, ui, _Clock(), FIRST_STEPS + ['Prepare presentation', 3, 'Prepare document',
                                                         'Publish generation', 1, 'Compile PDF', 2])
    values = seen['values']
    assert values == sorted(values)
    assert max(values[:-1]) < 100 and values[-1] == 100
    assert window._progress_job is None
    assert not window.publish_page.progress_frame.winfo_manager()


def test_cancelling_keeps_its_text_while_the_bar_moves(app):
    window, ui = app
    _connected(window)
    seen = _step_run_with_cancel(window, ui, _Clock())
    assert set(seen['lines'][:-1]) == {'Cancelling after the current step…'}
    moving = seen['values'][:-1]
    assert all(b > a for a, b in zip(moving, moving[1:]))


def _step_run_with_cancel(window, ui, clock):
    from app.ui.run_progress import RunProgress
    seen = {'values': [], 'lines': []}

    def generate(progress_callback, *args, cancel=None, steps=None, **kwargs):
        run = RunProgress(1, ('presentation', 'document'))
        run.begin(0)
        for label in ['Read publication settings', 'Prepare presentation']:
            clock.now += 5
            message = f'{label} — started'
            step = run.report(message)
            progress_callback(run.percent, message)
            steps(step)
            window.update()
        window.on_generate_button()
        for _ in range(8):
            clock.now += 0.25
            window._tick_progress()
            window.update()
            seen['values'].append(float(window.progress['value']))
            seen['lines'].append(window.publish_page.step_text.get())
        assert cancel.is_set()
        seen['lines'].append('end')
        seen['values'].append(0)
        return [SimpleNamespace(report=DiagnosticReport(()))]

    ui.generate = generate
    with patch('app.gui.time.monotonic', clock), patch.object(window, '_start_export_worker', _inline_export):
        window.start_generation()
        window.update()
    return seen


def test_the_first_preview_shows_steps(app):
    from app.ui.run_progress import RunProgress
    window, ui = app
    _connected(window)
    page = window.publish_page
    seen = {}

    def generate_for_preview(_identity, progress_callback, _state, *, steps=None):
        run = RunProgress(1, ('presentation',))
        run.begin(0)
        window.update()
        seen['start'] = page.step_text.get()
        message = 'Prepare presentation — started'
        step = run.report(message)
        progress_callback(run.percent, message)
        steps(step)
        window.update()
        seen['step'] = page.step_text.get()
        return []

    ui.generate_for_preview = generate_for_preview
    with patch.object(window, '_start_export_worker', _inline_export), \
            patch('app.gui.committed_generation', return_value=object()), \
            patch.object(window.live_server_ui, 'preview_presentation', return_value='http://x'):
        window.start_preview_selected_presentation()
        window.update()
    assert seen['start'] == 'Starting…'
    assert seen['step'].startswith('Preparing the slides… · step 3 of 5 · ')
    assert window._progress_job is None


def test_a_long_step_line_wraps_instead_of_widening_the_window(app):
    window, _ui = app
    page = window.publish_page
    window.deiconify()
    window.geometry('781x700')
    window.update()
    _connected(window)
    window._begin_run()
    page.step_text.set('Lecture 12 of 30 · Preparing the document… · step 4 of 8 · 125 s' * 2)
    window.update()
    status = page.status_label.master
    assert 0 < int(page.step_label.cget('wraplength')) <= status.winfo_width()
    assert page.step_label.winfo_width() <= status.winfo_width()
    assert page.generate_button.winfo_rootx() + page.generate_button.winfo_width() <= window.winfo_rootx() + window.winfo_width()


def test_an_automatic_run_names_its_reason_in_the_log(app):
    """ignore-irrelevant-watch-changes, scenario "Edit one block"."""
    window, _ui = app
    _connected(window)
    _automatic_run(window, ('started', '1 block changed in “Intro”'), ('completed', []))
    log = window.log_text.get('1.0', 'end')
    heading = log.index('Auto-generate')
    assert log.index('1 block changed in “Intro”') > heading
