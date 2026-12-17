"""V13: component versions and the graph schema state; version never writes to the graph."""
from types import SimpleNamespace
from unittest.mock import patch

from app.cli.commands.environment import schema_state
from app.logseq.repository import NativeRepository
from cli_fixture import run_json, write_settings

MEDIA_SIZING = {'presentation_media_size', 'document_media_size', 'presentation_media_preferred_height',
                'document_media_max_height'}


def repository(missing=(), installed=True):
    value = NativeRepository.__new__(NativeRepository)
    contract = NativeRepository.__init__.__globals__['load_contracts']()['authoring-contract.json']
    value.contract = contract
    value.types = {t['key']: t for t in contract['types']}
    types = {key: {'id': index} for index, key in enumerate(value.types)} if installed else {}
    properties = {f['key']: {'id': f['key']} for f in contract['fields'] if f['key'] not in missing} if installed else {}
    value.schema = lambda **_: SimpleNamespace(types=types, properties=properties)
    return value


def test_complete_outdated_and_not_installed():
    assert schema_state(repository())['state'] == 'complete'
    outdated = schema_state(repository(missing=MEDIA_SIZING))
    assert outdated['state'] == 'outdated' and set(outdated['missingFields']) == MEDIA_SIZING
    assert 'Install / update' in outdated['action']
    assert schema_state(repository(installed=False))['state'] == 'not-installed'


class PluginGateway:
    """Answers logseq.App.getExternalPlugin as Logseq 2.0.2 does (shape observed in the isolated host)."""

    def __init__(self, info=None, error=None):
        self.info, self.error, self.calls = info, error, []

    def read(self, method, args):
        self.calls.append((method, args))
        if self.error:
            raise self.error
        return SimpleNamespace(value=self.info)


def plugin_info(version, disabled=False):
    return {'name': 'logseq-plugin-lecturer', 'version': version, 'settings': {'disabled': disabled}}


def connection(repo, gateway=None):
    session = SimpleNamespace(version='2.0.2', graph_path='/g/logseq_db_Course', graph_uuid='g-uuid')
    gateway = gateway or PluginGateway(plugin_info(released()))
    return SimpleNamespace(session=session, repository=repo, gateway=gateway)


def released():
    from app.application.environment import local_versions
    return local_versions()['plugin']['released']


def test_offline_report_and_check_exit_codes(tmp_path):
    path = write_settings(tmp_path)
    path.write_text(path.read_text().replace('12315', '9'))
    code, data, _ = run_json('version', config=path)
    assert code == 0 and data['result']['logseq'] == {'available': False, 'code': 'NATIVE_DISCONNECTED'}
    assert data['result']['typst'] == '0.15.0' and data['result']['plugin']['released'] == data['result']['app']
    assert data['result']['authoring']['extensions'][-1].endswith('.json')
    assert run_json('version', '--check', config=path)[0] == 3


def test_check_fails_on_an_outdated_schema_and_passes_when_complete(tmp_path):
    with patch('app.cli.commands.environment.connect', return_value=connection(repository(missing=MEDIA_SIZING))):
        code, data, _ = run_json('version', '--check', config=write_settings(tmp_path))
    assert code == 1 and data['result']['logseq']['schema']['state'] == 'outdated'
    with patch('app.cli.commands.environment.connect', return_value=connection(repository())):
        code, data, _ = run_json('version', '--check', config=write_settings(tmp_path))
    assert code == 0 and data['result']['logseq']['graphName'] == 'Course'


def run_version_check(tmp_path, gateway):
    with patch('app.cli.commands.environment.connect', return_value=connection(repository(), gateway)):
        return run_json('version', '--check', config=write_settings(tmp_path))


def test_installed_plugin_version_is_read_from_the_host(tmp_path):
    gateway = PluginGateway(plugin_info(released()))
    code, data, _ = run_version_check(tmp_path, gateway)
    assert code == 0 and data['result']['logseq']['plugin'] == {'installed': released(), 'enabled': True}
    assert gateway.calls == [('logseq.App.getExternalPlugin', ['logseq-lecturer'])]


def test_a_different_or_missing_plugin_fails_the_check(tmp_path):
    code, data, _ = run_version_check(tmp_path, PluginGateway(plugin_info('0.9.0')))
    assert code == 1 and data['result']['logseq']['plugin']['installed'] == '0.9.0'
    code, data, _ = run_version_check(tmp_path, PluginGateway(None))
    assert code == 1 and data['result']['logseq']['plugin'] == {'installed': 'not-installed'}


def test_an_unanswered_plugin_call_is_unknown_and_the_schema_decides(tmp_path):
    from app.logseq.gateway import GatewayError
    code, data, _ = run_version_check(tmp_path, PluginGateway(error=GatewayError('NATIVE_HOST_ERROR')))
    assert code == 0
    assert data['result']['logseq']['plugin'] == {'installed': 'unknown', 'reason': 'HOST_PLUGIN_INFO_UNAVAILABLE',
                                                  'code': 'NATIVE_HOST_ERROR'}


def test_the_plugin_call_is_an_allowed_read():
    from app.logseq.gateway import READ_METHODS
    assert 'logseq.App.getExternalPlugin' in READ_METHODS
