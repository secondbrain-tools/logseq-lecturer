from types import SimpleNamespace
import pytest

from app.application.desktop_slides import presentation_actions, presentation_outcome, preview_action
from app.state import AppState


@pytest.mark.parametrize('observation,matching,action', [
    ('absent', False, 'create'), ('open', False, 'navigate'), ('open', True, 'activate'),
    ('unknown', False, 'retry'),
])
def test_preview_decisions(observation, matching, action):
    assert preview_action('single-window', window=observation, matching=matching) == action
    assert preview_action('browser', window=observation) == 'browser'


def test_additive_preference_and_fallback():
    assert AppState(preview_destination=None).preview_destination == 'single-window'
    assert AppState(preview_destination='browser').preview_destination == 'browser'
    assert preview_action('single-window', window='absent', available=False) == 'fallback'


def test_present_requires_success_and_existing_choice_requires_slides():
    assert presentation_actions(connected=True, presentation=True, selected=1, has_slides=False) == (True, False)
    assert presentation_actions(connected=True, presentation=True, selected=2, has_slides=True) == (False, False)
    assert presentation_outcome(cancelled=True, diagnostics=[]) == 'cancelled'
    for severity, expected in (('error', 'failed'), ('warning', 'present')):
        assert presentation_outcome(cancelled=False, diagnostics=[SimpleNamespace(severity=severity)]) == expected


def test_remember_destination_on_a_fresh_installation(tmp_path, monkeypatch):
    folder = tmp_path / 'new-profile'
    monkeypatch.setattr('app.state.get_user_config_dir', lambda: folder)
    state = AppState(preview_destination='browser')
    assert state.save_to_file()
    assert AppState.load_from_file().preview_destination == 'browser'
