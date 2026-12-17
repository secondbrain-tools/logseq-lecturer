# Impact: declare-theme-tokens

## Reviewed baseline

- Revision `83ecac6` on branch `fix-demo-graph-findings`, with the uncommitted work of `refresh-suite-default-slides` in the checkout (Template stylesheets, the manifest of the Theme `default`, the Themes page of the user guide).
- `openspec/specs/neutral-default-theme/spec.md`, all thirteen requirements, and the seven added requirements in the delta of `refresh-suite-default-slides`. "Select and inherit an independent Theme" owns the Theme chain, the priority of the derived Theme and the failures of resolution. "Customize appearance through existing boundaries" owns the use of the Design profile's theme fields and treats Theme styling values as data.
- `openspec/specs/command-line-automation/spec.md`, requirements "Query the composition catalog" and the JSON output rule, which allows additive members in `cli-v1`.
- `openspec/specs/suite-foundation/domain-model.md`, "Template", "Theme", "Base theme"; `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Template composition and neutral design".
- `openspec/specs/suite-distribution/architecture/ADR-suite-003.md` (Themes are composed against Templates that opt into the appearance interface) and `openspec/specs/suite-foundation/architecture/ADR-suite-011.md` (authoring fields change through versioned extensions).
- Code read on 2026-12-14:
  - `apps/lecturer-app/app/template_architecture/catalog.py`, `models.py`, `resolver.py`: a Theme's `authoring-defaults` must be fields of the authoring contract whose path starts with `theme.`, plus `title_slide_style`. A derived Theme replaces a parent's value key by key.
  - `app/authoring/resolver.py` (`SettingsResolver.theme`), `app/authoring/styling.py` (`theme_values`, `validate_extensions`, `color`, `convert_length`): Theme values become CSS and Typst data; **Theme extensions** is validated as a JSON object and passed on unchanged.
  - `app/renderer/presentation.py`: writes six custom properties and the tone colours into a `:root` rule and the extensions into `resources/theme.json`; links a Theme stylesheet after the Template's stylesheets.
  - `app/renderer/typst_renderer.py`: writes the Theme values into the dictionary `pub-theme`, which Theme modules receive.
  - `app/application/catalog.py` (`describe`), `app/cli/commands/catalog.py` (`show`).
  - `template-modules/templates/suite-default/`: `manifest.yaml`, `template/theme.css`, `layout.css`, `native-adapter.css`, `headings_lists.css`.
- Evidence gaps:
  - No stylesheet of Suite Default reads **Theme extensions** today; whether a Template outside this repository does was not checked.
  - The local Themes that the user guide names (`esslingen-presentation`, `hs-esslingen`, `standard-vscode`, the Zukunftsspender Themes) are not in this repository and were not inspected.
  - The contrast of a second accent colour against the background is a property of the Theme's values and is not checked by this change. For the bundled Theme `default` it was measured on 2026-12-14 (`proposal.md`, "Decisions and risks").

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `neutral-default-theme` | Owner of Theme composition and of the look of Suite Default | Contract delta | Two added requirements: the declaration and resolution of Theme tokens, and the three tokens of Suite Default. |
| `command-line-automation` | Owner of the catalog queries | Contract delta | "Query the composition catalog" is modified: `catalog show` reports Theme tokens. |
| `suite-foundation` | Owner of the model terms Template and Theme and of the implementation map | Companion publication, no requirement delta | The term Theme token is added to the model; the implementation map gains one sentence. See `domain-model-changes.md` and `design.md`. |
| `slide-content-fitting` | Consumer of the content area | Unchanged | Fitting works on the rendered content area, whatever inset and text size it has. Its tests are re-run. |
| `media-sizing` | Consumer of the content area | Unchanged | The preferred media height does not depend on a token. |
| `presentation-contents` | Owner of contents lists | Unchanged | Entries, headings and the highlight choice stay as planned; only the colour of the highlighted entry can come from a token. |
| `authoring-ribbons`, `authoring-setup` | Owners of the settings in Logseq | Unchanged | No field, label, choice or stored value changes. |
| `suite-distribution` | Owner of the packaged catalog | Unchanged | The bundled copies follow the changed sources through the existing generator. |
| `interactive-app-components` | Consumer of `--pub-radius` and `--pub-gap` | Unchanged | Neither property changes. |

## Boundary assessment

- **Plan output and Publish generation (Publishing).** Driving entry points are unchanged: desktop Generate, `generate` and `check` on the command line, and the watcher, all through `NativeProcessor`. The application boundary `TemplateCompositionResolver.resolve` is changed: it returns the declared tokens and the Theme's token values with the composition. `SettingsResolver.theme` is changed: it adds the Design profile's values and returns the resolved tokens with the Theme values. The domain rule for the type of a value is created in `app/authoring/styling.py`. Driven adapters: `TemplateCatalog` (manifest reading, changed), `PresentationRenderer` and `DocumentRenderer` (changed). No outbound port is added: manifests are read through the existing catalog, and no new external capability is needed.
- **Query the composition catalog (Publishing).** Driving adapter `app/cli/commands/catalog.py`, application boundary `app/application/catalog.py` (`describe`), both changed additively.
- **Template artifact `suite-default`.** Its manifest gains the declaration; three stylesheets read the tokens.
- **Bundled catalog.** `apps/lecturer-app/app/builtin_artifacts/`, `builtin-public-inventory.json` and the sealed Suite Default receipt in `app/qualifications/` follow the changed sources, as in earlier Template changes.
- **Authoring contract.** Reused without change. The field **Theme extensions** keeps its key, type, validation and scope; a new field would need a contract extension under `ADR-suite-011`.

No cross-context contract changes: the Lecturer plugin stores **Theme extensions** as before and does not interpret it.

## Model, architecture, and documentation effects

- `openspec/specs/suite-foundation/domain-model.md`: new term Theme token after "Base theme" (`domain-model-changes.md`).
- `openspec/system-architecture/glossary.md`, section "Publishing": one new entry that links the definition.
- `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Template composition and neutral design": the sentence "Shared palette defaults live in manifest authoring-defaults; profile theme values are translated by SettingsResolver/theme_values" is extended by the token binding.
- New ADR draft `architectural-decisions/ADR-suite-018.md`; `openspec/system-architecture/architectural-decisions.md` gains its index entry at integration.
- `apps/lecturer-app/app/authoring/diagnostic_text.py`: readable texts for the new failure codes.
- `apps/lecturer-app/MODULAR_TEMPLATES.md`, "Manifest fields": the two new manifest keys.
- `template-modules/templates/suite-default/README.md`, "Customization entry points": the tokens, and the custom properties that now read them.
- `todo.md`, entry A16: which wishes this change covers.
- Unchanged: `contracts/README.md` and the packaged contract projections, because no contract file changes.

## Slide reference impact

- `apps/lecturer-app/app/authoring/resolver.py` no-impact — The resolver passes the Theme tokens to the Theme values; settings that decide presentation eligibility are unchanged.
- `apps/lecturer-app/app/logseq/target_snapshot.py` no-impact — The Theme tokens of the composition reach the resolver; the planned Slides and each Slide reference are unchanged.
- `apps/lecturer-app/app/native_processor.py` no-impact — Theme tokens and their notices are added to the rendering input; the planned Slides and each Slide reference are unchanged.

## arc42 impact

No view changes. Theme tokens are data of the existing Template and Theme artifacts inside the Publishing building block. The handbook renders the model and the implementation map by inclusion, so both follow their sources at integration. The decision index gains one link when `ADR-suite-018` is published.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Maintainer who writes a Theme | `user-doc/themes.md`, "Select an independent theme": the example manifest shows `authoring-defaults` and resources only | Update: add the tokens to the example, list the tokens of Suite Default with type and default, and say how an undeclared name is reported. |
| Author who overrides a Theme value for one graph | `user-doc/themes.md`, "Change colors through a Design profile": names font, spacing, radius and tones; **Theme extensions** is not mentioned | Update: one paragraph on replacing a token through **Theme extensions**, with one example. |
| Maintainer who edits a template copy | `user-doc/themes.md`, "Customize a template copy", table of entry points | Update: the manifest row names the declaration; the rows for `theme.css` and `layout.css` say which properties read a token. Note that a copy made earlier declares no tokens. |
| Maintainer who looks up what a Theme can set | `user-doc/command-line.md`, section "Settings" up to "Versions": names `templates copy`, but not `catalog show` | Update: add `catalog show ID` with one example next to `templates copy`, and say that it lists the Theme tokens. |
| Reader of the whole Themes page | The page has grown by three sections in recent changes | Review as a whole unit during Apply; split only if the review finds that maintainers' and authors' tasks hinder each other. |
