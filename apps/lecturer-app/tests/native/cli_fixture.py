"""A real ``NativeSelection`` over synthetic Publications, and helpers to run the command line."""
import io
import json
from contextlib import contextmanager
from types import SimpleNamespace
from unittest.mock import patch
from uuid import NAMESPACE_URL, uuid5

from app import cli
from app.logseq.native import PublicationIdentity
from app.logseq.selection import NativeSelection, SelectionOption

GRAPH = str(uuid5(NAMESPACE_URL, 'cli-fixture-graph'))
SESSION = SimpleNamespace(graph_uuid=GRAPH, graph_path='/graphs/logseq_db_Course Notes', version='2.0.2', epoch='e')


def page(title):
    return (str(uuid5(NAMESPACE_URL, 'page:' + title)), title)


def identity(title, suffix=''):
    return PublicationIdentity(GRAPH, str(uuid5(NAMESPACE_URL, 'publication:' + title + suffix)))


class Gateway:
    session = SESSION

    def assert_current(self, *args, **kwargs):
        pass


class Repository:
    def __init__(self, groups):
        self.gateway = Gateway()
        self._groups = groups

    def group_members(self, uuid, **_):
        members = self._groups[uuid]
        return SimpleNamespace(diagnostics=(), publications=[SimpleNamespace(identity=m) for m in members])


def selection(publications, groups=None):
    """``publications``: ``(title, outputs, ancestry titles or None, suffix)``; ``groups``: name -> titles."""
    options, by_title = {}, {}
    for entry in publications:
        title, outputs, ancestry, *rest = entry
        suffix = rest[0] if rest else ''
        ident = identity(title, suffix)
        path = None if ancestry is None else tuple(page(name) for name in ancestry)
        options[ident.key] = SelectionOption(ident, title, title, tuple(ancestry or ()), 'page', tuple(outputs), path,
                                             None if path is not None else 'NATIVE_PARENT_MISSING')
        by_title.setdefault(title, []).append(ident)
    # Duplicate titles get the picker's disambiguated labels.
    counts = {}
    for option in options.values():
        counts[option.title] = counts.get(option.title, 0) + 1
    for key, option in list(options.items()):
        if counts[option.title] > 1:
            options[key] = SelectionOption(option.identity, option.title + ' · ' + ' / '.join(option.breadcrumb),
                                           option.title, option.breadcrumb, option.object_kind, option.outputs,
                                           option.page_ancestry, option.hierarchy_error)
    group_members, group_options = {}, {}
    for name, titles in (groups or {}).items():
        ident = identity('group:' + name)
        group_members[ident.publication_uuid] = [by_title[title][0] for title in titles]
        group_options[ident.key] = SelectionOption(ident, name, name, (), 'page', (), ())
    value = NativeSelection(Repository(group_members))
    value.options, value.groups, value.session, value.members = options, group_options, SESSION, {}
    return value


def write_settings(tmp_path, extra=''):
    path = tmp_path / 'config.yaml'
    path.write_text(f'output-dir: {tmp_path / "out"}\nlogseq:\n  url: http://127.0.0.1:12315/api\n  token: '
                    f'secret-token\n{extra}')
    return path


@contextmanager
def connected(value, processor=None):
    """Patch the CLI composition: a connection with ``value`` and, if given, ``processor``."""
    from app.cli import composition
    connection = composition.Connection(Gateway(), SimpleNamespace(gateway=Gateway()), value)
    with patch.object(composition, 'connect', return_value=connection) as connect:
        patches = [patch(f'app.cli.commands.{name}.connect', return_value=connection)
                   for name in ('publications', 'generate', 'follow', 'environment')]
        if processor is not None:
            patches += [patch(f'app.cli.commands.{name}.processor', return_value=processor)
                        for name in ('generate', 'follow')]
        for item in patches:
            item.start()
        try:
            yield connect
        finally:
            for item in reversed(patches):
                item.stop()


def run(*argv, config, stdin=None):
    """Run the command line in-process: ``(exit code, stdout, stderr)``."""
    out, err = io.StringIO(), io.StringIO()
    with patch('sys.stdin', io.StringIO(stdin or '')):
        code = cli.main(['--config', str(config), *argv], stdout=out, stderr=err)
    return code, out.getvalue(), err.getvalue()


def run_json(*argv, config, stdin=None):
    code, out, err = run(*argv, '--format', 'json', config=config, stdin=stdin)
    lines = [line for line in out.splitlines() if line.strip()]
    assert len(lines) == 1, (out, err)
    return code, json.loads(lines[0]), err
