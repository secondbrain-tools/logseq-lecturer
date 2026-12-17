"""Row states of the Publication list (resolve-main-window-critique, task 7.1; critique 2, N17)."""
from app.artifacts.status import row_state


def _states(**statuses):
    return {target: {'status': status} for target, status in statuses.items()}


def test_one_state_for_all_outputs_reads_short():
    assert row_state(_states(presentation='fresh', document='fresh')) == 'up to date'
    assert row_state(_states(presentation='stale', document='disabled')) == 'out of date'


def test_different_states_name_their_output():
    assert row_state(_states(presentation='fresh', document='stale')) == 'Slides up to date, PDF out of date'


def test_never_generated_and_problem_counts():
    assert row_state(None) == 'not generated'
    assert row_state(_states(presentation='not-generated', document='disabled')) == 'not generated'
    assert row_state(_states(presentation='fresh'), problems=1) == 'up to date · 1 problem'
    assert row_state(None, problems=3) == 'not generated · 3 problems'
