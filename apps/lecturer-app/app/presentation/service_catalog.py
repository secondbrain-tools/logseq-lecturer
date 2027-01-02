"""Desktop integration with reviewed runtime declarations and private session controls."""
from copy import deepcopy
from pathlib import Path
import shutil
import tempfile
import time
from uuid import uuid4

from app.application.presentation_services import Opening, check_services, validate_profile
from app.artifacts.published import reader
from app.artifacts.publisher import relative
from app.logseq.native import NativeDataError, PublicationIdentity, plain
from .opening import _presentation_generation
from .runtime_manager import PresentationRuntimeManager
from .server_registry import get_registered_server, _request
from .service_providers import signature, inspect_service, docker_image, require_approval
from .sessions import RuntimeSessionService, RuntimeSession, RuntimeSpecStore


def catalog(config):
    manager = PresentationRuntimeManager(config)
    result = {}
    for key in manager.available_runtime_ids():
        m = manager.catalog.get(key)
        result[key] = dict(id=key, name=m.ui_label or m.name or key, directory=m.source,
                           manifest=m.manifest_sha256, service=plain(m.service), start=list(m.start),
                           healthUrl=m.health_url, env=dict(m.env), tools=m.tools)
    return result


def reviewed(runtime, profile, *, download=False):
    result = deepcopy(profile)
    if validate_profile(result) == 'docker':
        docker = result['docker']
        docker['identity'] = docker_image(docker['image'], download=download)
    result['approval'] = signature(runtime, result, runtime['directory'])
    return result


class WorkspaceGrant(dict):
    """Only supplied by desktop composition after local review."""


def project_request(root, output, identity):
    from app.artifacts.publisher import presentation_delivery_id
    current = _presentation_generation(root, identity, output_directory=output)
    target = current.manifest['targets']['presentation']
    digest = next((v['sha256'] for v in target['inputs'] if v['identity']=='native-runtime-spec'), None)
    if not digest:
        return None, []
    spec = RuntimeSpecStore(Path(root).parent/'.lecturer-sessions').get(digest)
    delivery = presentation_delivery_id(target)
    return delivery, sorted({p['projectKey'] for p in spec.get('browsers',[]) if p.get('projectKey')})


def opening_options(config, identity):
    frontend = config.get('presentation-frontend',{})
    selection = frontend.get('service-selection',{}).get(identity.key)
    profiles = deepcopy(frontend.get('service-profiles',{}))
    enabled = frontend.get('artifact-enabled-runtimes',[])
    missing = set(enabled)-profiles.keys()
    if missing:
        # Legacy permissions continue to work for verified installed declarations.
        builtins = Path(__file__).resolve().parents[1]/'builtin_artifacts/runtimes'
        profiles.update({key:{'approval':'review-required'} for key in missing})
        for key,r in catalog(config).items():
            if key in missing and r['directory'].resolve() == builtins/key:
                profiles[key] = reviewed(r, {})

    options=dict(profiles=profiles,selection=selection) if profiles or selection is not None else {}
    workspace=config.get('_workspace-opening')
    if isinstance(workspace, WorkspaceGrant) and workspace['lecture']==identity.key:
        options['workspace']=workspace
        if workspace.get('services') is not None:
            desired=set(workspace['services'])
            allowed=set(selection if selection is not None else enabled)
            options['selection']=sorted((allowed-{'code-server','vite'}) | (allowed & desired))
    return options


def captured_services(root, output, identity):
    current = _presentation_generation(root,identity,output_directory=output,allow_missing=True)
    if not current:
        return None
    target = current.manifest['targets']['presentation']
    digest = next((v['sha256'] for v in target['inputs'] if v['identity']=='native-runtime-spec'),None)
    if not digest:
        return []
    spec = RuntimeSpecStore(Path(root).parent/'.lecturer-sessions').get(digest)
    presentation = current.directory / relative(target['entrypoint']).parent
    return [dict(r, presentation=presentation, browsers=spec.get('browsers',[])) for r in spec['runtimes']]


def check(runtimes, permission, profiles, selection=None, key=None, cancel=None):
    def inspect(runtime,profile):
        if cancel is not None and cancel.is_set():return "Cancelled"
        if key and key != runtime["id"]:return "Not checked"
        if runtime.get('changed'):
            return 'Definition changed · regenerate or review the captured version'
        if profile.get('approval') and signature(runtime,profile,runtime['directory'])!=profile['approval']:
            return 'Review changed definition'
        return inspect_service(runtime,profile,runtime['directory'])
    return check_services(runtimes,Opening(tuple(permission),profiles,selection),inspect)


def trial(runtimes, key, profiles, cancel, *, permission=None, selection=None, project_source=None):
    """Use a disposable session for a test launch. Nothing is published."""
    opening = Opening(tuple(profiles if permission is None else permission), profiles, selection)
    selected = opening.trial_services(runtimes, key)
    with tempfile.TemporaryDirectory(prefix='lecturer-trial-') as name:
        base = Path(name)
        service = RuntimeSessionService(base/'sessions', reader(base/'output'))
        identity = PublicationIdentity(str(uuid4()),str(uuid4()))
        if project_source is not None:
            from .project_files import copy_project
            if any(profiles[r['id']].get('provider','local')!='local' for r in selected):
                raise ValueError('Project testing requires Local execution.')
            copy_project(project_source,base/'work/project')
            panes=[{'source':'code-server','project':'exercise'}]
        elif 'captured' in selected[-1]:
            panes = selected[-1]['captured']['browsers']
        else:
            editor = next((r['directory'] for r in selected if r['id']=='code-server'),None)
            project = 'demo' if editor and (editor/'demo').is_dir() else '.'
            panes = [{'source':'code-server','project':project}] if editor else []
        s = RuntimeSession(str(uuid4()),identity,str(uuid4()),base,None,str(uuid4()),time.time()+300,
                           dict(browsers=panes,runtimes=selected),profiles=profiles,cancelled=cancel)
        for folder in ('config','home','cache','tmp','work/presentation'):
            (base/folder).mkdir(parents=True)
        s.presentation = base/'work/presentation'
        s.entrypoint = 'index.html'
        try:
            for r in selected:
                destination = base/'work/runtimes'/r['id']
                if 'captured' in r:
                    captured = r['captured']
                    service._copy_runtime(captured,captured['presentation'],destination)
                else:
                    if any(path.is_symlink() for path in r['directory'].rglob('*')):
                        raise ValueError('Test launch requires a folder without symbolic links')
                    shutil.copytree(r['directory'],destination,ignore=shutil.ignore_patterns('.git','.env*'))
            if project_source is not None:
                (base/'work/project').rename(base/'work/runtimes/code-server/exercise')
            # Inspect the exact copies to be launched, including the last dependent,
            # before starting even the first prerequisite.
            for r in selected:
                service._project(s,r)
            for r in selected:
                if cancel.is_set():
                    raise NativeDataError('RUNTIME_SESSION_STOPPED')
                name = r['id']
                runtime = r.get('captured', r)
                directory = base/'work/runtimes'/name
                profile = profiles[name]
                try:
                    require_approval(runtime, profile, directory)
                except NativeDataError as error:
                    raise NativeDataError(error.code, name, detail='Check the program and choose Review and save.') from error
                try:
                    inspect_service(runtime, profile, directory)
                except (ValueError, OSError) as error:
                    raise ValueError(f'{name} · {error}') from error
            for r in selected:
                s.launches[r['id']] = service._start(s,r.get('captured',r),base/'work/runtimes'/r['id'])
            return 'Ready · test finished and stopped'
        finally:
            failures=[]
            for launch in reversed(list(s.launches.values())):
                try:
                    service._stop_launch(launch)
                except ValueError as error:
                    failures.append(str(error))
            service.close()
            if failures:
                raise ValueError('Cleanup pending: '+' '.join(failures))


def controllers(live, root, output, identity):
    result=[]
    if live and live.sessions:
        result.append(('Preview',lambda body:live.control_services(identity,body)))
    server = get_registered_server(root,output_directory=output)
    if server:
        result.append(('Present',lambda body:_request(server,'/control/services',dict(
            graphUuid=identity.graph_uuid,publicationUuid=identity.publication_uuid,**body))))
    return result


def control(request, body):
    result = request(body)
    deadline=time.monotonic()+130
    while 'operation' in result and time.monotonic()<deadline:
        time.sleep(.15)
        result=request(result)
    if 'operation' in result:
        raise ValueError('Still pending. Refresh status before retrying.')
    if 'error' in result:
        raise ValueError(result['error'])
    return result
