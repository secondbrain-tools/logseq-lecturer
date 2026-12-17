"""Composition of the command line: settings, the Logseq connection and the export processor."""
from dataclasses import dataclass

from app.application import settings as settings_use_cases
from app.logseq.gateway import Endpoint, GatewayError, NativeGateway
from app.logseq.repository import NativeRepository
from app.logseq.selection import NativeSelection

from .output import UNAVAILABLE, USAGE, CliError


def load_settings(args, overrides=None):
    try:
        return settings_use_cases.load(args.config, token_env=args.token_env, overrides=overrides)
    except settings_use_cases.SettingsError as error:
        raise CliError(USAGE, 'SETTINGS_INVALID', (f'{error.key}: ' if error.key else '') + str(error),
                       result={'key': error.key}) from None


@dataclass
class Connection:
    gateway: NativeGateway
    repository: NativeRepository
    selection: NativeSelection | None = None

    @property
    def session(self):
        return self.gateway.session


def connect(settings, *, select=True):
    """Connect to Logseq with the effective URL and token; exit 3 when it is unavailable."""
    url, token = settings.endpoint
    try:
        endpoint = Endpoint(url, token)
    except ValueError as error:
        raise CliError(USAGE, str(error), f'The Logseq address {url} is not valid: {error}.') from None
    try:
        gateway = NativeGateway(endpoint)
        gateway.connect()
        repository = NativeRepository(gateway)
        connection = Connection(gateway, repository)
        if select:
            connection.selection = NativeSelection(repository).refresh(include_page_ancestry=True)
        return connection
    except (GatewayError, ValueError) as error:
        code = getattr(error, 'code', 'NATIVE_DISCONNECTED')
        raise CliError(UNAVAILABLE, code, f'Logseq is not available at {url}: {code}.') from None


def processor(settings, connection, *, explicit_directory=None, artifact_root=None, output_directory=None):
    """The export processor for this run, composed like the desktop ``UiCalls.processor``."""
    from app.processor import Processor
    config = settings.effective
    return Processor(connection.repository, artifact_root or settings.artifact_root,
                     template_roots=settings.template_roots, config=config,
                     output_directory=None if explicit_directory is not None else (output_directory or settings.output_directory),
                     explicit_directory=explicit_directory)
