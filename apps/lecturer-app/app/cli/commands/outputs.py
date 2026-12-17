"""outputs list/show and outputs collect."""
from dataclasses import asdict

from app.application import outputs as outputs_use_cases
from app.artifacts.models import ArtifactStore
from app.artifacts.published import reader
from app.config import output_filename_max_length

from ..output import FAILED, REFERENCE, USAGE, CliError, Reply, table


def _store(settings):
    return ArtifactStore(publisher=reader(settings.artifact_root, settings.output_directory))


def _entries(settings, include_hidden):
    store = _store(settings)
    return outputs_use_cases.entries(store, include_hidden=include_hidden,
                                     max_name_length=output_filename_max_length(settings.effective)), store


def list_outputs(args, settings, console):
    entries, store = _entries(settings, args.all)
    text = table([(e['name'], e['type'], e['updated'], e['status'] + (' (removed from list)' if e['hidden'] else ''),
                   e['directory']) for e in entries], ('NAME', 'TYPE', 'UPDATED', 'STATUS', 'DIRECTORY')) \
        if entries else ['No artifacts yet. Generated presentations and documents appear here.']
    return Reply({'outputDirectory': str(settings.output_directory), 'entries': entries},
                 text, diagnostics=store.diagnostics or None)


def show_output(args, settings, console):
    entries, _ = _entries(settings, True)
    wanted = args.reference.strip()
    found = [e for e in entries if e['key'] == wanted or e['key'].endswith('/' + wanted)]
    if not found:
        found = [e for e in entries if ' '.join(e['title'].split()).casefold() == ' '.join(wanted.split()).casefold()]
    if len(found) != 1:
        code = 'PUBLICATION_NOT_FOUND' if not found else 'PUBLICATION_AMBIGUOUS'
        raise CliError(REFERENCE, code, f'No single Current build matches “{wanted}”.',
                       result={'reference': wanted, 'candidates': [e['key'] for e in found]})
    entry = found[0]
    text = [f"Name: {entry['title']}", f"Key: {entry['key']}", f"Type: {entry['type']}",
            f"Updated: {entry['updated']}", f"Status: {entry['status']}", f"Directory: {entry['directory']}"]
    text += [f'{target}: {path}' for target, path in entry['entrypoints'].items()]
    return Reply(entry, text)


def collect(args, settings, console):
    from app.artifacts.retention import ArtifactRetention
    publisher = reader(settings.artifact_root)
    try:
        retention = ArtifactRetention(publisher, keep=args.keep, grace_seconds=args.grace_seconds, dry_run=args.dry_run)
    except ValueError as error:
        raise CliError(USAGE, str(error), '--keep must be 1 or more and --grace-seconds 0 or more.') from None
    result = asdict(retention.collect())
    result['status'] = 'busy' if result['busy'] else 'held' if result['diagnostics'] else 'collected'
    result['dryRun'] = args.dry_run
    result['removed'] = {'generations': len(result['generations']), 'staging': len(result['staging']),
                         'cache': len(result['cache'])}
    result['retained'] = {'protectedGenerations': len(result['protected'])}
    verb = 'Would remove' if args.dry_run else 'Removed'
    text = [f"Collection: {result['status']}",
            f"{verb} {len(result['generations'])} generations, {len(result['staging'])} staging folders and "
            f"{len(result['cache'])} cache objects; kept {len(result['protected'])} generations."]
    text += [f'Held: {code}' for code in result['diagnostics']]
    ok = result['status'] == 'collected'
    return Reply(result, text, status='ok' if ok else 'failed', exit_code=0 if ok else FAILED)
