"""Export test-catalog app presets from native rows in an isolated captured host fixture."""
from pathlib import Path
from contextlib import contextmanager
from dataclasses import replace
from shutil import copytree
from tempfile import TemporaryDirectory
from uuid import NAMESPACE_URL, uuid5

import os
import shutil
from app.contracts import load_contracts
from app.native_processor import NativeProcessor
from app.template_architecture import ArtifactType, PageHeaderSelection, TemplateCatalog
from catalog_roots import FIXTURE_CATALOG, PUBLIC_CATALOG
from test_target_snapshot import TargetSnapshotTests


def fixture_identity(name):
    return str(uuid5(NAMESPACE_URL, 'publisher.app-component.' + name))


@contextmanager
def app_component_fixture(directory, app, components, *, document_only=(), overlay=(), roots=()):
    case = TargetSnapshotTests()
    case.setUp()
    try:
        contract = load_contracts()['authoring-contract.json']
        type_spec = next(item for item in contract['types'] if item['key'] == 'app-component')
        block_spec = next(item for item in contract['types'] if item['key'] == 'block')
        block_type = case.host.by_uuid[block_spec['uuid']]
        tag = dict(block_type, id=900001, uuid=type_spec['uuid'],
                   ident=':plugin.class.logseq-lecturer/lpBlockAppComponent')
        tag[':logseq.property.class/extends'] = [{'id': block_type['id']}]
        case.host.rows[tag['id']] = case.host.by_uuid[tag['uuid']] = tag
        properties = {}
        publication = case.host.by_uuid[case.identity.publication_uuid]
        publication.pop(':plugin.property.logseq-lecturer/' + case.fields['apps']['apiKey'], None)
        for index, key in enumerate(('app_component_app_id', 'app_component_id'), 900002):
            field = case.fields[key]
            ident = ':plugin.property.logseq-lecturer/' + field['apiKey']
            row = {'id': index, 'uuid': fixture_identity(key), 'ident': ident,
                   'title': key, ':logseq.property/type': 'default', 'cardinality': ':db.cardinality/one'}
            case.host.rows[index] = case.host.by_uuid[row['uuid']] = row
            properties[key] = ident
        for index, component in enumerate(components):
            role = f'slide{min(index + 1, 3)}'
            slide = case.host.by_uuid[case.roles[role]]
            if index < 3:
                for row_id, row in list(case.host.rows.items()):
                    if row.get('parent', {}).get('id') == slide['id']:
                        del case.host.rows[row_id]
            placement_id = 900010 + index * 2
            key = role if index < 3 else f'extra-{index}'
            row = {'id': placement_id, 'uuid': fixture_identity(key), 'title': 'Demo',
                   'parent': {'id': slide['id']}, 'order': f'a{max(0, index - 2)}', 'page': slide['page'],
                   'tags': [{'id': tag['id']}], properties['app_component_app_id']: app,
                   properties['app_component_id']: component}
            fallback = {'id': placement_id + 1, 'uuid': fixture_identity(key + '-fallback'),
                        'title': 'Static explanation for ' + component,
                        'parent': {'id': placement_id}, 'order': 'a0', 'page': slide['page']}
            if component in document_only:
                case.choice(fallback, 'visibility', 'document')
            for item in ((row,) if index == 2 else (row, fallback)):
                case.host.rows[item['id']] = case.host.by_uuid[item['uuid']] = item
        roots = [PUBLIC_CATALOG, FIXTURE_CATALOG, *roots]
        catalog = TemplateCatalog.discover_native(roots)
        with TemporaryDirectory(prefix='lecturer-app-fixture-') as resources:
            entry = catalog.require_exact(app, ArtifactType.APP)
            source = Path(resources) / app
            copytree(entry.source, source)
            for relative_path, backing in overlay:
                target = source / relative_path
                target.parent.mkdir(parents=True, exist_ok=True)
                try:
                    os.link(backing, target)
                except OSError:
                    shutil.copyfile(backing, target)
            manifests = dict(catalog.manifests)
            manifests[(app, ArtifactType.APP)] = replace(entry, source=source)
            catalog = TemplateCatalog.from_manifests(manifests.values(), root=catalog.root, origin=catalog.origin)
            processor = NativeProcessor(case.repo, directory, template_roots=roots, catalog=catalog)
            processor._fixture_case = case  # lets tooling apply fixture edits; not production API
            yield processor, case.identity
    finally:
        case.doCleanups()


def export_fixture(directory, app, preset, components):
    return export_selection(directory, app, components, PageHeaderSelection(preset=preset, theme='fixture-banner'))


def export_selection(directory, app, components, selection):
    with app_component_fixture(directory, app, components) as (processor, identity):
        result = processor.export(identity, requested=('presentation',), requests={'presentation': selection})
        return result.generation.directory / 'presentation'


if __name__ == '__main__':
    import json
    import sys
    root = Path(sys.argv[1])
    explainer = export_fixture(root / 'explainer', 'fixture-explainer', 'fixture-explainer-preset', (
        'step-architecture', 'step-tokens', 'step-architecture', 'step-logits'))
    # Three placements: the fixture replaces the content of exactly as many Slides as it gets
    # placements, and a Slide that keeps its original content refers to rows that are gone.
    simulator = export_fixture(root / 'simulator', 'fixture-simulator', 'fixture-simulator-preset',
                               ('Phase', 'Phase', 'Sweep'))
    # The built-in demonstration App: controls, histogram and summary on one Slide each,
    # and two more histograms beside the summary. It is selected as an App, without a Preset.
    demo = export_selection(root / 'demo', 'lecturer-demo', (
        'experiment-controls', 'experiment-histogram', 'experiment-summary',
        'experiment-histogram', 'experiment-histogram'), PageHeaderSelection(apps=('lecturer-demo',)))
    print(json.dumps({'explainer': str(explainer), 'simulator': str(simulator), 'demo': str(demo)}))
