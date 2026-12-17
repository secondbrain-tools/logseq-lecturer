# Design: add-date-format-setting

## Approach and decisions

Authoring gains one choice field on Publication and Design profile and publishes it through a new revision of the authoring contract. Publishing formats a generated or fixed date once, where it builds the Publication's metadata, so that every renderer and every Template receives the same text. Suite Default sets the numeric form as its default and drops its own date macro.

### Field and contract

| Key | Label | Choices (key: ribbon label) | Contract path | Target | On |
| --- | --- | --- | --- | --- | --- |
| `date_format` | Date format | `numeric`: Numeric, `iso`: ISO, `long-de`: Long (German), `long-en`: Long (English), `month-year-de`: Month and year (German), `month-year-en`: Month and year (English) | `metadata.dateFormat` | shared | Publication, Design profile |

- The plugin defines the field beside `date_mode` in `config/editor-schema.js`, with help in `config/property-help.js` and placement in `src/ribbon-model.js`: the Date group of the Publication tab of a Publication, after `date_mode`, `publication_date` and `date_label`; the Design tab of a Design profile.
- The ribbon shows each choice by an example of today's date in that format, as the requirement "Choose the date format" states; the label above is the choice's name in the schema and in the help. The example is computed in the plugin by a small table of month names that mirrors the app's; a unit test compares the two tables through the exported projection's choice keys and a fixed list of examples.
- The schema version rises by one; `npm run schema:export` writes the projection.
- The revision file `apps/lecturer-app/app/contracts/date-format-authoring-extension.json` holds the field record and its six choices, in the format of `title-slide-style-authoring-extension.json`. `manifest.json` lists it last and records its hash. `npm run contracts:check` compares it with the plugin's projection.

### Formatting

- New module `apps/lecturer-app/app/authoring/dates.py`, a pure rule without imports from the renderer:
  - `DATE_FORMATS`: the six keys;
  - `format_date(value: date, fmt: str) -> str`, with the German and English month names as two tuples. The day in the long forms has no leading zero; the numeric form pads day and month to two digits.
- `PublicationStyling.metadata` in `app/authoring/styling.py`:
  - resolves `metadata.dateFormat` from the settings, which already include the Design profile's and the Template's values; no value means `iso`, in the same way as `metadata.dateMode` has its default in that method;
  - for the modes `generation` and `fixed` sets `date` to `format_date(...)` and the new member `dateIso` to the ISO form; for `custom` and `none` sets `dateIso` to an empty text and leaves `date` as today;
  - adds `dateFormat` to the metadata.
- An unknown key cannot reach the rule from Logseq, because the contract's choice check rejects it at the boundary; a Template default with an unknown key fails the existing Template check of `authoring-defaults`.

### Renderers and Templates

- `PresentationRenderer`, `TypstRenderer` and `template_shell.py` print `metadata.date` as today and need no change. `MODULAR_TEMPLATES.md` documents that `date` is the formatted text and `dateIso` the ISO form.
- Suite Default:

| File | Change |
| --- | --- |
| `manifest.yaml` | `authoring-defaults` gains `date_format: numeric`. |
| `presentation.html` | The macro `display_date` is removed; the Title Slide and the deck footer print `presentation.metadata.date`. |
| `README.md` | Names the default and the field. |

- A copy of Suite Default made before this change keeps its macro. With the formats `numeric` and `iso` it shows `DD.MM.YYYY`; with the other four it shows the formatted text, because the macro's split on `-` finds a single part. The user guide shows the one-line change.

### Footer change

`fill-slide-footer-from-publication` takes `{date}` from `metadata.date`. Its block `display_date` and `presentation.display_date` are dropped from its design; this planning step aligns its artifacts.

## Hexagonal realization

### Edit publication (Authoring)

- Driving adapter and entry point: the ribbon of the Lecturer plugin, unchanged.
- Implementation: schema definition, help, ribbon placement and the examples of the choices. The plugin holds no rule about which form an output prints.
- Outbound contract: the authoring projection `apps/lecturer-plugin/docs/authoring-contract.json`, extended additively.
- Verification: the plugin's unit tests and its compiled ribbon harness.

### Plan output and Publish generation (Publishing)

- Driving adapter and application entry point: unchanged (`NativeProcessor`).
- Domain rule: `app/authoring/dates.py`.
- Application implementation: `PublicationStyling.metadata` calls the rule; the renderers consume the metadata unchanged.
- Outbound ports and contract references: none added. Inbound contract: the new revision file, applied by `app.contracts.extensions.extend_authoring`.
- Driven adapters: the Template files of Suite Default.
- Composition location and concrete bindings: unchanged. `app/logseq/target_snapshot.py` builds the `SettingsResolver` with the Template's `authoring-defaults`, which now carry the default format.
- Source dependency direction: `app.authoring.styling` imports `app.authoring.dates`; `app.authoring` imports nothing from `app.renderer`. `npm run test:architecture` proves it.
- Representative runtime flow: Generate resolves `date_format` to `long-de` from the Design profile and `date_mode` to `fixed` with `2026-12-14` from the Publication. `metadata` holds `date: "14. Dezember 2026"` and `dateIso: "2026-12-14"`; the Title Slide and the PDF title block print the first.
- Verification locations and commands: see "Verification strategy".

## Delivery slices and risks

1. **Rule and metadata.** Contract revision, `dates.py`, `metadata`. Result: a Template without a date default shows ISO as before; the scenarios of the first requirement hold for both outputs.
2. **Suite Default.** Default, shell, bundled copy, inventory and receipt. Result: the scenarios of the second requirement hold.
3. **Ribbon.** Field, help, examples, placement, schema version.
4. **Documentation.**

Risks:
- **Templates outside this repository that parse `date`.** They receive the formatted text when an author chooses a format other than ISO. The default stays ISO for a Template without a default, so nothing changes until an author or the Template chooses a format.
- **The PDF of existing Publications with Suite Default changes its date form.** This is the intended alignment and is stated in the proposal; the receipt of Suite Default is resealed.
- **Rollback.** Removing the default from Suite Default's manifest returns its PDFs to ISO; its Slides then show ISO too, because the macro is gone. Restoring the macro reverts fully. The contract revision stays, as ADR-suite-011 requires.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/suite-foundation/spec.md` of this change | Merge one added requirement | `openspec/specs/suite-foundation/spec.md` | `openspec validate --all --strict`; integration only |
| `specs/neutral-default-theme/spec.md` of this change | Merge one added requirement | `openspec/specs/neutral-default-theme/spec.md` | The same |
| `specs/authoring-ribbons/spec.md` of this change | Merge one added requirement | `openspec/specs/authoring-ribbons/spec.md` | Read with the tab assignment of `refine-content-ribbons`; integration only |
| Implementation map, "Template composition and neutral design" | Append: "`app.authoring.dates` formats a generated or fixed date in the resolved Date format; a Template receives the text as `metadata.date` and the ISO form as `metadata.dateIso`." | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Integration only |
| `contracts/README.md`, list of Authoring-owned revisions | Add "Date format" with a link to the revision file | The same file | Apply; `npm run contracts:check` |
| `apps/lecturer-app/MODULAR_TEMPLATES.md` | `date` is formatted; `dateIso` for a Template's own use | The same file | Apply; read the section |
| `template-modules/templates/suite-default/README.md` | Add the default | The same file | Apply; `scripts/builtin_inventory.py` |
| `user-doc/README.md`, `user-doc/defaults.md`, `user-doc/themes.md` | See "User documentation plan" | The same files | Apply; `docs-check.py` |
| Demo graph | Use `long-de` on one Publication, or exclude the formats with a reason in `demo/graph/exclusions.yaml` | `demo/graph/` | Apply; `npm run demo:check` |

No model, glossary or ADR file is mapped.

## User documentation plan

| Audience / need | Basis | Action / target | Check |
| --- | --- | --- | --- |
| Author who wants another date form | The requirements of this change; the six examples | `user-doc/README.md`, the passage on the Publication tab: Date format, the six choices with an example each, both outputs, a custom text shown as typed | The examples are taken from the native test's table; whole-section reading |
| Author who sets it for all lectures | The resolution order | `user-doc/defaults.md`, the profile example: add Date format | Whole-section reading |
| Maintainer of a template copy | The design's "Renderers and Templates" | `user-doc/themes.md`, "Customize a template copy": print `metadata.date` instead of reformatting it; `metadata.dateIso` for a Template's own form | Compare with `presentation.html` after Apply |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| The six formats, both example dates, padding | Native unit tests, new `apps/lecturer-app/tests/native/test_date_format.py` | Pure rule |
| Resolution Publication, Design profile, Template, `iso`; custom text and None; `dateIso` | The same file: real snapshot decoding, settings resolver and `PublicationStyling.metadata` | Snapshot data, not a real graph |
| Scenarios of the first requirement in both outputs | The same file: `PresentationRenderer` and the PDF compiled by the Typst binding, the date text read from the HTML and from the PDF's text | Real renderers and compiler |
| Scenarios of Suite Default | `test_neutral_theme.py` extended, and `suite-default-look.spec.mjs` for the Title Slide | Real Template |
| Contract revision | `npm run contracts:check`; the app's contract tests | Packaged revision against the plugin's projection |
| Ribbon: placement, examples, storing, reset | The plugin's unit tests (`npm test`) and ribbon harness (`npm run test:ribbon`); the table comparison with the app's month names | Real ribbon code against the harness's graph double |
| Install schema installs the field | The plugin's Logseq end-to-end tests (`npm run test:e2e`) | Real Logseq; a long run that is announced with its duration |
| Bundled copy equals the source | `python3 scripts/builtin_inventory.py`; `test_neutral_theme.py` after `proof_templates.py --template suite-default` and `vendor_qualifications.py` | Real Template and renderer |
| Source dependencies | `npm run test:architecture` | `app.authoring` stays free of the renderer |
| Documentation | `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py`; whole-page reading | Links and rendering |

## arc42 views

No view changes (`impact.md`, "arc42 impact").
