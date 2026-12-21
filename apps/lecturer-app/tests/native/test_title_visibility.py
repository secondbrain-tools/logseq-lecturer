"""Plan and export variants of the captured native fixture through production composition."""
import shutil
import subprocess

import pytest
import yaml

from app.authoring.diagnostics import PreflightError
from app.logseq.target_snapshot import TargetSnapshotBuilder
from app.native_processor import NativeProcessor
from app.template_architecture import TemplateCatalog, TemplateCompositionResolver
from catalog_roots import PUBLIC_CATALOG
from test_performance import native_case


def rename(row, title):
    row.update(title=title, content=title, **{'full-title': title})


def test_title_slide_assets_and_combined_export(native_case, tmp_path):
    case = native_case
    case.add_choice_field('slide_type')
    rows = {key: case.host.by_uuid[value] for key, value in case.roles.items()}
    rename(rows['publication'], 'Research Notes')
    rename(rows['slide1'], 'Methods')
    # The second Slide owns the fixture's only image. Remove the cross-reference
    # to that image so that the default document can be generated.
    cover = rows['slide2']
    rename(cover, 'Talk Cover')
    case.choice(cover, 'slide_type', 'title')
    subtitle = rows['figureRef']
    subtitle.update(parent={'id': cover['id']}, refs=[], order='a2')
    rename(subtitle, 'Deck Introduction')

    builder = TargetSnapshotBuilder(case.repo, case.compositions)
    processor = NativeProcessor(case.repo, tmp_path / 'artifacts', template_roots=[PUBLIC_CATALOG])
    for always in (False, True):
        if always:
            case.choice(cover, 'visibility', 'show')
        document = builder.prepare(case.identity, 'document')
        assert len(document.snapshot.assets) == int(always)
        assert (subtitle['uuid'] in document.plan.canonical_occurrences) == always
        generation = processor.export(case.identity, requested=('presentation', 'document')).generation
        html = (generation.directory / 'presentation/index.html').read_text()
        pdf = generation.directory / 'document/main.pdf'
        text = ' '.join(subprocess.check_output(['pdftotext', pdf, '-'], text=True).split())
        assert 'Research Notes' in text and 'Methods' in text
        for label in ('Talk Cover', 'Deck Introduction'):
            assert label in html
            assert (label in text) == always


def test_external_reference_below_title_slide(native_case):
    case = native_case
    case.add_choice_field('slide_type')
    # The ordinaryRef block links to ordinary, outside the selected Publication.
    parent = case.host.by_uuid[case.roles['library']]
    parent['tags'] = case.host.by_uuid[case.roles['slide1']]['tags']
    case.choice(parent, 'slide_type', 'title')
    builder = TargetSnapshotBuilder(case.repo, case.compositions)
    builder.prepare(case.identity, 'presentation')
    with pytest.raises(PreflightError) as caught:
        builder.prepare(case.identity, 'document')
    assert 'REFERENCE_HIDDEN' in {error.code for error in caught.value.report.errors}
    case.choice(parent, 'visibility', 'show')
    builder.prepare(case.identity, 'document')


def test_template_visibility_precedes_title_fallback(native_case, tmp_path):
    case = native_case
    case.add_choice_field('slide_type')
    case.choice(case.host.by_uuid[case.roles['slide1']], 'slide_type', 'title')
    catalog = shutil.copytree(PUBLIC_CATALOG, tmp_path / 'catalog')
    manifest = catalog / 'templates/suite-default/manifest.yaml'
    template = yaml.safe_load(manifest.read_text())
    template['authoring-defaults']['visibility'] = 'show'
    manifest.write_text(yaml.safe_dump(template))
    compositions = TemplateCompositionResolver(TemplateCatalog.discover_native(catalog))
    builder = TargetSnapshotBuilder(case.repo, compositions)
    for target in ('presentation', 'document'):
        plan = builder.prepare(case.identity, target).plan
        assert case.roles['slide1'] in plan.canonical_occurrences
        assert case.roles['text'] in plan.canonical_occurrences
