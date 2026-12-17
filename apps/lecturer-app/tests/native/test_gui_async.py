"""Actual Tk event loop stays live while a list request is blocked."""
from threading import Event
from time import monotonic, sleep
from unittest.mock import patch
import tkinter as tk
import pytest
from app.config import YamlConfig
from app.state import AppState
from app.ui.ui_calls import UiCalls
from app.gui import PresentationApp
import test_selection as selection_fixture


def test_gui_list_load_does_not_block_tk_events(tmp_path):
    try:
        probe=tk.Tk();probe.withdraw();probe.destroy()
    except tk.TclError:pytest.skip('Tk display unavailable')
    case=selection_fixture.SelectionTests();case.setUp()
    config=YamlConfig(tmp_path/'config.yaml');config.config['output-dir']=str(tmp_path/'output')
    state=AppState(export_directory=str(tmp_path/'output'))
    ui=UiCalls(config,state);ui.gateway=case.gateway;ui.repository=case.repo
    entered=Event();release=Event();beats=[];errors=[];app=None
    original=ui.repository.schema
    def schema(*args,**kwargs):
        entered.set();assert release.wait(3)
        return original(*args,**kwargs)
    try:
        with patch('app.gui.YamlConfig',return_value=config),patch('app.gui.UiCalls',return_value=ui),patch('app.gui.AppState.load_from_file',return_value=state),patch('app.ui.fonts.prepare_environment'),patch.object(ui.repository,'schema',schema):
            app=PresentationApp();app.withdraw();app.connection_status=True
            app.report_callback_exception=lambda *args:errors.append(args)
            app.on_connection_status_changed(True)
            def pulse():
                beats.append(1)
                if entered.is_set() and not release.is_set():
                    assert app._view_selection is None
                    release.set()
                if app._view_selection is not None:app.quit()
                else:app.after(10,pulse)
            app.after(10,pulse);app.after(3000,app.quit);app.mainloop()
            assert not errors and len(beats)>1
            assert app._view_selection is not None and len(app._view_selection.options)==5
    finally:
        release.set()
        if app is not None:
            app._selection_loader.close();app._group_loader.close();app.destroy()
        case.doCleanups()


def test_parent_page_picker_preserves_generation_keys(tmp_path):
    try:
        probe = tk.Tk()
        probe.destroy()
    except tk.TclError:
        pytest.skip('Tk display unavailable')

    case = selection_fixture.SelectionTests()
    case.setUp()
    roles = case.host.fixture['roles']
    page = case.host.by_uuid[roles['publication']]
    quiz = case.host.by_uuid[roles['blockPublication']]
    lab = {'id': 900001, 'uuid': '90000000-0000-0000-0000-000000000001',
           'name': 'lab', 'title': 'Lab'}
    archive = {'id': 900002, 'uuid': '90000000-0000-0000-0000-000000000002',
               'name': 'archive', 'title': 'Archive'}
    case.host.rows.update({row['id']: row for row in (lab, archive)})
    page['parent'] = {'id': lab['id']}
    quiz['page'] = {'id': lab['id']}
    graph = case.gateway.session.graph_uuid
    chosen = {f"{graph}/{row['uuid']}" for row in (page, quiz)}
    page_key = f"{graph}/{page['uuid']}"

    config = YamlConfig(tmp_path / 'config.yaml')
    config.config['output-dir'] = str(tmp_path / 'output')
    state = AppState(export_directory=str(tmp_path / 'output'))
    ui = UiCalls(config, state)
    ui.gateway, ui.repository = case.gateway, case.repo
    errors = []
    app = None

    def wait_for(condition):
        deadline = monotonic() + 5
        while monotonic() < deadline:
            app.update()
            assert not errors
            if condition():
                return
            sleep(0.01)
        pytest.fail('Picker did not reach the expected state')

    try:
        with patch('app.gui.YamlConfig', return_value=config), patch('app.gui.UiCalls', return_value=ui), \
                patch('app.gui.AppState.load_from_file', return_value=state), patch('app.ui.fonts.prepare_environment'):
            app = PresentationApp()
        app.report_callback_exception = lambda *args: errors.append(args)
        app.connection_status = True
        app.on_connection_status_changed(True)
        wait_for(lambda: app._view_selection is not None)
        tree = app.publication_list
        assert not tree.get_children(tree.get_children()[0])  # flat list

        app.group_by_parent_page_toggle.invoke()
        app.update()
        branch = tree.parent(page_key)
        assert tree.item(branch, 'text') == 'Lab'
        assert chosen <= set(tree.get_children(branch))

        for index, key in enumerate(sorted(chosen)):
            tree.see(key)
            app.update()
            x, y, width, height = tree.bbox(key)
            position = {'x': x + min(80, width - 1), 'y': y + height // 2, 'state': 4 if index else 0}
            tree.event_generate('<ButtonPress-1>', **position)
            tree.event_generate('<ButtonRelease-1>', **position)
            app.update()
        assert set(ui.selected_keys()) == chosen

        tree.focus_force()
        tree.focus(branch)
        tree.event_generate('<Return>')
        app.update()
        assert not tree.item(branch, 'open')
        assert set(ui.selected_keys()) == chosen
        assert app.presentation_selection_count.cget('text').startswith('2 of ')

        app.presentation_search_var.set('lab')
        app.update()
        assert tree.item(branch, 'open')
        assert set(tree.get_children(branch)) >= chosen
        app.presentation_search_var.set('')
        assert not tree.item(branch, 'open')

        page['parent'] = {'id': archive['id']}
        previous = app._view_selection
        app.refresh_presentations_button.invoke()
        wait_for(lambda: app._view_selection is not previous)
        assert tree.item(tree.parent(page_key), 'text') == 'Archive'
        assert set(ui.selected_keys()) == chosen

        app.group_by_parent_page_toggle.invoke()
        assert not any(tree.get_children(row) for row in tree.get_children())  # flat again
        assert set(tree.checked()) == chosen
        assert {str(tree.item(key, 'image')[0]) for key in chosen} == {'lecturer-row-check-on'}

        app.choice.set('Document')
        app.update_choice()
        assert app.group_by_parent_page_toggle.winfo_ismapped()
        assert page_key in tree.visible_keys()
        app.choice.set('Publication Group')
        app.update_choice()
        wait_for(lambda: bool(app._view_selection.members) and bool(tree.get_children()))
        assert app.group_by_parent_page_toggle.winfo_ismapped()
        assert not tree.checkable and tree.item(tree.get_children()[0], 'image') == ''
        assert set(ui.selected_keys()) == chosen

        app.choice.set('Presentation')
        app.update_choice()
        app.group_by_parent_page_toggle.invoke()
        entered, release = Event(), Event()
        original = ui.get_desktop_composition_choices

        def pause_after_discovery():
            entered.set()
            assert release.wait(5)
            return original()

        with patch.object(ui, 'get_desktop_composition_choices', pause_after_discovery):
            try:
                previous = app._view_selection
                app.refresh_presentations_button.invoke()
                wait_for(entered.is_set)
                case.gateway.invalidate()
                release.set()
                loader = app._selection_loader
                result = loader.results.get(timeout=5)
                assert result[-1][0]
                loader.results.put(result)
                wait_for(loader.results.empty)
                assert app._view_selection is previous
            finally:
                release.set()
    finally:
        if app is not None:
            app._selection_loader.close()
            app._group_loader.close()
            app.destroy()
        case.doCleanups()
