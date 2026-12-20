"""Settings resolution and validated changes shared by the desktop Settings dialog and the command line.

The command line reads the settings file the desktop app uses unless ``--config`` or
``LOGSEQ_LECTURER_CONFIG`` names another one (ADR-suite-014). Run options override values for
one run and are never saved. ``set_value`` and ``unset_value`` change the raw file atomically and
keep every key they do not change.
"""
import copy
import os
import tempfile
from dataclasses import dataclass, field
from pathlib import Path

import yaml

from app.config import (COLOUR_SCHEMES, YamlConfig, default_config, get_user_config_dir, keep_generations,
                        output_layout, resolve_template_roots, write_text_atomic as write_atomic)

CONFIG_ENV = 'LOGSEQ_LECTURER_CONFIG'
DEFAULT_TOKEN_ENV = 'LOGSEQ_API_TOKEN'
# Keys the export reads that have no default in ``default_config``.
EXTRA_KEYS = {
    'artifact-root': str,
    'job-timeout-seconds': (int, float),
    'compiler-timeout-seconds': (int, float),
    'media-timeout-seconds': (int, float),
    'timezone': str,
}
# Minimums the desktop Settings dialog applies to the Auto-generate intervals.
WATCHER_MINIMUMS = {'poll-interval-ms': 100, 'debounce-delay-ms': 50}
SECRET_WORDS = ('TOKEN', 'SECRET', 'PASSWORD', 'KEY')
MASK = '********'


class SettingsError(ValueError):
    """An unusable settings file or value; the command line reports it as a usage error."""

    def __init__(self, key, message):
        super().__init__(message)
        self.key = key
        self.code = 'SETTINGS_INVALID'


def default_file():
    return Path(get_user_config_dir()) / 'config.yaml'


def settings_file(option=None, environ=None):
    """The settings file: ``--config``, then ``LOGSEQ_LECTURER_CONFIG``, then the desktop file."""
    environ = os.environ if environ is None else environ
    if option:
        return Path(option).expanduser(), True
    if environ.get(CONFIG_ENV):
        return Path(environ[CONFIG_ENV]).expanduser(), True
    return default_file(), False


def watcher_ms(config, key):
    return config.get('watcher', {}).get(key, default_config['watcher'][key])


def watcher_form_ms(key, text):
    try:
        return clamp_watcher(key, text)
    except ValueError:
        return default_config['watcher'][key]


def clamp_watcher(key, value):
    """The Auto-generate interval the desktop dialog stores for ``value``."""
    return max(WATCHER_MINIMUMS[key], int(value))


def layout_error(layout):
    """A message when ``layout`` is not a valid ``output-layout``; None otherwise."""
    try:
        output_layout({'output-layout': layout})
    except ValueError:
        return 'Parent folders must be a whole number from 0 to 128.'
    return None


def validate(config):
    """Raise ``SettingsError`` for the first invalid value of a merged settings mapping."""
    try:
        output_layout(config)
    except ValueError:
        raise SettingsError('output-layout.hierarchy-depth',
                            layout_error(config.get('output-layout')) or 'The output layout is not valid.') from None
    try:
        keep_generations(config)
    except ValueError as error:
        raise SettingsError('export.keep-generations', str(error)) from None
    for key, kinds in EXTRA_KEYS.items():
        value = config.get(key)
        if value is not None and (not isinstance(value, kinds) or isinstance(value, bool)):
            raise SettingsError(key, f'{key} has an invalid value {value!r}.')
    timeout = config.get('job-timeout-seconds')
    if timeout is not None and not 0 < timeout <= 1800:
        raise SettingsError('job-timeout-seconds', 'job-timeout-seconds must be greater than 0 and at most 1800.')


def _raw(path):
    if not path.exists():
        return {}
    loaded = yaml.safe_load(path.read_text(encoding='utf-8')) or {}
    if not isinstance(loaded, dict):
        raise SettingsError(None, f'The settings file {path} is not a YAML mapping.')
    return loaded


@dataclass
class Settings:
    """Effective settings of one command-line run."""
    file: Path
    config: dict
    overrides: dict = field(default_factory=dict)
    token_env: str = DEFAULT_TOKEN_ENV
    environ: dict = field(default_factory=lambda: dict(os.environ))

    @property
    def effective(self):
        """The settings with this run's overrides applied; never saved."""
        config = copy.deepcopy(self.config)
        if 'output-dir' in self.overrides:
            config['output-dir'] = str(self.overrides['output-dir'])
        if 'artifact-root' in self.overrides:
            config['artifact-root'] = str(self.overrides['artifact-root'])
        if 'keep-generations' in self.overrides:
            config.setdefault('export', {})['keep-generations'] = self.overrides['keep-generations']
        if 'endpoint' in self.overrides:
            config['logseq']['url'] = self.overrides['endpoint']
        token = self.environ.get(self.token_env)
        if token:
            config['logseq']['token'] = token
        return config

    @property
    def output_directory(self):
        return Path(self.effective['output-dir']).expanduser().absolute()

    @property
    def artifact_root(self):
        config = self.effective
        return Path(config.get('artifact-root') or Path(config['output-dir']) / 'artifacts').expanduser().absolute()

    @property
    def template_roots(self):
        return resolve_template_roots(self.config, absolute=True)

    @property
    def endpoint(self):
        connection = self.effective['logseq']
        return connection['url'], connection['token']


def load(option=None, *, environ=None, token_env=DEFAULT_TOKEN_ENV, overrides=None):
    """Load and validate the settings of a command-line run; raise ``SettingsError`` when unusable."""
    environ = dict(os.environ if environ is None else environ)
    path, explicit = settings_file(option, environ)
    if explicit and not path.exists():
        raise SettingsError(None, f'The settings file {path} does not exist.')
    try:
        _raw(path)
    except (OSError, yaml.YAMLError) as error:
        raise SettingsError(None, f'The settings file {path} cannot be read: {error}') from None
    # The tolerant reader reports every wrong type, an invalid connection and an unreadable
    # catalog in interface words; a command fails on them instead of using a default.
    checked = YamlConfig(str(path), tolerate_errors=True)
    if checked.issues:
        issue = checked.issues[0]
        raise SettingsError(issue.key, issue.message)
    config = YamlConfig(str(path)).config
    validate(config)
    settings = Settings(path, config, dict(overrides or {}), token_env, environ)
    validate(settings.effective)
    return settings


# ---------------------------------------------------------------- reading and changing values

def _parts(key):
    parts = [part for part in str(key).split('.') if part]
    if not parts:
        raise SettingsError(key, 'A settings key is required.')
    return parts


def _default_kind(parts):
    """The type of a known key's default value, or the extra key type; ``SettingsError`` if unknown."""
    if len(parts) == 1 and parts[0] in EXTRA_KEYS:
        return EXTRA_KEYS[parts[0]]
    node = default_config
    for index, part in enumerate(parts):
        if not isinstance(node, dict) or part not in node:
            # Open mappings accept any nested key: env, runtime-options and tools.
            if index and parts[0] in ('env', 'runtime-options') or parts[0] == 'tools':
                return object
            raise SettingsError('.'.join(parts), f'Unknown settings key {".".join(parts)}.')
        node = node[part]
    if isinstance(node, dict):
        raise SettingsError('.'.join(parts), f'{".".join(parts)} is a group of settings; name one of its keys.')
    return type(node)


def get_value(config, key):
    node = config
    for part in _parts(key):
        if not isinstance(node, dict) or part not in node:
            raise SettingsError(key, f'Unknown settings key {key}.')
        node = node[part]
    return node


def masked(config):
    """A copy of ``config`` with the token and secret-looking environment values masked."""
    result = copy.deepcopy(config)
    connection = result.get('logseq')
    if isinstance(connection, dict) and connection.get('token'):
        connection['token'] = MASK
    env = result.get('env')
    if isinstance(env, dict):
        for name, value in env.items():
            if value and any(word in str(name).upper() for word in SECRET_WORDS):
                env[name] = MASK
    return result


def parse_value(key, text):
    """The typed value of ``text`` for ``key``; ``SettingsError`` when it does not fit."""
    parts = _parts(key)
    kind = _default_kind(parts)
    try:
        value = yaml.safe_load(text) if text != '' else ''
    except yaml.YAMLError:
        value = text
    if kind is str:
        value = text
    elif kind is list:
        if isinstance(value, str):
            value = [value]
        if not isinstance(value, list):
            raise SettingsError(key, f'{key} must be a list.')
    elif kind is bool:
        if not isinstance(value, bool):
            raise SettingsError(key, f'{key} must be true or false.')
    elif kind in (int, float) or kind == (int, float):
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise SettingsError(key, f'{key} must be a number.')
        if kind is int and not isinstance(value, int):
            raise SettingsError(key, f'{key} must be a whole number.')
    elif kind is type(None):
        value = None if value in (None, '') else text
    name = parts[-1]
    if name in WATCHER_MINIMUMS and parts[0] == 'watcher':
        value = clamp_watcher(name, value)
    if parts == ['appearance', 'colour-scheme'] and value not in COLOUR_SCHEMES:
        raise SettingsError(key, 'appearance.colour-scheme must be system, light or dark.')
    if parts == ['output-filename-max-length'] and value < 0:
        raise SettingsError(key, 'output-filename-max-length must be 0 or more.')
    if parts == ['presentation-frontend', 'server', 'port'] and not 0 <= value <= 65535:
        raise SettingsError(key, 'presentation-frontend.server.port must be from 0 to 65535.')
    return value


def _check_changed(path, raw):
    """Validate ``raw`` as the new file content without writing it."""
    with tempfile.TemporaryDirectory(prefix='lecturer-settings-') as directory:
        candidate = Path(directory) / 'config.yaml'
        candidate.write_text(yaml.safe_dump(raw, default_flow_style=False, allow_unicode=True), encoding='utf-8')
        checked = YamlConfig(str(candidate), tolerate_errors=True)
        if checked.issues:
            issue = checked.issues[0]
            raise SettingsError(issue.key, issue.message)
        validate(YamlConfig(str(candidate)).config)


def set_value(path, key, value):
    """Set ``key`` in the settings file at ``path`` to the parsed ``value``; keep all other keys."""
    path = Path(path)
    raw = _raw(path)
    parts = _parts(key)
    parsed = parse_value(key, value) if isinstance(value, str) else value
    node = raw
    for part in parts[:-1]:
        child = node.get(part)
        if child is None:
            child = node[part] = {}
        if not isinstance(child, dict):
            raise SettingsError(key, f'{part} in the settings file is not a group of settings.')
        node = child
    node[parts[-1]] = parsed
    if parts[:2] == ['templates', 'root-directories']:
        node[parts[-1]] = [str(root) for root in parsed]
    _check_changed(path, raw)
    write_atomic(path, yaml.safe_dump(raw, default_flow_style=False, allow_unicode=True))
    return parsed


def unset_value(path, key):
    """Remove ``key`` from the settings file so its default applies; keep all other keys."""
    path = Path(path)
    raw = _raw(path)
    parts = _parts(key)
    _default_kind(parts)
    node = raw
    for part in parts[:-1]:
        node = node.get(part)
        if not isinstance(node, dict):
            return False
    if parts[-1] not in node:
        return False
    del node[parts[-1]]
    _check_changed(path, raw)
    write_atomic(path, yaml.safe_dump(raw, default_flow_style=False, allow_unicode=True))
    return True
