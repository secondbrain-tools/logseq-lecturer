"""The Demo graph source covers the authoring contract (demo-graph: Cover the authoring contract).

The source under ``demo/graph`` is read with PyYAML, the contract is the one the
app loads. No Logseq runs. ``coverage_problems`` is the rule; the tests below
apply it to the real source and prove with small sources that it detects a field
without a demonstration and an outdated exclusion.

``screenshot_problems`` is the rule of the screenshot manifest (demo-graph:
Capture demo screenshots): every screenshot that the source shows is listed, and
every listed file is stored with the listed SHA-256. The rule does not judge
whether a screenshot still shows the current product.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

import yaml

from app.contracts import load_contracts

ROOT = Path(__file__).resolve().parents[4]
SOURCE = ROOT / 'demo' / 'graph'
CONTENT_KEYS = ('text', 'code', 'math', 'image', 'video', 'diagram')
CONTRACT = load_contracts()['authoring-contract.json']


def read_source(directory):
    """The page mappings of a source, each with the entries of its included outline files."""
    directory = Path(directory)
    load = lambda name: yaml.safe_load((directory / name).read_text(encoding='utf-8'))
    pages = []
    for name in load('graph.yaml')['pages']:
        data = load(name)
        for page in data if isinstance(data, list) else [data]:
            children = list(page.get('children') or [])
            for included in page.get('include') or []:
                children.extend(load(included))
            pages.append({**page, 'children': children})
    return pages


def usage(pages, contract=CONTRACT):
    """Types, fields and choices that the entries of ``pages`` use."""
    type_keys = {item['key'] for item in contract['types']}
    choice_fields = {item['key'] for item in contract['fields'] if item.get('choices')}
    used = {'types': set(), 'fields': set(), 'choices': set()}

    def visit(entry, kind):
        if kind:
            used['types'].add(kind)
        for key, value in (entry.get('set') or {}).items():
            used['fields'].add(key)
            if key in choice_fields:
                used['choices'].update((key, choice) for choice in (value if isinstance(value, list) else [value]))
        for child in entry.get('children') or []:
            visit(child, next((key for key in child if key in type_keys), None))

    for page in pages:
        visit(page, page.get('type'))
    return used


def required(contract=CONTRACT):
    """What the source has to show: applicable types, implemented fields, their current choices."""
    fields = [item for item in contract['fields'] if item['semantics']['status'] == 'implemented']
    return {
        'types': {item['key'] for item in contract['types'] if not item.get('abstract')},
        'fields': {item['key'] for item in fields},
        'choices': {(item['key'], choice['key']) for item in fields
                    for choice in item.get('choices') or [] if not choice.get('legacy')},
    }


def coverage_problems(pages, exclusions, contract=CONTRACT):
    """Every violation of the coverage rule, as one sentence each; empty when the rule holds."""
    need, used, problems = required(contract), usage(pages, contract), []
    excluded = {
        'types': dict(exclusions.get('types') or {}),
        'fields': dict(exclusions.get('fields') or {}),
        'choices': {(field, choice): reason for field, choices in (exclusions.get('choices') or {}).items()
                    for choice, reason in choices.items()},
    }
    name = lambda item: '%s: %s' % item if isinstance(item, tuple) else item
    for kind, label in (('types', 'type'), ('fields', 'field'), ('choices', 'choice')):
        for item in sorted(need[kind] - used[kind] - set(excluded[kind]), key=name):
            # A choice of an excluded field is excluded with its field.
            if kind == 'choices' and item[0] in excluded['fields']:
                continue
            problems.append(f'The {label} {name(item)} is neither used in the source nor excluded.')
        for item, reason in sorted(excluded[kind].items(), key=lambda pair: name(pair[0])):
            if item not in need[kind]:
                problems.append(f'The exclusion of the {label} {name(item)} names nothing that the contract requires.')
            elif item in used[kind]:
                problems.append(f'The exclusion of the {label} {name(item)} is outdated: the source uses it.')
            if not isinstance(reason, str) or len(reason.strip()) < 12:
                problems.append(f'The exclusion of the {label} {name(item)} needs a reason.')
    for field, choice in sorted(excluded['choices']):
        if field in excluded['fields']:
            problems.append(f'The exclusion of the choice {field}: {choice} repeats the exclusion of its field.')
    return problems


def test_the_demo_graph_source_covers_the_authoring_contract():
    exclusions = yaml.safe_load((SOURCE / 'exclusions.yaml').read_text(encoding='utf-8')) or {}
    problems = coverage_problems(read_source(SOURCE), exclusions)
    assert not problems, '\n'.join(problems)


def test_retired_and_derived_fields_and_legacy_choices_need_no_demonstration():
    need = required()
    assert 'block_type' not in need['fields'] and 'media_width' not in need['fields']
    assert ('tone', 'caution') not in need['choices'] and ('tone', 'warning') in need['choices']
    assert 'structure' not in need['types'] and 'slide' in need['types']


def _contract(*fields):
    return {'types': [{'key': 'slide'}, {'key': 'node', 'abstract': True}], 'fields': [
        {'key': key, 'semantics': {'status': 'implemented'}, 'choices': [{'key': choice} for choice in choices]}
        for key, choices in fields]}


def _pages(**values):
    return [{'page': 'P', 'children': [{'slide': 'S', 'set': values}]}]


def test_a_field_without_a_demonstration_fails_and_is_named():
    contract = _contract(('slide_layout', ['flow', 'columns']), ('block_rotation', []))
    problems = coverage_problems(_pages(slide_layout='flow'), {'choices': {'slide_layout': {'columns': 'Shown in another deck.'}}}, contract)
    assert problems == ['The field block_rotation is neither used in the source nor excluded.']


def test_an_unused_choice_and_an_unused_type_fail():
    contract = _contract(('slide_layout', ['flow', 'columns']))
    contract['types'].append({'key': 'quote'})
    assert coverage_problems(_pages(slide_layout='flow'), {}, contract) == [
        'The type quote is neither used in the source nor excluded.',
        'The choice slide_layout: columns is neither used in the source nor excluded.']


def test_an_outdated_exclusion_fails_and_is_named():
    contract = _contract(('media_blend', ['normal', 'luminosity']))
    exclusions = {'choices': {'media_blend': {'luminosity': 'It needs a photograph to show.'}}}
    problems = coverage_problems(_pages(media_blend=['normal', 'luminosity']), exclusions, contract)
    assert problems == ['The exclusion of the choice media_blend: luminosity is outdated: the source uses it.']


def test_an_exclusion_outside_the_contract_or_without_a_reason_fails():
    contract = _contract(('slide_layout', ['flow']))
    exclusions = {'fields': {'no_such_field': 'It was removed from the contract.'}, 'types': {'slide': ''}}
    assert coverage_problems([{'page': 'P'}], exclusions, contract) == [
        'The exclusion of the type slide needs a reason.',
        'The field slide_layout is neither used in the source nor excluded.',
        'The exclusion of the field no_such_field names nothing that the contract requires.',
        'The choice slide_layout: flow is neither used in the source nor excluded.']


def test_a_reasoned_exclusion_passes_and_covers_the_choices_of_its_field():
    contract = _contract(('slide_layout', ['flow', 'columns']))
    contract['types'].append({'key': 'browser-pane'})
    exclusions = {'types': {'browser-pane': 'It needs a running presentation session.'},
                  'fields': {'slide_layout': 'Layouts are shown in another Publication.'}}
    assert coverage_problems(_pages(), exclusions, contract) == []


# --- Screenshot manifest ---------------------------------------------------------------------

SCREENSHOTS = 'screenshots'


def shown_screenshots(pages):
    """The screenshot files that the entries of ``pages`` show, as names inside the screenshot folder."""
    found = set()

    def visit(entry):
        if not isinstance(entry, dict):
            return
        values = [entry.get(key) for key in ('image', 'video', 'diagram')] + list((entry.get('set') or {}).values())
        for value in values:
            if isinstance(value, str):
                name = value.removeprefix('asset:')
                if name.startswith(SCREENSHOTS + '/'):
                    found.add(name[len(SCREENSHOTS) + 1:])
        for child in entry.get('children') or []:
            visit(child)

    for page in pages:
        visit(page)
    return found


def screenshot_problems(pages, directory):
    """Problems of the screenshot manifest in ``directory`` for the screenshots that ``pages`` show."""
    directory = Path(directory)
    try:
        entries = json.loads((directory / 'manifest.json').read_text(encoding='utf-8'))['screenshots']
    except (OSError, ValueError, KeyError, TypeError) as error:
        return [f'manifest.json cannot be read: {type(error).__name__}']
    problems = []
    listed = {}
    for entry in entries:
        name = entry.get('file')
        listed[name] = entry
        file = directory / str(name)
        if not file.is_file():
            problems.append(f'{name} is listed but the file is missing.')
        elif hashlib.sha256(file.read_bytes()).hexdigest() != entry.get('sha256'):
            problems.append(f'{name} differs from its listed SHA-256.')
    for name in sorted(shown_screenshots(pages) - set(listed)):
        problems.append(f'{name} is shown by the source but is not listed in manifest.json.')
    return problems


def test_every_screenshot_that_the_demo_graph_shows_is_listed_with_its_digest():
    pages = read_source(SOURCE)
    assert shown_screenshots(pages), 'the tour shows screenshots'
    assert screenshot_problems(pages, SOURCE / 'assets' / SCREENSHOTS) == []


def _screenshots(tmp_path, files, listed):
    for name, data in files.items():
        (tmp_path / name).write_bytes(data)
    entries = [{'file': name, 'sha256': hashlib.sha256(data).hexdigest()} for name, data in listed.items()]
    (tmp_path / 'manifest.json').write_text(json.dumps({'screenshots': entries}), encoding='utf-8')
    return tmp_path


def test_a_shown_screenshot_outside_the_manifest_fails_and_is_named(tmp_path):
    pages = [{'children': [{'slide': 'One', 'children': [
        {'image': 'screenshots/listed.png'}, {'image': 'screenshots/unlisted.png'}, {'image': 'images/other.png'},
        {'contents': 'List', 'set': {'contents_image': 'asset:screenshots/in-a-field.png'}}]}]}]
    directory = _screenshots(tmp_path, {'listed.png': b'one'}, {'listed.png': b'one'})
    assert screenshot_problems(pages, directory) == [
        'in-a-field.png is shown by the source but is not listed in manifest.json.',
        'unlisted.png is shown by the source but is not listed in manifest.json.']


def test_a_changed_or_missing_screenshot_file_fails_and_is_named(tmp_path):
    directory = _screenshots(tmp_path, {'changed.png': b'new pixels'}, {'changed.png': b'old pixels', 'missing.png': b'gone'})
    assert screenshot_problems([], directory) == [
        'changed.png differs from its listed SHA-256.', 'missing.png is listed but the file is missing.']


def test_a_missing_manifest_is_a_problem(tmp_path):
    assert screenshot_problems([], tmp_path) == ['manifest.json cannot be read: FileNotFoundError']

