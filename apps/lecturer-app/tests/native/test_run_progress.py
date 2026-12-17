"""The step model of the main window's progress bar (suite-distribution, "Show the progress of a desktop generation")."""
import pytest

from app.ui.run_progress import STEPS, RunProgress, bar, step_line

BOTH = ('presentation', 'document')
SLIDES = ('presentation',)


def _started(label):
    return f'{label} — started'


def _steps(progress, labels):
    return [progress.report(_started(label)) for label in labels]


def test_slides_and_pdf_have_eight_steps_in_export_order():
    progress = RunProgress(1, BOTH)
    progress.begin(0)
    steps = _steps(progress, [label for label, *_ in STEPS])
    assert [step.label for step in steps] == [
        'Reading lecture settings', 'Loading the exporter', 'Preparing the slides', 'Preparing the document',
        'Building the slides', 'Building the document', 'Writing the output files', 'Compiling the PDF']
    assert [step.number for step in steps] == list(range(1, 9))
    assert {step.steps for step in steps} == {8}


def test_slides_only_has_five_steps():
    progress = RunProgress(1, SLIDES)
    progress.begin(0)
    steps = [step for step in _steps(progress, [label for label, *_ in STEPS]) if step]
    assert [step.label for step in steps] == [
        'Reading lecture settings', 'Loading the exporter', 'Preparing the slides', 'Building the slides',
        'Writing the output files']
    assert {step.steps for step in steps} == {5}


@pytest.mark.parametrize('targets', [BOTH, SLIDES, ('document',)])
@pytest.mark.parametrize('publications', [1, 3])
def test_the_shares_of_one_publication_fill_its_part_of_the_bar(targets, publications):
    progress = RunProgress(publications, targets)
    progress.begin(publications - 1)
    steps = [step for step in _steps(progress, [label for label, *_ in STEPS]) if step]
    part = 100 / publications
    assert steps[0].start == pytest.approx(part * (publications - 1))
    assert all(a.end == pytest.approx(b.start) for a, b in zip(steps, steps[1:]))
    assert steps[-1].end == pytest.approx(part * publications)
    assert all(step.end > step.start for step in steps)
    assert progress.finish(publications - 1) == pytest.approx(part * publications)


def test_preparing_the_slides_after_four_seconds():
    """Scenario "One Presentation with slides and PDF"."""
    progress = RunProgress(1, BOTH)
    progress.begin(0)
    _steps(progress, ['Read publication settings', 'Load exporter information and compiler'])
    step = progress.report('Prepare presentation — started')
    assert 20 < step.start < 50 and 20 < bar(step, 0.5) < 50
    assert step_line(step, 4.2) == 'Preparing the slides… · step 3 of 8 · 4 s'


def test_other_messages_are_not_steps():
    progress = RunProgress(1, BOTH)
    progress.begin(0)
    assert progress.report('Read publication settings — completed in 1.47 s') is None
    assert progress.report('presentation: capture template resources — started') is None
    assert progress.report('Problem: missing title') is None
    assert progress.report('Export — started') is None
    assert progress.report('Prepare presentation — started').label == 'Preparing the slides'


def test_skipped_steps_are_passed_and_earlier_steps_do_not_go_back():
    """A cached export skips building; a retried preparation does not move the bar back."""
    progress = RunProgress(1, BOTH)
    progress.begin(0)
    prepare = progress.report(_started('Prepare document'))
    assert progress.report(_started('Prepare presentation')) is None
    assert progress.report(_started('Prepare document')) is None
    write = progress.report(_started('Publish generation'))
    assert write.label == 'Writing the output files' and write.start > prepare.start
    assert progress.report(_started('Materialize output files')) is None
    assert progress.report(_started('Compile PDF')).label == 'Compiling the PDF'


def test_publish_direct_output_starts_writing_the_files():
    progress = RunProgress(1, SLIDES)
    progress.begin(0)
    assert progress.report(_started('Publish direct output')).label == 'Writing the output files'


def test_a_long_step_keeps_moving_and_stays_below_its_end():
    """Scenario "A long step keeps moving"."""
    progress = RunProgress(1, BOTH)
    progress.begin(0)
    step = progress.report(_started('Compile PDF'))
    values = [bar(step, seconds / 4) for seconds in range(0, 41)]
    assert values[0] == pytest.approx(step.start)
    assert all(b > a for a, b in zip(values, values[1:]))
    assert values[-1] < step.end
    assert bar(step, 3600) < step.end
    assert step_line(step, 19.6) == 'Compiling the PDF… · step 8 of 8 · 19 s'


def test_several_publications():
    """Scenario "Several Lectures"."""
    progress = RunProgress(3, SLIDES)
    progress.begin(0)
    progress.finish(0)
    progress.begin(1)
    step = progress.report(_started('Prepare presentation'))
    assert step.publication == 2 and step.publications == 3
    assert 100 / 3 < bar(step, 1) < 200 / 3
    assert step_line(step, 7).startswith('Lecture 2 of 3 · Preparing the slides… · step 3 of 5 · 7 s')


def test_a_new_publication_starts_from_the_first_step():
    progress = RunProgress(2, SLIDES)
    progress.begin(0)
    _steps(progress, ['Read publication settings', 'Publish generation'])
    progress.begin(1)
    assert progress.report(_started('Read publication settings')).number == 1
