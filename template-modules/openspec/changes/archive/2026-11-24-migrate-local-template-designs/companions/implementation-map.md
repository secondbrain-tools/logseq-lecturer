# Local design and desktop composition

The repository-root catalog supplies Suite Default. The app-local catalog adds
Themes, App Presets, apps, plugins and runtimes. Its project Presets retain their
IDs and dependency declarations. The resolver applies the configured Template
fallback when a Preset supplies no Template. Obsolete development Template IDs
follow the usual unknown-artifact path.

The Tk adapter in `app/gui.py` manages target-specific Theme and independent
App Preset overrides in `AppState`. `UiCalls.get_desktop_composition_choices`
separates Theme and Template IDs by declared output and lists Presets eligible
through `ArtifactManifest.is_app_preset`. `UiCalls._generate` binds the Theme
for each target and the App Preset to its existing `PageHeaderSelection`. The watcher
copies the current desktop state and calls the same export path.
`NativeProcessor` binds Plan output to `TemplateCompositionResolver` for
native fallback and compatibility. No Authoring schema field changes.

`TemplateMaterializer` captures a Theme's document page module.
`NativeProcessor._payload` binds it to `DocumentRenderer`. The shared Typst
Template and renderer own the title and body columns. The local page module can
supply running headers, margins and the dotted notes area. Local resources stay
outside the public package inventory.

The same capture and binding path supplies an optional document heading module.
`DocumentRenderer` applies the module's Typst show rules to outlined chapter
and section headings. The local Legacy Typst Headings Theme supplies both rules.

Integration merges this section into the existing Publishing composition
mapping and reconciles prerequisite changes in that section.
