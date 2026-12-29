"""Desktop Preview resolves the committed presentation without an output-store scan."""
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch
from uuid import uuid4
import pytest
from app.artifacts.models import ArtifactStore
from app.config import YamlConfig
from app.gui import PresentationApp
from app.logseq.native import PublicationIdentity,NativeDataError
from app.presentation.opening import committed_generation, presentation_html_path
from app.state import AppState
from test_generation_publisher import publisher,begin,fill,commit,IDENTITY,FP


@pytest.fixture
def committed(tmp_path):
    p=publisher(tmp_path);old=commit(p)
    try:yield p,old
    finally:
        from app.artifacts.publisher import writable_tree_remove
        writable_tree_remove(tmp_path/'artifacts')


def test_preview_resolves_the_committed_presentation_without_building_the_output_store(committed):
    p,old=committed
    resolved=presentation_html_path(IDENTITY.key,str(tmp_path_for(p)),{})
    assert resolved==str(old.directory/'presentation'/'index.html')
    assert Path(resolved).is_file()
    # No index is written, so no publication outside the selection was scanned.
    assert not (p.root/'index.json').exists()


def test_resolved_path_matches_the_output_store_resolution(committed):
    p,old=committed
    action=ArtifactStore(p.root).action(IDENTITY,'presentation')
    assert action is not None
    assert presentation_html_path(IDENTITY.key,str(tmp_path_for(p)),{})==str(action.path)


def test_uncommitted_publication_reports_the_unavailable_state(tmp_path):
    p=publisher(tmp_path)
    try:
        assert committed_generation(p.root, IDENTITY, allow_missing=True) is None
        with pytest.raises(NativeDataError) as error:
            presentation_html_path(IDENTITY.key,str(tmp_path),{})
        assert error.value.code=='PRESENTATION_UNAVAILABLE'
    finally:
        from app.artifacts.publisher import writable_tree_remove
        writable_tree_remove(tmp_path/'artifacts')


def test_missing_presentation_target_reports_the_unavailable_state(committed):
    p,old=committed
    with p.stage(begin(p,requested=('document',))) as stage:stage.commit(fill(stage))
    assert committed_generation(p.root, IDENTITY, allow_missing=True) is None
    with pytest.raises(NativeDataError) as error:
        presentation_html_path(IDENTITY.key,str(tmp_path_for(p)),{})
    assert error.value.code=='PRESENTATION_UNAVAILABLE'


def test_preview_does_not_generate_when_the_current_pointer_is_corrupt(committed):
    p, old = committed
    (old.directory.parent.parent / 'current.json').write_text('{}')
    with pytest.raises(NativeDataError, match='PRESENTATION_UNAVAILABLE'):
        committed_generation(p.root, IDENTITY, allow_missing=True)


def test_preview_does_not_generate_when_the_presentation_is_disabled(committed):
    p, _ = committed
    with p.stage(begin(p, enabled=('document',), requested=('document',))) as stage:
        stage.commit(fill(stage))
    with pytest.raises(NativeDataError, match='PRESENTATION_UNAVAILABLE'):
        committed_generation(p.root, IDENTITY, allow_missing=True)


def test_preview_generation_failure_restores_button_without_opening_browser(tmp_path):
    state = AppState(selected_presentations=[IDENTITY.key], export_directory=str(tmp_path))
    generate = Mock(side_effect=RuntimeError('Generation failed'))
    app = SimpleNamespace(
        yaml_config=YamlConfig(tmp_path / 'config.yaml'),
        uiCalls=SimpleNamespace(generate_for_preview=generate),
        progress=Mock(), log_text=Mock(), live_server_ui=Mock(),
        show_status=Mock(), _end_opening=Mock(), _show_preview_step=Mock(),
        on_main=lambda action, *args: action(*args),
    )
    with patch('app.gui.tk.messagebox.showerror') as show_error:
        PresentationApp.preview_selected_presentation_window(app, app.on_main, state)
    generate.assert_called_once()
    show_error.assert_not_called()
    app.show_status.assert_called_once()
    assert app.show_status.call_args.args[0] == 'Preview failed: Generation failed. Details are in the Log.'
    app.live_server_ui.preview_presentation.assert_not_called()
    app._end_opening.assert_called_once_with()


def tmp_path_for(publisher_):
    return publisher_.root.parent
