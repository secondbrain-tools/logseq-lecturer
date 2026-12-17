"""The composition catalog as the desktop menus and the command line offer it."""
from collections.abc import Mapping
from pathlib import Path

from app.template_architecture import ArtifactType, TemplateCatalog

KINDS = {
    'templates': ArtifactType.TEMPLATE,
    'themes': ArtifactType.THEME,
    'presets': ArtifactType.PRESET,
    'app-presets': ArtifactType.PRESET,
}
OUTPUTS = ('presentation', 'document')


def _sorted(items):
    return sorted(items, key=lambda value: value.casefold())


def discover(roots):
    return TemplateCatalog.discover_native(roots)


def desktop_choices(catalog):
    """``(themes by output, App Presets, templates by output)`` as the desktop menus offer them."""
    manifests = catalog.manifests.values()
    presets = _sorted([m.id for m in manifests if m.is_app_preset])

    def by_output(kind):
        return {target: _sorted([m.id for m in manifests if m.type == kind and target in m.outputs])
                for target in OUTPUTS}

    return by_output(ArtifactType.THEME), presets, by_output(ArtifactType.TEMPLATE)


def presets(catalog):
    return _sorted([m.id for m in catalog.manifests.values() if m.type == ArtifactType.PRESET])


def source_root(manifest, roots):
    path = manifest.manifest_path or manifest.source
    if path is None:
        return None
    for root in roots:
        try:
            Path(path).resolve().relative_to(Path(root).resolve())
        except ValueError:
            continue
        return str(root)
    return None


def _version(manifest):
    path = manifest.manifest_path
    if path is None:
        return None
    try:
        import yaml
        data = yaml.safe_load(Path(path).read_text(encoding='utf-8'))
    except Exception:
        return None
    return data.get('version') if isinstance(data, dict) else None


def tokens(manifest):
    """The Theme tokens a Template declares or a Theme sets itself (declare-theme-tokens)."""
    from app.authoring.styling import TokenError, token_declarations
    if manifest.type == ArtifactType.TEMPLATE:
        try:
            declared = token_declarations(manifest.theme_tokens, manifest.outputs)
        except TokenError as error:
            return [{'name': str(error), 'error': 'TEMPLATE_TOKEN_DECLARATION_INVALID'}]
        return [{'name': d.name, 'type': d.type, 'outputs': list(d.outputs), 'default': d.default,
                 'description': d.description} for d in sorted(declared, key=lambda d: d.name)]
    if manifest.type == ArtifactType.THEME and isinstance(manifest.tokens, Mapping):
        return [{'name': str(name), 'value': str(value)} for name, value in sorted(manifest.tokens.items())]
    return []


def fonts(manifest):
    """The font families a Template or Theme declares, as written; the files are not read (ship-fonts-with-themes)."""
    if not isinstance(manifest.fonts, Mapping):
        return []
    return [{'family': str(family), 'files': [str(f) for f in files] if isinstance(files, (list, tuple)) else []}
            for family, files in manifest.fonts.items()]


def describe(manifest, roots):
    return {
        'id': manifest.id,
        'type': 'app-preset' if manifest.is_app_preset else manifest.type.value,
        'name': manifest.name,
        'version': _version(manifest),
        'outputs': list(manifest.outputs),
        'parent': manifest.extends,
        'root': source_root(manifest, roots),
        'manifest': str(manifest.manifest_path) if manifest.manifest_path else None,
        'tokens': tokens(manifest),
        'fonts': fonts(manifest),
    }


def listing(catalog, kind, roots, output=None):
    """Artifacts of ``kind`` (``templates``, ``themes``, ``presets``, ``app-presets``) in menu order."""
    wanted = KINDS[kind]
    items = [m for m in catalog.manifests.values() if m.type == wanted
             and (kind != 'app-presets' or m.is_app_preset)
             and (output is None or output in m.outputs)]
    return [describe(m, roots) for m in sorted(items, key=lambda m: m.id.casefold())]


def find(catalog, artifact_id):
    """Every artifact with ``artifact_id``; an ID can name a Theme and a Template at once."""
    return [m for m in catalog.manifests.values() if m.id == artifact_id]


def copy_template_into(source_id, new_id, root, active_roots):
    """Copy template: copy built-in ``source_id`` as ``new_id`` into ``root``; return the new folder."""
    from app.template_architecture.builtin import builtin_directory
    from app.template_architecture.copy_template import copy_template
    from app.template_architecture.template_copy_filesystem import publish_template, read_builtin_template

    builtins = TemplateCatalog.discover_native(builtin_directory())
    source_ids = builtins.list_ids(ArtifactType.TEMPLATE)
    active = TemplateCatalog.discover_native(active_roots)
    occupied_ids = set(source_ids) | set(active.list_ids(ArtifactType.TEMPLATE))
    return copy_template(source_id, new_id, root, occupied_ids=occupied_ids,
                         read_template=read_builtin_template, publish_template=publish_template)


def builtin_template_ids():
    from app.template_architecture.builtin import builtin_directory
    return TemplateCatalog.discover_native(builtin_directory()).list_ids(ArtifactType.TEMPLATE)


def missing_for_custom_only(roots) -> tuple[str, ...]:
    """Which of the two artifact types that every output needs the custom directories lack."""
    try:
        catalog = discover(roots)
    except Exception:  # An unreadable catalog supplies nothing; the settings file check names the reason.
        return ('template', 'theme')
    return tuple(kind.value for kind in (ArtifactType.TEMPLATE, ArtifactType.THEME) if not catalog.list_ids(kind))
