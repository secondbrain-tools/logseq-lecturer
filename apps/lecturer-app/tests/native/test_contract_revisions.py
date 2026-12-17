"""Retire and revise authoring fields through versioned extensions (ADR-suite-011)."""
import hashlib
import json
from copy import deepcopy

import pytest

from app.contracts import ContractError, load_contracts
from app.contracts.extensions import extend_authoring


def field(key, status='implemented', label='Label', choices=None, allowed=('block',)):
    record = {
        'key': key, 'apiKey': 'logseq_lecturer_' + key, 'type': 'default', 'cardinality': 'one',
        'target': 'presentation', 'path': 'media.' + key, 'allowedTypes': list(allowed),
        'semantics': {'status': status, 'activation': {'always': True}}, 'ui': {'label': label},
    }
    if choices is not None:
        record['choices'] = [{'key': k, 'uuid': 'u-' + k, 'label': k, 'legacy': False} for k in choices]
    return record


BASE = {'schemaVersion': 1, 'types': [{'key': 'block', 'parents': []}],
        'fields': [field('size'), field('fit', choices=['contain', 'cover', 'natural'])]}
DATA = json.dumps(BASE).encode()
DIGEST = hashlib.sha256(DATA).hexdigest()


def extension(**operations):
    return {'version': 1, 'baseAuthoringSha256': DIGEST, 'schemaVersion': 2, 'types': [], 'fields': [],
            'extendFields': [], **operations}


def revised(key, **changes):
    record = deepcopy(next(f for f in BASE['fields'] if f['key'] == key))
    for name, value in changes.items():
        record[name] = value
    return record


def test_a_revision_retires_a_field_and_keeps_it_in_the_contract():
    retired = revised('size', semantics={'status': 'retired', 'activation': {'always': True}})
    result = extend_authoring(json.loads(DATA), extension(reviseFields=[retired]), DIGEST)
    current = {f['key']: f for f in result['fields']}
    assert current['size']['semantics']['status'] == 'retired'
    assert [f['key'] for f in result['fields']] == ['size', 'fit']
    assert result['schemaVersion'] == 2


def test_a_revision_retires_a_choice_and_relabels_the_others():
    fit = revised('fit', ui={'label': 'Cropping'})
    fit['choices'][2]['legacy'] = True
    fit['choices'][0]['label'] = 'Show whole image'
    result = extend_authoring(json.loads(DATA), extension(reviseFields=[fit]), DIGEST)
    choices = {c['key']: c for c in next(f for f in result['fields'] if f['key'] == 'fit')['choices']}
    assert choices['natural']['legacy'] is True and choices['contain']['label'] == 'Show whole image'


@pytest.mark.parametrize('name,value', [('path', 'media.other'), ('target', 'shared'), ('apiKey', 'x'),
                                        ('type', 'number'), ('cardinality', 'many'), ('allowedTypes', ['slide'])])
def test_identity_and_scope_cannot_be_revised(name, value):
    with pytest.raises(ContractError, match='AUTHORING_EXTENSION_REVISION_FORBIDDEN'):
        extend_authoring(json.loads(DATA), extension(reviseFields=[revised('size', **{name: value})]), DIGEST)


def test_a_revision_may_reorder_allowed_types():
    base = json.loads(DATA)
    base['fields'][0]['allowedTypes'] = ['block', 'slide']
    data = json.dumps(base).encode()
    record = deepcopy(base['fields'][0])
    record['allowedTypes'] = ['slide', 'block']
    ext = {**extension(reviseFields=[record]), 'baseAuthoringSha256': hashlib.sha256(data).hexdigest()}
    result = extend_authoring(json.loads(data), ext, hashlib.sha256(data).hexdigest())
    assert result['fields'][0]['allowedTypes'] == ['slide', 'block']


def test_a_choice_cannot_disappear():
    fit = revised('fit')
    fit['choices'] = fit['choices'][:2]
    with pytest.raises(ContractError, match='AUTHORING_EXTENSION_CHOICE_REMOVED'):
        extend_authoring(json.loads(DATA), extension(reviseFields=[fit]), DIGEST)


def test_only_fields_of_earlier_layers_can_be_revised():
    with pytest.raises(ContractError, match='AUTHORING_EXTENSION_REVISE_UNKNOWN'):
        extend_authoring(json.loads(DATA), extension(reviseFields=[field('missing')]), DIGEST)
    added = field('fresh')
    with pytest.raises(ContractError, match='AUTHORING_EXTENSION_REVISE_UNKNOWN'):
        extend_authoring(json.loads(DATA), extension(fields=[added], reviseFields=[deepcopy(added)]), DIGEST)


def test_a_field_is_revised_once_per_extension():
    record = revised('size', ui={'label': 'Size'})
    with pytest.raises(ContractError, match='AUTHORING_EXTENSION_REVISION_DUPLICATE'):
        extend_authoring(json.loads(DATA), extension(reviseFields=[record, deepcopy(record)]), DIGEST)


def test_the_packaged_chain_retires_the_replaced_media_inputs():
    fields = {f['key']: f for f in load_contracts(verify_hashes=True)['authoring-contract.json']['fields']}
    for key in ('media_width', 'media_height', 'presentation_media_autoscale'):
        assert fields[key]['semantics']['status'] == 'retired', key
    natural = next(c for c in fields['media_fit']['choices'] if c['key'] == 'natural')
    assert natural['legacy'] is True
    for key in ('presentation_media_size', 'presentation_media_preferred_height', 'document_media_size',
                'document_media_max_height', 'presentation_media_width', 'document_media_height'):
        assert fields[key]['semantics']['status'] == 'implemented', key


def test_inserted_properties_must_be_new_and_follow_a_known_field():
    for key, after in [('size', 'fit'), ('fresh', 'missing')]:
        base = deepcopy(BASE)
        base['types'][0]['properties'] = ['size', 'fit']
        change = extension(fields=[field('fresh')], insertProperties=[{'after': after, 'keys': [key]}])
        with pytest.raises(ContractError, match='AUTHORING_EXTENSION_PROPERTY_INVALID'):
            extend_authoring(base, change, DIGEST)


def test_packaged_caption_properties_are_available_on_the_same_types():
    contract = load_contracts(verify_hashes=True)['authoring-contract.json']
    for owner in contract['types']:
        keys = owner['properties']
        for target in ('presentation', 'document'):
            assert (target + '_figure_caption' in keys) == ('figure_caption' in keys)
