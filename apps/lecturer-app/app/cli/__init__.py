"""The logseq-lecturer command line: a driving adapter over ``app.application`` (ADR-suite-014).

Without a command it starts the desktop app. Every command reads the desktop settings file unless
``--config`` or ``LOGSEQ_LECTURER_CONFIG`` names another, prints text or one ``cli-v1`` JSON
document, and exits 0 success, 1 failed or problems, 2 usage or settings, 3 Logseq unavailable,
4 reference not found or ambiguous.
"""
import argparse
import sys

from .output import FAILED, USAGE, CliError, Console

GLOBAL_HELP = 'Use the settings of the desktop app unless --config or LOGSEQ_LECTURER_CONFIG names another file.'
RETIRED = ('export', 'collect')
HELPERS = ('presentation-server', 'presentation-webview')


class _Parser(argparse.ArgumentParser):
    def error(self, message):
        raise CliError(USAGE, 'USAGE_ERROR', f'{self.prog}: {message}')


def _format(parser, suppress=False):
    default = argparse.SUPPRESS if suppress else 'text'
    parser.add_argument('--format', choices=('text', 'json'), default=default,
                        help='text for people (default) or one JSON document for programs')
    parser.add_argument('--quiet', action='store_true', default=argparse.SUPPRESS if suppress else False,
                        help='no progress lines on standard error')


def _selection(parser, *, placement=True, force=True):
    parser.add_argument('references', nargs='*', metavar='REF',
                        help='Lecture key, Lecture UUID, title or parent path/title')
    parser.add_argument('--group', help='the members of a curated Lecture Group')
    parser.add_argument('--parent', help='the Lectures under a parent page path, e.g. "Courses/Software Design"')
    parser.add_argument('--all', action='store_true', help='every eligible Lecture of --type')
    parser.add_argument('--type', choices=('presentation', 'document', 'all'), default='all')
    parser.add_argument('--outputs', choices=('presentation', 'document', 'both', 'none'),
                        help='outputs to build (default: the enabled outputs)')
    parser.add_argument('--theme', help='Theme ID for both outputs')
    parser.add_argument('--presentation-theme')
    parser.add_argument('--document-theme')
    parser.add_argument('--presentation-template')
    parser.add_argument('--document-template')
    parser.add_argument('--preset', help='Preset ID')
    parser.add_argument('--app-preset', help='App Preset ID')
    if placement:
        parser.add_argument('--output-dir', help='parent of builds/ for this run (default: the settings)')
        parser.add_argument('--artifact-root', help='artifact store for this run (default: the settings)')
        history = parser.add_mutually_exclusive_group()
        history.add_argument('--keep-generations', dest='keep_generations', action='store_true', default=None)
        history.add_argument('--no-keep-generations', dest='keep_generations', action='store_false')
    if force:
        parser.add_argument('--force', action='store_true', help='full run instead of an incremental one')


def build_parser():
    parser = _Parser(prog='logseq-lecturer', description='Logseq Lecturer. Without a command, start the desktop app.',
                     epilog=GLOBAL_HELP)
    parser.add_argument('--version', action='store_true', help='print the application name and version')
    parser.add_argument('--config', help='settings file (default: the desktop settings file)')
    parser.add_argument('--endpoint', help='Logseq HTTP API URL for this run')
    parser.add_argument('--token-env', default='LOGSEQ_API_TOKEN',
                        help='environment variable with the Logseq API token (default: LOGSEQ_API_TOKEN)')
    _format(parser)
    commands = parser.add_subparsers(dest='command', metavar='COMMAND', parser_class=_Parser)

    def add(name, function, help_text, **kwargs):
        sub = commands.add_parser(name, help=help_text, description=help_text, **kwargs)
        _format(sub, suppress=True)
        sub.set_defaults(handler=function, command_name=name)
        return sub

    def group(name, help_text):
        sub = commands.add_parser(name, help=help_text, description=help_text)
        return sub.add_subparsers(dest='subcommand', metavar='SUBCOMMAND', required=True, parser_class=_Parser)

    def add_to(subparsers, prefix, name, function, help_text):
        sub = subparsers.add_parser(name, help=help_text, description=help_text)
        _format(sub, suppress=True)
        sub.set_defaults(handler=function, command_name=f'{prefix} {name}')
        return sub

    from .commands import catalog, environment, follow, generate, outputs, publications, settings

    sub = add('version', environment.version, 'report component versions and the graph schema state')
    sub.add_argument('--check', action='store_true', help='exit 1 when the plugin or graph schema does not match')
    sub.set_defaults(short=False)
    add('status', environment.status, 'report the Logseq connection and the output directory')
    add('paths', environment.paths, 'report every path the app uses')

    pubs = group('publications', 'list and show Lectures')
    sub = add_to(pubs, 'publications', 'list', publications.list_publications, 'list eligible Lectures')
    sub.add_argument('--type', choices=('presentation', 'document', 'all'), default='all')
    sub.add_argument('--search', help='show Lectures whose label contains this text')
    sub.add_argument('--by-parent', action='store_true', help='group by parent page as the desktop view does')
    sub = add_to(pubs, 'publications', 'show', publications.show_publication, 'show one Lecture')
    sub.add_argument('reference', metavar='REF')
    groups = group('groups', 'list curated Lecture Groups')
    add_to(groups, 'groups', 'list', publications.list_groups, 'list Lecture Groups and their members')

    for kind, help_text in (('templates', 'Templates'), ('themes', 'Themes'), ('presets', 'Presets'),
                            ('app-presets', 'App Presets')):
        kinds = group(kind, f'query {help_text}')
        sub = add_to(kinds, kind, 'list', catalog.list_kind(kind), f'list {help_text} of the effective catalog')
        sub.add_argument('--output', choices=('presentation', 'document'))
        if kind == 'templates':
            sub = add_to(kinds, kind, 'copy', catalog.copy, 'copy a bundled Template (Copy template)')
            sub.add_argument('source_id', metavar='SOURCE_ID')
            sub.add_argument('new_id', metavar='NEW_ID')
            sub.add_argument('--to', required=True, metavar='DIR')
            sub.add_argument('--add-root', action='store_true',
                             help='add DIR to the template roots alongside the built-ins')
    cat = group('catalog', 'show catalog artifacts')
    sub = add_to(cat, 'catalog', 'show', catalog.show, 'show one artifact')
    sub.add_argument('id', metavar='ID')

    sub = add('generate', generate.run, 'generate Lectures (incremental unless --force)')
    _selection(sub)
    sub.add_argument('--into', metavar='DIR', help='Explicit build location for one Lecture')
    sub.add_argument('--keep-going', action='store_true', help='continue after a failed Lecture')
    sub.add_argument('--report', metavar='FILE', help='also write the JSON result to FILE')
    sub = add('check', generate.check, 'check Lectures without writing output')
    _selection(sub, placement=False, force=False)
    sub.add_argument('--strict', action='store_true', help='also fail on warnings')
    sub = add('watch', follow.watch, 'regenerate after each change until interrupted')
    _selection(sub, force=False)
    sub = add('preview', follow.preview, 'serve a live Preview until interrupted')
    sub.add_argument('reference', metavar='REF')
    sub.add_argument('--host')
    sub.add_argument('--port', type=int)
    sub.add_argument('--open', action='store_true', help='open the URL in the system browser')

    out = group('outputs', 'list and collect output')
    sub = add_to(out, 'outputs', 'list', outputs.list_outputs, 'list Current builds like the Artifacts tab')
    sub.add_argument('--all', action='store_true', help='include entries removed from the list')
    sub.add_argument('--output-dir')
    sub.add_argument('--artifact-root')
    sub = add_to(out, 'outputs', 'show', outputs.show_output, 'show one Current build')
    sub.add_argument('reference', metavar='REF')
    sub.add_argument('--output-dir')
    sub.add_argument('--artifact-root')
    sub = add_to(out, 'outputs', 'collect', outputs.collect, 'collect unreferenced owned artifacts')
    sub.add_argument('--keep', type=int, default=3)
    sub.add_argument('--grace-seconds', type=float, default=3600)
    sub.add_argument('--dry-run', action='store_true', help='report what would be removed')
    sub.add_argument('--artifact-root')

    conf = group('settings', 'read and change settings')
    add_to(conf, 'settings', 'show', settings.show, 'print the settings with the token masked')
    sub = add_to(conf, 'settings', 'get', settings.get, 'print one value')
    sub.add_argument('key', metavar='KEY')
    sub = add_to(conf, 'settings', 'set', settings.set_, 'validate and save one value ("-" reads standard input)')
    sub.add_argument('key', metavar='KEY')
    sub.add_argument('value', metavar='VALUE')
    sub = add_to(conf, 'settings', 'unset', settings.unset, 'remove one value so its default applies')
    sub.add_argument('key', metavar='KEY')
    return parser


def _wanted_format(argv):
    for index, argument in enumerate(argv):
        if argument == '--format' and index + 1 < len(argv):
            return argv[index + 1]
        if argument.startswith('--format='):
            return argument.split('=', 1)[1]
    return 'text'


GLOBAL_VALUES = ('--config', '--endpoint', '--token-env', '--format')


def _command_name(argv):
    """The first command word, skipping global options and their values."""
    skip = False
    for argument in argv:
        if skip:
            skip = False
        elif argument in GLOBAL_VALUES:
            skip = True
        elif not argument.startswith('-'):
            return argument
    return None


def main(argv=None, *, stdout=None, stderr=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    first = _command_name(argv)
    if first in HELPERS:
        rest = argv[argv.index(first) + 1:]
        if first == 'presentation-server':
            from app.presentation.server_process import main as helper
        else:
            from app.presentation.webview_process import main as helper
        return helper(rest)
    if first in RETIRED:
        from .retired import main as retired
        index = argv.index(first)
        return retired(first, argv[:index] + argv[index + 1:], stderr=stderr)
    if not argv:
        from app.gui import PresentationApp
        PresentationApp().run()
        return 0
    fmt = _wanted_format(argv)
    console = Console(fmt if fmt in ('text', 'json') else 'text', stdout=stdout, stderr=stderr)
    command = first or 'logseq-lecturer'
    try:
        parser = build_parser()
        try:
            args = parser.parse_args(argv)
        except SystemExit as exit_:
            return exit_.code if isinstance(exit_.code, int) else USAGE
        console.format, console.quiet = args.format, args.quiet
        if args.version and not getattr(args, 'command', None):
            from app.application.environment import APP_NAME, app_version
            print(f'{APP_NAME} {app_version()}', file=console.stdout)
            return 0
        if not getattr(args, 'handler', None):
            parser.print_help(console.stderr)
            return USAGE
        command = args.command_name
        from .commands.generate import overrides
        from .composition import load_settings
        settings = load_settings(args, overrides(args))
        reply = args.handler(args, settings, console)
        return console.emit(command, reply)
    except CliError as error:
        return console.fail(command, error)
    except KeyboardInterrupt:
        return 130
    except Exception as error:  # an unexpected failure still yields one result document
        code = getattr(error, 'code', None) or type(error).__name__
        return console.fail(command, CliError(FAILED, str(code), str(error)[:3000] or str(code)))
