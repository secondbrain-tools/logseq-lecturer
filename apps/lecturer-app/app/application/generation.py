"""Generate and Check publication for selected Lectures: the use case both adapters call.

The desktop adapter builds a ``GenerationRequest`` from its window state; the command line builds
one from its options. Both run ``generate`` with a processor composed at their edge, so equal
requests produce equal Current builds.
"""
from dataclasses import dataclass, field

from app.authoring.diagnostics import DiagnosticReport, PreflightError
from app.logseq.native import NativeDataError, PublicationIdentity, plain
from app.template_architecture.models import PageHeaderSelection

TARGETS = ('presentation', 'document')


def identity_of(key):
    """The Lecture identity of a selection key ``graphUuid/publicationUuid``."""
    try:
        graph, uuid = key.split('/')
        return PublicationIdentity(graph, uuid)
    except (ValueError, AttributeError):
        raise NativeDataError('SELECTION_RESELECT_REQUIRED') from None


@dataclass(frozen=True)
class GenerationRequest:
    """What to generate: Lecture keys in order, requested outputs and per-run composition choices."""
    keys: tuple
    outputs: tuple = TARGETS
    themes: dict = field(default_factory=dict)  # output -> Theme ID or None
    templates: dict = field(default_factory=dict)  # output -> Template ID or None
    preset: str | None = None
    changed_only: bool = True

    def requests(self):
        """The composition request of each requested output."""
        return {target: PageHeaderSelection(preset=self.preset, theme=self.themes.get(target),
                                            template=self.templates.get(target))
                for target in self.outputs}


def request_from_state(state, keys):
    """The request of the desktop window state ``state`` (an ``AppState``) for ``keys``."""
    outputs = ('presentation',) if state.presentation_only else ('document',) if state.document_only else TARGETS
    templates = {
        'presentation': state.selected_presentation_template if state.change_presentation_template else None,
        'document': state.selected_document_template if state.change_typst_template else None,
    }
    return GenerationRequest(tuple(keys), outputs, {t: state.selected_themes.get(t) for t in TARGETS},
                             templates, state.selected_preset)


@dataclass
class PublicationOutcome:
    key: str
    label: str
    result: object = None
    error: BaseException | None = None

    @property
    def unchanged(self):
        result = self.result
        return result is not None and hasattr(result, 'job') and result.generation.manifest['jobId'] != result.job.id


class _Plain:
    """Progress without step tracking: every message keeps the run's percent."""
    percent = 0

    def begin(self, index):
        pass

    def report(self, message):
        return None

    def finish(self, index):
        return 0


def _annotate(error, progress, percent):
    """Readable problem lines for the progress log; raw details stay in the exception notes."""
    from app.authoring.diagnostic_text import describe
    for diagnostic in error.report.errors:
        if diagnostic.message:
            detail = diagnostic.code + (' [' + diagnostic.target + ']' if diagnostic.target else '') + (
                ' (' + diagnostic.node_uuid + ')' if diagnostic.node_uuid else '') + (
                ' field=' + diagnostic.field if diagnostic.field else '') + ': ' + diagnostic.message
            error.add_note(detail)
        view = describe(diagnostic)
        progress(percent, 'Problem: ' + view.summary + (' [' + view.target_label + ']' if view.target_label else '')
                 + (' at ' + view.location_text if view.location_text else ''))


def generate(request, processor, *, label, progress, run=None, steps=None, cancel=None, keep_going=False,
             record_failures=False, require_option=None, on_presentation=None):
    """Export ``request.keys`` in order. ``progress(percent, message)`` gets every message.

    A failure is raised, unless ``record_failures`` or ``keep_going`` records it in its outcome.
    A recorded failure stops the run unless ``keep_going``. ``run`` tracks steps for a progress
    bar (``RunProgress``); ``steps`` gets each step that begins.
    """
    record = record_failures or keep_going
    run = run or _Plain()
    requests = request.requests()
    outcomes = []

    def report(message):
        step = run.report(message)
        progress(run.percent, message)
        if step is not None and steps is not None:
            steps(step)

    for index, key in enumerate(request.keys):
        if cancel is not None and cancel.is_set():
            raise RuntimeError('GENERATION_CANCELLED')
        identity = identity_of(key)
        if require_option is not None:
            require_option(key)
        name = label(key)
        outcome = PublicationOutcome(key, name)
        outcomes.append(outcome)
        run.begin(index)
        progress(run.percent, 'Exporting ' + name)
        try:
            options = {'on_presentation': on_presentation} if on_presentation is not None else {}
            outcome.result = processor.export(identity, requested=request.outputs, requests=requests, cancel=cancel,
                                              changed_only=request.changed_only, progress=report, **options)
        except PreflightError as error:
            _annotate(error, progress, run.percent)
            if not record:
                raise
            outcome.error = error
            if not keep_going:
                break
            continue
        except Exception as error:
            if not record or (cancel is not None and cancel.is_set()):
                raise
            outcome.error = error
            progress(run.percent, f'Failed: {name}: {error}')
            if not keep_going:
                break
            continue
        for diagnostic in getattr(getattr(outcome.result, 'report', None), 'diagnostics', ()):
            if diagnostic.code == 'TEMPLATE_SELECTED':
                progress(run.percent, diagnostic.target.capitalize() + ' template: ' + diagnostic.message)
        completion = run.finish(index)
        if build := getattr(outcome.result, 'build', None):
            progress(completion, f'Build files: {build.directory}')
        progress(completion, 'Lecture unchanged' if outcome.unchanged else 'Lecture committed')
    return outcomes


def build_fields(result, *, direct):
    """The per-Lecture build report the lifecycle contract defines for the CLI report.

    ``direct`` is the processor's output mode. Direct output omits private delivery
    identifiers; ``generationId`` is null in direct mode.
    """
    publication = result.generation
    targets = plain(publication.manifest['targets'])
    if direct:
        for target in targets.values():
            target.pop('builtGeneration', None)
            if 'inputs' in target:
                target['inputs'] = [entry for entry in target['inputs']
                                    if not entry['identity'].startswith('direct-delivery:')]
    build = result.build
    return {
        'outputMode': 'direct' if direct else 'history',
        'generationId': None if direct else publication.manifest['generationId'],
        'revision': publication.pointer['revision'],
        'directory': str(publication.directory),
        'targets': targets,
        'build': None if build is None else {'directory': str(build.directory), 'generationId': build.generation_id,
                                             'entrypoints': dict(build.entrypoints)},
    }


def check_publication(processor, identity, request, *, cancel=None, progress=None):
    """Check publication: Capture snapshot and Plan output; return the run's ``DiagnosticReport``.

    No Generation, Current build or artifact store entry is created or changed.
    """
    try:
        return processor.plan(identity, requested=request.outputs, requests=request.requests(), cancel=cancel,
                              progress=progress)
    except PreflightError as error:
        return error.report


def has_errors(report, *, strict=False):
    levels = ('error', 'warning') if strict else ('error',)
    return any(d.severity in levels for d in (report.diagnostics if report else ()))


__all__ = ['GenerationRequest', 'PublicationOutcome', 'DiagnosticReport', 'build_fields', 'check_publication',
           'generate', 'has_errors', 'request_from_state']
