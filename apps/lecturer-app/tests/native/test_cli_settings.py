"""V9: settings resolution, validated atomic changes and the desktop validators."""
import os

import pytest
import yaml

from app.application import settings
from cli_fixture import run, run_json, write_settings


def test_precedence_of_option_environment_and_desktop_file(tmp_path, monkeypatch):
    desktop = tmp_path / 'desktop'
    monkeypatch.setattr(settings, 'default_file', lambda: desktop / 'config.yaml')
    environment = tmp_path / 'env.yaml'
    option = tmp_path / 'option.yaml'
    assert settings.settings_file(None, {}) == (desktop / 'config.yaml', False)
    assert settings.settings_file(None, {settings.CONFIG_ENV: str(environment)}) == (environment, True)
    assert settings.settings_file(str(option), {settings.CONFIG_ENV: str(environment)}) == (option, True)


def test_missing_default_file_means_defaults_and_missing_named_file_is_a_usage_error(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    monkeypatch.setattr(settings, 'default_file', lambda: tmp_path / 'nowhere' / 'config.yaml')
    loaded = settings.load(None, environ={})
    assert loaded.output_directory == tmp_path / 'output'
    assert not (tmp_path / 'nowhere').exists()
    with pytest.raises(settings.SettingsError):
        settings.load(str(tmp_path / 'missing.yaml'), environ={})


def test_token_comes_from_the_named_environment_variable(tmp_path):
    path = write_settings(tmp_path)
    assert settings.load(str(path), environ={}).endpoint[1] == 'secret-token'
    assert settings.load(str(path), environ={'LOGSEQ_API_TOKEN': 'env'}).endpoint[1] == 'env'
    assert settings.load(str(path), environ={'CI_TOKEN': 'ci'}, token_env='CI_TOKEN').endpoint[1] == 'ci'


def test_invalid_setting_fails_naming_the_key_and_creates_nothing(tmp_path):
    path = write_settings(tmp_path, 'output-layout:\n  hierarchy-depth: 500\n')
    code, data, _ = run_json('generate', 'Intro', config=path)
    assert code == 2 and data['result']['key'] == 'output-layout.hierarchy-depth'
    assert not (tmp_path / 'out').exists()


def test_set_rejects_out_of_range_values_without_changing_the_file(tmp_path):
    path = write_settings(tmp_path)
    before = path.read_bytes()
    for key, value in (('output-layout.hierarchy-depth', '500'), ('no.such', '1'), ('export.keep-generations', 'maybe'),
                       ('appearance.colour-scheme', 'purple'), ('logseq.url', 'ftp://example/api')):
        code, _, err = run('settings', 'set', key, value, config=path)
        assert code == 2, (key, err)
        assert path.read_bytes() == before


def test_set_and_unset_keep_other_keys_and_the_desktop_reads_the_value(tmp_path):
    from app.config import YamlConfig
    path = write_settings(tmp_path, 'watcher:\n  poll-interval-ms: 500\n')
    assert run('settings', 'set', 'output-dir', '/srv/out', config=path)[0] == 0
    raw = yaml.safe_load(path.read_text())
    assert raw['output-dir'] == '/srv/out' and raw['watcher'] == {'poll-interval-ms': 500}
    assert raw['logseq']['token'] == 'secret-token'
    assert YamlConfig(str(path), tolerate_errors=True).config['output-dir'] == '/srv/out'
    assert run('settings', 'set', 'watcher.debounce-delay-ms', '10', config=path)[0] == 0
    assert yaml.safe_load(path.read_text())['watcher']['debounce-delay-ms'] == 50
    assert run('settings', 'unset', 'output-dir', config=path)[0] == 0
    assert 'output-dir' not in yaml.safe_load(path.read_text())


def test_token_is_read_from_standard_input_and_masked(tmp_path):
    path = write_settings(tmp_path)
    code, out, _ = run('settings', 'set', 'logseq.token', '-', config=path, stdin='new-token\n')
    assert code == 0 and 'new-token' not in out
    assert yaml.safe_load(path.read_text())['logseq']['token'] == 'new-token'
    for argv in (('settings', 'show'), ('settings', 'get', 'logseq.token'), ('settings', 'get', 'logseq')):
        assert 'new-token' not in run(*argv, config=path)[1]


def test_settings_writes_are_atomic(tmp_path, monkeypatch):
    path = write_settings(tmp_path)
    replaced = []
    original = os.replace
    monkeypatch.setattr(os, 'replace', lambda a, b: replaced.append((a, b)) or original(a, b))
    settings.set_value(path, 'output-dir', '/srv/out')
    assert replaced and replaced[-1][1] == path and replaced[-1][0] != path


def test_desktop_and_command_line_share_the_layout_rule():
    assert settings.layout_error({'include-graph-name': True, 'hierarchy-depth': 128}) is None
    assert settings.layout_error({'include-graph-name': True, 'hierarchy-depth': 129})
    assert settings.clamp_watcher('poll-interval-ms', 20) == 100
