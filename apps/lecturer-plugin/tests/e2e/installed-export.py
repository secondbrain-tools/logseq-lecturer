"""Read only the disposable host through an installed Lecturer wheel.
Run with the Lecturer venv's python -I; dependencies are installed there,
while the application and packaged resources must come from installed_site.
"""
import json
import os
from pathlib import Path
import sys
config = json.loads(sys.stdin.readline()) if '--watch' in sys.argv else json.load(sys.stdin)
site = Path(config['installed_site']).resolve()
# Remove this development environment's editable application finder. Keep
# dependency site-packages; application imports must resolve only from the wheel.
sys.meta_path[:] = [f for f in sys.meta_path if not getattr(f, '__module__', '').startswith('__editable__')]
sys.path_hooks[:] = [f for f in sys.path_hooks if not getattr(f, '__module__', '').startswith('__editable__')]
sys.path[:] = [p for p in sys.path if not str(p).startswith('__editable__')]
# The editable path hook stays cached for site-packages and would add the
# development checkout to the app namespace package.
import importlib
sys.path_importer_cache.clear()
importlib.invalidate_caches()
sys.path.insert(0, str(site))
# app is a namespace package: all resource roots must come from this wheel.
# Use a dependency-only environment if another installed/editable app remains.
import app
assert all(Path(p).resolve().is_relative_to(site) for p in app.__path__), list(app.__path__)
from app import cli
assert Path(cli.__file__).resolve().is_relative_to(site), cli.__file__
from app.cli import main
if '--watch' in sys.argv:
    import runpy
    runpy.run_path(str(Path(__file__).with_name('installed-preview.py')))['measure'](config)
    raise SystemExit(0)

if config.get('probe'):
    from app.authoring.slide_reference import format_slide_reference
    from app.authoring.native_adapter import NativeAdapter
    from app.authoring.source_location import SourceLocator
    from app.logseq.gateway import Endpoint, NativeGateway
    from app.logseq.native import PublicationIdentity
    from app.logseq.repository import NativeRepository
    from app.logseq.snapshot import SnapshotAcquirer

    gateway = NativeGateway(Endpoint(config['api']['url'], config['api']['token']))
    gateway.connect()
    repo = NativeRepository(gateway)
    identity = PublicationIdentity(config['graph'], config['publication'])
    result = {}
    for target in ('presentation', 'document'):
        snapshot = SnapshotAcquirer(repo, target=target).acquire(identity)
        adapter = NativeAdapter(snapshot)
        locator = SourceLocator(snapshot, lambda row: adapter.kind(row)[0])
        location = locator.locate(config['probe']['slide'])
        result[target] = {'node': location.node_uuid, 'reference': format_slide_reference(location.slide[0])}
    print(json.dumps(result))
    raise SystemExit(0)

os.environ['LECTURER_CONTEXT_TEST_TOKEN'] = config['api']['token']
# generate replaces the retired export command; an isolated settings file keeps the
# developer's desktop settings out of the run (add-command-line-automation).
import io
import tempfile
import yaml
targets = [t for t in config.get('targets', 'presentation,document').split(',') if t]
outputs = 'both' if set(targets) == {'presentation', 'document'} else targets[0] if targets else 'none'
settings = {'output-dir': config['artifact_root'], 'artifact-root': config['artifact_root']}
if config.get('theme_catalog'):
    settings['templates'] = {'root-directories': [config['theme_catalog']]}
with tempfile.TemporaryDirectory(prefix='installed-export-') as directory:
    settings_file = Path(directory) / 'config.yaml'
    settings_file.write_text(yaml.safe_dump(settings))
    stdout = io.StringIO()
    code = main(['--config', str(settings_file), '--endpoint', config['api']['url'],
                 '--token-env', 'LECTURER_CONTEXT_TEST_TOKEN', 'generate', config['graph'] + '/' + config['publication'],
                 '--outputs', outputs, '--force', '--format', 'json',
                 *(['--preset', config['preset']] if config.get('preset') else [])], stdout=stdout)
document = json.loads(stdout.getvalue())
if code:
    print(json.dumps(document), file=sys.stderr)
    raise SystemExit(code)
# The specs read the per-Publication build fields of the former export report.
print(json.dumps(document['result']['publications'][0]))
raise SystemExit(0)
