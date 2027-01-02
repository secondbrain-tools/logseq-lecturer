"""Host-side observations and container ownership for presentation services."""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, ProxyHandler

from app.application.presentation_services import validate_profile
from app.artifacts.publisher import atomic_json
from app.logseq.native import NativeDataError


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def healthy(base, path, timeout=1):
    if not path:
        return True
    origin = urlsplit(base)
    url = f'{origin.scheme}://{origin.netloc}/' + path.lstrip('/')
    try:
        with build_opener(ProxyHandler({}), NoRedirect).open(url, timeout=timeout) as response:
            return 200 <= response.status < 300
    except (OSError, ValueError):
        return False


def reserve_port(port=0):
    with socket.socket() as sock:
        try:
            sock.bind(('127.0.0.1', port))
            return sock.getsockname()[1]
        except OSError as error:
            raise NativeDataError('SERVICE_PORT_UNAVAILABLE', detail=str(port)) from error


def command(runtime, profile):
    override = profile.get('local', {})
    original = runtime.get('start') or []
    executable = override.get('executable') or next(iter(original), '')
    return [executable, *override.get('args', original[1:])]


def executable_path(runtime, profile, directory):
    name = command(runtime,profile)[0]
    directory = Path(directory).resolve()
    if not name:
        return None
    if '/' in name and not os.path.isabs(name):
        base = Path(directory).resolve()
        value = (base / name).resolve()
        if not value.is_relative_to(base):
            raise ValueError('Start script is outside the runtime directory')
        return value if value.is_file() else None
    path = shutil.which(name)
    return Path(path).absolute() if path else None


def signature(runtime, profile, directory):
    """Cover both the selected launch and the script bytes behind its name."""
    digest = hashlib.sha256()
    directory = Path(directory).resolve()
    definition = {k:runtime.get(k) for k in ('id','manifest','start','service','healthUrl')}
    # Earlier private specs stored the exact built-in command without a manifest
    # fingerprint. Match only that declaration and never a custom replacement.
    if (runtime.get('id')=='code-server' and not runtime.get('manifest')
            and not runtime.get('service') and not runtime.get('env') and not runtime.get('tools')):
        from app.template_architecture import TemplateCatalog
        from app.template_architecture.builtin import builtin_directory
        from app.logseq.native import plain
        installed = TemplateCatalog.discover_native([builtin_directory()]).get('code-server')
        if runtime.get('start')==list(installed.start) and runtime.get('healthUrl')==installed.health_url:
            definition.update(manifest=installed.manifest_sha256,service=plain(installed.service))
    settings = {k:v for k,v in profile.items() if k != 'approval'}
    digest.update(json.dumps([definition, settings],sort_keys=True).encode())
    if profile.get('provider','local') == 'local':
        exe = executable_path(runtime,profile,directory)
        if exe:
            name = command(runtime,profile)[0]
            identity = exe.relative_to(directory) if '/' in name and not os.path.isabs(name) else exe.resolve()
            digest.update(str(identity).encode())
            digest.update(exe.read_bytes())
        for part in command(runtime,profile)[1:]:
            path = Path(part.replace('{runtime_dir}',str(directory)))
            if not path.is_absolute():
                path = directory / path
            if not part.startswith('/') and not path.resolve().is_relative_to(directory):
                raise ValueError('Script argument is outside the runtime directory')
            if path.is_file():
                digest.update(path.read_bytes())
    return digest.hexdigest()


def require_approval(runtime,profile,directory):
    if profile.get('approval') != signature(runtime,profile,directory):
        raise NativeDataError('SERVICE_REVIEW_REQUIRED',runtime['id'])


def inspect_service(runtime, profile, directory):
    mode = validate_profile(profile)
    if mode == 'external':
        base = profile['external']['url']
        if not healthy(base,profile.get('health-path') or urlsplit(base).path or '/',2):
            raise ValueError('Unreachable · check the external address and health path')
        return 'Reachable'
    if profile.get('port'):
        reserve_port(profile['port'])
    if mode == 'docker':
        image = docker_image(profile['docker']['image'])
        if image != profile['docker'].get('identity'):
            raise ValueError('Image changed · review the local image')
        return 'Image available'
    if not runtime.get('start') and runtime.get('tools'):
        return 'Tools only'
    path = executable_path(runtime,profile,directory)
    if not path:
        raise ValueError('Executable missing · choose an installed program or script')
    if not os.access(path,os.X_OK) and not command(runtime,profile)[0].startswith('./'):
        raise ValueError('Script is not executable')
    args = profile.get('local',{}).get('version-args',runtime.get('service',{}).get('version-args'))
    if args and profile.get('approval') == signature(runtime,profile,directory):
        try:
            result = subprocess.run([str(path),*args],capture_output=True,timeout=4,
                                    stdin=subprocess.DEVNULL,check=True)
            return 'Available · '+(result.stdout or result.stderr).decode(errors='replace').split('\n')[0][:140]
        except (OSError,subprocess.SubprocessError) as error:
            raise ValueError('Version check failed · verify executable and arguments') from error
    return 'Available' if profile.get('approval') else 'Found · review before running'


def docker(*args, timeout=10):
    if not shutil.which('docker'):
        raise ValueError('Docker CLI missing · install Docker or choose Local')
    try:
        result = subprocess.run(['docker',*args],stdout=subprocess.PIPE,stderr=subprocess.PIPE,
                                stdin=subprocess.DEVNULL,timeout=timeout,check=True)
        return result.stdout.decode().strip()
    except (OSError,subprocess.SubprocessError) as error:
        raise ValueError('Docker '+args[0]+' failed · check engine access and configuration') from error


def local_engine():
    host = os.environ.get('DOCKER_HOST')
    context = docker('context','inspect','--format','{{.Endpoints.docker.Host}}')
    if not context.startswith('unix://') or (host and not host.startswith('unix://')):
        raise ValueError('Select a local Docker engine')
    version = docker('version','--format','{{.Server.Version}}')
    if int(version.split('.')[0]) < 28:
        raise ValueError('Use Docker Engine 28 or newer for loopback isolation')
    return docker('info','--format','{{.ID}}')


def docker_image(image, *, download=False):
    local_engine()
    if download:
        docker('pull',image,timeout=300)
    try:
        return docker('image','inspect','--format','{{.Id}}',image)
    except ValueError as error:
        raise ValueError('Image missing · choose Download image') from error


class Container:
    """A journaled launch intent survives a disconnected client or server crash."""
    def __init__(self, path, record):
        self.path, self.record = path, record

    @classmethod
    def start(cls, session, key, profile, folder):
        options = profile['docker']
        image = docker_image(options['image'])
        if options.get('identity') != image:
            raise ValueError('Review the local image before starting')
        nonce = secrets.token_hex(16)
        name = 'lecturer-'+nonce
        record = dict(engine=local_engine(), name=name, label=session.id+'-'+nonce, image=image)
        item = cls(session.directory/('container-'+key+'.json'),record)
        atomic_json(item.path,record)
        target = options.get('project-target','/workspace')
        inner = str(options['container-port'])
        if ',' in str(folder):
            raise ValueError('Docker project paths cannot contain commas')
        try:
            docker('network','create','--label','lecturer.owner='+record['label'],name)
            args = [v.replace('{project_dir}',target).replace('{port}',inner).replace('{host}','0.0.0.0')
                    for v in options.get('args',())]
            record['id'] = docker('create','--pull=never','--name',name,'--network',name,
                '--label','lecturer.owner='+record['label'],'--user',f'{os.getuid()}:{os.getgid()}',
                '--publish',f"127.0.0.1:{profile.get('port') or ''}:{inner}",
                '--mount',f'type=bind,src={folder},dst={target}',image,*args, timeout=30)
            atomic_json(item.path,record)
            docker('start',record['id'],timeout=30)
            mapping = docker('port',record['id'],inner+'/tcp')
            if not mapping.startswith('127.0.0.1:'):
                raise ValueError('Missing loopback mapping')
            item.port = int(mapping.split(':')[1])
            item.target = target
            return item
        except BaseException:
            item.release()
            raise

    def release(self):
        if not self.path.exists():
            return
        record = self.record
        if not record['engine'] or local_engine() != record['engine']:
            raise ValueError('Docker engine changed · review outstanding cleanup')
        name = record['name']
        for kind in ('container','network'):
            ids = docker(kind,'ls',*(['-a'] if kind=='container' else []),
                         '--no-trunc','--filter','name='+name,'--format','{{.ID}} {{.Names}}' if kind=='container' else '{{.ID}} {{.Name}}')
            for line in ids.splitlines():
                identifier, label = line.split(' ',1)
                if label != name:
                    continue
                metadata = json.loads(docker(kind,'inspect',identifier))[0]
                labels = metadata['Config']['Labels'] if kind=='container' else metadata['Labels']
                if (not labels or labels.get('lecturer.owner') != record['label'] or
                        (kind=='container' and (record.get('id',identifier)!=identifier or metadata['Image']!=record['image']))):
                    raise ValueError('Ownership mismatch · review outstanding cleanup')
                docker(kind,'rm',*(['-f'] if kind=='container' else []),identifier)
        self.path.unlink(missing_ok=True)
