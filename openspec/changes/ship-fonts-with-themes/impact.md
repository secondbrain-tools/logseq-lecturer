# Impact: ship-fonts-with-themes

## Reviewed baseline

- Revision `83ecac6` on branch `fix-demo-graph-findings`, with the uncommitted work of `refresh-suite-default-slides` and the unapplied change `declare-theme-tokens` in the checkout.
- `openspec/specs/neutral-default-theme/spec.md`:
  - "Ship a captured and compatible resource closure" requires that a Template's closure holds all fonts it needs and that a captured generation keeps its bytes.
  - "Select and inherit an independent Theme" names a "supported font" of a derived Theme in one scenario and fails a missing declared asset before a generation is committed.
  - No requirement states which font families are supported.
- The delta of `declare-theme-tokens`: "Declare and resolve Theme tokens" supports the token types `color` and `length`; its modified "Query the composition catalog" reports tokens.
- `openspec/specs/slide-content-fitting/spec.md`: content is fitted again when fonts finish loading.
- Code read on 2026-12-14:
  - `apps/lecturer-app/app/compiler.py`: `compile_document` passes `font_paths` to the Typst binding with `ignore_system_fonts=True`; `font_resources` returns the bundled DejaVu files after a hash check against `app/fonts/manifest.json`.
  - `app/compiler_worker.py`, `app/compiler_process.py`: a document is compiled in a separate process with a time limit; its fonts come from `resources/fonts` inside the generation's workspace.
  - `app/renderer/presentation.py`: a **Theme font** other than DejaVu Sans or DejaVu Sans Mono is replaced by DejaVu Sans with the notice `HTML_THEME_FONT_FALLBACK`.
  - `app/renderer/typst_renderer.py`: the same rule with the notice `DOCUMENT_THEME_FONT_FALLBACK`; body text is DejaVu Sans, code is DejaVu Sans Mono.
  - `app/renderer/resources/native.css`: `@font-face` rules for the bundled families.
  - `app/native_processor.py` (`_payload`): a Theme's files are in the generation under `themes/<theme id>/<path>`.
  - `app/authoring/diagnostic_text.py`: neither fallback code has a text of its own.
  - `template-modules/templates/suite-default/`: four Source Sans Pro `.ttf` files with their licence in `template/reveal-theme/fonts/source-sans-pro/`, declared in `include-paths` and loaded by `reveal-theme/white.css`.
- Tried on 2026-12-14: `typst.Fonts(include_system_fonts=False, include_embedded_fonts=False, font_paths=[...])` of the bundled binding (typst 0.15.0) reports, for each of the four files, the family `Source Sans Pro`, the style and the weight (400 and 600).
- Evidence gaps:
  - Whether the Typst binding searches a font directory recursively was not tried; the design passes each directory explicitly.
  - How a test reads which family a compiled PDF uses was not established (`design.md`, "Verification strategy").
  - Where the captured files of a composition are on disk when the font reader needs them was not traced.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `neutral-default-theme` | Owner of Theme composition, of the resource closure and of the look of Suite Default | Contract delta | Two added requirements: shipped font families, and the family and heading font of Suite Default. |
| `command-line-automation` | Owner of the catalog queries | Contract delta | "Query the composition catalog" is modified: `catalog show` reports font families. |
| `suite-foundation` | Owner of the implementation map | Companion publication, no requirement delta | One sentence on the font binding (`design.md`). |
| `slide-content-fitting` | Consumer of loaded fonts | Unchanged | Fitting already repeats when fonts finish loading; a shipped family is one more font that loads. Its tests are re-run. |
| `suite-distribution` | Owner of the packaged catalog and the bundled fonts | Unchanged | No file is added to the package; the bundled DejaVu files and their manifest are untouched. |
| `authoring-ribbons`, `authoring-setup` | Owners of the settings in Logseq | Unchanged | **Theme font** keeps its key, type and label. |
| `media-sizing`, `presentation-contents`, `interactive-app-components` | Consumers of the rendered Slide | Unchanged | None depends on a font family. |
| `demo-graph` (unsynced delta of `add-demo-graph`) | Consumer | Unchanged | The profile "Demo handout" names DejaVu Sans, which keeps working. |

## Boundary assessment

- **Plan output and Publish generation (Publishing).** Driving entry points are unchanged. `TemplateCompositionResolver.resolve` is changed: it returns the declared font families of the Template and the Theme chain. `NativeProcessor._payload` is changed: it binds the declared files to their captured paths, has their faces read, and passes the result to the renderers and the font directories to the compile. The rule "which family is available and what replaces an unavailable one" is created in `app/authoring/styling.py`. Driven adapters: `TemplateCatalog` (changed), the compiler boundary `app/compiler.py` with `compiler_worker.py` and `compiler_process.py` (changed: reads faces, accepts further font directories), `PresentationRenderer` and `DocumentRenderer` (changed). No outbound port is added: the compiler boundary exists and gains one operation.
- **Query the composition catalog (Publishing).** `app.application.catalog.describe` and `app/cli/commands/catalog.py`, changed additively.
- **Template artifact `suite-default`.** Its manifest declares the family and one more token; two stylesheets read the token.
- **Bundled catalog.** The derived copies, the public inventory and the sealed Suite Default receipt follow the changed sources.
- **Authoring contract.** Reused without change.

No cross-context contract changes.

## Model, architecture, and documentation effects

- Domain model and glossary: not affected (`domain-model-changes.md`).
- `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Template composition and neutral design": one sentence on the font binding.
- ADRs: none added (`architectural-decisions.md`).
- `apps/lecturer-app/app/authoring/diagnostic_text.py`: texts for the two fallback notices and for the new failure codes.
- `apps/lecturer-app/MODULAR_TEMPLATES.md`, "Manifest fields": the key `fonts`.
- `template-modules/templates/suite-default/README.md`: the declared family and the heading font token.
- `todo.md`, entry A16: the two wishes this change covers.
- Unchanged: `apps/lecturer-app/app/fonts/` and its manifest; `contracts/README.md`.

## Slide reference impact

- `apps/lecturer-app/app/authoring/resolver.py` no-impact — The Theme values receive the available font families; settings that decide presentation eligibility are unchanged.
- `apps/lecturer-app/app/native_processor.py` no-impact — Declared font files are checked and given to the renderers; the planned Slides and each Slide reference are unchanged.

## arc42 impact

No view changes. The compiler boundary and the Template and Theme artifacts are parts of the Publishing building block that the handbook already shows. The implementation map is included by the handbook and follows at integration.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Author who sets **Theme font** | `user-doc/themes.md`, "Change colors through a Design profile": says that the supported families are DejaVu Sans and DejaVu Sans Mono and that the Presentation keeps Source Sans Pro without an override | Update: the available families are the bundled ones and those the Template and Theme ship; Source Sans Pro works in both outputs; how to list them; what the notice for an unknown family says. |
| Maintainer who writes a Theme with its own fonts | `user-doc/themes.md`, "Select an independent theme": the example sets `theme_font: DejaVu Sans Mono` | Update: add `fonts` to the example with files next to the manifest; state the supported file types; place the licence warning at the manifest key; show `font-heading`. |
| Maintainer of a template copy | `user-doc/themes.md`, "Customize a template copy" | Update: the manifest row names `fonts`. |
| Maintainer who looks up fonts | `user-doc/command-line.md`, the passage on `catalog show` that `declare-theme-tokens` adds | Update: the command also lists font families. |
| Reader of the heading of the Design profile section | The section is titled "Change colors through a Design profile" and now covers fonts and tokens as well | Review the title and the section's scope during Apply; rename only with the old anchor kept reachable. |
