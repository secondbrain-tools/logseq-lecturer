"""status, paths and version."""
from app.application import environment
from app.state import AppState

from ..composition import connect
from ..output import FAILED, OK, UNAVAILABLE, CliError, Reply


def graph_name(path):
    """The Logseq graph name from its storage path; None when unknown."""
    parts = [p for p in str(path or '').replace('\\', '/').split('/') if p]
    if not parts:
        return None
    name = parts[-1]
    if '.' in name and len(parts) > 1:
        name = parts[-2]
    return name.removeprefix('logseq_db_') or None


def _paths(settings):
    return environment.paths(settings, state_file=AppState().get_state_file_path())


def paths(args, settings, console):
    result = _paths(settings)
    labels = (('settingsFile', 'Settings file'), ('stateFile', 'Desktop state file'),
              ('outputDirectory', 'Output directory'), ('buildsRoot', 'Builds'), ('artifactRoot', 'Artifact root'),
              ('builtinCatalog', 'Built-in catalog'), ('previewRegistry', 'Preview registry'),
              ('sessions', 'Runtime sessions'))
    text = [f'{label}: {result[key]}' for key, label in labels]
    text.insert(5, 'Template roots: ' + ', '.join(result['templateRoots']))
    return Reply(result, text)


def _host(session):
    return {'version': session.version, 'graphName': graph_name(session.graph_path), 'graphUuid': session.graph_uuid}


def status(args, settings, console):
    url, _ = settings.endpoint
    local = {'endpoint': url, 'outputDirectory': str(settings.output_directory), 'paths': _paths(settings)}
    try:
        connection = connect(settings, select=False)
    except CliError as error:
        result = {**local, 'connection': {'state': 'disconnected', 'code': error.code}}
        return Reply(result, [f'Logseq: not connected ({error.code}) at {url}',
                              f'Output directory: {local["outputDirectory"]}'],
                     status='failed', exit_code=error.exit_code if error.exit_code == UNAVAILABLE else FAILED)
    host = _host(connection.session)
    result = {**local, 'connection': {'state': 'connected', **host}}
    return Reply(result, [f'Logseq: connected, version {host["version"]} at {url}',
                          f'Graph: {host["graphName"] or "(unnamed)"} ({host["graphUuid"]})',
                          f'Output directory: {local["outputDirectory"]}'])


def schema_state(repository):
    """Compare the graph's Lecturer definitions with the authoring revision this app expects."""
    bindings = repository.schema()
    contract = repository.contract
    expected_types = {key for key, item in repository.types.items() if not item.get('legacy')}
    expected_fields = [field for field in contract['fields'] if not field.get('legacy') is True]
    missing_types = sorted(key for key in expected_types if key not in bindings.types)
    missing_fields, mismatched = [], []
    for field in expected_fields:
        found = bindings.properties.get(field['key'])
        if found is None:
            missing_fields.append(field['key'])
            continue
        cardinality = found.get('cardinality') or found.get(':db/cardinality')
        if isinstance(cardinality, dict):
            cardinality = cardinality.get('ident') or cardinality.get(':db/ident')
        if cardinality and field.get('cardinality') and str(cardinality).rsplit('/', 1)[-1].lstrip(':') not in (
                field['cardinality'], 'one' if field['cardinality'] == 'one' else field['cardinality']):
            mismatched.append(field['key'])
    if not bindings.types and not bindings.properties:
        state = 'not-installed'
    elif missing_types or missing_fields or mismatched:
        state = 'outdated'
    else:
        state = 'complete'
    result = {'state': state}
    if state == 'outdated':
        result.update(missingTypes=missing_types, missingFields=missing_fields, mismatchedFields=mismatched,
                      action='Run Install / update in the Lecturer plugin in Logseq.')
    elif state == 'not-installed':
        result['action'] = 'Run Install schema in the Lecturer plugin in Logseq.'
    return result


def installed_plugin(gateway):
    """The installed Lecturer plugin as the host reports it, or ``unknown`` with the reason."""
    from app.logseq.gateway import GatewayError
    from app.logseq.native_identity import PLUGIN_ID
    try:
        info = gateway.read('logseq.App.getExternalPlugin', [PLUGIN_ID]).value
    except GatewayError as error:
        return {'installed': 'unknown', 'reason': 'HOST_PLUGIN_INFO_UNAVAILABLE', 'code': error.code}
    if not info:
        return {'installed': 'not-installed'}
    version = info.get('version') if hasattr(info, 'get') else None
    if not isinstance(version, str) or not version:
        return {'installed': 'unknown', 'reason': 'HOST_PLUGIN_VERSION_MISSING'}
    settings = info.get('settings') if hasattr(info, 'get') else None
    disabled = bool(settings.get('disabled')) if hasattr(settings, 'get') else False
    return {'installed': version, 'enabled': not disabled}


def version(args, settings, console):
    if args.short:
        return Reply({'app': environment.app_version()}, [f'{environment.APP_NAME} {environment.app_version()}'])
    local = environment.local_versions()
    result = {**local}
    text = [f'{environment.APP_NAME} {local["app"]}',
            f'Plugin released with it: {local["plugin"]["released"]}',
            f'Typst: {local["typst"]}', f'Python: {local["python"]}',
            'Qualified Logseq: ' + (', '.join(local['qualifiedLogseq']) or 'none'),
            'Authoring revision: ' + ', '.join(local['authoring']['extensions'])]
    try:
        connection = connect(settings, select=False)
    except CliError as error:
        result['logseq'] = {'available': False, 'code': error.code}
        text.append(f'Logseq: not available ({error.code})')
        if args.check:
            return Reply(result, text, status='failed', exit_code=UNAVAILABLE)
        return Reply(result, text)
    session = connection.session
    host = _host(session)
    plugin = installed_plugin(connection.gateway)
    schema = schema_state(connection.repository)
    # Connecting already rejects hosts the app cannot use; qualified hosts passed release acceptance.
    result['logseq'] = {'available': True, **host, 'supported': True,
                        'qualified': session.version in local['qualifiedLogseq'],
                        'plugin': plugin, 'schema': schema}
    text += [f'Logseq: {host["version"]}' + ('' if result['logseq']['qualified'] else ' (supported, not qualified)'),
             f'Graph: {host["graphName"] or "(unnamed)"} ({host["graphUuid"]})',
             'Installed plugin: ' + (plugin['installed'] if plugin['installed'] != 'unknown'
                                     else f'unknown ({plugin["reason"]})'),
             f'Graph schema: {schema["state"]}']
    if schema['state'] == 'outdated':
        text.append('Missing: ' + ', '.join(schema['missingTypes'] + schema['missingFields'] + schema['mismatchedFields']))
    if schema.get('action'):
        text.append(schema['action'])
    if args.check:
        installed = plugin['installed']
        if schema['state'] != 'complete' or (installed not in ('unknown',) and installed != local['plugin']['released']):
            return Reply(result, text, status='failed', exit_code=FAILED)
    return Reply(result, text, exit_code=OK)
