"""Plan services from declarations. Adapters own discovery, I/O and launch handles."""
from dataclasses import dataclass
import re
from urllib.parse import urlsplit
from app.logseq.native import NativeDataError


def arguments(value):
    return isinstance(value, (list, tuple)) and all(isinstance(v, str) and '\0' not in v for v in value)


def declaration(value):
    if not hasattr(value, 'get'):
        raise ValueError('Expected service settings')
    required = value.get('requires', ())
    project = value.get('project-from')
    if (not arguments(required) or any(not re.fullmatch('[a-z0-9_-]+', k) for k in required)
            or (project is not None and project not in required)
            or not arguments(value.get('version-args', ()))):
        raise ValueError('Invalid service dependencies or version arguments')
    return tuple(required)


def ordered(runtimes, *, roots=None):
    by_id = {r['id']: r for r in runtimes}
    if len(by_id) != len(runtimes):
        raise ValueError('Duplicate service ID')
    result, visiting = {}, set()

    def visit(key):
        if key in result:
            return
        if key in visiting or key not in by_id:
            raise ValueError('Missing or cyclic service dependency: ' + key)
        visiting.add(key)
        for dependency in declaration(by_id[key].get('service', {})):
            visit(dependency)
        visiting.remove(key)
        result[key] = by_id[key]

    for key in by_id if roots is None else roots:
        visit(key)
    return list(result.values())


def validate_references(runtimes, panes, owner):
    references = [p for p in panes if p.get('source') == 'service']
    if references:
        owner = references[0]["sourceUuid"]
    try:
        by_id = {r['id']: r for r in ordered(runtimes)}
        for pane in references:
            owner = pane['sourceUuid']
            runtime = by_id.get(pane['service'])
            if not runtime or not runtime.get('web'):
                raise ValueError('Expected a presentation web service: ' + pane['service'])
            if runtime.get('service', {}).get('project-from') == 'code-server':
                editor_directory(panes)
    except ValueError as error:
        raise NativeDataError('BROWSER_SERVICE_INVALID', owner, field='browser_service', detail=str(error)) from error


def editor_directory(panes):
    projects = {p.get('project') for p in panes if p.get('source') == 'code-server'}
    if len(projects) != 1 or not all(projects):
        raise ValueError('Choose one Code server project for the preview')
    return projects.pop()


@dataclass(frozen=True)
class Opening:
    permissions: tuple
    profiles: dict
    selection: tuple | None = None

    def effective(self, runtimes):
        candidates = set(self.permissions) & {r['id'] for r in runtimes}
        if self.selection is not None:
            candidates.intersection_update(self.selection)
        # Missing permissions never enable a prerequisite by implication.
        enabled = []
        for r in ordered(runtimes):
            if r['id'] in candidates and set(declaration(r.get('service', {}))) <= set(enabled):
                enabled.append(r['id'])
        return enabled


def dependents(runtimes, key):
    affected = {key}
    for r in ordered(runtimes):
        if affected.intersection(declaration(r.get('service', {}))):
            affected.add(r['id'])
    return affected


def validate_profile(profile):
    """Validate before replacing an operator's last usable profile."""
    mode = profile.get('provider', 'local')
    if mode not in ('local', 'docker', 'external'):
        raise ValueError('Choose Local, Docker or External')
    timeout = profile.get('timeout', 10)
    port = profile.get('port', 0)
    if type(timeout) not in (int,float) or not 0 < timeout <= 60:
        raise ValueError('Use a timeout of up to 60 seconds')
    if type(port) is not int or not 0 <= port <= 65535:
        raise ValueError('Use port 0 for automatic allocation or a port from 1 to 65535')
    path = profile.get('health-path', '/')
    if not isinstance(path, str) or not path.startswith('/') or path.startswith('//') or any(c in path for c in '\\#\r\n'):
        raise ValueError('Enter a health path such as /healthz')
    options = profile.get(mode, {})
    if not isinstance(options, dict):
        raise ValueError('Invalid provider settings')
    if mode == 'local' and 'executable' in options:
        program = options['executable']
        if not isinstance(program,str) or not program.strip() or '\0' in program:
            raise ValueError('Enter an executable or script')
    if not arguments(options.get('args', ())) or not arguments(options.get('version-args', ())):
        raise ValueError('Use an argument list')
    if mode == 'external':
        raw = options.get('url', '')
        url = urlsplit(raw)
        if (url.scheme not in ('http','https') or not url.hostname or url.username is not None
                or url.port == 0 or url.fragment or url.query or re.search(r'[\s\\\x00-\x1f]',raw)):
            raise ValueError('Use an HTTP(S) base URL without credentials, query or fragment')
    if mode == 'docker':
        if not re.fullmatch('[a-zA-Z0-9][a-zA-Z0-9._:/@-]*', options.get('image','')):
            raise ValueError('Choose a Docker image')
        inner = options.get('container-port')
        if type(inner) is not int or not 1 <= inner <= 65535:
            raise ValueError('Check the container port')
        if not re.fullmatch(r'/[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*',options.get('project-target','/workspace')):
            raise ValueError('Choose an absolute container project path')
    return mode


def check_services(runtimes, opening, inspect):
    """One failed provider must not obscure the remaining rehearsal results."""
    results = {}
    for r in runtimes:
        key = r['id']
        profile = opening.profiles.get(key, {})
        try:
            dependencies = ordered(runtimes, roots=(key,))
            active = opening.effective(dependencies)
        except ValueError as error:
            results[key] = str(error)
            continue
        try:
            status = inspect(r, profile)
        except (ValueError, OSError, NativeDataError) as error:
            status = str(error)
        if key not in opening.permissions:
            status = 'Disabled · ' + status
        elif key not in active:
            status = 'Not selected or missing permission for a dependency · ' + status
        results[key] = status
    return results
