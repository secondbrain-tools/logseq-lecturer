"""Catalog queries and Copy template."""
from pathlib import Path

from app.application import catalog as catalog_use_cases
from app.application import settings as settings_use_cases

from ..output import FAILED, USAGE, CliError, Reply, table


def _catalog(settings):
    roots = settings.template_roots
    try:
        return catalog_use_cases.discover(roots), roots
    except (ValueError, OSError, KeyError) as error:
        raise CliError(FAILED, 'CATALOG_INVALID', f'The template catalog cannot be read: {error}',
                       result={'roots': [str(root) for root in roots]}) from None


def list_kind(kind):
    def command(args, settings, console):
        catalog, roots = _catalog(settings)
        items = catalog_use_cases.listing(catalog, kind, roots, args.output)
        text = table([(item['id'], ', '.join(item['outputs']), item['root'] or '') for item in items],
                     ('ID', 'OUTPUTS', 'ROOT')) if items else [f'No {kind}.']
        return Reply({'kind': kind, 'output': args.output, 'items': items}, text)
    return command


def show(args, settings, console):
    catalog, roots = _catalog(settings)
    found = catalog_use_cases.find(catalog, args.id)
    if not found:
        raise CliError(FAILED, 'ARTIFACT_NOT_FOUND', f'No catalog artifact has the ID {args.id}.')
    items = [catalog_use_cases.describe(manifest, roots) for manifest in found]
    text = []
    for item in items:
        text += [f"{item['id']} ({item['type']})", f"  Version: {item['version'] or 'not declared'}",
                 '  Outputs: ' + ', '.join(item['outputs']), f"  Parent: {item['parent'] or 'none'}",
                 f"  Root: {item['root']}", f"  Manifest: {item['manifest']}"]
        for font in item['fonts']:
            text.append(f"  Font {font['family']}: {len(font['files'])} file{'s' if len(font['files']) != 1 else ''}")
        for token in item['tokens']:
            if 'error' in token:
                text.append(f"  Token {token['name']}: {token['error']}")
            elif 'value' in token:
                text.append(f"  Token {token['name']}: {token['value']}")
            else:
                default = f"default {token['default']}" if token['default'] is not None else 'no default'
                text.append(f"  Token {token['name']}: {token['type']}, {', '.join(token['outputs'])}, {default}")
    return Reply({'items': items}, text)


def copy(args, settings, console):
    root = Path(args.to).expanduser().absolute()
    try:
        destination = catalog_use_cases.copy_template_into(args.source_id, args.new_id, root, settings.template_roots)
    except (KeyError, ValueError) as error:
        raise CliError(USAGE, 'TEMPLATE_COPY_INVALID', str(error).strip("'\"")) from None
    except OSError as error:
        raise CliError(FAILED, 'TEMPLATE_COPY_FAILED', str(error)) from None
    destination = Path(destination)
    manifest = next((p for p in (destination / 'manifest.yaml', destination / 'manifest.yml', destination / 'manifest.json')
                     if p.exists()), destination)
    result = {'id': args.new_id, 'directory': str(destination), 'manifest': str(manifest), 'rootAdded': False}
    text = [f'Created {destination}']
    if args.add_root:
        roots = [str(r) for r in settings.config['templates']['root-directories']]
        if str(root) not in roots:
            settings_use_cases.set_value(settings.file, 'templates.root-directories', roots + [str(root)])
        settings_use_cases.set_value(settings.file, 'templates.only-custom-directories', False)
        result['rootAdded'] = True
        text.append(f'Added {root} to templates.root-directories alongside the built-ins.')
    return Reply(result, text)
