"""Exercise both strict export paths from the built wheel with captured Logseq rows."""
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
import importlib.metadata
import json
import re
import subprocess
import sys

from app.authoring.styling import ExportClock
from app.contracts import load_contracts
from app.logseq.gateway import Endpoint, NativeGateway
from app.logseq.native import plain
from app.logseq.repository import NativeRepository
from app.native_processor import NativeProcessor
from app.template_architecture.builtin import builtin_directory
import app.native_processor

output, fixtures = map(Path, sys.argv[1:3])
installed_path = Path(app.native_processor.__file__).resolve()
assert installed_path.is_relative_to(Path(sys.prefix).resolve()), installed_path
assert importlib.metadata.version('logseq-publisher') == '0.9.0'
load_contracts(verify_hashes=True)
# Load the captured data and fixture transport without adding a source app path.
sys.path.append(str(fixtures))
from generated_fixture import load_fixture
from test_repository import FixtureHost

snapshot, raw = load_fixture()
host = FixtureHost()
host.graph = snapshot.identity.graph_uuid
roles = raw['roles']
selected = {roles[name] for name in ('publication', 'chapter1', 'chapter2', 'slide1', 'slide3')}
rows = plain(snapshot.entities)
root_id = next(entity['id'] for entity in rows.values() if entity['uuid'] == roles['publication'])
host.rows = {
    entity_id: entity for entity_id, entity in rows.items()
    if entity['uuid'] in selected or entity.get('page', {}).get('id') != root_id
}
host.by_uuid = {row['uuid']: row for row in host.rows.values()}
for source_uuid in selected:
    row = host.by_uuid[source_uuid]
    for key in tuple(row):
        if key.startswith(':plugin.property.logseq-publisher/') or key == 'refs':
            del row[key]

fields = {field['key']: field for field in load_contracts()['authoring-contract.json']['fields']}
def field_ident(key):
    return ':plugin.property.logseq-publisher/' + fields[key]['apiKey']

root = host.by_uuid[roles['publication']]
for key, value, first_id in (('document_heading_numbering', 'sections', 991040),
                             ('numbering', 'roman', 991050)):
    field = fields[key]
    ident = field_ident(key)
    definition = next((row for row in host.rows.values() if row.get('ident') == ident), None)
    if definition is None:
        definition = {'id': first_id, 'uuid': f'00000000-0000-4000-8000-{first_id:012d}',
                      'ident': ident, 'title': key, ':logseq.property/type': 'default',
                      'cardinality': ':db.cardinality/one'}
        host.rows[first_id] = definition
        host.by_uuid[definition['uuid']] = definition
    spec = next(c for c in field['choices'] if c['key'] == value)
    choice = host.by_uuid.get(spec['uuid'])
    if choice is None:
        choice = {'id': first_id+1, 'uuid': spec['uuid'], 'title': spec['label'],
                  ':logseq.property/created-from-property': {'id': definition['id']}}
        host.rows[choice['id']] = choice
        host.by_uuid[choice['uuid']] = choice
    root[ident] = {'id': choice['id']}

graph_path = output/'graph'
graph_path.mkdir(parents=True)
host.responses['logseq.App.getCurrentGraph'] = {'path': str(graph_path)}
gateway = NativeGateway(Endpoint('http://127.0.0.1:1234/api', 'fixture'), transport=host)
gateway.connect()
publisher = NativeProcessor(NativeRepository(gateway), output/'artifacts',
                            template_roots=[builtin_directory()],
                            config={'development': {'verify-hashes': True}})
clock = ExportClock(datetime(2026, 11, 23, tzinfo=timezone.utc), 'UTC')

def export():
    result = publisher.export(snapshot.identity, clock=clock)
    directory = result.generation.directory
    pdf = directory/'document/main.pdf'
    html = directory/'presentation/index.html'
    source = (pdf.parent/'main.typ').read_text()
    visible = subprocess.check_output(['/usr/bin/pdftotext', '-layout', pdf, '-'], text=True)
    return pdf, html, source, visible

pdf, html, source, visible = export()
numbered = ('1 M9 First Chapter', '1.1 M9 Text And Table', '2 M9 Second Chapter', '2.1 M9 Repeated Source')
for heading in numbered:
    assert visible.count(heading) == 2, (heading, visible)
    link = next(line for line in source.splitlines() if '#link(label(' in line and heading in line)
    anchor = re.search(r'label\("(occ-[a-f0-9]+)"\)', link).group(1)
    assert f'<{anchor}>' in source
reveal = html.read_text()
assert 'I M9 First Chapter' in reveal and 'II M9 Second Chapter' in reveal
assert all(heading not in reveal for heading in numbered)
del root[field_ident('document_heading_numbering')]
old_pdf, old_html, _, old_visible = export()
assert all(heading not in old_visible for heading in numbered)
assert old_visible.count('M9 First Chapter') == 2
assert 'I M9 First Chapter' in old_html.read_text()
print(json.dumps({'installedApplication': str(installed_path), 'numberedPDF': sha256(pdf.read_bytes()).hexdigest(),
                  'legacyPDF': sha256(old_pdf.read_bytes()).hexdigest(), 'presentation': sha256(html.read_bytes()).hexdigest(),
                  'strictHashVerification': True, 'numberedHeadingsAndTOC': list(numbered),
                  'presentationChapterNumbering': 'Roman', 'legacyDocumentNumbering': 'off'}, indent=2))
