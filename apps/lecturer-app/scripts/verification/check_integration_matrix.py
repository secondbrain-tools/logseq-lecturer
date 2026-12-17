"""Check the frozen wire schema and execute active matrix cases without rewriting it."""
import json
from pathlib import Path
import tarfile

from field_conformance import execute
from consumer_conformance import execute_consumers
from producer_conformance import execute_producers

ROOT = Path(__file__).resolve().parents[2]
INPUTS = ROOT / 'tests/verification-inputs'


def check_wire_schema():
    with tarfile.open(INPUTS / 'M0-01/input-snapshot.tar.gz') as saved:
        original = json.load(saved.extractfile('extension/docs/schema-manifest.json'))
    contract = json.loads((ROOT / 'contracts/drafts/authoring-contract.json').read_text())
    gate = json.loads((INPUTS / 'LR-01/result.json').read_text())
    prefix = gate['identityRewrite']['apiKeyPrefix']
    fields = {field['key']: field for field in contract['fields']}
    tags = {tag['key'] for tag in contract['types']}
    for tag in original['tags']:
        assert tag['key'] in tags, tag['key']
    for old in original['properties']:
        field = fields[old['key']]
        assert field['apiKey'] == old['apiKey'].replace(prefix['from'], prefix['to'], 1), old['key']
        for key in ('type', 'cardinality'):
            assert field[key] == old[key], (old['key'], key)
        choices = {item['key'] for item in field.get('choices', [])}
        for item in old.get('choices', []):
            assert item['key'] in choices, (old['key'], item['key'])


def cases(report):
    if report['status'] != 'passed' or report['failures']:
        raise ValueError(report['failures'])
    names = {case['case'] for case in report['cases']}
    if not names or len(names) != len(report['cases']):
        raise ValueError('Missing or duplicate conformance cases')
    return names


def main():
    check_wire_schema()
    expected = cases(execute())
    report = execute_consumers()
    consumers = cases(report)
    producers = cases(execute_producers(report))
    if consumers & producers or consumers | producers != expected:
        raise ValueError('Each active matrix case needs exactly one execution')
    print(f'Checked {len(expected)} cases through {len(consumers)} consumers and {len(producers)} producers.')


if __name__ == '__main__':
    main()
