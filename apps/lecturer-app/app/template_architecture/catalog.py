from __future__ import annotations

from copy import deepcopy
from dataclasses import replace
from functools import lru_cache
from pathlib import Path
from types import MappingProxyType
import hashlib,re
from typing import Iterable, Mapping

import yaml

from .models import (
    ArtifactManifest,
    ArtifactType,
    CompositionDefaults,
    PresetSpec,
    TemplateDefaults,
    RuntimeTool,
    RuntimeTool,
)


class AmbiguousArtifactIdError(KeyError):
    """Raised when an untyped ID lookup matches multiple artifact types."""

    def __init__(self, artifact_id: str, types: set[ArtifactType]):
        self.artifact_id = artifact_id
        self.types = frozenset(types)
        formatted = ", ".join(sorted(t.value for t in types))
        super().__init__(f"Ambiguous artifact id {artifact_id!r}: registered for {formatted}")

_MANIFEST_FILENAMES = ("manifest.yaml", "manifest.yml", "manifest.json")


@lru_cache(maxsize=64)
def _parse_manifest(content: bytes):
    return yaml.safe_load(content)


def _optional_id(data, key):
    value = data.get(key)
    if value is not None and (not isinstance(value, str) or not re.fullmatch(r'[a-z0-9][a-z0-9._-]*', value)):
        raise ValueError(f'ARTIFACT_ID_INVALID: {key}')
    return value


def _slide_variants(data, manifest_file):
    """The Slide variants a Template supports; without a declaration only ``standard``."""
    from app.authoring.styling import SLIDE_VARIANTS
    declared = _parse_items(data.get('slide-variants'))
    for entry in declared:
        if entry not in SLIDE_VARIANTS:
            raise ValueError(f"TEMPLATE_SLIDE_VARIANT_INVALID: {data.get('id', manifest_file.parent.name)} / {entry}")
    return declared or ('standard',)


def _normalize_id(value: str) -> str:
    return value.strip().lower()


def _parse_items(value) -> tuple[str, ...]:
    if value is None:
        return ()
    if isinstance(value, str):
        cleaned = value.strip()
        if not cleaned or cleaned.lower() == "none":
            return ()
        return tuple(
            _normalize_id(item)
            for item in cleaned.replace("\n", ",").split(",")
            if item.strip()
        )
    if isinstance(value, Iterable):
        items: list[str] = []
        for item in value:
            if item is None:
                continue
            text = str(item).strip()
            if not text:
                continue
            items.append(_normalize_id(text))
        return tuple(items)
    return (_normalize_id(str(value)),)


def _parse_text_blocks(value) -> tuple[str, ...]:
    if value is None:
        return ()
    if isinstance(value, str):
        text = value.strip()
        return (text,) if text else ()
    if isinstance(value, Iterable):
        items: list[str] = []
        for item in value:
            if item is None:
                continue
            text = str(item).strip()
            if text:
                items.append(text)
        return tuple(items)
    text = str(value).strip()
    return (text,) if text else ()


def _parse_command(value) -> tuple[str, ...]:
    if value is None:
        return ()
    if isinstance(value, str):
        text = value.strip()
        return tuple(text.split()) if text else ()
    if isinstance(value, Iterable):
        items: list[str] = []
        for item in value:
            if item is None:
                continue
            text = str(item).strip()
            if text:
                items.append(text)
        return tuple(items)
    text = str(value).strip()
    return (text,) if text else ()


def _parse_output_root(value) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    return Path(text).as_posix().strip("/") or None


def _parse_asset_mode(value):
    from .models import AssetMode

    if value is None:
        return None
    text = str(value).strip().lower()
    if not text:
        return None
    return AssetMode(text)


def _coerce_root_paths(value: str | Path | Iterable[str | Path]) -> tuple[Path, ...]:
    if isinstance(value, (str, Path)):
        return (Path(value),)
    if isinstance(value, Iterable):
        roots: list[Path] = []
        for item in value:
            if item is None:
                continue
            text = str(item).strip()
            if not text:
                continue
            roots.append(Path(text))
        return tuple(roots)
    return (Path(value),)



class TemplateCatalog:
    def __init__(self, manifests: Mapping[tuple[str, ArtifactType], ArtifactManifest], aliases: Mapping[str, tuple[str, ArtifactType]], *, root: Path, origin: str):
        self.root = Path(root)
        self.origin = origin
        self._manifests: dict[tuple[str, ArtifactType], ArtifactManifest] = dict(manifests)
        self._aliases: dict[str, tuple[str, ArtifactType]] = {}
        self._id_index: dict[str, set[ArtifactType]] = {}

        for (norm_id, atype), _ in self._manifests.items():
            self._id_index.setdefault(norm_id, set()).add(atype)

        for alias, (target_id, target_type) in aliases.items():
            normalized_alias = _normalize_id(alias)
            if normalized_alias not in self._aliases:
                self._aliases[normalized_alias] = (_normalize_id(target_id), target_type)

    @property
    def manifests(self) -> Mapping[tuple[str, ArtifactType], ArtifactManifest]:
        return MappingProxyType(self._manifests)

    @property
    def aliases(self) -> Mapping[str, tuple[str, ArtifactType]]:
        return MappingProxyType(self._aliases)

    def list_ids(self, artifact_type: ArtifactType | None = None) -> tuple[str, ...]:
        items = [manifest.id for manifest in self._manifests.values() if artifact_type is None or manifest.type == artifact_type]
        return tuple(items)

    def resolve_id(self, artifact_id: str, artifact_type: ArtifactType | None = None) -> tuple[str, list[str]]:
        normalized = _normalize_id(artifact_id)
        if artifact_type is not None:
            if (normalized, artifact_type) in self._manifests:
                return normalized, []
            if normalized in self._aliases:
                target_id, target_type = self._aliases[normalized]
                if target_type == artifact_type:
                    return target_id, [f"Resolved alias {artifact_id!r} -> {target_id!r}"]
            raise KeyError(artifact_id)

        types = self._id_index.get(normalized, set())
        if types:
            if len(types) == 1:
                return normalized, []
            raise AmbiguousArtifactIdError(artifact_id, types)

        if normalized in self._aliases:
            target_id, _ = self._aliases[normalized]
            return target_id, [f"Resolved alias {artifact_id!r} -> {target_id!r}"]

        raise KeyError(artifact_id)

    def get(self, artifact_id: str, artifact_type: ArtifactType | None = None) -> ArtifactManifest:
        canonical, _ = self.resolve_id(artifact_id, artifact_type)
        if artifact_type is not None:
            return self._manifests[(canonical, artifact_type)]
        single_type = next(iter(self._id_index[canonical]))
        return self._manifests[(canonical, single_type)]

    def require(self, artifact_id: str, artifact_type: ArtifactType | None = None) -> ArtifactManifest:
        manifest = self.get(artifact_id, artifact_type)
        if artifact_type is not None and manifest.type != artifact_type:
            raise KeyError(f"{artifact_id!r} is a {manifest.type.value}, not a {artifact_type.value}")
        return manifest

    @classmethod
    def discover_native(cls,roots):
        root_paths=_coerce_root_paths(roots);manifests=[]
        for root in root_paths:
            found=cls._discover_manifests(root)
            if not found:raise ValueError('NATIVE_ARTIFACT_MANIFEST_REQUIRED: '+str(root))
            manifests.extend(m for m in found if not m.retired)
        seen=set()
        for manifest in manifests:
            if not re.fullmatch(r'[a-z0-9][a-z0-9._-]*',manifest.id):raise ValueError('ARTIFACT_ID_INVALID')
            key=(manifest.id,manifest.type)
            if key in seen:raise ValueError('ARTIFACT_ID_DUPLICATE: '+manifest.id)
            seen.add(key)
        return cls.from_manifests(manifests,root=root_paths[0] if root_paths else Path('.'),origin='native-manifest')

    def require_exact(self,artifact_id,artifact_type):
        if not isinstance(artifact_id,str) or not re.fullmatch(r'[a-z0-9][a-z0-9._-]*',artifact_id):raise ValueError('ARTIFACT_ID_INVALID')
        value=self._manifests.get((artifact_id,artifact_type))
        if value is None:raise KeyError(artifact_id)
        return value

    @classmethod
    def from_manifests(
        cls,
        manifests: Iterable[ArtifactManifest],
        *,
        root: str | Path,
        origin: str = "manifest",
    ) -> "TemplateCatalog":
        manifest_map: dict[tuple[str, ArtifactType], ArtifactManifest] = {}
        aliases: dict[str, tuple[str, ArtifactType]] = {}
        for manifest in manifests:
            canonical = _normalize_id(manifest.id)
            key = (canonical, manifest.type)
            if key in manifest_map:
                continue
            manifest_map[key] = replace(manifest, id=canonical)
            for alias in manifest.aliases:
                normalized_alias = _normalize_id(alias)
                if normalized_alias not in aliases:
                    aliases[normalized_alias] = (canonical, manifest.type)
        return cls(manifest_map, aliases, root=Path(root), origin=origin)

    @classmethod
    def _merge_catalogs(
        cls,
        catalogs: Iterable["TemplateCatalog"],
        *,
        root: str | Path,
        origin: str,
    ) -> "TemplateCatalog":
        manifest_map: dict[tuple[str, ArtifactType], ArtifactManifest] = {}
        aliases: dict[str, tuple[str, ArtifactType]] = {}
        for catalog in catalogs:
            for (canonical, atype), manifest in catalog._manifests.items():
                key = (canonical, atype)
                if key in manifest_map:
                    continue
                manifest_map[key] = replace(manifest, id=canonical)
                for alias in manifest.aliases:
                    normalized_alias = _normalize_id(alias)
                    if normalized_alias not in aliases:
                        aliases[normalized_alias] = (canonical, atype)
            for alias, (target_id, target_type) in catalog._aliases.items():
                if alias not in aliases:
                    aliases[alias] = (target_id, target_type)
        return cls(manifest_map, aliases, root=Path(root), origin=origin)

    @classmethod
    def _discover_manifests(cls, root: Path) -> list[ArtifactManifest]:
        results: list[ArtifactManifest] = []
        for category in ("templates", "apps", "plugins", "runtimes", "presets", "themes"):
            category_dir = root / category
            if not category_dir.is_dir():
                continue
            for entry in sorted(category_dir.iterdir()):
                if not entry.is_dir():
                    continue
                manifest_file = next((entry / filename for filename in _MANIFEST_FILENAMES if (entry / filename).exists()), None)
                if manifest_file is None:
                    continue
                results.append(cls._load_manifest(manifest_file))
        return results

    @classmethod
    def _load_manifest(cls, manifest_file: Path) -> ArtifactManifest:
        manifest_bytes=manifest_file.read_bytes()
        # Cache only decoding. Discovery, validation and relative paths belong
        # to this read, and a caller must never share mutable YAML structures.
        if len(manifest_bytes) <= 64 * 1024:
            data = deepcopy(_parse_manifest(manifest_bytes)) or {}
        else:
            data = yaml.safe_load(manifest_bytes) or {}
        if not isinstance(data, dict):
            raise ValueError(f"Manifest {manifest_file} must contain a mapping")

        try:
            artifact_type = ArtifactType(_normalize_id(str(data["type"])))
            artifact_id = _normalize_id(str(data["id"]))
        except KeyError as exc:
            raise ValueError(f"Manifest {manifest_file} is missing required field {exc.args[0]!r}") from exc

        aliases = _parse_items(data.get("aliases"))
        outputs = _parse_items(data.get("outputs")) or ("presentation", "document")
        dependencies = _parse_items(data.get("dependencies"))
        components = data.get("components")
        component_entry, component_ids = None, ()
        keyboard_component_ids = ()
        if components is not None:
            if (artifact_type != ArtifactType.APP or "presentation" not in outputs or data.get("mounts")
                    or not isinstance(components, dict) or set(components) - {"keyboard"} != {"version", "entry", "ids"}
                    or type(components["version"]) is not int or components["version"] != 1):
                raise ValueError(f"Invalid component declaration in {manifest_file}")
            component_entry, ids = components["entry"], components["ids"]
            if (not isinstance(component_entry, str) or not component_entry.endswith((".js", ".mjs"))
                    or any(part in ("", ".", "..") for part in component_entry.split("/"))
                    or not isinstance(ids, list) or not ids
                    or any(not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]*", key) for key in ids)
                    or len(ids) != len(set(ids))):
                raise ValueError(f"Invalid component entry or IDs in {manifest_file}")
            component_ids = tuple(ids)
            keyboard = components.get("keyboard", {})
            if (not isinstance(keyboard, dict) or not keyboard.keys() <= set(ids)
                    or any(type(value) is not bool for value in keyboard.values())):
                raise ValueError(f"Invalid component keyboard declaration in {manifest_file}: "
                                 "map declared component IDs to true or false")
            keyboard_component_ids = tuple(key for key in ids if keyboard.get(key))
        source_value = data.get("source")
        source = None
        if source_value is not None:
            source = (manifest_file.parent / source_value).resolve()
        elif artifact_type != ArtifactType.PRESET:
            source = manifest_file.parent.resolve()

        defaults_data = data.get("defaults", {}) or {}
        if not isinstance(defaults_data, dict):
            raise ValueError(f"Manifest {manifest_file} defaults must be a mapping")
        defaults = CompositionDefaults(
            plugins=_parse_items(defaults_data.get("plugins") if "plugins" in defaults_data else data.get("plugins")),
            runtimes=_parse_items(defaults_data.get("runtimes") if "runtimes" in defaults_data else data.get("runtimes")),
            apps=_parse_items(defaults_data.get("apps") if "apps" in defaults_data else data.get("apps")),
            asset_mode=_parse_asset_mode(defaults_data.get("asset-mode", defaults_data.get("asset_mode", data.get("asset-mode", data.get("asset_mode"))))),
        )

        preset = None
        if artifact_type == ArtifactType.PRESET:
            preset = PresetSpec(
                template=_normalize_id(str(data["template"])) if data.get("template") else None,
                apps=_parse_items(data.get("apps")),
                plugins_add=_parse_items(data.get("plugins-add", data.get("plugins_add"))),
                plugins_remove=_parse_items(data.get("plugins-remove", data.get("plugins_remove"))),
                runtimes_add=_parse_items(data.get("runtimes-add", data.get("runtimes_add"))),
                runtimes_remove=_parse_items(data.get("runtimes-remove", data.get("runtimes_remove"))),
                asset_mode=_parse_asset_mode(data.get("asset-mode", data.get("asset_mode"))),
            )

        inject_data = data.get("inject", {}) or {}
        if not isinstance(inject_data, dict):
            raise ValueError(f"Manifest {manifest_file} inject must be a mapping")
        template_mode = _normalize_id(str(data.get("template-mode", data.get("template_mode", "overlay"))))

        env_data = data.get("env", {}) or {}
        if not isinstance(env_data, dict):
            raise ValueError(f"Manifest {manifest_file} env must be a mapping")
        env_vars = {str(k): str(v) if v is not None else "" for k, v in env_data.items()}

        tools_data = data.get("tools", {}) or {}
        if not isinstance(tools_data, dict):
            raise ValueError(f"Manifest {manifest_file} tools must be a mapping")
        tools: dict[str, RuntimeTool] = {}
        for tool_name, tool_cfg in tools_data.items():
            if not isinstance(tool_cfg, dict):
                raise ValueError(f"Manifest {manifest_file} tool {tool_name!r} must be a mapping")
            if "binary" not in tool_cfg:
                raise ValueError(f"Manifest {manifest_file} tool {tool_name!r} is missing required field 'binary'")
            if "args" not in tool_cfg:
                raise ValueError(f"Manifest {manifest_file} tool {tool_name!r} is missing required field 'args'")
            norm_name = _normalize_id(str(tool_name))
            tools[norm_name] = RuntimeTool(
                name=norm_name,
                binary=str(tool_cfg["binary"]),
                args=tuple(str(a) for a in tool_cfg["args"]),
                timeout=float(tool_cfg.get("timeout", 120)),
                auto_trigger=str(tool_cfg.get("auto-trigger", tool_cfg.get("auto_trigger", "on-open"))),
                on_error=str(tool_cfg.get("on-error", tool_cfg.get("on_error", "warn"))),
                label=str(tool_cfg.get("label", norm_name)),
            )

        return ArtifactManifest(
            id=artifact_id,
            type=artifact_type,
            name=data.get("name"),
            source=source,
            aliases=aliases,
            outputs=tuple(_normalize_id(output) for output in outputs),
            dependencies=dependencies,
            defaults=defaults,
            preset=preset,
            entrypoints=dict(data.get("entrypoints", {}) or {}),
            mounts=tuple(_parse_items(data.get("mounts"))),
            component_entry=component_entry,
            component_ids=component_ids,
            keyboard_component_ids=keyboard_component_ids,
            scripts=dict(data.get("scripts", {}) or {}),
            template_mode=template_mode,
            output_root=_parse_output_root(data.get("output-root", data.get("output_root"))),
            html_head=_parse_items(inject_data.get("html-head", inject_data.get("html_head"))),
            html_head_raw=_parse_text_blocks(inject_data.get("html-head-raw", inject_data.get("html_head_raw"))),
            html_body_end=_parse_items(inject_data.get("html-body-end", inject_data.get("html_body_end"))),
            html_body_end_raw=_parse_text_blocks(inject_data.get("html-body-end-raw", inject_data.get("html_body_end_raw"))),
            presentation_libs=_parse_items(inject_data.get("presentation-libs", inject_data.get("presentation_libs"))),
            presentation_inject_html=_parse_text_blocks(inject_data.get("presentation-inject-html", inject_data.get("presentation_inject_html"))),
            scope=str(data.get("scope") or data.get("activation-scope") or data.get("activation_scope") or "").strip().lower() or None,
            ui_label=str(data.get("ui-label") or data.get("ui_label") or "").strip() or None,
            start=_parse_command(data.get("start")),
            service=data.get("service") or {},
            health_url=str(data.get("health-url") or data.get("health_url") or "").strip() or None,
            same_origin_path=str(data.get("same-origin-path") or data.get("same_origin_path") or "").strip() or None,
            stop_mode=str(data.get("stop-mode") or data.get("stop_mode") or "").strip().lower() or None,
            env=env_vars,
            tools=tools,
            authoring_defaults=dict(data.get('authoring-defaults',{}) or {}),
            resources=dict(data.get('resources',{}) or {}),
            appearance_interface=_optional_id(data, 'appearance-interface'),
            title_slide_styles=_parse_items(data.get('title-slide-styles')),
            slide_variants=_slide_variants(data, manifest_file),
            theme_tokens=data.get('theme-tokens'),
            tokens=data.get('tokens'),
            fonts=data.get('fonts'),
            presentation_edge=data.get('presentation-edge') is True,
            default_theme=_optional_id(data, 'default-theme'),
            extends=_optional_id(data, 'extends'),
            retired=bool(data.get('retired',False)),
            include_paths=tuple(data['include-paths']) if 'include-paths' in data else None,
            manifest_path=manifest_file.resolve(),
            manifest_sha256=hashlib.sha256(manifest_bytes).hexdigest(),
        )
