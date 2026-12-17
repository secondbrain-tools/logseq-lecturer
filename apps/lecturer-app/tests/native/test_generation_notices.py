"""generation-notices: which notices a run reports, and with which severity."""
from types import SimpleNamespace

from app.authoring.diagnostic_text import describe, message_spec
from app.authoring.diagnostics import DOCUMENT_ADAPTATIONS, notice_severity
from app.logseq.native import PublicationIdentity
from app.native_processor import build_notices, composition_diagnostics
from app.template_architecture import PageHeaderSelection
from app_component_fixture import app_component_fixture

IDENTITY = PublicationIdentity('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002')
DEMO_APP = 'lecturer-demo'
DEMO_COMPONENTS = ('experiment-controls', 'experiment-histogram', 'experiment-summary')
COMPOSITION_CODES = {'ARTIFACT_TARGET_INAPPLICABLE', 'COMPOSITION_NOTICE'}


def test_a_default_composition_and_an_app_for_the_presentation_report_nothing_for_the_document(tmp_path):
    with app_component_fixture(tmp_path, DEMO_APP, DEMO_COMPONENTS) as (processor, identity):
        report = processor.plan(identity, requested=('presentation', 'document'), requests={
            'presentation': PageHeaderSelection(apps=(DEMO_APP,))})
    assert [d for d in report.diagnostics if d.code in COMPOSITION_CODES] == []


def test_an_app_requested_for_the_document_is_reported_with_its_own_code(tmp_path):
    with app_component_fixture(tmp_path, DEMO_APP, DEMO_COMPONENTS) as (processor, identity):
        report = processor.plan(identity, requested=('presentation', 'document'), requests={
            'document': PageHeaderSelection(apps=(DEMO_APP,))})
    notices = [d for d in report.diagnostics if d.code in COMPOSITION_CODES]
    assert [(d.code, d.target, d.severity, dict(d.params)) for d in notices] == [
        ('ARTIFACT_TARGET_INAPPLICABLE', 'document', 'warning', {'artifact': DEMO_APP})]
    view = describe(notices[0])
    assert view.summary == f'The artifact "{DEMO_APP}" does not apply to this output.'
    assert DEMO_APP in view.action and 'internal problem' not in view.summary


def token_notices(report):
    return [(d.code, d.target, d.severity, dict(d.params)) for d in report.diagnostics if d.code in COMPOSITION_CODES | {'THEME_TOKEN_UNKNOWN'}]


def test_a_misspelled_theme_token_is_reported_and_the_presentation_is_generated(tmp_path):
    theme = tmp_path / 'own-catalog/themes/campus'
    theme.mkdir(parents=True)
    (theme / 'manifest.yaml').write_text('id: campus\ntype: theme\nappearance-interface: suite-appearance-v1\n'
                                         'extends: default\ntokens:\n  slide-text-sise: 34px\n')
    with app_component_fixture(tmp_path / 'run', DEMO_APP, DEMO_COMPONENTS, roots=(tmp_path / 'own-catalog',)) as (processor, identity):
        result = processor.export(identity, requested=('presentation',), requests={
            'presentation': PageHeaderSelection(theme='campus', apps=(DEMO_APP,))})
        html = (result.generation.directory / 'presentation/index.html').read_text()
    assert token_notices(result.report) == [('THEME_TOKEN_UNKNOWN', 'presentation', 'warning', {
        'theme': 'campus', 'token': 'slide-text-sise', 'template': 'suite-default'})]
    assert '36px' in html and 'slide-text-sise' not in html


def test_the_bundled_theme_only_warns_with_a_template_copy_that_declares_no_tokens(tmp_path):
    import shutil
    import yaml
    from pathlib import Path
    copy = tmp_path / 'own-catalog/templates/older-copy'
    shutil.copytree(Path(__file__).parents[2] / 'app/builtin_artifacts/templates/suite-default', copy)
    manifest = yaml.safe_load((copy / 'manifest.yaml').read_text())
    manifest['id'] = 'older-copy'
    del manifest['theme-tokens']
    (copy / 'manifest.yaml').write_text(yaml.safe_dump(manifest, sort_keys=False))
    with app_component_fixture(tmp_path / 'run', DEMO_APP, DEMO_COMPONENTS, roots=(tmp_path / 'own-catalog',)) as (processor, identity):
        report = processor.plan(identity, requested=('presentation',), requests={
            'presentation': PageHeaderSelection(template='older-copy', theme='default')})
    assert token_notices(report) == [('THEME_TOKEN_UNKNOWN', 'presentation', 'warning', {
        'theme': 'default', 'token': 'accent-secondary', 'template': 'older-copy'})]


def test_a_notice_of_another_form_stays_a_composition_notice():
    [diagnostic] = composition_diagnostics(IDENTITY, 'document', ('SOMETHING ELSE',))
    assert (diagnostic.code, diagnostic.message) == ('COMPOSITION_NOTICE', 'SOMETHING ELSE')


def test_the_pdf_form_of_a_presentation_feature_is_information():
    build = SimpleNamespace(
        renderer_diagnostics=({'code': 'DOCUMENT_ANIMATION_STATIC'},
                              {'code': 'DOCUMENT_LAYOUT_LINEARIZED', 'nodeUuid': 'l'},
                              {'code': 'DOCUMENT_VIDEO_STATIC', 'nodeUuid': 'v'},
                              {'code': 'DOCUMENT_DIAGRAM_STATIC', 'nodeUuid': 'd'},
                              {'code': 'DOCUMENT_MEDIA_SHADOW_OMITTED', 'nodeUuid': 'p', 'field': 'media.shadow'},
                              {'code': 'DOCUMENT_COLUMN_BREAK_SINGLE_COLUMN', 'nodeUuid': 'c'}))
    reported = [(d.code, d.severity) for d in build_notices(IDENTITY, 'document', build)]
    assert reported == [('DOCUMENT_ANIMATION_STATIC', 'info'), ('DOCUMENT_LAYOUT_LINEARIZED', 'warning'),
                        ('DOCUMENT_VIDEO_STATIC', 'info'), ('DOCUMENT_DIAGRAM_STATIC', 'info'),
                        ('DOCUMENT_MEDIA_SHADOW_OMITTED', 'info'), ('DOCUMENT_COLUMN_BREAK_SINGLE_COLUMN', 'warning')]


def test_every_adaptation_has_a_description_of_its_own():
    assert len(DOCUMENT_ADAPTATIONS) == 14
    for code in sorted(DOCUMENT_ADAPTATIONS):
        spec, kind = message_spec(code)
        assert kind == 'explicit', code
        assert notice_severity(code) == 'info'
        # The family for unusable media files must not describe a picture that is shown.
        assert 'cannot be used' not in spec.summary, code
    video, _ = message_spec('DOCUMENT_VIDEO_STATIC')
    assert video.summary == 'The PDF shows one frame of a video.'
    assert notice_severity('DOCUMENT_PAGINATION_SURFACE_LINEARIZED') == 'warning'


def test_the_omitted_title_slide_is_described():
    spec, kind = message_spec('DOCUMENT_TITLE_SLIDE_OMITTED')
    assert kind == 'explicit'
    assert 'printed nowhere' in spec.summary and 'Slide type' in spec.action and 'Visibility' in spec.action


def document_codes(children):
    from app.renderer.typst_renderer import DocumentRenderer
    from html_fixture import plan
    return {notice['code'] for notice in DocumentRenderer().render(plan(children, target='document')).diagnostics}


def test_a_page_break_outside_a_frame_does_not_announce_a_linearized_frame():
    from html_fixture import node
    breaking = [node('slide', 'slide', children=[node('text'), node('next', fields={'page_break': True})])]
    assert 'DOCUMENT_PAGINATION_SURFACE_LINEARIZED' not in document_codes(breaking)
    framed = [node('slide', 'slide', children=[node('frame', 'group', children=[node('inner', fields={'page_break': True})])])]
    assert 'DOCUMENT_PAGINATION_SURFACE_LINEARIZED' in document_codes(framed)


def test_the_renderer_reports_each_reduced_pdf_form_for_its_block():
    from html_fixture import node
    cells = [node('a'), node('b')]
    nested = node('outer', 'group', fields={'layout_common': 'columns'}, children=[node('inner', 'group', fields={'layout_common': 'columns'}, children=cells), node('c')])
    assert 'DOCUMENT_LAYOUT_LINEARIZED' in document_codes([node('slide', 'slide', children=[nested])])
    rows = node('rows', 'group', fields={'layout_common': 'rows'}, children=cells)
    assert 'DOCUMENT_ROWS_NATURAL_FLOW' in document_codes([node('slide', 'slide', children=[rows])])


def test_animated_content_is_found_for_the_document_notice():
    from app.native_processor import animated
    from html_fixture import node, plan
    still = [node('slide', 'slide', children=[node('text')])]
    moving = [node('slide', 'slide', children=[node('group', 'group', fields={'sequence_mode': 'slides'}, children=[node('a'), node('b')])])]
    assert not animated(plan(still, target='document'))
    assert animated(plan(moving, target='document'))
