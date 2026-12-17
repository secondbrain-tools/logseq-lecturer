"""Readiness of the main window's actions, without Tk (suite-distribution, "Show why an action is unavailable")."""
from app.ui.publish_readiness import ACTIONS, readiness


def enabled(result):
    return {name for name in ACTIONS if result.actions[name].enabled}


def test_disconnected_disables_every_action():
    result = readiness(False, 'presentation', 1, True, True)
    assert enabled(result) == set()
    assert result.summary == 'Logseq is not connected.'
    assert {action.reason for action in result.actions.values()} == {'Logseq is not connected.'}


def test_nothing_selected_names_what_to_select():
    result = readiness(True, 'presentation', 0, False, False)
    assert enabled(result) == set()
    assert result.summary == 'Select at least one Presentation.'
    assert readiness(True, 'group', 0, False, False).summary == 'Select at least one Lecture group.'


def test_one_presentation_enables_generate_preview_and_present():
    result = readiness(True, 'presentation', 1, True, True)
    assert enabled(result) == {'generate', 'preview', 'present', 'generate_present', 'open_pdf'}
    assert result.summary == 'Ready: 1 Presentation selected.'


def test_two_presentations_disable_preview_and_present_with_the_reason():
    result = readiness(True, 'presentation', 2, True, True)
    assert enabled(result) == {'generate'}
    assert result.actions['preview'].reason == 'Preview and Present need exactly one Presentation.'
    assert result.summary == '2 Presentations selected. Preview and Present need exactly one Presentation.'


def test_a_never_generated_presentation_cannot_be_presented():
    """Scenario "Select a Presentation that was never generated"."""
    result = readiness(True, 'presentation', 1, False, False)
    assert enabled(result) == {'generate', 'preview', 'generate_present'}
    assert result.actions['present'].reason == 'No slides yet. Use Generate and Present.'
    assert result.summary == ('Ready: 1 Presentation selected. No slides yet. Use Generate and Present. '
                              'No PDF yet. Generate one first.')


def test_present_does_not_depend_on_the_outputs_choice():
    """Scenario "Present after making handouts": the parameter for the Outputs choice is gone."""
    import inspect
    assert 'outputs' not in inspect.signature(readiness).parameters
    assert readiness(True, 'presentation', 1, True, True).actions['present'].enabled


def test_generate_and_present_needs_exactly_one_presentation():
    assert readiness(True, 'presentation', 2, True, True).actions['generate_present'].reason == \
        'Preview and Present need exactly one Presentation.'
    assert not readiness(True, 'document', 1, True, True).actions['generate_present'].enabled
    assert not readiness(True, 'group', 1, True, True).actions['generate_present'].enabled


def test_open_pdf_waits_for_the_first_pdf():
    result = readiness(True, 'presentation', 1, True, False)
    assert not result.actions['open_pdf'].enabled
    assert result.actions['open_pdf'].reason == 'No PDF yet. Generate one first.'
    assert result.summary == 'Ready: 1 Presentation selected. No PDF yet. Generate one first.'


def test_a_document_opens_its_pdf_but_has_no_slides():
    result = readiness(True, 'document', 1, False, True)
    assert enabled(result) == {'generate', 'open_pdf'}
    assert result.actions['present'].reason == 'Preview and Present need a Presentation.'


def test_groups_generate_only():
    result = readiness(True, 'group', 2, False, True)
    assert enabled(result) == {'generate'}
    assert result.actions['open_pdf'].reason == 'Preview, Present and Open PDF need one Presentation or Document.'


def test_validation_messages_use_the_window_labels():
    from app.state import AppState
    state = AppState(export_directory='')
    assert state.is_valid_for_generation() == (False, 'Choose an output folder.')
    state.export_directory = 'out'
    state.selected_type = 'Presentation'
    assert state.is_valid_for_generation() == (False, 'Select at least one Presentation.')
    state.selected_presentations = ['00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002']
    state.change_typst_template = True
    assert state.is_valid_for_generation()[1].startswith('Choose a PDF template under Advanced')
