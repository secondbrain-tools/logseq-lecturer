"""settings show/get/set/unset: Read and change settings."""
import sys

import yaml

from app.application import settings as settings_use_cases

from ..output import USAGE, CliError, Reply


def _error(error):
    return CliError(USAGE, 'SETTINGS_INVALID', (f'{error.key}: ' if error.key else '') + str(error),
                    result={'key': error.key})


def show(args, settings, console):
    values = settings_use_cases.masked(settings.config)
    return Reply({'file': str(settings.file), 'settings': values},
                 [f'# {settings.file}'] + yaml.safe_dump(values, default_flow_style=False, allow_unicode=True,
                                                         sort_keys=True).splitlines())


def get(args, settings, console):
    try:
        value = settings_use_cases.get_value(settings_use_cases.masked(settings.config), args.key)
    except settings_use_cases.SettingsError as error:
        raise _error(error) from None
    text = yaml.safe_dump(value, default_flow_style=False, allow_unicode=True).splitlines() \
        if isinstance(value, (dict, list)) else [str(value) if value is not None else '']
    return Reply({'key': args.key, 'value': value}, text)


def set_(args, settings, console):
    value = args.value
    if value == '-':
        value = sys.stdin.readline().rstrip('\r\n')
    try:
        stored = settings_use_cases.set_value(settings.file, args.key, value)
    except settings_use_cases.SettingsError as error:
        raise _error(error) from None
    shown = settings_use_cases.MASK if args.key == 'logseq.token' and stored else stored
    return Reply({'key': args.key, 'value': shown, 'file': str(settings.file)}, [f'{args.key}: {shown}'])


def unset(args, settings, console):
    try:
        removed = settings_use_cases.unset_value(settings.file, args.key)
    except settings_use_cases.SettingsError as error:
        raise _error(error) from None
    return Reply({'key': args.key, 'removed': removed, 'file': str(settings.file)},
                 [f'{args.key}: ' + ('removed; the default applies' if removed else 'was not set')])
