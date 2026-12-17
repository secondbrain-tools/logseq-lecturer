"""``export`` and ``collect`` are retired: they only name the replacement and exit 2 (ADR-suite-014)."""
import shlex
import sys

from .output import USAGE


def _value(arguments, name):
    for index, argument in enumerate(arguments):
        if argument == name and index + 1 < len(arguments):
            return arguments[index + 1]
        if argument.startswith(name + '='):
            return argument.split('=', 1)[1]
    return None


GLOBAL = ('--config', '--endpoint', '--token-env')


def replacement(command, arguments):
    """The equivalent command line of a former ``export`` or ``collect`` invocation.

    Connection and settings options become global options in front of the command.
    """
    prefix = []
    for name in GLOBAL:
        if (value := _value(arguments, name)) is not None:
            prefix += [name, value]
    parts, notes = _command(command, arguments)
    return prefix + parts, notes


def _command(command, arguments):
    if command == 'collect':
        parts = ['outputs', 'collect']
        for name in ('--keep', '--grace-seconds', '--artifact-root'):
            if (value := _value(arguments, name)) is not None:
                parts += [name, value]
        return parts, []
    graph, publication = _value(arguments, '--graph'), _value(arguments, '--publication')
    parts = ['generate', f'{graph or "GRAPH"}/{publication or "PUBLICATION"}']
    notes = []
    for old, new in (('--artifact-root', '--artifact-root'), ('--output-dir', '--output-dir'), ('--theme', '--theme'),
                     ('--preset', '--preset'), ('--presentation-template', '--presentation-template'),
                     ('--document-template', '--document-template'), ('--report', '--report')):
        if (value := _value(arguments, old)) is not None:
            parts += [new, value]
    targets = _value(arguments, '--targets')
    if targets is not None:
        chosen = [t for t in targets.split(',') if t]
        parts += ['--outputs', 'both' if set(chosen) == {'presentation', 'document'} else chosen[0] if chosen else 'none']
    if '--changed-only' not in arguments:
        parts.append('--force')
    if '--templates' in arguments or any(a.startswith('--templates=') for a in arguments):
        notes.append('Set template roots with `settings set templates.root-directories` instead of --templates.')
    parts += ['--format', 'json']
    return parts, notes


def main(command, arguments, stderr=None):
    stderr = stderr or sys.stderr
    parts, notes = replacement(command, arguments)
    print(f'logseq-lecturer {command} is retired. Use: logseq-lecturer ' + ' '.join(shlex.quote(p) for p in parts),
          file=stderr)
    for note in notes:
        print(note, file=stderr)
    return USAGE
