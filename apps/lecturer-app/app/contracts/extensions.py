"""Authoring revisions leave the archived contract freeze intact.

Extensions add types and fields and may revise fields of earlier layers
(ADR-suite-011). A revision replaces the whole field record, which retires a
field, retires a choice or changes labels, placement and activation. It never
changes identity or scope and never removes a field or a choice."""
from copy import deepcopy
from . import ContractError

# Properties that identify a field or its storage and scope; a revision keeps
# them. The order of allowedTypes may follow the producer; its members may not change.
REVISION_IDENTITY = ('key', 'apiKey', 'type', 'cardinality', 'target', 'path', 'allowedTypes')


def extend_authoring(base, extension, base_digest):
    if extension.get('version') != 1 or extension.get('baseAuthoringSha256') != base_digest:
        raise ContractError('AUTHORING_EXTENSION_BASE_MISMATCH')
    result = deepcopy(base)
    types = {t['key']: t for t in result['types']}
    fields = {f['key']: f for f in result['fields']}
    new_types = {t['key'] for t in extension['types']}
    if new_types & types.keys() or len(new_types) != len(extension['types']):
        raise ContractError('AUTHORING_EXTENSION_TYPE_COLLISION')
    for item in extension['types']:
        if not set(item['parents']) <= (types.keys() | new_types):
            raise ContractError('AUTHORING_EXTENSION_PARENT_UNKNOWN')
    added = {item['key'] for item in extension['fields']}
    for item in extension['fields']:
        if item['key'] in fields:
            raise ContractError('AUTHORING_EXTENSION_FIELD_COLLISION')
        fields[item['key']] = deepcopy(item)
        result['fields'].append(fields[item['key']])
    # Add new fields to existing type inventories without revising type identities.
    for insertion in extension.get('insertProperties', ()):
        keys = insertion['keys']
        if not set(keys) <= added or len(keys) != len(set(keys)):
            raise ContractError('AUTHORING_EXTENSION_PROPERTY_INVALID')
        target = insertion.get('owner')
        if target and (target not in types or any(target not in fields[k]['allowedTypes'] for k in keys)):
            raise ContractError('AUTHORING_EXTENSION_PROPERTY_INVALID')
        for key in keys:
            for owner in fields[key]['allowedTypes']:
                if target and owner != target:continue
                properties = types[owner]['properties']
                if insertion['after'] not in properties or key in properties:
                    raise ContractError('AUTHORING_EXTENSION_PROPERTY_INVALID')
        for owner, record in types.items():
            if target and owner != target:continue
            applicable = [key for key in keys if owner in fields[key]['allowedTypes']]
            if applicable:
                properties = record['properties']
                index = properties.index(insertion['after']) + 1
                properties[index:index] = applicable
    result['types'].extend(deepcopy(extension['types']))
    for update in extension['extendFields']:
        spec = fields[update['key']]
        if not set(update.get('allowedTypes', ())) <= new_types:
            raise ContractError('AUTHORING_EXTENSION_EXISTING_SCOPE_CHANGED')
        spec['allowedTypes'].extend(update.get('allowedTypes', ()))
        for choice in update.get('choices', ()):
            if choice['key'] not in new_types or any(c['uuid'] == choice['uuid'] or c['key'] == choice['key'] for c in spec.get('choices', ())):
                raise ContractError('AUTHORING_EXTENSION_CHOICE_COLLISION')
            spec.setdefault('choices', []).append(deepcopy(choice))
    revised = set()
    for record in extension.get('reviseFields', ()):
        key = record['key']
        if key not in fields or key in added:
            raise ContractError('AUTHORING_EXTENSION_REVISE_UNKNOWN')
        if key in revised:
            raise ContractError('AUTHORING_EXTENSION_REVISION_DUPLICATE')
        revised.add(key)
        spec = fields[key]
        same = lambda name: (sorted(spec.get(name) or ()) == sorted(record.get(name) or ())
                             if name == 'allowedTypes' else spec.get(name) == record.get(name))
        if not all(same(name) for name in REVISION_IDENTITY):
            raise ContractError('AUTHORING_EXTENSION_REVISION_FORBIDDEN')
        choices = lambda item: {(c['key'], c['uuid']) for c in item.get('choices') or ()}
        if not choices(spec) <= choices(record):
            raise ContractError('AUTHORING_EXTENSION_CHOICE_REMOVED')
        spec.clear()
        spec.update(deepcopy(record))
    result['schemaVersion'] = extension['schemaVersion']
    return result
