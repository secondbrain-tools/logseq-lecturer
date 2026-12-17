# Design: fill-slide-footer-from-publication

## Approach and decisions

Authoring gains three text fields and publishes them through a new revision of the authoring contract. Publishing resolves each field with the existing order of the settings resolver. The Presentation renderer replaces the placeholders for each Slide and hands the three texts to the Template: as ready markup for a Template without its own footer, and as values for a Template that places them itself. Suite Default shows the texts of the current Slide in its one footer outside the scaled Slide.

### Fields and contract

| Key | Label in the schema | Label in the ribbon | Contract path | Target |
| --- | --- | --- | --- | --- |
| `footer_left` | Footer left | Left | `footer.left` | presentation |
| `footer_center` | Footer center | Center | `footer.center` | presentation |
| `footer_right` | Footer right | Right | `footer.right` | presentation |

- Type: text, one value, on the tags Publication and Design profile.
- The plugin defines them beside the other Publication and Design profile fields (`config/editor-schema.js`, helper `add`), with help in `config/property-help.js` and placement and short labels in `src/ribbon-model.js`. The fields are wide text inputs like Subtitle.
- The schema version rises by one. `npm run schema:export` writes the plugin's projection.
- The revision file `apps/lecturer-app/app/contracts/slide-footer-authoring-extension.json` holds the three field records, in the format of `document-heading-numbering-authoring-extension.json`. `manifest.json` lists it last in `authoringExtensions` and records its hash. `npm run contracts:check` compares it with the plugin's projection.
- The plugin does not check placeholders. It cannot know a Template's defaults, so an empty field shows "Template default".

### Resolution and placeholders

- The settings resolver needs no new rule: the three keys resolve like any Publication field, in the order Publication, Design profile, Template `authoring-defaults`, Lecturer defaults. The Lecturer defaults gain `{author}`, `{date}` and `{slide}`.
- New module `apps/lecturer-app/app/authoring/footer.py`, pure functions without imports from the renderer:
  - `PLACEHOLDERS`: the seven names;
  - `footer_text(text, values)` returns the text with placeholders replaced and the unknown names it found; a text equal to `{none}` yields an empty text;
  - a name is a run of lower-case letters between single braces; anything else in braces stays as typed and raises no notice.
- Values per Slide in `PresentationRenderer`:
  - `title`, `subtitle`, `author`: the Publication's metadata;
  - `date`: the display form (below);
  - `chapter`: the label that the chapter header of the Slide uses, also when that header is hidden;
  - `slide`: the renderer's running number of the Slide. A sequence of the mode `slides` becomes one Slide per step when the Presentation opens, so in an interactive Presentation the renderer counts every step and writes the footer texts of the further steps into `data-footer-steps`. `native-runtime.js` puts them, in deck order, on the attributes and the `pub-footer-*` elements of those Slides;
  - `slides`: the count after the last Slide. The renderer therefore writes the footer texts into the Slides after the body is complete.
- The notice `FOOTER_PLACEHOLDER_UNKNOWN` is reported once per field with the field's key and the unknown name; its text in `app/authoring/diagnostic_text.py` lists the placeholders.

### What a Template receives

- Markup of the app's footer, in `slide.footer` as today: `<footer class="pub-slide-footer">` with three `<span>` elements of the classes `pub-footer-left`, `pub-footer-center` and `pub-footer-right`. With the Lecturer defaults this is today's content in today's order.
- Values: `slide.footer_texts` with the members `left`, `center` and `right`, for a Template shell that builds its own markup.
- Attributes on each Slide element: `data-footer-left`, `data-footer-center` and `data-footer-right`, for a Template that keeps one footer for the whole deck. `data-hide-footer` is `true` also when all three texts are empty.
- The date's form: `{date}` is the metadata's `date`, which `add-date-format-setting` formats in the resolved Date format. Suite Default's `14.12.2026` comes from its default format, the app footer's `2026-12-14` from the default `iso`.

### Suite Default

| File | Change |
| --- | --- |
| `manifest.yaml` | `authoring-defaults` gains `footer_left: '{date}'`, `footer_center: '{title}'` and `footer_right: '{slide} / {slides}'`. |
| `presentation.html` | The deck footer holds three elements for left, center and right. The separate element for the slide number is removed. |
| `template/layout.js` | On a Slide change, copy the three `data-footer-*` values of the current Slide into the deck footer; the rule for hiding stays. The computation of "position / count" is removed. |
| `template/native-adapter.css` | Three columns: left text at the start, center text in the middle column, right text at the end; each text on one line with an ellipsis; the side columns have equal width so the center text is centered in the content area. |

Position and scale of the footer stay as `refresh-suite-default-slides` defines them.

### Remaining choices

- Whether `footer_text` is applied in a second pass over the rendered Slides or with a marker for the count is chosen in slice 2; the output is the same.
- Where the Lecturer defaults of the settings resolver are defined is established in slice 2.

## Hexagonal realization

### Edit publication (Authoring)

- Driving adapter and entry point: the ribbon of the Lecturer plugin, unchanged.
- Implementation: schema definition, help and ribbon placement as named above. No rule about placeholders lives in the plugin.
- Outbound contract: the authoring projection `apps/lecturer-plugin/docs/authoring-contract.json`, extended additively.
- Verification: the plugin's unit tests and its compiled ribbon harness.

### Plan output and Publish generation (Publishing)

- Driving adapter and application entry point: unchanged (`NativeProcessor`).
- Domain rule: `app/authoring/footer.py`.
- Application implementation: `PresentationRenderer` collects the values per Slide, calls `footer_text` and builds markup, values and attributes.
- Outbound ports and contract references: none added. Inbound contract: the new revision file, applied by `app.contracts.extensions.extend_authoring`.
- Driven adapters: `app/renderer/template_shell.py` (context `slide.footer_texts`), `app/renderer/resources/presentation-base.html`, the Template files.
- Composition location and concrete bindings: unchanged. `app/logseq/target_snapshot.py` builds the `SettingsResolver` with the Template's `authoring-defaults`, which now carry the footer defaults.
- Source dependency direction: `app.renderer` imports `app.authoring.footer`; the reverse import is not allowed. `npm run test:architecture` proves it.
- Representative runtime and failure flow: Generate resolves `footer_left` to `{autor}` from the Publication. For each Slide `footer_text` returns the text unchanged and the unknown name. The renderer writes `{autor}` into the Slides and reports `FOOTER_PLACEHOLDER_UNKNOWN` once for `footer_left`. The generation is committed, and the notice is shown with the result.
- Verification locations and commands: see "Verification strategy".

## Delivery slices and risks

1. **Foundation.** Prove that the renderer's number of a Slide equals the position that Suite Default's script shows, for decks with a Title Slide, generated contents Slides and hidden Slides. Try a text property with braces in Logseq.
2. **Rule and app footer.** Contract revision, Lecturer defaults, `footer.py`, the app's footer, the notice. Result: a Template without its own footer shows the three texts; the app works with a graph that lacks the fields.
3. **Suite Default.** Defaults, deck footer, script, styles, bundled copy, inventory and receipt. Result: the scenarios of the second requirement hold.
4. **Ribbon.** Fields, help, placement, schema version. Result: an author sets the texts in Logseq.
5. **Documentation.**

Risks:
- **Numbers differ between renderer and browser.** Slice 1 decides. If they differ for a kind of deck, the cause is fixed in the renderer's count before slice 3, because the notice texts and the user guide already define the footer number as the position in the generated deck.
- **Two changes edit one requirement area.** `refine-content-ribbons` is active. This change touches `src/ribbon-model.js` in one place and adds one requirement; its ribbon tests run against the state after that change if it is applied first.
- **Installed schema is older than the plugin.** The fields are absent in the graph; the app resolves the defaults. A native test covers a snapshot without the fields.
- **Rollback.** Removing the three defaults from Suite Default's manifest and restoring its script returns today's footer. The contract revision stays, as ADR-suite-011 requires; unused fields have no effect.

- **A sequence multiplies Slides in the browser.** The first implementation counted an authored Slide once and numbered all following Slides too low. The count now includes the steps; the browser test covers two sequences on one Slide, a nested one, an overlay and a single step.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/neutral-default-theme/spec.md` of this change | Merge two added requirements | `openspec/specs/neutral-default-theme/spec.md` | `openspec validate --all --strict`; integration only |
| "Scale the footer with the Slide" (from `refresh-suite-default-slides`) | Review its words "the footer's first entry" and "the slide number" against the left and right text; reword only with that change's owner | `openspec/specs/neutral-default-theme/spec.md` | Read both requirements together; integration only |
| `specs/authoring-ribbons/spec.md` of this change | Merge one added requirement | `openspec/specs/authoring-ribbons/spec.md` | Read with the tab assignment of `refine-content-ribbons`; integration only |
| Implementation map, "Template composition and neutral design" | Append: "The footer texts of a Slide are resolved as Publication fields; `app.authoring.footer` replaces their placeholders, and `PresentationRenderer` passes the texts to the Template." | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Symbols exist as named; integration only |
| `contracts/README.md`, list of Authoring-owned revisions | Add "Slide footer" with a link to the revision file | The same file | Apply; `npm run contracts:check` |
| `apps/lecturer-app/MODULAR_TEMPLATES.md` | Add what a Template receives for the footer | The same file | Apply; read the section |
| `template-modules/templates/suite-default/README.md` | Add the three defaults | The same file | Apply; `scripts/builtin_inventory.py` |
| `user-doc/README.md`, `user-doc/themes.md`, `user-doc/defaults.md` | See "User documentation plan" | The same files | Apply; `docs-check.py` |
| `todo.md`, entry A16 | Note the wish this change covers | The same file | Apply |

No model, glossary or ADR file is mapped.

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Placeholders, `{none}`, unknown names | Native unit tests, new `apps/lecturer-app/tests/native/test_slide_footer.py` | Pure rule |
| Resolution Publication, Design profile, Template, Lecturer app; scenarios of the first requirement | The same file: real snapshot decoding, settings resolver, planner and `PresentationRenderer` with a Template that draws no footer; assert the texts in the HTML and the single notice | Real application path without a browser |
| A graph without the fields | The same file: a snapshot that lacks the three properties yields the Lecturer defaults | Read-back of an older schema is represented by the snapshot, not by a real older graph |
| Contract revision | `npm run contracts:check`; the app's contract tests | Compares the packaged revision with the plugin's projection |
| The renderer's number equals the position in the running deck | Browser test, new `tests/e2e/production-specs/slide-footer.spec.mjs`, with decks from a new fixture script `scripts/slide_footer_fixture.py`: for every Slide the right text equals the deck's own position and count | Real runtime in Chromium; decks with contents Slides and hidden Slides |
| Scenarios of "Show three footer texts in Suite Default" | The same browser test: texts of an unchanged Publication, change of Chapter and number on navigation, the three positions by bounding boxes, the ellipsis and no overlap for a text of 200 characters | Real Template |
| Existing look and fitting | `suite-default-look.spec.mjs`, `neutral-theme.spec.mjs`, `content-fit.spec.mjs`, `test_neutral_theme.py` | Expectations change only where a test addresses the removed slide number element |
| Ribbon: placement, help, saving as typed, clearing | The plugin's unit tests (`npm test`) and compiled ribbon harness (`npm run test:ribbon`) | Real ribbon code against the harness's graph double |
| A text with braces survives Logseq; Install schema installs the fields | The plugin's Logseq end-to-end tests (`npm run test:e2e`) | Real Logseq; a long run that is announced with its duration before it starts |
| Bundled copy equals the source | `python3 scripts/builtin_inventory.py`; `test_neutral_theme.py` after `proof_templates.py --template suite-default` and `vendor_qualifications.py` | Real Template and renderer |
| Source dependencies | `npm run test:architecture` | `app.authoring` stays free of the renderer |
| Documentation | `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py`; whole-page reading | Links and rendering |

## arc42 views

No view changes (`impact.md`, "arc42 impact").

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author who wants another footer; knows the ribbon | `user-doc/README.md`, the passage on the Lecturer editor's tabs and toggles | Add a short unit: the three fields in Design, a table of placeholders, one example (`{author}` and `{chapter}`), `{none}`, the notice for a misspelled name, and that the PDF is unaffected | The example is the fixture of one native test |
| Author who compares numbers | `user-doc/README.md`, the paragraph on Slide references and the footer's count | Name `{slide}` and `{slides}` as the footer's count | Read the paragraph as a whole |
| Author who looks at an unset field | `user-doc/defaults.md` | Review; add the footer fields only if the page lists fields whose default the Template decides | Review signal, no gate |
| Maintainer of a Template or copy | `user-doc/themes.md`, "Customize a template copy" | Add: defaults through `authoring-defaults`; what an older copy does; the three steps to adopt the new footer | Follow the steps once with a copy of the previous Suite Default |
