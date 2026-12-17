"""generate and check: Generate and Check publication from the command line."""
import json
import tempfile
from pathlib import Path

from app.application import generation
from app.application import selection as select
from app.application.diagnostics import readable_problems
from app.artifacts.current_build import BuildUpdateIncomplete
from app.logseq.gateway import GatewayError
from app.logseq.native import NativeDataError
from app.logseq.selection import NativeSelection

from ..composition import connect, processor
from ..output import FAILED, UNAVAILABLE, USAGE, CliError, Reply
from .publications import reference_error

OUTPUTS = {'presentation': ('presentation',), 'document': ('document',), 'both': ('presentation', 'document'),
           'none': ()}


def overrides(args):
    """Run-only settings overrides: never saved."""
    values = {}
    if getattr(args, 'output_dir', None):
        values['output-dir'] = Path(args.output_dir).expanduser().absolute()
    if getattr(args, 'artifact_root', None):
        values['artifact-root'] = Path(args.artifact_root).expanduser().absolute()
    if getattr(args, 'keep_generations', None) is not None:
        values['keep-generations'] = args.keep_generations
    if getattr(args, 'endpoint', None):
        values['endpoint'] = args.endpoint
    return values


def _usage(message, code='USAGE_ERROR'):
    return CliError(USAGE, code, message)


def selected_keys(args, selection):
    """The Lecture keys named by references, ``--group``, ``--parent`` or ``--all``, in order."""
    chosen = [bool(args.references), bool(args.group), bool(args.parent), bool(args.all)]
    if sum(chosen) != 1:
        raise _usage('Name Lectures, or use exactly one of --group, --parent and --all.')
    kind = args.type
    try:
        if args.references:
            return select.resolve_references(selection, args.references, kind)
        if args.group:
            key = select.group_keys(selection, args.group)
            members = selection.publications(None if kind == 'all' else kind, group_keys=[key])
            return members
        if args.parent:
            return select.keys_for_parent(selection, args.parent, 'presentation' if kind == 'all' else kind)
        return selection.publications(None if kind == 'all' else kind)
    except select.ReferenceNotResolved as error:
        raise reference_error(error) from None


def request(args, keys, catalog_check=None):
    """The ``GenerationRequest`` of the options; option combinations the desktop rejects are usage errors."""
    if args.theme and (args.presentation_theme or args.document_theme):
        raise _usage('Use --theme for both outputs, or --presentation-theme and --document-theme, not both.')
    if args.preset and args.app_preset:
        raise _usage('Choose either --preset or --app-preset.')
    outputs = OUTPUTS[args.outputs] if args.outputs else generation.TARGETS
    themes = {'presentation': args.theme or args.presentation_theme, 'document': args.theme or args.document_theme}
    templates = {'presentation': args.presentation_template, 'document': args.document_template}
    if catalog_check is not None:
        catalog_check(args)
    return generation.GenerationRequest(tuple(keys), outputs, themes, templates, args.preset or args.app_preset,
                                        changed_only=not getattr(args, 'force', False))


def _check_catalog(settings):
    def check(args):
        from app.application import catalog as catalog_use_cases
        from app.template_architecture import ArtifactType
        try:
            catalog = catalog_use_cases.discover(settings.template_roots)
        except (ValueError, OSError) as error:
            raise CliError(FAILED, 'CATALOG_INVALID', f'The template catalog cannot be read: {error}') from None
        wanted = ((args.theme, ArtifactType.THEME), (args.presentation_theme, ArtifactType.THEME),
                  (args.document_theme, ArtifactType.THEME), (args.presentation_template, ArtifactType.TEMPLATE),
                  (args.document_template, ArtifactType.TEMPLATE), (args.preset, ArtifactType.PRESET),
                  (args.app_preset, ArtifactType.PRESET))
        for artifact_id, kind in wanted:
            if artifact_id and (artifact_id, kind) not in catalog.manifests:
                raise _usage(f'The catalog has no {kind.value} with the ID {artifact_id}.', 'ARTIFACT_NOT_FOUND')
        if args.app_preset and not catalog.manifests[(args.app_preset, ArtifactType.PRESET)].is_app_preset:
            raise _usage(f'{args.app_preset} is a Preset, not an App Preset; use --preset.', 'APP_PRESET_REQUIRED')
    return check


def _failure(error):
    """``(status, code, message, report)`` of a failed export."""
    code = getattr(error, 'code', None) or 'EXPORT_FAILED'
    status = 'incomplete' if code == 'BUILD_UPDATE_INCOMPLETE' else 'failed'
    return status, code, str(error)[:3000], getattr(error, 'report', None)


def _publication_result(outcome, title, direct):
    item = {'key': outcome.key, 'title': title}
    if outcome.error is not None:
        status, code, message, report = _failure(outcome.error)
        item.update(status=status, code=code, message=message, problems=readable_problems(report),
                    diagnostics=report.to_dict() if report else None)
        return item
    result = outcome.result
    item.update(status='unchanged' if outcome.unchanged else 'committed', identity=outcome.key,
                **generation.build_fields(result, direct=direct), problems=readable_problems(result.report),
                diagnostics=result.report.to_dict())
    return item


def run(args, settings, console):
    if args.into and (len(args.references) != 1 or args.group or args.parent or args.all):
        raise _usage('--into takes exactly one Lecture reference.')
    if args.into and args.output_dir:
        raise _usage('Choose either --into or --output-dir.')
    if args.into and settings.effective.get('export', {}).get('keep-generations'):
        raise _usage('--into needs direct output; turn off Keep generation history for the run with '
                     '--no-keep-generations.', 'EXPLICIT_LOCATION_WITH_HISTORY')
    connection = connect(settings)
    selection = connection.selection
    keys = selected_keys(args, selection)
    if not keys:
        raise CliError(FAILED, 'NO_PUBLICATIONS_SELECTED', 'No Lecture matches the selection.')
    plan = request(args, keys, _check_catalog(settings))
    explicit = Path(args.into).expanduser().absolute() if args.into else None
    try:
        export = processor(settings, connection, explicit_directory=explicit)
    except (NativeDataError, ValueError) as error:
        raise CliError(USAGE, getattr(error, 'code', 'SETTINGS_INVALID'), str(error)) from None
    titles = {key: selection.options[key].title or selection.options[key].label for key in keys}

    def progress(_percent, message):
        console.progress(message)

    # Without --keep-going the first failure stops the run; Lectures before it keep their builds.
    outcomes = generation.generate(plan, export, label=lambda key: selection.option(key).label, progress=progress,
                                   keep_going=args.keep_going, record_failures=True, cancel=getattr(args, 'cancel', None))
    for outcome in outcomes:
        if isinstance(outcome.error, GatewayError):
            raise CliError(UNAVAILABLE, outcome.error.code, f'Logseq became unavailable: {outcome.error.code}.') from None
    publications = [_publication_result(outcome, titles[outcome.key], export.direct) for outcome in outcomes]
    if explicit is not None:
        for item in publications:
            if item.get('build'):
                item['build']['entrypoints'] = {k: str(Path(v).absolute()) for k, v in item['build']['entrypoints'].items()}
    statuses = {item['status'] for item in publications}
    status = 'incomplete' if 'incomplete' in statuses else 'failed' if 'failed' in statuses else 'ok'
    result = {'outputDirectory': None if explicit else str(settings.output_directory),
              'into': str(explicit) if explicit else None, 'publications': publications}
    problems = [problem for item in publications for problem in item.get('problems') or ()]
    text = []
    for item in publications:
        text.append(f"{item['title']}: {item['status']}" + (f" ({item['code']})" if item.get('code') else ''))
        if item.get('build'):
            text += [f'  {target}: {path}' for target, path in item['build']['entrypoints'].items()]
        if item.get('message') and not item.get('problems'):
            text.append('  ' + item['message'])
    if args.report:
        from ..output import envelope
        report = Path(args.report)
        report.parent.mkdir(parents=True, exist_ok=True)
        report.write_text(json.dumps(envelope('generate', status, result, problems=problems or None),
                                     ensure_ascii=False, indent=2, default=str) + '\n')
    return Reply(result, text, status=status, exit_code=0 if status == 'ok' else FAILED, problems=problems or None)


def check(args, settings, console):
    connection = connect(settings)
    selection = connection.selection
    keys = selected_keys(args, selection)
    if not keys:
        raise CliError(FAILED, 'NO_PUBLICATIONS_SELECTED', 'No Lecture matches the selection.')
    plan = request(args, keys, _check_catalog(settings))
    publications = []
    # Check publication writes nothing to the output or artifact store; caches go to a scratch root.
    with tempfile.TemporaryDirectory(prefix='lecturer-check-') as scratch:
        export = processor(settings, connection, artifact_root=Path(scratch) / 'artifacts')
        export.publisher.build_writer = None
        for key in keys:
            option = selection.option(key)
            console.progress('Checking ' + option.label)
            try:
                report = generation.check_publication(export, NativeSelection.identity(key), plan,
                                                      progress=console.progress)
                failed = None
            except (NativeDataError, OSError, ValueError) as error:
                report, failed = getattr(error, 'report', None), error
            problems = readable_problems(report)
            item = {'key': key, 'title': option.title or option.label, 'problems': problems,
                    'diagnostics': report.to_dict() if report else None,
                    'status': 'failed' if failed else 'problems' if generation.has_errors(report, strict=args.strict) else 'ok'}
            if failed:
                item.update(code=getattr(failed, 'code', 'CHECK_FAILED'), message=str(failed)[:3000])
            publications.append(item)
    statuses = {item['status'] for item in publications}
    status = 'failed' if 'failed' in statuses else 'problems' if 'problems' in statuses else 'ok'
    problems = [problem for item in publications for problem in item['problems']]
    text = [f"{item['title']}: " + {'ok': 'no problems', 'problems': 'problems found', 'failed': 'check failed'}[item['status']]
            + (f" ({item['code']})" if item.get('code') else '') for item in publications]
    return Reply({'publications': publications}, text, status=status, exit_code=0 if status == 'ok' else FAILED,
                 problems=problems or None)


__all__ = ['check', 'overrides', 'run', 'BuildUpdateIncomplete']
