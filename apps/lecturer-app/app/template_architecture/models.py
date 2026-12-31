from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path
from collections.abc import Mapping
from app.contracts import immutable


class ArtifactType(str, Enum):
    TEMPLATE = "template"
    APP = "app"
    PLUGIN = "plugin"
    RUNTIME = "runtime"
    PRESET = "preset"
    THEME = "theme"


class AssetMode(str, Enum):
    COPY = "copy"
    SYMLINK = "symlink"
    HYBRID = "hybrid"
    AUTO = "auto"


@dataclass(frozen=True)
class CompositionDefaults:
    plugins: tuple[str, ...] = ()
    runtimes: tuple[str, ...] = ()
    apps: tuple[str, ...] = ()
    asset_mode: AssetMode | None = None


@dataclass(frozen=True)
class PresetSpec:
    template: str | None = None
    apps: tuple[str, ...] = ()
    plugins_add: tuple[str, ...] = ()
    plugins_remove: tuple[str, ...] = ()
    runtimes_add: tuple[str, ...] = ()
    runtimes_remove: tuple[str, ...] = ()
    asset_mode: AssetMode | None = None


@dataclass(frozen=True)
class ArtifactManifest:
    id: str
    type: ArtifactType
    name: str | None = None
    source: Path | None = None
    aliases: tuple[str, ...] = ()
    outputs: tuple[str, ...] = ("presentation", "document")
    dependencies: tuple[str, ...] = ()
    defaults: CompositionDefaults = field(default_factory=CompositionDefaults)
    preset: PresetSpec | None = None
    entrypoints: dict[str, str] = field(default_factory=dict)
    mounts: tuple[str, ...] = ()
    component_entry: str | None = None
    component_ids: tuple[str, ...] = ()
    scripts: dict[str, str] = field(default_factory=dict)
    template_mode: str = "overlay"
    output_root: str | None = None
    html_head: tuple[str, ...] = ()
    html_head_raw: tuple[str, ...] = ()
    html_body_end: tuple[str, ...] = ()
    html_body_end_raw: tuple[str, ...] = ()
    scope: str | None = None
    ui_label: str | None = None
    start: tuple[str, ...] = ()
    service: Mapping = field(default_factory=dict)
    health_url: str | None = None
    same_origin_path: str | None = None
    env: dict[str, str] = field(default_factory=dict)
    stop_mode: str | None = None
    presentation_libs: tuple[str, ...] = ()
    presentation_inject_html: tuple[str, ...] = ()
    tools: dict[str, RuntimeTool] = field(default_factory=dict)

    authoring_defaults: Mapping = field(default_factory=dict)
    resources: Mapping = field(default_factory=dict)
    appearance_interface: str | None = None
    title_slide_styles: tuple[str, ...] = ()
    slide_variants: tuple[str, ...] = ('standard',)
    # Raw manifest data, checked when a composition is resolved (declare-theme-tokens).
    theme_tokens: object = None
    tokens: object = None
    fonts: object = None
    presentation_edge: bool = False
    default_theme: str | None = None
    extends: str | None = None
    retired: bool = False
    manifest_path: Path | None = None
    manifest_sha256: str | None = None
    include_paths: tuple[str, ...] | None = None
    keyboard_component_ids: tuple[str, ...] = ()

    def __post_init__(self):
        if self.include_paths is not None:object.__setattr__(self,'include_paths',tuple(self.include_paths))
        for name in ('theme_tokens','tokens','fonts'):
            if isinstance(getattr(self,name),Mapping):object.__setattr__(self,name,immutable(dict(getattr(self,name))))
        for name in ('entrypoints','scripts','env','tools','service','authoring_defaults','resources'):
            object.__setattr__(self,name,immutable(dict(getattr(self,name))))
        for name in ('aliases','outputs','dependencies','mounts','component_ids','keyboard_component_ids',
                     'html_head','html_head_raw','html_body_end','html_body_end_raw','start','presentation_libs','presentation_inject_html'):
            object.__setattr__(self,name,tuple(getattr(self,name)))

    @property
    def is_app_preset(self) -> bool:
        return (
            self.type == ArtifactType.PRESET
            and self.preset is not None
            and self.preset.template is None
            and self.preset.asset_mode is None
            and self.defaults.asset_mode is None
            and not self.authoring_defaults
        )

    @property
    def is_presentation_runtime(self) -> bool:
        return self.type == ArtifactType.RUNTIME and (self.scope or "").strip().lower() == "presentation"


@dataclass(frozen=True)
class RuntimeTool:
    """A tool declared in a runtime manifest, e.g. an upload binary."""

    name: str
    binary: str
    args: tuple[str, ...]
    timeout: float = 120
    auto_trigger: str = "on-open"  # "on-open" | "manual" | "false"
    on_error: str = "warn"  # "fail" | "warn" | "ignore"
    label: str = ""

    @property
    def is_auto_trigger(self) -> bool:
        return self.auto_trigger == "on-open"


@dataclass(frozen=True)
class TemplateDefaults:
    template: str = "suite-default"
    plugins: tuple[str, ...] = ("laserpointer", "scalemenu", "rectdraw", "fragment-autoplay", "drawio-viewport")
    runtimes: tuple[str, ...] = ()
    apps: tuple[str, ...] = ()
    asset_mode: AssetMode = AssetMode.AUTO


@dataclass(frozen=True, init=False)
class PageHeaderSelection:
    theme: str | None = None
    preset: str | None = None
    template: str | None = None
    apps: tuple[str, ...] | None = None
    plugins: tuple[str, ...] | None = None
    runtimes: tuple[str, ...] | None = None
    asset_mode: AssetMode | None = None
    plugins_add: tuple[str, ...] = ()
    plugins_remove: tuple[str, ...] = ()
    runtimes_add: tuple[str, ...] = ()
    runtimes_remove: tuple[str, ...] = ()

    def __init__(
        self,
        preset: str | None = None,
        template: str | None = None,
        *,
        theme: str | None = None,
        apps: tuple[str, ...] | None = None,
        plugins: tuple[str, ...] | None = None,
        runtimes: tuple[str, ...] | None = None,
        asset_mode: AssetMode | None = None,
        plugins_add: tuple[str, ...] = (),
        plugins_remove: tuple[str, ...] = (),
        runtimes_add: tuple[str, ...] = (),
        runtimes_remove: tuple[str, ...] = (),
    ):
        object.__setattr__(self, "theme", theme)
        object.__setattr__(self, "preset", preset)
        object.__setattr__(self, "template", template)
        object.__setattr__(self, "apps", apps)
        object.__setattr__(self, "plugins", plugins)
        object.__setattr__(self, "runtimes", runtimes)
        object.__setattr__(self, "asset_mode", asset_mode)
        object.__setattr__(self, "plugins_add", plugins_add)
        object.__setattr__(self, "plugins_remove", plugins_remove)
        object.__setattr__(self, "runtimes_add", runtimes_add)
        object.__setattr__(self, "runtimes_remove", runtimes_remove)


@dataclass(frozen=True)
class ResolvedComposition:
    template: ArtifactManifest
    apps: tuple[ArtifactManifest, ...]
    plugins: tuple[ArtifactManifest, ...]
    runtimes: tuple[ArtifactManifest, ...]
    preset: ArtifactManifest | None
    asset_mode: AssetMode
    diagnostics: tuple[str, ...] = ()
    requested_output: str | None = None

    authoring_defaults: Mapping = field(default_factory=dict)
    provenance: Mapping = field(default_factory=dict)
    core_artifacts: tuple[ArtifactManifest, ...] = ()
    themes: tuple[ArtifactManifest, ...] = ()
    title_slide_style_fallback: str | None = None
    theme_tokens: tuple = ()
    # ship-fonts-with-themes: the winning declaration per family, files as captured paths.
    font_declarations: tuple = ()

    def __post_init__(self):
        object.__setattr__(self,'core_artifacts',tuple(self.core_artifacts))
        object.__setattr__(self,'theme_tokens',tuple(self.theme_tokens))
        object.__setattr__(self,'font_declarations',tuple(self.font_declarations))
        object.__setattr__(self,'authoring_defaults',immutable(dict(self.authoring_defaults)))
        object.__setattr__(self,'provenance',immutable(dict(self.provenance)))

    @property
    def all_artifacts(self) -> tuple[ArtifactManifest, ...]:
        return (self.template, *self.apps, *self.plugins, *self.runtimes, *self.core_artifacts, *self.themes)

    @property
    def source_artifacts(self) -> tuple[ArtifactManifest, ...]:
        return tuple(artifact for artifact in self.all_artifacts if artifact.source is not None)
