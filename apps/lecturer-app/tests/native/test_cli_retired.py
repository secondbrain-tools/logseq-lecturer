"""V10: export and collect only name their replacement and exit 2."""
import io
from unittest.mock import patch

from app import cli


def run(*argv):
    out, err = io.StringIO(), io.StringIO()
    with patch('app.cli.composition.connect') as connect:
        code = cli.main(list(argv), stdout=out, stderr=err)
    return code, out.getvalue(), err.getvalue(), connect


def test_export_names_the_equivalent_generate_command(tmp_path):
    code, out, err, connect = run('export', '--graph', 'G', '--publication', 'P', '--artifact-root', 'R')
    assert code == 2 and out == '' and not connect.called
    assert 'generate G/P --artifact-root R --force --format json' in err
    assert not list(tmp_path.iterdir())


def test_export_maps_targets_changed_only_and_templates():
    code, _, err, _ = run('export', '--graph', 'G', '--publication', 'P', '--artifact-root', 'R', '--targets',
                          'presentation', '--changed-only', '--templates', '/t', '--theme', 'campus')
    assert code == 2
    assert 'generate G/P --artifact-root R --theme campus --outputs presentation --format json' in err
    assert 'templates.root-directories' in err


def test_collect_names_outputs_collect():
    code, out, err, _ = run('collect', '--artifact-root', 'R', '--keep', '5')
    assert code == 2 and out == ''
    assert 'outputs collect --keep 5 --artifact-root R' in err


def test_help_lists_only_current_commands(capsys):
    try:
        cli.main(['--help'])
    except SystemExit:
        pass
    commands = [line.split()[0] for line in capsys.readouterr().out.splitlines() if line.startswith('    ')]
    assert 'generate' in commands and 'outputs' in commands
    assert 'export' not in commands and 'collect' not in commands and '==SUPPRESS==' not in commands


def test_global_options_before_the_retired_command_move_in_front_of_the_replacement():
    code, out, err, connect = run('--config', '/c.yaml', 'export', '--endpoint', 'http://h/api', '--graph', 'G',
                                  '--publication', 'P')
    assert code == 2 and out == '' and not connect.called
    assert 'Use: logseq-lecturer --config /c.yaml --endpoint http://h/api generate G/P --force --format json' in err
