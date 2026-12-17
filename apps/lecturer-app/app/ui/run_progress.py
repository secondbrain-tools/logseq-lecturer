"""The steps of a desktop generation for the main window's progress bar and step line.

suite-distribution, "Show the progress of a desktop generation". The export reports each step
through ``timed_step`` as "<label> — started" (``app/native_processor.py``); this module maps those
messages to steps in interface words, gives each step a share of the bar sized by its typical
duration, and moves the bar inside a step without reaching the step's end. No ``tkinter``.
"""
from dataclasses import dataclass
from math import exp

STARTED = ' — started'

# (label that starts the step, interface words, output the step needs, weight). The weights follow
# the durations of a recorded run; see openspec/changes/show-generation-progress/design.md.
STEPS = (
    ('Read publication settings', 'Reading lecture settings', None, 12),
    ('Load exporter information and compiler', 'Loading the exporter', None, 20),
    ('Prepare presentation', 'Preparing the slides', 'presentation', 11),
    ('Prepare document', 'Preparing the document', 'document', 9),
    ('Build presentation', 'Building the slides', 'presentation', 4),
    ('Build document', 'Building the document', 'document', 2),
    ('Materialize output files', 'Writing the output files', None, 17),
    ('Compile PDF', 'Compiling the PDF', 'document', 25),
)
# Other labels that start a step, whichever of a step's labels arrives first.
ALIASES = {'Publish generation': 'Materialize output files', 'Publish direct output': 'Materialize output files'}

# Inside a step the bar covers at most this share of the step, approaching it with this time constant.
CREEP_SHARE = 0.9
CREEP_SECONDS = 2.0


@dataclass(frozen=True)
class RunStep:
    publication: int    # 1-based
    publications: int
    number: int         # 1-based
    steps: int
    label: str
    start: float        # percent of the whole run
    end: float


class RunProgress:
    """The steps of one run: ``publications`` exports of the requested ``targets``."""

    def __init__(self, publications, targets):
        self.publications = max(1, publications)
        self._steps = [(label, words, weight) for label, words, needs, weight in STEPS
                       if needs is None or needs in targets]
        total = sum(weight for *_, weight in self._steps)
        self._shares = []
        done = 0
        for *_, weight in self._steps:
            self._shares.append((done / total, (done + weight) / total))
            done += weight
        self._index = 0
        self._current = -1

    def _part(self, fraction, index=None):
        index = self._index if index is None else index
        return (index + fraction) * 100 / self.publications

    def begin(self, index):
        """The Lecture with zero-based ``index`` starts; its steps start from the first."""
        self._index = index
        self._current = -1

    def report(self, message):
        """The new step when ``message`` starts a step later than the current one, else ``None``."""
        if not message or not message.endswith(STARTED):
            return None
        label = message[:-len(STARTED)]
        label = ALIASES.get(label, label)
        number = next((i for i, (step, *_rest) in enumerate(self._steps) if step == label), None)
        if number is None or number <= self._current:
            return None
        self._current = number
        start, end = self._shares[number]
        return RunStep(self._index + 1, self.publications, number + 1, len(self._steps),
                       self._steps[number][1], self._part(start), self._part(end))

    @property
    def percent(self):
        """The start of the current step, or of the Lecture before its first step."""
        if self._current < 0:
            return self._part(0)
        return self._part(self._shares[self._current][0])

    def finish(self, index):
        """The percent at the end of the Lecture with zero-based ``index``."""
        return self._part(1, index)


def bar(step, seconds_in_step):
    """The bar ``seconds_in_step`` after ``step`` began: moving on, never reaching the step's end."""
    seconds = max(0.0, seconds_in_step)
    return step.start + (step.end - step.start) * CREEP_SHARE * (1 - exp(-seconds / CREEP_SECONDS))


def step_line(step, seconds_of_run):
    """For example "Preparing the slides… · step 3 of 8 · 4 s"."""
    line = f'{step.label}… · step {step.number} of {step.steps} · {int(max(0, seconds_of_run))} s'
    if step.publications > 1:
        line = f'Lecture {step.publication} of {step.publications} · {line}'
    return line
