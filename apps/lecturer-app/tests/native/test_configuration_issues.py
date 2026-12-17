"""Structured configuration issues and revalidation (resolve-main-window-critique, task 4.3; critique 2, N19)."""
import pytest

from app.config import ConfigurationIssue, YamlConfig


def _config(tmp_path, text):
    path = tmp_path / 'config.yaml'
    path.write_text(text)
    return YamlConfig(path, tolerate_errors=True), path


def test_a_wrong_value_names_the_setting_and_the_session_value(tmp_path):
    config, _path = _config(tmp_path, 'output-dir: 5\n')
    assert config.issues == [ConfigurationIssue(
        'output-dir', 'The default output folder “5” is not a folder name; this session uses “output”.', 'output')]
    # The Log keeps the technical sentence.
    assert config.startup_issues == ['Invalid configuration value for output-dir; using its default for this session.']


@pytest.mark.parametrize('text, key, page', [
    ('logseq: {url: invalid}', 'logseq', 'connection'),
    ('templates: {root-directories: [/missing/custom]}', 'templates', 'templates'),
    ('watcher: bad', 'watcher', 'auto-generate'),
    ('templates: [broken', None, 'connection'),
])
def test_each_issue_leads_to_its_settings_page(tmp_path, monkeypatch, text, key, page):
    monkeypatch.chdir(tmp_path)
    config, _path = _config(tmp_path, text)
    assert config.issues
    assert (config.issues[0].key, config.issues[0].page) == (key, page)
    assert all(issue.message[0].isupper() and issue.message.endswith('.') for issue in config.issues)
    assert len(config.issues) == len(config.startup_issues)


def test_revalidate_checks_the_saved_file_and_keeps_the_loaded_configuration(tmp_path):
    config, path = _config(tmp_path, 'output-dir: 5\n')
    loaded = config.config
    assert [issue.key for issue in config.revalidate()] == ['output-dir']
    path.write_text('output-dir: /srv/lectures\n')
    assert config.revalidate() == []
    assert config.config is loaded and config.config['output-dir'] == 'output'
    assert [issue.key for issue in config.issues] == ['output-dir']


def test_an_issue_from_text_keeps_the_page_mapping():
    issue = ConfigurationIssue.from_text('Invalid template catalog: missing. Using bundled artifacts for this session.')
    assert issue == ConfigurationIssue(None, 'Invalid template catalog: missing. Using bundled artifacts for this session.',
                                       'templates')


# --------------------------------------------------------------- add-dark-colour-scheme, task 4.1

@pytest.mark.parametrize('text', ['appearance: {colour-scheme: blue}\n', 'appearance: {colour-scheme: 5}\n'])
def test_an_unknown_colour_scheme_becomes_an_issue_on_the_appearance_page(tmp_path, text):
    config, _path = _config(tmp_path, text)
    assert [(issue.key, issue.page) for issue in config.issues] == [('colour-scheme', 'appearance')]
    message = config.issues[0].message
    assert message.startswith('The colour scheme “') and message.endswith('this session uses Match system.')
    assert config.colour_scheme() == 'system'


@pytest.mark.parametrize('value', ['system', 'light', 'dark'])
def test_valid_colour_schemes_are_kept(tmp_path, value):
    config, _path = _config(tmp_path, f'appearance: {{colour-scheme: {value}}}\n')
    assert config.issues == []
    assert config.colour_scheme() == value


def test_without_the_setting_the_colour_scheme_matches_the_system(tmp_path):
    config, _path = _config(tmp_path, 'output-dir: lectures\n')
    assert config.colour_scheme() == 'system'


# --------------------------------------------------------------- add-tray-icon, task 3.1

def test_tray_settings_default_to_icon_on_minimize_off_and_problems_on(tmp_path):
    config, _path = _config(tmp_path, 'appearance: {colour-scheme: dark}\n')
    assert (config.flag('tray-icon'), config.flag('minimize-to-tray'), config.flag('show-window-on-problems')) == \
        (True, False, True)


def test_tray_settings_are_kept_and_set(tmp_path):
    config, _path = _config(tmp_path, 'appearance: {tray-icon: false, minimize-to-tray: true}\n'
                                      'auto-generate: {show-window-on-problems: false}\n')
    assert config.issues == []
    assert (config.flag('tray-icon'), config.flag('minimize-to-tray'), config.flag('show-window-on-problems')) == \
        (False, True, False)
    config.set_flag('show-window-on-problems', True)
    assert config.config['auto-generate'] == {'show-window-on-problems': True}


@pytest.mark.parametrize('text, key, page, label, session', [
    ('appearance: {tray-icon: maybe}\n', 'tray-icon', 'appearance', 'Show an icon in the system tray', 'on'),
    ('appearance: {minimize-to-tray: 3}\n', 'minimize-to-tray', 'appearance', 'Minimize to the tray', 'off'),
    ('auto-generate: {show-window-on-problems: yes please}\n', 'show-window-on-problems', 'auto-generate',
     'Show the window when an automatic update has problems', 'on'),
])
def test_a_tray_setting_that_is_not_on_or_off_becomes_an_issue(tmp_path, text, key, page, label, session):
    config, _path = _config(tmp_path, text)
    assert [(issue.key, issue.page) for issue in config.issues] == [(key, page)]
    message = config.issues[0].message
    assert message.startswith(f'The setting “{label}” “') and message.endswith(f'is not on or off; this session uses {session}.')
    assert config.flag(key) is (session == 'on')


def test_tests_never_reach_the_users_settings_folder(tmp_path_factory):
    """The autouse fixture in ``tests/conftest.py`` keeps ``config.yaml`` and ``state.json`` of the user safe."""
    from pathlib import Path

    from app.config import get_user_config_dir
    from app.state import AppState
    assert Path(get_user_config_dir()).is_relative_to(tmp_path_factory.getbasetemp())
    assert AppState().get_state_file_path().is_relative_to(tmp_path_factory.getbasetemp())
