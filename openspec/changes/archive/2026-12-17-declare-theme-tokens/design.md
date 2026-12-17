# Design: declare-theme-tokens

## Approach and decisions

A Template manifest lists the Theme tokens it accepts. A Theme manifest sets tokens by name. Template composition checks names and types and hands the result to the settings resolution, which adds the Design profile's values. The renderers write the resolved tokens into each output, and the Template's stylesheets read them. The meaning of a Theme token is in `domain-model-changes.md`; the reason for tokens instead of fields is in `architectural-decisions/ADR-suite-018.md`.

### Manifests

A Template declares tokens under the new key `theme-tokens`:

```yaml
theme-tokens:
  slide-text-size:
    type: length
    outputs: [presentation]
    default: 36px
    description: Size of body text on the 1600 x 900 slide canvas.
  slide-inset:
    type: length
    outputs: [presentation]
    default: 56px
    description: Distance between the left and right edge of a Slide and its content.
  accent-secondary:
    type: color
    outputs: [presentation]
    description: Colour of marks that point at one thing. The accent is used when it is unset.
```

- A token name matches `[a-z][a-z0-9-]{0,63}`.
- `type` is `color` or `length`. A colour uses the grammar of the theme colours (`styling.color`), a length the grammar of **Theme spacing** (`styling.convert_length`).
- `outputs` is optional and defaults to the outputs of the Template.
- `default` and `description` are optional. `description` is shown by `catalog show` and has no effect on output.

A Theme sets tokens under the new key `tokens`:

```yaml
id: campus
type: theme
extends: default
appearance-interface: suite-appearance-v1
authoring-defaults:
  theme_accent: '#245b78'
tokens:
  slide-text-size: 34px
  accent-secondary: '#c8102e'
```

The two keys differ on purpose: `theme-tokens` in a Template is a list of declarations, `tokens` in a Theme is a list of values.

### Resolution

`TemplateCompositionResolver.resolve` builds, for the requested output, one entry per token that the Template declares for it. The value comes from the Themes of the chain, the derived Theme first, and otherwise from the declared default. `SettingsResolver.theme` replaces the value with the one from the Design profile's **Theme extensions** when that object has a key of the token's name. The requirement "Declare and resolve Theme tokens" owns this order.

A token that a Theme of the chain sets and the Template does not declare for any output is left out. The composition then carries the notice `THEME_TOKEN_UNKNOWN: <theme> / <token> / <template>`, which `composition_diagnostics` turns into a warning with these three names as parameters.

Failures raise the existing error types, so that they stop generation where an unknown Theme stops it today:

| Condition | Error and code |
| --- | --- |
| A declaration has an invalid name, an unknown type or an unknown output, or its default does not match its type | `TemplateValidationError`, `TEMPLATE_TOKEN_DECLARATION_INVALID: <template> / <token>` |
| A Theme's value does not match the type | `TemplateValidationError`, `THEME_TOKEN_INVALID: <theme> / <token>` |
| **Theme extensions** has a value of the wrong type under a token's name | `NativeDataError`, `THEME_TOKEN_INVALID`, field `theme_extensions`, with the token's name |

Each code gets a readable text. Slice 1 first establishes where the texts of the existing composition failures (`THEME_INCOMPATIBLE`, `ARTIFACT_UNKNOWN`) come from, because this was not traced during planning, and adds the new texts at the same place.

### Delivery to the outputs

- **Presentation.** `PresentationRenderer.render` adds one custom property per resolved token to the `:root` rule that already carries `--pub-accent`: `--pub-token-<name>`. `resources/theme.json` gains the member `tokens` beside `values` and `extensions`.
- **Document.** `DocumentRenderer.render` adds the member `tokens` to the dictionary `pub-theme`, with one typed Typst value per resolved token (`rgb(...)` or a length). Theme modules already receive `pub-theme`. `resources/theme.json` gains the same member `tokens`.

A token of the wrong output never reaches a renderer, because the composition is resolved per output.

### Suite Default

| File | Change |
| --- | --- |
| `manifest.yaml` | The declaration shown above. |
| `template/theme.css` | `--r-main-font-size: var(--pub-token-slide-text-size, 36px)`; new role `--suite-accent-secondary: var(--pub-token-accent-secondary, var(--suite-accent))`. |
| `template/layout.css` | `--pad: var(--pub-token-slide-inset, 56px)`; `--pad-top: calc(var(--pad) * 5 / 7)`; `--pad-bottom: calc(var(--pad) * 9 / 7)`. The factors reproduce the present 40 px and 72 px. |
| `template/native-adapter.css` | The rule above the title of a Plain Title Slide uses `--suite-accent-secondary`. |
| `template/headings_lists.css`, `template/layout.css` | The highlighted current entry of a contents list and the optional heading marker use `--suite-accent-secondary`. |
| `template-modules/themes/default/manifest.yaml` | `tokens: {accent-secondary: '#b5541c'}`. The bundled copy under `app/builtin_artifacts/themes/default/` follows. |

The renderer always writes a declared default, so the fallbacks `36px` and `56px` in the stylesheets apply only when a deck is rendered without a composition. A native test compares each fallback with the manifest's default, so that the two cannot drift apart.

A Theme stylesheet that sets `--r-main-font-size`, `--pad`, `--pad-top` or `--pad-bottom` directly keeps its effect, because it is linked after the Template's stylesheets.

### Catalog query

`app.application.catalog.describe` adds the member `tokens`: for a Template a list of `{name, type, outputs, default, description}`, for a Theme a list of `{name, value}`, and an empty list otherwise. `catalog show` prints one line per token in text format. The member is additive in `cli-v1`.

### Remaining choices

- Whether the Demo graph should show a token is left open; this design changes nothing in `demo/`.

## Hexagonal realization

### Plan output and Publish generation (Publishing)

- Driving adapter and application entry point: unchanged. Desktop Generate, `generate` and `check` of the command line and the watcher call `NativeProcessor`; `app/logseq/target_snapshot.py` builds the `SettingsResolver` from the resolved composition.
- Domain rules and application implementation:
  - `app/authoring/styling.py`: new `TokenDeclaration` (name, type, outputs, default, description), `token_declarations(raw, template_outputs)` and `token_value(declaration, raw)`, which returns the CSS and the Typst form; `Theme` gains `tokens`; `theme_values(settings, tokens=())` applies the values of **Theme extensions**.
  - `app/template_architecture/resolver.py`: `TemplateCompositionResolver.resolve` calls a new `_theme_tokens(template, themes, requested_output)`; `ResolvedComposition` (`models.py`) gains `theme_tokens`.
  - `app/authoring/resolver.py`: `SettingsResolver.__init__` accepts `theme_tokens`; `SettingsResolver.theme` passes them on.
- Outbound ports and contract references: none added. Manifests are read by the existing catalog, and the authoring contract is read through `load_contracts` as today. No new external capability is needed.
- Driven adapters and external mappings:
  - `app/template_architecture/catalog.py` reads `theme-tokens` and `tokens` into the new `ArtifactManifest` members `theme_tokens` and `tokens` (`models.py`), unvalidated; a wrong declaration must not make the whole catalog unreadable.
  - `app/renderer/presentation.py` and `app/renderer/typst_renderer.py` map a token to a custom property and to a Typst value.
  - `template-modules/templates/suite-default/` maps the three tokens to its own custom properties.
- Composition location and concrete bindings: `app/logseq/target_snapshot.py` passes `composition.theme_tokens` to `SettingsResolver`, beside `composition.authoring_defaults`. `NativeProcessor._payload` already hands `prepared.resolver.theme()` to both renderers.
- Source dependency direction: `app.template_architecture.resolver` imports `app.authoring.styling` for the type check; it already imports `app.authoring.models`. The renderers already import the `Theme` value. No new edge between packages is expected; `npm run test:architecture` proves it.
- Representative runtime and failure flow: Generate resolves the composition for the Presentation. The Theme `campus` sets `slide-text-sise`. `_theme_tokens` leaves the value out and adds the notice `THEME_TOKEN_UNKNOWN`; the Presentation is generated, and the report contains the warning. For a value of the wrong type it raises `THEME_TOKEN_INVALID` before any renderer runs; `NativeProcessor` reports the failure as it reports an unknown Theme, and the committed generation stays (existing guarantee of `suite-foundation`).
- Verification locations and commands: see "Verification strategy".

### Query the composition catalog (Publishing)

- Driving adapter and application entry point: `app/cli/commands/catalog.py` (`show`) calls `app.application.catalog.describe`.
- Domain rules and application implementation: `describe` reads the manifest members and uses `token_declarations` for a Template, so that the command and generation agree on the declaration. An invalid declaration is reported as text in the token's entry and does not fail the command.
- Outbound ports: none.
- Driven adapters: the existing catalog.
- Composition: unchanged.
- Source dependency direction: `app.application.catalog` imports `app.authoring.styling`; slice 4 checks that the architecture rules allow this edge and otherwise moves the declaration parsing to a module that both may import.
- Verification: `tests/native/test_cli_catalog.py`.

## Delivery slices and risks

1. **Declaration and resolution.** Manifest members, `token_declarations`, `token_value`, `_theme_tokens`, the composition failures, the notice and their texts. Result: a composition carries resolved tokens; a misspelled token is reported.
2. **Design profile and delivery.** `theme_values` with **Theme extensions**, the custom properties, the member of `pub-theme`, `theme.json`. Result: a token set in a Theme or a Design profile is present in both outputs.
3. **Suite Default.** The declaration and the stylesheet changes; bundled copy, inventory and receipt. Result: the five scenarios of the second requirement hold in the browser.
4. **Catalog query.** `describe` and `catalog show`.
5. **Documentation.**

Risks:
- **Slides that fit today.** The present tests of content fitting are re-run with the default tokens; they must pass unchanged, because the defaults equal the present values.
- **`calc()` for the top and bottom inset.** `layout.js` and the content-fit runtime may read the insets as computed pixel values. Computed values of `calc()` are pixels, so no change is expected; the footer test of `suite-default-look.spec.mjs` covers it.
- **Rollback.** Removing the declaration from the manifest and the three `var()` references restores the present Template. A Theme that sets tokens is then reported with `THEME_TOKEN_UNKNOWN`, and its values have no effect.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/neutral-default-theme/spec.md` of this change | Merge two added requirements | `openspec/specs/neutral-default-theme/spec.md` | `openspec validate --all --strict` after the merge; integration only |
| `specs/command-line-automation/spec.md` of this change | Replace the requirement "Query the composition catalog" | `openspec/specs/command-line-automation/spec.md` | The same; integration only |
| `domain-model-changes.md`, "Publication mapping" | Model section and glossary row as mapped there | See that table | Glossary order and the link in the built book; integration only |
| Implementation map, "Template composition and neutral design", sentence "Shared palette defaults live in manifest authoring-defaults; profile theme values are translated by SettingsResolver/theme_values." | Append: "A Template declares Theme tokens in its manifest; `TemplateCompositionResolver` resolves them along the Theme chain, and `SettingsResolver.theme` applies the Design profile's Theme extensions." | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Symbols exist as named; integration only |
| `architectural-decisions.md`, "Records and publication mapping" | ADR record, handbook page and index entry as mapped there | See that table | Integration only |
| `apps/lecturer-app/MODULAR_TEMPLATES.md`, "Manifest fields" | Add `theme-tokens` (Template) and `tokens` (Theme) with one line each | The same file | Apply; read the section |
| `template-modules/templates/suite-default/README.md`, "Customization entry points" | Add the three tokens; say that `--r-main-font-size` and `--pad` read them | The same file | Apply; `scripts/builtin_inventory.py` |
| `user-doc/themes.md`, `user-doc/command-line.md` | See "User documentation plan" | The same files | Apply; `docs-check.py` |
| `todo.md`, entry A16 | Note which wishes this change covers and which remain | The same file | Apply |

No contract file is mapped: the authoring contract and its projections do not change.

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Scenarios 1, 3, 4 and 6 of "Declare and resolve Theme tokens"; invalid declaration | Native test, new `apps/lecturer-app/tests/native/test_theme_tokens.py`: `TemplateCompositionResolver` with the bundled catalog and Themes written to a temporary catalog, as `test_neutral_theme.py` does | Real catalog reading and resolver; no Logseq |
| Scenarios 2 and 5 (Design profile, other extension data) | The same file: `SettingsResolver.theme` with a Design profile node, and the `theme.json` of a rendered Presentation | Real settings resolution and renderer |
| Scenario 7 (Document module) | The same file: a temporary Template copy that declares `rule-colour` for the Document and a Theme module that uses it; assert the value in `main.typ` and compile with `compile_bounded` | Real renderer and compiler. The colour is asserted in the Typst source; it is not read back from the PDF. |
| Delivery to the Presentation | The same file: the rendered HTML contains `--pub-token-slide-text-size:40px` for a Theme that sets it, and the default otherwise | Real renderer |
| Manifest defaults equal stylesheet fallbacks | The same file: compare `default` of `slide-text-size` and `slide-inset` with the fallbacks in `theme.css` and `layout.css` | Guards the one duplicated value |
| The five scenarios of the Suite Default requirement | Browser test, new `tests/e2e/production-specs/theme-tokens.spec.mjs`, against decks that a new fixture script `scripts/theme_tokens_fixture.py` renders from `template-modules` with the real `PresentationRenderer`, read through computed styles and bounding boxes | Real Template, renderer and runtime in Chromium; no Logseq. Each test is written first and seen to fail. Tolerance one pixel. |
| Existing look and fitting | `suite-default-look.spec.mjs`, `neutral-theme.spec.mjs`, `content-fit.spec.mjs`, `presentation-templates.spec.mjs`, `test_neutral_theme.py` | Must pass without a change to their expectations, except an expectation that a mark named in the Suite Default requirement has the accent colour with the Theme `default`; such an expectation changes to `#b5541c` |
| `catalog show` | `tests/native/test_cli_catalog.py`: text and JSON for `suite-default` and for a fixture Theme that sets one token | Real command-line adapter |
| Readable failure texts | `tests/native/test_diagnostic_text.py` or `test_failure_text.py`, whichever owns composition failures (established in slice 1) | |
| Bundled copy equals the source | `python3 scripts/builtin_inventory.py`; `test_neutral_theme.py` after `proof_templates.py --template suite-default` and `vendor_qualifications.py` | Real Template, renderer and compiler |
| Source dependencies | `npm run test:architecture`, including its negative controls | A new edge, if one appears, is resolved in the design, not excepted |
| Documentation | `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py`; the Themes page is read as a whole | Links and rendering; the manifest example of the page is also used as the Theme of one native test, so that it is known to work |

Not covered: a generation through Logseq with a Design profile that sets **Theme extensions**. The field's path from Logseq to `SettingsResolver` is unchanged and has its own tests; `npm run demo:check` is re-run to see that the Demo graph still generates.

## arc42 views

No view changes (`impact.md`, "arc42 impact"). The mapped model, implementation-map and ADR targets are included by the handbook and follow at integration.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Maintainer who writes a Theme; knows YAML, need not know CSS | `user-doc/themes.md`, "Select an independent theme" | Add `tokens` to the example manifest; add a table of the Suite Default tokens (name, type, default, effect); say at the accent that a Theme which extends `default` and changes its accent should set `accent-secondary` as well; say that an undeclared name is ignored with a warning and how `catalog show` lists the names | The example is the fixture of a native test; whole-section reading |
| Author who replaces a Theme value in one graph | The same page, "Change colors through a Design profile" | Add one paragraph with the example `{"slide-text-size": "30px"}` in **Theme extensions**, and the warning that a wrong value stops generation, placed at the example | Read against the field's label in the plugin (`Theme extensions`, Theme group, advanced) |
| Maintainer of a template copy | The same page, "Customize a template copy" | Manifest row: `theme-tokens`. Rows for `theme.css` and `layout.css`: which properties read a token. Sentence: a copy made earlier declares no tokens | Whole-section reading |
| Maintainer who looks up tokens | `user-doc/command-line.md`, before "Versions" | Add `logseq-lecturer catalog show suite-default` with its purpose | Run the command once and compare its output with the text |
| Any reader of the Themes page | The whole page | Review length and order after the edits; record a split or a justified exception in `verification.md` | Review signal, no gate |
