from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch
from app.ui.ui_calls import UiCalls
from app.state import AppState
from app.logseq.selection import NativeSelection
from app.config import YamlConfig
from app.native_processor import NativeProcessor
from app.processor import Processor
from app.authoring.diagnostics import Diagnostic, DiagnosticReport, PreflightError
import pytest
from test_generation_publisher import IDENTITY
from catalog_roots import PUBLIC_CATALOG

def test_group_manual_partial_and_incremental_share_one_native_processor(tmp_path):
    config=YamlConfig(tmp_path/'config.yaml');config.config['templates'].update({'root-directories':[str(PUBLIC_CATALOG)],'only-custom-directories':True})
    state=AppState(selected_type='Publication Group',selected_groups=[IDENTITY.key],export_directory=str(tmp_path/'export'),presentation_only=True)
    ui=UiCalls(config,state);calls=[]
    catalog=SimpleNamespace(publications=lambda **_: [IDENTITY.key],option=lambda key:None)
    fake=SimpleNamespace(export=lambda identity,**kw:calls.append((identity,kw)) or 'result')
    with patch.object(ui,'_catalog',return_value=catalog),patch.object(ui,'refresh_selection',return_value=catalog),patch.object(ui,'processor',return_value=fake),patch.object(ui,'selection_label',return_value='Same title'):
        assert ui.generate(lambda *_:None)==['result']
        state.update_selected_theme('presentation', 'esslingen-presentation')
        state.update_selected_theme('document', 'hs-esslingen')
        state.update_selected_preset('hs-esslingen-llm')
        state.presentation_only = False
        ui.generate_incremental(lambda *_:None)
    assert Processor is NativeProcessor
    assert all(identity == IDENTITY for identity, _ in calls)
    assert [kw['requested'] for _, kw in calls] == [('presentation',), ('presentation', 'document')]
    assert calls[0][1]['requests']['presentation'].preset is None
    assert calls[0][1]['requests']['presentation'].theme is None
    request = calls[1][1]['requests']['presentation']
    assert request.theme == 'esslingen-presentation' and request.preset == 'hs-esslingen-llm'
    assert calls[1][1]['requests']['document'].theme == 'hs-esslingen'
    assert all(kw['changed_only'] is True for _,kw in calls)
    assert ui.artifact_store.publisher.root==tmp_path/'export/artifacts'

    config.config['artifact-root']=str(tmp_path/'private-store')
    processor=ui.processor()
    assert processor.root==tmp_path/'private-store'
    assert processor.publisher.build_writer.root==tmp_path/'export/builds'


def test_shared_theme_can_be_applied_to_both_outputs_explicitly(tmp_path, monkeypatch):
    state_file = tmp_path / 'state.json'
    monkeypatch.setattr(AppState, 'get_state_file_path', lambda self: state_file)
    choices = {'presentation': ['default', 'esslingen-presentation'], 'document': ['default', 'hs-esslingen']}
    state_file.write_text('{"state_version": 2, "selected_theme": "hs-esslingen"}')
    state = AppState.load_from_file()
    state.migrate_theme_selection(choices)
    assert state.selected_themes == {'document': 'hs-esslingen'}
    state.update_selected_theme('presentation', 'default')
    assert state.selected_themes == {'presentation': 'default', 'document': 'hs-esslingen'}
    state.select_theme_for_both_outputs('default')
    assert state.save_to_file()
    restored = AppState.load_from_file()
    assert restored.selected_themes == {'presentation': 'default', 'document': 'default'}
    restored.update_selected_theme('presentation', 'esslingen-presentation')
    assert restored.selected_themes == {'presentation': 'esslingen-presentation', 'document': 'default'}
    restored.update_selected_theme('document', None)
    assert restored.selected_themes == {'presentation': 'esslingen-presentation'}
    restored.clear_theme_selections()
    assert restored.selected_themes == {}


def test_export_traceback_includes_preflight_cause_and_field(tmp_path):
    import traceback
    config=YamlConfig(tmp_path/'config.yaml')
    state=AppState(selected_presentations=[IDENTITY.key],export_directory=str(tmp_path/'export'),presentation_only=True)
    ui=UiCalls(config,state)
    report=DiagnosticReport((Diagnostic(
        'TARGET_INPUT_INVALID',IDENTITY.graph_uuid,IDENTITY.publication_uuid,
        IDENTITY.publication_uuid,'composition_template','presentation',
        message='ARTIFACT_UNKNOWN: template missing-template',
    ),))
    error=PreflightError(report)
    fake=SimpleNamespace(export=Mock(side_effect=error))
    catalog=SimpleNamespace(option=lambda key:None)
    with patch.object(ui,'selected_keys',return_value=[IDENTITY.key]),patch.object(ui,'_catalog',return_value=catalog),patch.object(ui,'processor',return_value=fake),patch.object(ui,'selection_label',return_value='Test'):
        with pytest.raises(PreflightError) as caught:
            ui.generate(lambda *_:None)
    text=''.join(traceback.format_exception(caught.value))
    assert caught.value is error and caught.value.report is report
    assert 'ARTIFACT_UNKNOWN: template missing-template' in text
    assert 'field=composition_template' in text
    assert '[presentation]' in text and IDENTITY.publication_uuid in text


def _stepping_processor(labels):
    """A processor whose export reports ``labels`` as started steps, like ``timed_step``."""
    def export(identity, *, progress, **_):
        progress('Export — started')
        for label in labels:
            progress(f'{label} — started')
            progress(f'{label} — completed in 0.10 s')
        return SimpleNamespace(report=DiagnosticReport(()))
    return SimpleNamespace(export=export)


def _stepping_ui(tmp_path, keys, labels, **state):
    config = YamlConfig(tmp_path/'config.yaml')
    ui=UiCalls(config,AppState(selected_presentations=list(keys),export_directory=str(tmp_path/'export'),**state))
    catalog=SimpleNamespace(option=lambda key:None)
    patches=(patch.object(ui,'selected_keys',return_value=list(keys)),patch.object(ui,'_catalog',return_value=catalog),
             patch.object(ui,'processor',return_value=_stepping_processor(labels)),patch.object(ui,'selection_label',return_value='Test'),
             patch.object(ui.artifact_store,'refresh_entries'))
    return ui,patches


SLIDES_STEPS=['Read publication settings','Load exporter information and compiler','Prepare presentation','Build presentation','Publish generation','Materialize output files']


def test_steps_reach_the_observer_in_order_and_the_percent_never_falls(tmp_path):
    keys=[IDENTITY.key,IDENTITY.key]
    ui,patches=_stepping_ui(tmp_path,keys,SLIDES_STEPS,presentation_only=True)
    percents, messages, steps = [], [], []
    with patches[0],patches[1],patches[2],patches[3],patches[4]:
        ui.generate(lambda percent,message:(percents.append(percent),messages.append(message)),steps=steps.append)
    assert [(s.publication,s.number,s.label) for s in steps]==[
        (p,n,label) for p in (1,2) for n,label in enumerate(['Reading lecture settings','Loading the exporter',
            'Preparing the slides','Building the slides','Writing the output files'],1)]
    assert {s.steps for s in steps}=={5} and {s.publications for s in steps}=={2}
    assert percents==sorted(percents) and percents[-1]==100
    assert 0<percents[messages.index('Prepare presentation — started')]<50
    assert 'Materialize output files — started' in messages and 'Export — started' in messages


def test_without_an_observer_the_callback_works_as_before(tmp_path):
    ui,patches=_stepping_ui(tmp_path,[IDENTITY.key],SLIDES_STEPS,presentation_only=True)
    calls=[]
    with patches[0],patches[1],patches[2],patches[3],patches[4]:
        ui.generate_incremental(lambda *args:calls.append(args))
        ui.generate_for_preview(IDENTITY.key,lambda *args:calls.append(args),ui.app_state)
    assert all(len(args)==2 for args in calls) and calls[-1]==(100,'Lecture committed')


def test_preview_generation_reports_its_steps(tmp_path):
    ui,patches=_stepping_ui(tmp_path,[IDENTITY.key],SLIDES_STEPS)
    steps=[]
    with patches[0],patches[1],patches[2],patches[3],patches[4]:
        ui.generate_for_preview(IDENTITY.key,lambda *_:None,ui.app_state,steps=steps.append)
    assert [s.label for s in steps][-1]=='Writing the output files' and {s.steps for s in steps}=={5}


def test_preview_wakes_before_index_refresh_and_verification_is_scoped(tmp_path):
    config = YamlConfig(tmp_path/'config.yaml')
    state = AppState(export_directory=str(tmp_path/'out'))
    ui = UiCalls(config, state)
    files = ui.artifact_store.publisher.verified_files
    assert ui.processor().publisher.verified_files is files

    events = []
    preview = Mock()
    preview.notify_commit.side_effect = lambda identity, revision: events.append((identity, revision))
    ui.preview_wakeups.add(preview)
    result = SimpleNamespace(generation=SimpleNamespace(pointer={'revision': 7}))
    with patch.object(ui.artifact_store, 'refresh_entries', side_effect=events.append):
        ui._refresh_outputs([IDENTITY], [result])
    assert events == [(IDENTITY, 7), [IDENTITY]]

    config.config['artifact-root'] = str(tmp_path/'other')
    changed = ui.processor()
    assert changed.publisher.verified_files is ui.artifact_store.publisher.verified_files
    assert changed.publisher.verified_files is not files


def test_automatic_claims_across_processes_release_on_exit_and_reject_overlap(tmp_path):
    import subprocess
    import sys
    from uuid import uuid4
    from app.artifacts.locations import AutomaticClaims
    from app.logseq.native import NativeDataError, PublicationIdentity

    other = PublicationIdentity(IDENTITY.graph_uuid, str(uuid4()))
    first, last = sorted([IDENTITY, other], key=lambda i: i.publication_uuid)
    code = """
import os, sys
from pathlib import Path
from app.artifacts.locations import AutomaticClaims
from app.logseq.selection import NativeSelection
claims = AutomaticClaims()
claims.select(Path(sys.argv[1]), [NativeSelection.identity(sys.argv[2])])
print('watching', flush=True)
sys.stdin.readline()
os._exit(0)
"""
    command = [sys.executable, '-c', code, str(tmp_path), last.key]
    claims, check = AutomaticClaims(), AutomaticClaims()
    try:
        with subprocess.Popen(command, cwd=Path(__file__).parents[2], stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE, text=True) as process:
            try:
                assert process.stdout.readline().strip() == 'watching'
                with pytest.raises(NativeDataError, match='AUTO_GENERATE_IN_USE'):
                    claims.select(tmp_path, [first, last])
                # The free member must have been rolled back on conflict.
                check.select(tmp_path, [first])
                claims.select(tmp_path/'other', [last])
            finally:
                process.stdin.close()
                process.wait(timeout=10)
        claims.select(tmp_path, [last, last])
        claims.select(tmp_path, [last])
        check.select(tmp_path/'other', [last])
    finally:
        claims.close()
        check.close()


def test_desktop_auto_generate_refuses_second_monitor_and_releases_on_switch(tmp_path):
    from threading import Event
    from uuid import uuid4
    from app.logseq.native import NativeDataError, PublicationIdentity
    from app.ui.failure_text import describe
    from app.watcher.auto_generator import AutoGenerator

    other = PublicationIdentity(IDENTITY.graph_uuid, str(uuid4()))
    config = YamlConfig(tmp_path/'config.yaml')
    config.config['watcher']['debounce-delay-ms'] = 50
    def desktop(key):
        state = AppState(selected_presentations=[key], export_directory=str(tmp_path/'export'))
        ui = UiCalls(config, state)
        worker = AutoGenerator(ui, config)
        worker.page_monitor.start_monitoring = Mock()
        worker.template_monitor.start_monitoring = Mock()
        worker.run_callback = Mock()
        ui.processor = Mock(return_value=SimpleNamespace())
        return worker

    first, second = desktop(IDENTITY.key), desktop(IDENTITY.key)
    completed = Event()
    def report(event, payload):
        if event == 'completed':
            completed.set()
    second.run_callback.side_effect = report
    try:
        with patch('app.ui.ui_calls.generation.generate', return_value=[]) as export:
            first.enable()
            with pytest.raises(NativeDataError, match='AUTO_GENERATE_IN_USE') as conflict:
                second.enable()
            assert 'Another Lecturer window' in describe(conflict.value)
            assert not second.is_enabled
            second.page_monitor.start_monitoring.assert_not_called()
            second.template_monitor.start_monitoring.assert_not_called()
            second.ui_calls.app_state.selected_presentations = [other.key]
            second.enable()
            assert completed.wait(5)
            second.ui_calls.app_state.selected_presentations = [IDENTITY.key]
            second.update_monitored_presentations()
            second.thread.join(timeout=5)
            assert not second.thread.is_alive() and not second.is_enabled
            assert second.last_error == 'AUTO_GENERATE_IN_USE'
            assert second.ui_calls.processor.call_count == 1
            first.disable()
            completed.clear()
            second.enable()
            assert completed.wait(5)
            assert export.called
    finally:
        first.disable()
        second.disable()
    assert 'newer export' in describe(NativeDataError('GENERATION_SUPERSEDED'))


@pytest.mark.parametrize('group', [False, True])
def test_auto_generate_releases_last_selection_and_can_reacquire_it(tmp_path, group):
    from threading import Event
    from app.logseq.native import NativeDataError

    config = YamlConfig(tmp_path / 'config.yaml')
    state = AppState(export_directory=str(tmp_path / 'export'), selected_presentations=[IDENTITY.key])
    ui = UiCalls(config, state)
    other = UiCalls(config, AppState(export_directory=state.export_directory, selected_presentations=[IDENTITY.key]))
    if group:
        state.selected_type = 'Publication Group'
        state.update_selected_groups([IDENTITY.key])
    select = state.update_selected_groups if group else state.update_selected_presentations
    catalog = Mock()
    catalog.publications.return_value = [IDENTITY.key]
    with patch.object(ui, 'refresh_selection', return_value=catalog) as lookup, \
            patch('app.ui.ui_calls.generation.generate', return_value=[]) as export, \
            ui.automatic_session([IDENTITY.key]) as run:
        # Invalid settings alone do not release an actively selected Lecture.
        state.change_presentation_template = True
        with pytest.raises(ValueError, match='Choose a slides template'):
            run(Mock(), state, cancel=Event(), completed=Mock())
        with pytest.raises(NativeDataError, match='AUTO_GENERATE_IN_USE'), other.automatic_session([IDENTITY.key]):
            pytest.fail('The selected Lecture should still be held.')
        state.change_presentation_template = False
        select([])
        with pytest.raises(ValueError, match='Select at least one'):
            run(Mock(), state, cancel=Event(), completed=Mock())
        export.assert_not_called()
        with other.automatic_session([IDENTITY.key]):
            assert ui.selected_keys() == []
            lookup.assert_not_called()
        select([IDENTITY.key])
        run(Mock(), state, cancel=Event(), completed=Mock())
        export.assert_called_once()
        with pytest.raises(NativeDataError, match='AUTO_GENERATE_IN_USE'), other.automatic_session([IDENTITY.key]):
            pytest.fail('The first desktop should own the Lecture again.')
