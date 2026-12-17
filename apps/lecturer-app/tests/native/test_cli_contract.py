"""V11: one JSON document per command, documented exit codes, no secrets in any output."""
import pytest

from cli_fixture import connected, run, run_json, selection, write_settings

OFFLINE = [('paths',), ('version',), ('settings', 'show'), ('themes', 'list'), ('templates', 'list'),
           ('presets', 'list'), ('app-presets', 'list'), ('outputs', 'list'), ('catalog', 'show', 'suite-default'),
           ('outputs', 'collect', '--dry-run')]


@pytest.mark.parametrize('argv', OFFLINE)
def test_offline_commands_print_one_versioned_document(tmp_path, argv):
    path = write_settings(tmp_path)
    path.write_text(path.read_text().replace('127.0.0.1:12315', '127.0.0.1:9'))
    code, data, err = run_json(*argv, config=path)
    assert data['schema'] == 'logseq-lecturer/cli-v1' and data['command'] == ' '.join(a for a in argv if not a.startswith('-') and a != 'suite-default')
    assert code == 0 and data['status'] == 'ok'
    assert 'secret-token' not in str(data) and 'secret-token' not in err


def test_unreachable_logseq_exits_3_without_the_token(tmp_path):
    path = write_settings(tmp_path)
    path.write_text(path.read_text().replace('127.0.0.1:12315', '127.0.0.1:9'))
    for argv in (('publications', 'list'), ('status',), ('generate', 'Intro'), ('version', '--check')):
        code, data, err = run_json(*argv, config=path)
        assert code == 3, argv
        assert 'secret-token' not in str(data) + err


def test_usage_error_is_a_json_document_with_exit_2(tmp_path):
    code, data, _ = run_json('publications', 'list', '--type', 'slides', config=write_settings(tmp_path))
    assert code == 2 and data['status'] == 'failed' and data['error']['code'] == 'USAGE_ERROR'


def test_text_output_needs_no_tools(tmp_path):
    graph = selection([('Intro', ('presentation',), ('Courses',))])
    with connected(graph):
        code, out, _ = run('publications', 'list', config=write_settings(tmp_path))
    assert code == 0 and out.splitlines()[0].split() == ['TITLE', 'OUTPUTS', 'PARENT', 'KEY']
    assert 'Intro' in out and 'Courses' in out


def test_version_flag_prints_one_line(tmp_path):
    code, out, _ = run('--version', config=write_settings(tmp_path))
    assert code == 0 and out.strip().startswith('Logseq Lecturer ')
