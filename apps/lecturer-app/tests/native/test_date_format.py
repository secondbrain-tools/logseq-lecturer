"""The date format of a Publication (change add-date-format-setting)."""
from datetime import date

import pytest

from app.authoring.dates import DATE_FORMATS, format_date

EXAMPLES = {
    'numeric': ('14.12.2026', '03.05.2027'),
    'iso': ('2026-12-14', '2027-05-03'),
    'long-de': ('14. Dezember 2026', '3. Mai 2027'),
    'long-en': ('14 December 2026', '3 May 2027'),
    'month-year-de': ('Dezember 2026', 'Mai 2027'),
    'month-year-en': ('December 2026', 'May 2027'),
}


def test_the_six_formats_are_offered_in_order():
    assert DATE_FORMATS == tuple(EXAMPLES)


@pytest.mark.parametrize('fmt', EXAMPLES)
def test_write_both_example_dates(fmt):
    assert (format_date(date(2026, 12, 14), fmt), format_date(date(2027, 5, 3), fmt)) == EXAMPLES[fmt]


def test_every_month_has_its_name():
    assert [format_date(date(2027, m, 1), 'month-year-de').split()[0] for m in range(1, 13)] == [
        'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
    assert [format_date(date(2027, m, 1), 'month-year-en').split()[0] for m in range(1, 13)] == [
        'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']


def test_an_unknown_format_is_refused():
    with pytest.raises(ValueError):
        format_date(date(2026, 12, 14), 'short')


# --- Resolution and metadata (task 2.3) ---------------------------------------------------------

from datetime import datetime, timezone

from app.authoring.models import AuthoringPublication, ContentNode, FieldValue
from app.authoring.resolver import SettingsResolver
from app.authoring.styling import ExportClock
from app.logseq.native import PublicationIdentity

G, P, D = ('00000000-0000-0000-0000-00000000000' + n for n in '125')
CLOCK = ExportClock(datetime(2026, 12, 14, 9, tzinfo=timezone.utc), 'Europe/Berlin')


def metadata(fields, *, profile=None, template=None):
    root = ContentNode(P, 'publication', 'Signals', fields={k: FieldValue('value', v) for k, v in fields.items()})
    design = ContentNode(D, 'design-profile', 'Profile', fields={k: FieldValue('value', v) for k, v in (profile or {}).items()}) if profile is not None else None
    resolver = SettingsResolver(AuthoringPublication(PublicationIdentity(G, P), root, 'snapshot', 'fp'), target='presentation',
                                profile=design, template_defaults=template or {})
    return CLOCK.metadata(root, resolver.resolve(root, ()).as_plan_settings())


def test_print_the_same_date_on_slides_and_in_the_pdf():
    data = metadata({'date_mode': 'fixed', 'publication_date': '2026-12-14', 'date_format': 'long-de'})
    assert (data['date'], data['dateIso'], data['dateFormat']) == ('14. Dezember 2026', '2026-12-14', 'long-de')


def test_set_the_format_for_all_lectures():
    profile = {'date_format': 'month-year-en'}
    assert metadata({}, profile=profile)['date'] == 'December 2026'
    assert metadata({'date_format': 'numeric'}, profile=profile)['date'] == '14.12.2026'


def test_the_template_default_comes_after_the_profile():
    assert metadata({}, template={'date_format': 'long-en'})['date'] == '14 December 2026'
    assert metadata({}, profile={'date_format': 'iso'}, template={'date_format': 'long-en'})['date'] == '2026-12-14'


def test_keep_a_custom_date_text():
    data = metadata({'date_mode': 'custom', 'date_label': 'Summer term 2026', 'date_format': 'long-en'})
    assert (data['date'], data['dateIso']) == ('Summer term 2026', '')


def test_show_no_date_whatever_the_format():
    assert metadata({'date_mode': 'none', 'date_format': 'long-en'})['date'] == ''


def test_use_a_template_without_a_date_default():
    data = metadata({'date_mode': 'fixed', 'publication_date': '2026-12-14'})
    assert (data['date'], data['dateFormat']) == ('2026-12-14', 'iso')


# --- Both outputs with Suite Default (tasks 2.3 and 3.1) ----------------------------------------

import subprocess
from dataclasses import replace
from types import SimpleNamespace

from app.authoring.styling import theme_values
from app.compiler_process import compile_bounded
from app.native_processor import NativeProcessor, font_directories
from app.renderer.resource_bundle import snapshot_bundle
from app.template_architecture import PageHeaderSelection, TemplateCatalog, TemplateCompositionResolver
from app.template_architecture.materializer import TemplateMaterializer
from pathlib import Path

PUBLIC = Path(__file__).parents[4] / 'template-modules'


def shown_dates(tmp_path, fields, *, without_default=False):
    """The date on the Title Slide and in the PDF title block, generated through the real _payload."""
    from html_fixture import node, plan
    result = {}
    for target in ('presentation', 'document'):
        composition = TemplateCompositionResolver(TemplateCatalog.discover_native([PUBLIC])).resolve(
            PageHeaderSelection(template='suite-default'), requested_output=target)
        if without_default:
            # A Template copy that sets no date default: Suite Default without its date_format.
            composition = replace(composition, authoring_defaults={k: v for k, v in composition.authoring_defaults.items() if k != 'date_format'})
        captured = TemplateMaterializer(cache_dir=tmp_path / ('cache-' + target)).capture(composition)
        root = {'date_mode': 'fixed', 'publication_date': '2026-12-14', **fields}
        target_plan = plan([node('title', 'slide', 'Signals', {'slide_type': 'title'}), node('s', 'slide', 'Body')],
                           root_fields=root, target=target, template_defaults=composition.authoring_defaults)
        prepared = SimpleNamespace(plan=target_plan, logos=(), resolver=SimpleNamespace(theme=lambda families=None: theme_values({}, (), families)))
        settings = target_plan.roots[0].settings if target_plan.roots else {}
        data = CLOCK.metadata(target_plan.publication.root, settings)
        generated, _, _ = NativeProcessor._payload(None, prepared, composition, captured, None, {}, CLOCK, data,
                                                   '17c07884-b8f3-4e9a-9792-c9609353b280')
        if target == 'presentation':
            html = generated['index.html'].decode()
            result[target] = html.split('class="pub-meta-date">', 1)[1].split('<', 1)[0]
        else:
            directory = tmp_path / 'document'
            for name, data_ in {**snapshot_bundle(captured), **generated}.items():
                path = directory / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data_)
            pdf = compile_bounded(directory / 'main.typ', root=directory, timestamp=CLOCK.timestamp,
                                  font_directories=font_directories(generated))
            (tmp_path / 'main.pdf').write_bytes(pdf)
            text = subprocess.run(['pdftotext', '-l', '1', str(tmp_path / 'main.pdf'), '-'], capture_output=True, text=True, check=True).stdout
            result[target] = text
    return result


def test_open_an_existing_presentation_and_its_pdf(tmp_path):
    shown = shown_dates(tmp_path, {})
    assert shown['presentation'] == '14.12.2026'
    assert '14.12.2026' in shown['document'] and '2026-12-14' not in shown['document']


def test_choose_another_format_with_suite_default(tmp_path):
    shown = shown_dates(tmp_path, {'date_format': 'long-en'})
    assert shown['presentation'] == '14 December 2026'
    assert '14 December 2026' in shown['document']


def test_print_the_same_long_german_date_in_both_outputs(tmp_path):
    shown = shown_dates(tmp_path, {'date_format': 'long-de'})
    assert shown['presentation'] == '14. Dezember 2026'
    assert '14. Dezember 2026' in shown['document']


def test_keep_a_custom_date_text_in_both_outputs(tmp_path):
    shown = shown_dates(tmp_path, {'date_mode': 'custom', 'date_label': 'Summer term 2026', 'date_format': 'long-en'})
    assert shown['presentation'] == 'Summer term 2026'
    assert 'Summer term 2026' in shown['document']


def test_use_a_template_without_a_date_default_in_both_outputs(tmp_path):
    shown = shown_dates(tmp_path, {}, without_default=True)
    assert shown['presentation'] == '2026-12-14'
    assert '2026-12-14' in shown['document']
