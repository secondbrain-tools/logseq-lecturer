"""Component versions and the paths the app uses, for the desktop About text and the command line."""
import hashlib
import platform
from importlib import metadata
from pathlib import Path

APP_NAME = 'Logseq Lecturer'
DISTRIBUTION = 'logseq-lecturer'


def app_version():
    try:
        return metadata.version(DISTRIBUTION)
    except Exception:
        return 'unknown'


def _package_version(name):
    try:
        return metadata.version(name)
    except Exception:
        return 'unknown'


def authoring_revision():
    """The packaged authoring extensions the app applies, in application order."""
    from app.contracts import load_contracts
    manifest = load_contracts()['manifest']
    extensions = manifest.get('authoringExtensions', [])
    names = [item.get('file') or item.get('name') or str(item) if isinstance(item, dict) else str(item) for item in extensions]
    return {'extensions': names, 'contractVersion': load_contracts()['authoring-contract.json'].get('version')}


def qualified_hosts():
    from app.contracts import load_contracts
    host = load_contracts().get('qualification.json', {}).get('host', {})
    return [host['tag']] if host.get('tag') else []


def local_versions():
    """Everything ``version`` reports without a Logseq connection."""
    version = app_version()
    return {
        'app': version,
        # One product version per release (ADR-suite-002): the plugin released with this app.
        'plugin': {'released': version},
        'typst': _package_version('typst'),
        'python': platform.python_version(),
        'qualifiedLogseq': qualified_hosts(),
        'authoring': authoring_revision(),
    }


def preview_registry_directory(artifact_root, output_directory=None):
    """Where Preview keeps its server registry for this scope (computed, never created)."""
    root = Path(artifact_root).absolute()
    scope = str(root) if output_directory is None else str(root) + '\n' + str(Path(output_directory).absolute())
    return root.parent / '.lecturer-preview' / hashlib.sha256(scope.encode()).hexdigest()


def paths(settings, *, state_file):
    """The paths of ``settings`` (an ``app.application.settings.Settings``) without creating any."""
    from app.template_architecture.builtin import builtin_directory
    output = Path(settings.output_directory).expanduser().absolute()
    root = settings.artifact_root
    return {
        'settingsFile': str(settings.file),
        'stateFile': str(state_file),
        'outputDirectory': str(output),
        'buildsRoot': str(output / 'builds'),
        'artifactRoot': str(root),
        'templateRoots': [str(path) for path in settings.template_roots],
        'builtinCatalog': str(builtin_directory()),
        'previewRegistry': str(preview_registry_directory(root, output)),
        'sessions': str(root.parent / '.lecturer-sessions'),
    }
