# Modular Templates

The Lecturer app composes a Template and a compatible Theme with optional apps, plugins and runtimes.

## Why this exists

- reuse one visual skeleton across many exports
- keep presentation/document layouts separate from feature bundles
- make page-level configuration possible (`publisher.*` properties)
- allow a small preset to define a reusable publication recipe

## Root directory

The template roots are configured via an ordered list:

- `templates.root-directories` selects custom catalogs, for example `[template-modules, ../shared-templates]`. The installed built-in catalog is always searched after them.
- `templates.only-custom-directories` leaves the built-in catalog out when set to `true`. An empty list still selects the built-ins. Lecturer ignores the earlier key `templates.include-builtins`.
- `templates.default-template` → fallback Template when composition has no selection
- `templates.default-preset` → optional fallback Preset

Under that root, the publisher looks for these directories:

- `templates/` → core presentation/document templates
- `themes/` → appearance resources compatible with a Template
- `apps/` → larger feature bundles
- `plugins/` → small reusable frontend helpers (Reveal plugins, JS/CSS snippets)
- `runtimes/` → helper runtime packages/services used by apps
- `presets/` → composition recipes, including App Presets

## What each directory is for

### `templates/<id>`
A **template** is the main template skeleton.

Typical contents:
- `presentation.html`
- `presentation.typ`
- shared assets like CSS, fonts, images, layout helpers

A template usually defines the default look and output structure for a whole publication family.

Example:

```yaml
id: suite-default
type: template
outputs: [presentation, document]
defaults:
  plugins: [laserpointer, scalemenu, rectdraw]
```

### `apps/<id>`
An **app** is a feature bundle.

Typical contents:
- UI scripts
- app-specific assets
- optional demo files
- manifest-driven injection hooks

Apps often provide interactive features that are mounted into the generated page.

Example:

```yaml
id: llm-explainer
type: app
template-mode: augment
output-root: apps/llm-explainer
inject:
  html-body-end:
    - app/include.js
```

### `plugins/<id>`
A **plugin** is a small reusable asset package.

Typical contents:
- JS/CSS files
- reveal.js plugin code
- helper assets

Plugins are usually added to the final slide deck via the `<slide-deck plugins="...">` attribute and/or injected assets.

### `runtimes/<id>`
A **runtime** is a helper service or executable used by one or more apps.

Runtime manifests can also describe presentation activation metadata such as `scope: presentation`, `ui-label`, `start`, `health-url`, `same-origin-path`, and `stop-mode`.

For an editor and preview example, compare the [code-server](../../template-modules/runtimes/code-server/manifest.yaml) and [Vite](../../template-modules/runtimes/vite/manifest.yaml) manifests. The optional `service.version-args` list supplies a reviewed version probe. List prerequisites under `service.requires`. Vite also sets `service.project-from: code-server` so that `{project_dir}` resolves to the same dedicated web folder as the editor.

For a standalone application, supply a runtime with a command such as `start: ["./start.sh", "{host}", "{port}", "{project_dir}"]` and a relative health path such as `health-url: /healthz`. Include the script with the runtime resources. Bind to the supplied host and port and keep the process in the foreground. Serve only the intended public files. The script and declared resources can be published with the slides. Keep secrets elsewhere. [Review the command and test the service](../../user-doc/presentation-services.md) before using its ID in a pane.

### `presets/<id>`
An **App Preset** is a Preset that selects apps and adds or removes plugins
and runtimes. Store it under `presets/` with `type: preset`. The Lecturer app lists
it under **App Presets** when it leaves the Template, asset mode and authoring
defaults unset. A general Preset can still supply those values when selected
through Logseq, the CLI or Lecturer configuration.

Example:

```yaml
id: standard-ann
type: preset
apps: [ann-demonstrator]
plugins-add: [slot-mounter]
```

### Desktop composition

Select an appearance in **Presentation Themes** and **Document Themes**.
Each list filters the Theme manifests by `outputs`. Double-click a Theme
marked **Both** to apply it to both targets. Select an
independent app bundle in **App Presets**. Use **Use Logseq selection** in any
list or **Reset to Logseq selections** to clear all three overrides.
**Advanced Template Overrides** sets the Template
separately for Reveal or Typst. An older saved desktop Preset outside the App
Preset criteria appears below the list until you choose a new Preset or reset
the override.

## Manifest fields

Important manifest fields:

- `id` – canonical artifact id
- `type` – `template`, `theme`, `app`, `plugin`, `runtime`, or `preset`
- `name` – human readable label
- `aliases` – legacy / alternate ids
- `outputs` – usually `presentation`, `document`, or both
- `defaults` – inherited composition defaults for the artifact
- `dependencies` – required artifact ids that must be present in the resolved composition
- `template-mode` – `overlay` or `augment`
- `output-root` – where files are written inside the generated workspace
- `inject.html-head`, `inject.html-head-raw`, `inject.html-body-end`, `inject.html-body-end-raw` – HTML injection hooks
- `authoring-defaults` may set `date_format`; a Template receives the date already written in the resolved format as `metadata.date` and the ISO form as `metadata.dateIso` (empty for a custom text and for no date). Print `metadata.date` instead of reformatting it.
- `authoring-defaults` may set `footer_left`, `footer_center` and `footer_right`. Each Slide receives its three resolved footer texts, with placeholders replaced, as `slide.footer` (the app's footer), as `slide.footer_texts` (`left`, `center`, `right`) and as the attributes `data-footer-left`, `data-footer-center` and `data-footer-right` of its element; `data-hide-footer` is `true` when the footer is hidden or all three texts are empty. A sequence of the mode `slides` becomes several Slides when the Presentation opens; the runtime sets the attributes of each further step and the text of elements with the class `pub-footer-left`, `pub-footer-center` or `pub-footer-right`, so use these classes in a footer that lies in the Slide and shows `{slide}`.
- `theme-tokens` (Template) – the Theme tokens a Theme may set: per name a `type` (`color`, `length`, `font` or `image`), optional `outputs`, `default` and `description`. The Presentation receives each resolved token as the custom property `--pub-token-<name>`, a Document module as `pub-theme.tokens`, both also in `resources/theme.json` under `tokens`
- `slide-variants` (Template) – the Slide variants it supports, `standard` and `inverse`; without the entry only `standard`. Each Slide receives its variant as `slide.variant` and `data-slide-variant`, and whether its text is lighter than its background as `slide.scheme` and `data-slide-scheme` (`light` or `dark`). A Slide that asks for an undeclared variant is shown as `standard` with a notice
- `theme-tokens` of the type `image` (Template) – the value is an SVG, PNG or JPEG file from the Theme's `include-paths`, relative to the Theme; there is no default, and Theme extensions cannot set it. The token is not a custom property: `resources/theme.json` lists its location in the output
- Logo slots: the app gives the Title Slide its logo inside `slide.title` and every other Slide with decoration its corner logo as `slide.logo`, a location or nothing. For a slot it takes the matching Logo block of the Design profile, else the token `logo-title` or `logo-corner` (on a dark Slide first the form with `-dark`), else, for the Title Slide, the Theme resource `presentation-logo`. A Template that does not declare `logo-corner` has no corner slot
- `tokens` (Theme) – values for the tokens that the selected Template declares; an undeclared name is ignored with a warning, a value of the wrong type stops generation
- `fonts` (Template, Theme) – font families shipped with the artifact: per family a list of `.ttf`/`.otf` files from `include-paths`, one face each; the Presentation gets `@font-face` rules and the PDF compile a font directory for an available family; a Theme's family replaces one of the same name from its Base theme or the Template

- `scope` / `ui-label` / `start` / `health-url` / `same-origin-path` / `stop-mode` – runtime activation metadata used by the presentation runtime manager

## Configuration sources and precedence

There are 3 main configuration layers:

### 1) Global defaults
Internal defaults in code:

- template: `suite-default`
- plugins: `laserpointer`, `scalemenu`, `rectdraw`
- apps: none
- runtimes: none
- asset mode: `auto`

### 2) Template / preset configuration
Defined by manifests:

- template defaults (`defaults:` in a template/app manifest)
- preset composition (`template`, `apps`, `plugins-add`, `plugins-remove`, `runtimes-add`, `runtimes-remove`, `asset-mode`)

- Machine permission comes from `presentation-frontend.artifact-enabled-runtimes` in the user configuration.

### 3) Page properties
Set on the Logseq page:

- `publisher.template` → preferred template selector
- `publisher.preset`
- `publisher.apps`
- `publisher.plugins`
- `publisher.runtimes`
- `publisher.plugins-add`
- `publisher.plugins-remove`
- `publisher.runtimes-add`
- `publisher.runtimes-remove`
- `publisher.asset-mode`

## Page property behavior

### Scalar fields
These override lower layers:

- `publisher.template`
- `publisher.asset-mode`

### List fields
These are merged with inherited values:

- `publisher.apps`
- `publisher.plugins`
- `publisher.runtimes`

Behavior:

- omitted → inherit
- `none` → clear inherited values
- otherwise → append to inherited values, dedupe by id

For plugins and runtimes, the `*-add` / `*-remove` properties are applied after the inherited list is built.

At opening, Lecturer intersects the completed presentation's runtimes with machine permissions and any saved Lecture selection. A dependency must be permitted separately. A tool-only runtime does not need a web server.

## How template fusion works

The final workspace is built in these steps:

1. **Choose the composition references**
   - Lecturer uses an explicit export override for the corresponding field when present.
   - Otherwise it resolves the Lecture setting, Design profile and the applicable fallback.

2. **Resolve artifacts**
   - select the template
   - select the preset (if any)
   - merge template defaults, preset composition, and page properties
   - validate dependencies and duplicate ids

3. **Materialize the workspace**
   - copy/symlink files according to `asset-mode`
   - preserve manifest data for resolution
   - place files under `output-root` when defined

4. **Apply injections**
   - add HTML head/body-end tags
   - turn `.js`/`.css` asset references into actual tags
   - merge Reveal plugin ids into the `plugins` attribute of `<slide-deck>`

## `overlay` vs `augment`

### `overlay`
The artifact tree is copied as-is.

### `augment`
The artifact is treated as an add-on.
Top-level entrypoint files are skipped so they do not overwrite the main template.

Reserved entrypoints include files like:
- `presentation.html`
- `__presentation.html`
- `presentation.typ`
- `presentation_next.typ`
- `presentation orig.typ`

This is how an app can contribute assets without replacing the template.

## Example composition

### Page

For a catalog example, set **Theme ID** to `esslingen-presentation` and
**Preset ID** to `hs-esslingen-llm` in the Lecture's Design profile.
With fresh defaults, Lecturer resolves `suite-default` for the Template.

### Result

- template: `suite-default`
- theme: `esslingen-presentation`
- preset: `hs-esslingen-llm`
- app: `llm-explainer`

Place an App Component block on a Slide with app ID `llm-explainer` and
component ID `slide-architecture`. The App Preset selects the bundle and the
block determines its position.

### Declare a native app component

An app manifest can describe a browser entry and the exact IDs it supplies.

```yaml
components:
  version: 1
  entry: app/include.js
  ids:
    - slide-architecture
```

The entry is an app-relative captured JavaScript module. It can export
`initializeApp({deck, componentIds})` to initialize shared state after Reveal
is ready. The Lecturer app calls this once per deck for the app, passing the distinct
component IDs placed in that deck. Initialization may return a promise.
The Lecturer app waits for it before calling the required
`mountComponent({host, componentId, deck})` for a visible placement. The function can return a promise for a handle
with optional `setVisible(visible)` and `dispose()` callbacks. A handle with
`available: false` keeps the authored fallback visible alongside the app's
status. Use the manifest injection fields for captured stylesheets and import maps.

The built-in app [`lecturer-demo`](../../template-modules/apps/lecturer-demo/)
is a complete small example without dependencies. Its `app/include.js` keeps
one experiment in module scope, so every placement in a deck shows the same
state. It mounts one view per placement and uses `setVisible` to stop a timer
while no placement is visible. Its state logic in `app/experiment.js` uses
neither the document nor timers and is tested without a browser.

#### Keep presentation keys in a Component

When a Component needs Left, Right and Space for its own interaction, set
its exact ID to `true` under `components.keyboard` in the App manifest.
For example, this App lets the editor handle those keys while the chart
uses the default Presentation navigation.

```yaml
components:
  version: 1
  entry: app/include.js
  ids: [chart, vscode]
  keyboard:
    vscode: true
```

The optional mapping accepts only IDs from this App's `ids` list and
boolean values. Omitting an ID or setting it to `false` gives the deck
plain Left, Right and Space after a button click. Enter activates the
button. Editing and selection controls keep their usual keys.

The opt-in applies to every occurrence of that Component while it has
focus. Handle keys inside the host. Plain Escape returns focus to the
deck. Keys inside an iframe stay in that frame. Regenerate the Presentation
to pick up a changed declaration or the new default.

## Practical template references

A template reference usually looks like:

- `suite-default/presentation.html`
- `suite-default/presentation.typ`

The suffix determines the requested output (`.html` → presentation, `.typ` → document).

The Lecturer app checks the combined catalog for conflicting artifact IDs. Give each custom artifact a distinct ID before enabling it alongside the built-ins.


## Theme artifacts

A Theme lives at `themes/<id>/manifest.yaml` under a native catalog root. Use
`type: theme`, an exact ID and the `appearance-interface` supported by the
Template. Suite Default supports `suite-appearance-v1` and selects `default`
when the selection is unset. A Theme without `extends` is a Base theme. A
derived Theme uses `extends: <id>` to reference one parent.

`authoring-defaults` accepts the existing appearance fields. List assets in
`include-paths` and bind them under `resources`. Available roles are
`presentation-stylesheet`, `presentation-logo`, `presentation-cover`,
`document-module`, `document-logo`, `document-cover`, `document-page-module`
and `document-heading-module`.
A document module exports `theme-decoration(theme)` for title decoration. A declared `document-page-module` exports `theme-page(title, subtitle)`, which returns the named page arguments for the Typst output. Use it for margins, running headers and other document page decoration. The module and its local dependencies must be included in the captured Theme resources.

A `document-heading-module` exports `theme-chapter-heading(it)` and
`theme-section-heading(it)`. The Lecturer app passes each function the native outlined
Typst heading at level one or two, respectively. Render `it` once to preserve
the heading's outline entry. See the local `legacy-typst-headings` Theme for
an example. Include the module and its dependencies in the captured resources.

A child overrides an inherited role by declaring its own file for that role.
Files stay relative to the Theme that declares them.





### Presentation appearance hooks

A supporting Template declares `title-slide-styles: [plain, banner]` and
`presentation-edge: true` in its manifest. A Theme can set
`authoring-defaults.title_slide_style` and can bind a stylesheet to the
`presentation-edge-stylesheet` resource role. Declare the stylesheet and its
relative assets in `include-paths`. The Template renders the edge region and
Lecturer controls its visibility during slide navigation.

In a presentation stylesheet, use `[data-title-style="banner"]` to scope
title styling and `[data-theme-edges]` to paint the Theme's optional edge
region. Use `.pub-children[data-layout="columns"]` for an existing columns
layout and `table.pub-table[data-view="band"]` for the Band view. Keep table
elements and authored columns intact. The local `esslingen-presentation`
Theme demonstrates these hooks. Its photo is a local copy of the existing
Standard Vscode title asset and stays outside the reviewed public inventory.
