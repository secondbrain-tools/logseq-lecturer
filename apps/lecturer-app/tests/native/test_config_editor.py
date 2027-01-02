"""Desktop Settings dialog with real Tk widgets: navigation, fitting and unchanged persistence."""
import tkinter as tk
from tkinter import ttk

import pytest
import yaml

from app.config import YamlConfig
from app.ui import theme
from app.ui.config_ui import MIN_DIALOG_SIZE, SETTINGS_PAGES, ConfigEditor, dialog_size


def tk_root():
    try:
        root = tk.Tk()
        root.withdraw()
        return root
    except tk.TclError:
        pytest.skip('Tk display unavailable')


@pytest.fixture
def editor(tmp_path):
    settings = tmp_path / 'config.yaml'
    settings.write_text(yaml.safe_dump({
        'logseq': {'url': 'http://127.0.0.1:12315/api', 'token': 'secret'},
        'templates': {},
        'presentation-frontend': {'runtime': {'name': 'command', 'command': 'open-deck {url}', 'gui': 'qt'}},
    }))
    config = YamlConfig(settings)
    saved = []
    root = tk_root()
    try:
        ConfigEditor._last_page = 'connection'
        dialog = ConfigEditor(root, config, lambda: saved.append(True))
        dialog.edit_window.update_idletasks()
        yield dialog, config, saved, settings
    finally:
        root.destroy()


def test_dialog_size_never_exceeds_the_screen():
    assert dialog_size(900, 2000, 1920, 1080) == (900, int(1080 * 0.85))
    assert dialog_size(3000, 500, 1280, 800) == (int(1280 * 0.9), 500)
    assert dialog_size(100, 100, 1920, 1080) == MIN_DIALOG_SIZE


def test_settings_are_grouped_into_navigable_pages(editor):
    dialog, *_ = editor
    labels = [dialog.navigation.item(key, 'text') for key in dialog.navigation.get_children()]
    assert labels == [label for _, label, _ in SETTINGS_PAGES]
    assert dialog.navigation.selection() == ('connection',)
    dialog.navigation.selection_set('output')
    dialog.edit_window.update()
    assert dialog._current_page == 'output' and ConfigEditor._last_page == 'output'


def test_footer_buttons_stay_inside_the_fitted_window(editor):
    dialog, *_ = editor
    window = dialog.edit_window
    window.update()
    height = window.winfo_height()
    assert height <= max(int(window.winfo_screenheight() * 0.85), MIN_DIALOG_SIZE[1])
    for button in (dialog.save_button, dialog.cancel_button):
        top = button.winfo_rooty() - window.winfo_rooty()
        assert button.winfo_ismapped() and 0 <= top and top + button.winfo_height() <= height


def test_only_fields_of_the_selected_runtime_are_shown(editor):
    dialog, *_ = editor
    dialog.show_page('presentation')
    dialog.edit_window.update()
    assert dialog.presentation_runtime_command_entry.winfo_ismapped()
    assert not dialog.presentation_runtime_executable_entry.winfo_ismapped()
    assert not dialog.presentation_webview_gui_entry.winfo_ismapped()
    dialog.presentation_runtime_var.set('chromium')
    dialog._update_runtime_fields()
    dialog.edit_window.update()
    assert dialog.presentation_runtime_executable_entry.winfo_ismapped()
    assert dialog.presentation_runtime_args_entry.winfo_ismapped()
    assert not dialog.presentation_runtime_command_entry.winfo_ismapped()


def test_hidden_runtime_values_and_token_are_saved_unchanged(editor):
    dialog, config, saved, settings = editor
    assert str(dialog.token_entry.cget('show')) == '•'
    dialog.show_token_var.set(True)
    dialog.token_entry.configure(show='')
    dialog.save_and_close()
    assert saved == [True]
    runtime = config.config['presentation-frontend']['runtime']
    assert runtime['name'] == 'command' and runtime['command'] == 'open-deck {url}' and runtime['gui'] == 'qt'
    assert config.config['logseq']['token'] == 'secret'


def test_escape_cancels_without_saving(editor):
    dialog, config, saved, _ = editor
    dialog.url_entry.delete(0, tk.END)
    dialog.url_entry.insert(0, 'http://changed')
    dialog.cancel_and_close()
    assert saved == [] and config.config['logseq']['url'] == 'http://127.0.0.1:12315/api'
    assert not dialog.edit_window.winfo_exists()


def test_invalid_parent_folders_opens_the_output_page(editor, monkeypatch):
    dialog, _, saved, _ = editor
    errors = []
    monkeypatch.setattr('app.ui.config_ui.messagebox.showerror', lambda *a, **k: errors.append(a))
    dialog.hierarchy_depth_entry.set('many')
    dialog.save_and_close()
    assert saved == [] and errors and dialog._current_page == 'output'


def _widgets(widget):
    yield widget
    for child in widget.winfo_children():
        yield from _widgets(child)


def test_settings_use_the_shared_theme(editor):
    dialog, *_ = editor
    style = ttk.Style(dialog.edit_window)
    assert style.theme_use() == 'lecturer'
    assert str(dialog.save_button.cget('style')) == 'Accent.TButton'
    assert str(dialog.navigation.cget('style')) == 'Navigation.Treeview'
    styles = {str(w.cget('style')) for w in _widgets(dialog.edit_window) if isinstance(w, ttk.Label)}
    assert {'Title.TLabel', 'Hint.TLabel'} <= styles
    assert not any(name.startswith('Settings') for name in styles)
    assert dialog.root_dirs_listbox.cget('background') == theme.TOKENS['field']
    assert dialog.pages['connection'].canvas.cget('background') == theme.TOKENS['surface']


# --------------------------------------------------------------- add-dark-colour-scheme, task 4.1

@pytest.mark.parametrize(('preference', 'label'), [('dark', 'Match system (currently Dark)'),
                                                   ('light', 'Match system (currently Light)'),
                                                   (None, 'Match system (currently Light)')])
def test_the_appearance_page_offers_the_colour_schemes(tmp_path, preference, label):
    config = YamlConfig(tmp_path / 'config.yaml')
    root = tk_root()
    try:
        dialog = ConfigEditor(root, config, lambda: None, system_preference=preference)
        assert 'appearance' in dialog.pages
        assert [dialog.colour_scheme_buttons[value].cget('text') for value in ('system', 'light', 'dark')] == \
            [label, 'Light', 'Dark']
        assert dialog.colour_scheme_var.get() == 'system'
    finally:
        root.destroy()


def test_saving_dark_stores_the_colour_scheme(editor):
    dialog, config, saved, settings = editor
    dialog.show_page('appearance')
    dialog.colour_scheme_buttons['dark'].invoke()
    dialog.save_and_close()
    assert saved == [True]
    assert config.colour_scheme() == 'dark'
    # The window's save callback writes the file (``YamlConfig.save_config``).
    config.save_config()
    # Save also stores the tray settings of the same page (add-tray-icon).
    assert yaml.safe_load(settings.read_text())['appearance'] == {'colour-scheme': 'dark', 'tray-icon': True,
                                                                  'minimize-to-tray': False}



# --------------------------------------------------------------- add-tray-icon, task 3.1

def _editor(tmp_path, text='', **options):
    path = tmp_path / 'config.yaml'
    path.write_text(text)
    root = tk_root()
    return root, ConfigEditor(root, YamlConfig(path), lambda: None, **options)


def test_the_appearance_page_offers_the_tray_settings(tmp_path):
    root, dialog = _editor(tmp_path, tray_found=True)
    try:
        assert dialog.tray_icon_check.cget('text') == 'Show an icon in the system tray'
        assert dialog.minimize_to_tray_check.cget('text') == 'Minimize to the tray'
        assert (dialog.tray_icon_var.get(), dialog.minimize_to_tray_var.get()) == (True, False)
        assert dialog.no_tray_hint is None
    finally:
        root.destroy()


def test_settings_say_when_no_system_tray_was_found(tmp_path):
    """Scenario "No system tray"."""
    root, dialog = _editor(tmp_path, tray_found=False)
    try:
        assert dialog.no_tray_hint.cget('text') == 'No system tray was found on this desktop.'
    finally:
        root.destroy()


def test_the_auto_generate_page_offers_the_problem_option(tmp_path):
    root, dialog = _editor(tmp_path)
    try:
        assert dialog.show_window_on_problems_check.cget('text') == 'Show the window when an automatic update has problems'
        assert dialog.show_window_on_problems_var.get() is True
    finally:
        root.destroy()


def test_saving_stores_the_tray_settings(editor):
    dialog, config, saved, _settings = editor
    dialog.tray_icon_check.invoke()
    dialog.minimize_to_tray_check.invoke()
    dialog.show_window_on_problems_check.invoke()
    dialog.save_and_close()
    assert saved == [True]
    assert (config.flag('tray-icon'), config.flag('minimize-to-tray'), config.flag('show-window-on-problems')) == \
        (False, True, False)


def _catalog(folder, *kinds):
    for kind in kinds:
        item = folder / f'{kind}s' / f'campus-{kind}'
        item.mkdir(parents=True)
        (item / 'manifest.yaml').write_text(f'id: campus-{kind}\ntype: {kind}\nname: Campus\n')
    return str(folder)


def test_only_custom_directories_needs_a_template_and_a_theme(editor, tmp_path, monkeypatch):
    dialog, config, _saved, settings = editor
    folders = iter([_catalog(tmp_path / 'themes-only', 'theme'), _catalog(tmp_path / 'templates-only', 'template')])
    monkeypatch.setattr('app.ui.config_ui.filedialog.askdirectory', lambda **_: next(folders))

    def state():
        return str(dialog.only_custom_check.cget('state')), dialog.only_custom_hint.cget('text')

    def offered():
        return {path.name for path in dialog._effective_template_roots()}

    assert state() == ('disabled', 'Available when a custom directory is listed.')
    dialog.add_root_directory()
    assert state()[0] == 'disabled' and 'no usable template.' in state()[1]
    assert 'builtin_artifacts' in offered()
    dialog.add_root_directory()
    assert state()[0] == 'normal'
    dialog.only_custom_check.invoke()
    assert offered() == {'themes-only', 'templates-only'}
    dialog.save_and_close()
    config.save_config()
    assert yaml.safe_load(settings.read_text())['templates']['only-custom-directories'] is True


def test_only_custom_directories_follows_the_list(editor, tmp_path):
    dialog, *_ = editor
    folder = tmp_path / 'campus'
    dialog._refresh_root_dirs_listbox([_catalog(folder, 'theme', 'template')])
    dialog.update_default_dir_menu()
    dialog.only_custom_check.invoke()
    assert dialog.only_custom_var.get()
    # A folder that cannot be read for a while does not change the choice, and the box can be turned off.
    folder.rename(tmp_path / 'away')
    dialog.update_default_dir_menu()
    assert dialog.only_custom_var.get() and str(dialog.only_custom_check.cget('state')) == 'normal'
    assert 'no usable template and no usable theme' in dialog.only_custom_hint.cget('text')
    dialog.root_dirs_listbox.selection_set(0)
    dialog.remove_selected_root_directory()
    assert not dialog.only_custom_var.get() and str(dialog.only_custom_check.cget('state')) == 'disabled'


@pytest.fixture
def service_dialog(editor):
    from app.ui.presentation_services import ServiceWindow
    import gc
    # Finalize any Tk images from earlier tests on the Tk thread.
    gc.collect()
    dialog,config,*_=editor
    config.set_artifact_enabled_runtimes(['code-server'])
    window=ServiceWindow(dialog.edit_window,config,save=lambda value:setattr(dialog,'service_settings',value))
    wait_for_service(window)
    yield window
    if window.winfo_exists():
        window.destroy()
    gc.collect()


def wait_for_service(window):
    import time
    deadline=time.monotonic()+10
    def poll():
        if window.busy and time.monotonic()<deadline:
            window.after(20,poll)
        else:
            window.quit()
    window.after(20,poll)
    window.mainloop()
    window.update()
    assert not window.busy


def descendants(parent):
    for child in parent.winfo_children():
        yield child
        yield from descendants(child)


def test_service_settings_keep_reviewed_profiles(editor,service_dialog,monkeypatch):
    dialog,config,*_=editor
    window=service_dialog
    assert window.table.get_children()==('code-server','vite')
    monkeypatch.setattr('tkinter.messagebox.askokcancel',lambda *args,**kwargs:True)
    def click(text):
        next(w for w in descendants(window) if isinstance(w,ttk.Button) and w.cget('text')==text).invoke()
        wait_for_service(window)
    click('Review and save')
    assert window.profiles['code-server']['approval']
    click('Check all')
    assert 'Not checked' not in window.table.set('vite','result')
    window.destroy()
    dialog.save_and_close()
    assert config.config['presentation-frontend']['service-profiles']['code-server']['provider']=='local'


def test_service_trial_explains_blockers_and_reports_results_on_the_requested_row(service_dialog,monkeypatch):
    from app.presentation import service_catalog
    window=service_dialog
    prompts=[]
    monkeypatch.setattr('tkinter.messagebox.askokcancel',lambda title,*a,**kw:prompts.append(title) or True)
    def button(text):
        return next(w for w in descendants(window.details) if isinstance(w,ttk.Button) and w.cget('text')==text)
    def start():
        return button('Test start…')
    assert start().instate(['disabled'])
    assert any('Review and save for code-server' in w.cget('text') for w in descendants(window.details)
               if isinstance(w,ttk.Label))
    start().invoke()
    assert not prompts
    button('Review and save').invoke()
    wait_for_service(window)
    assert start().instate(['!disabled'])
    entries=[w for w in descendants(window.details) if isinstance(w,ttk.Entry) and not isinstance(w,ttk.Combobox)]
    entries[-1].insert('end','0')
    assert start().instate(['disabled'])
    entries[-1].delete(2,'end')
    assert start().instate(['!disabled'])
    result='Ready · test finished and stopped'
    with monkeypatch.context() as simulated:
        simulated.setattr(service_catalog,'trial',lambda *a,**kw:result)
        start().invoke()
        assert start().instate(['disabled'])
        wait_for_service(window)
    assert window.table.set('code-server','result')==result
    assert prompts==['Review service','Test saved service']
    program=entries[0]
    program.delete(0,'end')
    program.insert(0,'lecturer-test-no-such-program')
    button('Review and save').invoke()
    wait_for_service(window)
    start().invoke()
    wait_for_service(window)
    assert 'Executable missing' in window.table.set('code-server','result')
    assert start().instate(['!disabled'])
    window.destroy()


def test_workspace_trial_and_step_status_in_service_window(service_dialog, monkeypatch):
    from app.presentation import service_catalog
    from test_generation_publisher import IDENTITY

    window = service_dialog
    window.identity = IDENTITY
    window.profiles['code-server'] = {'approval': 'reviewed'}
    captured = [{'id': 'code-server', 'browsers': [{'projectKey': 'demo'}]}]
    monkeypatch.setattr(service_catalog, 'captured_services', lambda *_: captured)
    monkeypatch.setattr('tkinter.messagebox.askokcancel', lambda *args, **kwargs: True)
    state = dict(provider='local', state='Stopped', url=None, log='')
    status = dict(delivery='version', services={'code-server': state},
                  steps=[dict(label='Starter', occurrence='slide')])

    def request(body):
        if not body:
            return dict(sessions={'abc': status})
        if body['action'] == 'review-step':
            return dict(action='replace', count=1, total=0, review='ticket')
        assert body['action'] == 'apply-step' and body['confirmed']
        state.update(state='Running', url='http://127.0.0.1:1234/')
        return dict(done=True, message='Starter ready')

    monkeypatch.setattr(service_catalog, 'controllers', lambda *_: [('Preview', request)])
    window.reload()
    wait_for_service(window)

    def buttons():
        return {b.cget('text'): b for b in descendants(window.details) if isinstance(b, ttk.Button)}

    assert buttons()['Test start…'].instate(['disabled'])
    assert any('Test project' in w.cget('text') for w in descendants(window.details) if isinstance(w, ttk.Label))
    assert 'Start' in buttons()
    buttons()['Apply project step…'].invoke()
    wait_for_service(window)
    assert 'Starter ready' in window.note.get()
    assert 'Stop' in buttons() and 'Open' in buttons() and 'Start' not in buttons()
