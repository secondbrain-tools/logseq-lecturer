"""publications list/show and groups list: Select presentations from the command line."""
from app.application import selection as select
from app.logseq.selection import NativeSelection

from ..composition import connect
from ..output import REFERENCE, CliError, Reply, table


def reference_error(error):
    candidates = [row.data() if hasattr(row, 'data') else row for row in error.candidates]
    return CliError(REFERENCE, error.code, str(error), result={'reference': str(error.reference),
                                                              'candidates': candidates})


def _path(row):
    if row.parent_path is None:
        return '(unresolved parent)'
    return ' › '.join(row.parent_path) or '(top level)'


def _outputs(outputs):
    names = {'presentation': 'Slides', 'document': 'PDF'}
    return ', '.join(names.get(output, output) for output in outputs) or 'none'


def list_publications(args, settings, console):
    connection = connect(settings)
    selection = connection.selection
    if args.by_parent:
        kind = 'presentation' if args.type == 'all' else args.type
        groups = select.group_by_parent(selection, kind, args.search or '')
        tree = select.tree_data(groups, selection)
        lines = []

        def walk(nodes, depth):
            for node in nodes:
                lines.append('  ' * depth + node['title'] + '/')
                for row in node['publications']:
                    lines.append('  ' * (depth + 1) + f"{row['label']}  [{row['key']}]")
                walk(node['groups'], depth + 1)
        walk(tree, 0)
        return Reply({'type': kind, 'groups': tree}, lines or ['No Lectures.'])
    rows = select.list_publications(selection, args.type, args.search or '')
    text = table([(row.label, _outputs(row.outputs), _path(row), row.key) for row in rows],
                 ('TITLE', 'OUTPUTS', 'PARENT', 'KEY')) if rows else ['No Lectures.']
    return Reply({'type': args.type, 'publications': [row.data() for row in rows]}, text)


def show_publication(args, settings, console):
    connection = connect(settings)
    selection = connection.selection
    try:
        key = select.resolve_reference(selection, args.reference)
    except select.ReferenceNotResolved as error:
        raise reference_error(error) from None
    row = next(r for r in select.list_publications(selection) if r.key == key)
    groups = [group['title'] for group in select.list_groups(selection)
              if any(member.get('key') == key for member in group['members'])]
    build = current_build(settings, key)
    result = {**row.data(), 'groups': groups, 'currentBuild': build}
    text = [f'Title: {row.title}', f'Key: {key}', f'Outputs: {_outputs(row.outputs)}', f'Parent: {_path(row)}',
            'Lecture Groups: ' + (', '.join(groups) or 'none')]
    if build:
        text += [f'Current build: {build["directory"]}'] + [f'  {target}: {path}' for target, path in build['entrypoints'].items()]
    else:
        text.append('Current build: none in ' + str(settings.output_directory))
    return Reply(result, text)


def current_build(settings, key):
    """The Current build of ``key`` in the effective output directory, read without a connection."""
    from app.artifacts.published import reader
    publisher = reader(settings.artifact_root, settings.output_directory)
    try:
        output = publisher.published(NativeSelection.identity(key), verify_files=False)
    except (OSError, ValueError, KeyError):
        return None
    if output is None or output.build is None:
        return None
    return {'directory': str(output.build.directory), 'entrypoints': dict(output.build.entrypoints),
            'revision': output.pointer['revision']}


def list_groups(args, settings, console):
    connection = connect(settings)
    groups = select.list_groups(connection.selection)
    text = []
    for group in groups:
        text.append(f"{group['title']}  [{group['key']}]")
        text += [f"  {member.get('label', member['key'])}" for member in group['members']]
    return Reply({'groups': groups}, text or ['No Lecture Groups.'])
