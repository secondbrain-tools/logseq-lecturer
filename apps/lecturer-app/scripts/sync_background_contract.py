#!/usr/bin/env python3
"""Vendor the additive background roles without rewriting migration freeze evidence."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NAME = 'media-backgrounds-v1.json'
ROLES = {'slide-background', 'block-background'}
FIELDS = {'background_fit', 'background_position', 'background_media_opacity',
          'background_video_loop', 'background_video_autoplay'}
sha = lambda data: hashlib.sha256(data).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--extension', type=Path, required=True)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    packaged = ROOT / 'app/contracts'
    base_bytes = (packaged / 'authoring-contract.json').read_bytes()
    base = json.loads(base_bytes)
    candidate = json.loads((args.extension / 'docs/authoring-contract.json').read_bytes())
    build = json.loads((args.extension / 'dist/BUILD.json').read_bytes())
    assert sha((args.extension / 'dist/index.js').read_bytes()) == build['sha256']
    old_fields = {v['key']: v for v in base['fields']}
    old_types = {v['key']: v for v in base['types']}
    added_fields = [v for v in candidate['fields'] if v['key'] not in old_fields]
    added_types = [v for v in candidate['types'] if v['key'] not in old_types]
    assert {v['key'] for v in added_fields} == FIELDS
    assert {v['key'] for v in added_types} == ROLES
    updates = []
    for spec in candidate['fields']:
        old = old_fields.get(spec['key'])
        if old is None:
            continue
        allowed = [v for v in spec['allowedTypes'] if v not in old['allowedTypes']]
        choices = [v for v in spec.get('choices', ()) if v['key'] not in {c['key'] for c in old.get('choices', ())}]
        assert set(allowed) <= ROLES
        # An earlier editor-only retirement removed this already-retired link.
        if spec['key'] != 'legacy_properties':
            assert set(old['allowedTypes']) <= set(spec['allowedTypes'])
        for key in old:
            if key not in ('allowedTypes', 'choices'):
                assert old[key] == spec.get(key), (spec['key'], key)
        for choice in old.get('choices', ()):
            assert choice in spec.get('choices', ()), (spec['key'], choice['key'])
        if allowed or choices:
            updates.append(dict(key=spec['key'], allowedTypes=allowed, **({'choices': choices} if choices else {})))
    extension = dict(version=1, id='media-backgrounds-v1', baseAuthoringSha256=sha(base_bytes),
                     schemaVersion=candidate['schemaVersion'], types=added_types,
                     fields=added_fields, extendFields=updates,
                     producer=dict(extensionBuild=build['fingerprint'], extensionBundleSha256=build['sha256']),
                     validation=dict(python='tests/native/test_backgrounds.py',
                                     editor='tests/backgrounds.test.js',
                                     browser='tests/backgrounds-browser.mjs',
                                     nativeHostAcceptance='not claimed by this additive revision'))
    data = (json.dumps(extension, indent=2) + '\n').encode()
    manifest_path = packaged / 'manifest.json'
    manifest = json.loads(manifest_path.read_bytes())
    manifest.setdefault('authoringExtensions', [])
    if NAME not in manifest['authoringExtensions']:
        manifest['authoringExtensions'].append(NAME)
    manifest['files'][NAME] = sha(data)
    manifest_data = (json.dumps(manifest, indent=2) + '\n').encode()
    if args.check:
        assert (packaged / NAME).read_bytes() == data, 'Background contract drift; export/build extension and synchronize again'
        assert manifest_path.read_bytes() == manifest_data
    else:
        (packaged / NAME).write_bytes(data)
        manifest_path.write_bytes(manifest_data)
    print('Verified additive media background contract; archived base contracts preserved.')


if __name__ == '__main__':
    main()
