"""Generate with a customized template (change remove-capability-receipts)."""
import pytest
import yaml

from app.authoring.diagnostic_text import describe
from app.authoring.diagnostics import PreflightError
from app.template_architecture import PageHeaderSelection
from app.template_architecture.copy_template import copy_template
from app.template_architecture.template_copy_filesystem import publish_template, read_builtin_template
from app_component_fixture import app_component_fixture

APP = 'lecturer-demo'
COMPONENTS = ('experiment-controls', 'experiment-histogram', 'experiment-summary')


def selection(target):
    return PageHeaderSelection(template='course-look', apps=(APP,) if target == 'presentation' else None)


@pytest.fixture
def copied(tmp_path):
    root = tmp_path / 'own-catalog'
    root.mkdir()
    copy_template('suite-default', 'course-look', root, occupied_ids=(),
                  read_template=read_builtin_template, publish_template=publish_template)
    return root / 'templates/course-look'


def test_generate_with_an_edited_copy(tmp_path, copied):
    stylesheet = copied / 'template/layout.css'
    stylesheet.write_text(stylesheet.read_text() + '\n.edited-by-author { color: red; }\n')
    with app_component_fixture(tmp_path / 'run', APP, COMPONENTS, roots=(tmp_path / 'own-catalog',)) as (processor, identity):
        result = processor.export(identity, requested=('presentation', 'document'),
                                  requests={target: selection(target) for target in ('presentation', 'document')})
        output = result.generation.directory
        assert 'edited-by-author' in (output / 'presentation/template/layout.css').read_text()
        assert next((output / 'document').rglob('*.pdf')).read_bytes().startswith(b'%PDF-')
    assert {d.message for d in result.report.diagnostics if d.code == 'TEMPLATE_SELECTED'} == {'course-look'}


def test_miss_a_declared_file(tmp_path, copied):
    manifest = yaml.safe_load((copied / 'manifest.yaml').read_text())
    manifest['resources'] = {**(manifest.get('resources') or {}), 'logo': 'template/logo.svg'}
    (copied / 'manifest.yaml').write_text(yaml.safe_dump(manifest, sort_keys=False))
    with app_component_fixture(tmp_path / 'run', APP, COMPONENTS, roots=(tmp_path / 'own-catalog',)) as (processor, identity):
        with pytest.raises(PreflightError) as caught:
            processor.export(identity, requested=('presentation',), requests={'presentation': selection('presentation')})
        assert processor.publisher.current(identity) is None
    [problem] = [d for d in caught.value.report.diagnostics if d.severity == 'error']
    view = describe(problem)
    assert 'course-look' in view.summary + view.explanation and 'template/logo.svg' in view.summary + view.explanation
    assert 'internal problem' not in view.summary
