# Design: Refine the content ribbons

## Approach and decisions

The change has two parts. Ribbon presentation changes stay in the Authoring presentation model and view. Every write still passes through the existing guarded save path. The retirement of ten fields changes the authoring contract through one `reviseFields` extension, the plugin's retired list and the Publishing paths that read these fields.

The visual direction comes from mock-ups compared by the author on 2026-12-09 on a design canvas ("Lecturer ribbon variants", boards "Row layouts that use the width" and "D, composed per tab"). The canvas is a private artifact of the author. It records the comparison, not a specification.

### Decisions taken in this design

**Separation.**
- A 1 px rule closes the ribbon below its last control row, followed by a gap of 16 px before the content. The rule's colour comes from the existing ribbon border token.
- The ribbon keeps the host's content font. No background tint is drawn.

**Inline titles.**
- A group title is a semibold label in the ribbon's base size at the start of its group, followed by the controls with an 8 px gap. When the group does not fit on one line, the title stands above its controls.
- Groups that share a row are 30 px apart. The rows are 10 px apart.
- Output marks follow the group title. The corner triangle on presentation-only layouts is replaced by the presentation mark at small size.

**Arrangement per tab.** `config/ribbon.js` declares rows as ordered lists of groups. A column entry names a group that stands beside the preceding rows. The view renders a column with a wrapping flex container: when the rows and the column do not fit side by side, the column moves below as a whole.

| Element and tab | Row 1 | Row 2 | Row 3 | Column |
| --- | --- | --- | --- | --- |
| Slide, Slide | Layout | Show | – | Align beside rows 1 and 2 |
| Slide, Group, Block: Design | View, Tone | Background and frame (Slide only), Surface | Text, Title slide style, Spacing | – |
| Slide, More | Contents (Include), Sources, Font size | Page flow, Columns | Caption (when no media task owns it) | – |
| Group and Block, Layout | Layout | – | – | Align beside row 1 |
| Publication, Publication | Outputs, Structure, Date | Author, Subtitle | – | – |
| Publication and DesignProfile, Design | Design profile (Publication), Font scale, Transition | Block view, Tone | Slide layout, Block layout, Table view | – |

All other tabs (Animation, media tasks, Contents, Sources, Composition, Theme, Document and the Chapter, Source and Lecturer tabs) keep their current group order. They render with inline titles and whole-group flow, without vertical rules.

**Tab bar.** The tab bar does not wrap. When the tabs do not fit, the tabs that are left over move into an overflow menu at the end of the bar, labelled with an ellipsis and named "More tabs" for assistive technology. The tab of the open panel stays visible.

**Compact header.**
- Header segments and actions are 24 px high, with 6 px horizontal padding for text segments and 14 px pictograms.
- The Slide reference badge, the type segments, Visibility and its value word stay on one line at 900 px.
- The actions +, ✓ and ⋮ become 24 × 24 px buttons.

**Outputs.**
- Two symbol toggles show the existing `output-presentation` and `output-document` glyphs, followed by the value word: "Both · default", "Presentation only", "Document only".
- A toggle that would leave no output on is shown as disabled, with the reason in its accessible description.
- A stored `none` shows both toggles off and a notice with Reset.
- `config/authoring-semantics.js` keeps the exclusive choice `none` for reading and validation. The ribbon no longer offers it.

**Control forms.**

| Field | Form |
| --- | --- |
| Structure | Two pictogram segments with a value word |
| Date (`date_mode`) | The segments Auto, Date, Text, None, mapped to `generation`, `fixed`, `custom`, `none`. The applicable input (`publication_date` or `date_label`) follows on the same line without its own label. |
| `document_columns` | The segments 1 and 2 (derived from its bounds) |
| Page break before, Column break before, Span columns | Pictogram toggles from `config/glyphs.js` |
| Text toggles | A leading 12 px state mark: filled with a check when on, an empty outline when off. Dashed versus solid borders keep marking fallback versus local value. |
| Linear in document | Uses the document-with-lines glyph instead of the struck flow glyph, so that it differs from the Bullets toggle. |

**Design profile.** The control shows the referenced DesignProfile's title as a chip, or None. Its Choose action opens the existing reference editing in the inspector, as "Edit in More settings" did, under a name that says what it does.

**Text widths.** The fixed 130 px input width is replaced by width classes in `ribbonFieldSize`:

| Class | Width | Fields |
| --- | --- | --- |
| code | 6ch | Language, port |
| short | 12ch | Lengths, colours, numbers |
| name | 24ch | Author, IDs, single headings |
| prose | Grows with `flex: 1 1 auto` up to 60ch | Subtitle, caption, date label, list headings |

**Text and targets.**
- Every ribbon text size below the ribbon's base size is written as `max(<em>, 12px)`, so no tab label, title, label, value word or option text renders below 12 px. At Logseq's default 16 px block font, the base is 12.5 px.
- Alignment positions become 24 × 24 px. The Set per output and Join tools become 24 × 24 px.

**Focus.** A tab activated by the pointer keeps focus without a visible ring. The ring appears only through `:focus-visible` after keyboard use; programmatic re-focus after rendering preserves the modality of the activation.

**Help placement.**
- `placePropertyHelp` measures the whole field (label and control), its group title and the tab bar. It prefers below the field and falls back to above only where that does not cover them.
- The half-second name stage is skipped for controls with visible text.
- Text segments such as citation markers receive option help texts in `config/property-help.js`. Where none exists, the option name and the field help are shown without repeating the name as a heading.

**Retired-input notice.**
- `ribbonModel` excludes fields with authoring status `retired` from tabs, details, search and summaries.
- It exposes `retiredValues` from the existing `retiredInputDiagnostics`.
- The view shows one notice line below the header: "n retired values stored", with a disclosure that lists name and value. The entries are read-only, and the notice names Logseq's own property editor as the place to remove them.
- The current notice text "review in More settings" is replaced.

**Retirement extension.**
- A new file `app/contracts/compatibility-retirement-authoring-extension.json` revises `position`, `float_position`, `table_custom_classes`, `background_size` and the six `chapter_contents*` fields to `semantics.status: retired`. Labels, help, placement and activation become retired inputs.
- The plugin's `restrictAuthoringScope` list gains the same keys.
- `npm run contracts:check` compares the producer projection.

Rationale for the inline-title layout over a topic column or titles above rows: the author compared both on 2026-12-09. Both alternatives left most of the width unused and doubled the height of the Slide tab. No ADR is needed; see `architectural-decisions.md`.

## Hexagonal realization

### Edit publication in Authoring

The inspected record is the implementation map section "Task-oriented Edit publication binding". The delta is:

**Driving adapter and application entry point:** unchanged. `OutlineControls` in `src/outline-controls.js` and the inspector in `src/main.js` render the model and forward activations to their existing commit handlers.

**Domain rules and application implementation:**
- `config/ribbon.js`: Publication and DesignProfile tab lists without `defaults`, `behavior` and `more`, and `RIBBON_ROWS` with the arrangement above.
- `src/ribbon-model.js`:
  - `ribbonPlacement` gives Background and frame its home in Design and Include in contents its home in More;
  - Publication defaults and transition go to Design;
  - retired fields get no home;
  - `ribbonControl` returns the new forms for Outputs, Structure, Date, `document_columns`, the page-flow toggles and the Design profile reference;
  - `ribbonModel` exposes rows, columns and `retiredValues`;
  - group titles Chapter numbering, Bibliography and Citations replace Inclusion and Generation and style.
- `src/ribbon-linking.js`: unchanged, apart from the Linear in document glyph name.

**Outbound ports and contract references:** none is added. Choose for the Design profile uses the existing inspector route.

**Driven adapters and external mappings:**
- `src/ribbon-view.js` (`RIBBON_STYLE`, the row and column renderer, state marks, the compact header, the tab overflow);
- `src/outline-controls.js` (separation, width classes, focus modality, the notice);
- `src/property-help.js` (placement, name stage);
- `config/glyphs.js` (new pictograms);
- `config/property-help.js` (option help texts).

`LogseqGateway` and `SchemaInstaller` are reused unchanged.

**Composition:** unchanged in `src/main.js`.

**Source dependency direction:** `config/ribbon.js` and `src/ribbon-model.js` stay in the pure presentation set of `scripts/architecture-js.mjs`. If Apply extracts the row arrangement into a new module, that module joins the set with a negative control.

**Representative runtime flow:** the author activates the Document toggle of Outputs on a Publication without stored Outputs. The model computes the resulting set `[presentation]`, and the outline's choice commit submits one write of `outputs` to `RibbonSaves`. The refreshed model shows Presentation as locally on and disables turning it off.

**Failure flow:** saving the Outputs toggle fails. The existing error reporting names the field, the draft is kept, and the previous stored Outputs remain.

### Retire inputs in Authoring and Publishing

**Contract:** the new extension is applied in manifest order by `app.contracts.extensions.extend_authoring`. `contracts/README.md` already describes `reviseFields`.

**Publishing:**
- The native adapter reports `RETIRED_INPUT` for the ten fields through the existing path.
- `resolver.py` and `contents.py` no longer read `contents.chapter.*`.
- `chapter_start_reference.py` no longer applies the legacy exclusion.
- `block_renderer.py`, `layouts.py`, `tables.py`, `typst_tables.py` and `presentation.py` no longer read `position.css`, `position.float`, `table.classes` and `slide.backgroundSize`.
- `snapshot.py` drops the two chapter overview keys from the Chapter snapshot.

**Authoring:**
- `src/chapter-start-reference.js` drops the legacy exclusion, so both deployments compute identical references.
- `config/authoring-scope.js` retires the fields.

**Shared vectors:** `contracts/slide-reference-vectors.json` revises `legacy-exclusion-of-inherited-mode`, `local-mode-over-legacy-exclusion` and `legacy-automatic-overview-no-position` to the retired behaviour.

### Desktop Settings dialog

The dialog is the existing driving adapter `app/ui/config_ui.py::ConfigEditor` of the desktop composition. The addition changes only its layout; the save path, the YAML keys and the Copy template binding are unchanged.

- `SETTINGS_PAGES` lists the pages in navigation order. Each page is a `_ScrollablePage` with a fixed title and a canvas-backed body with an automatic scrollbar.
- The footer is packed before the body, so it keeps its space when the window is smaller than the content.
- `dialog_size` caps the requested size to 90 % of the screen width and 85 % of its height, with a minimum of 640 × 420 px.
- `_update_runtime_fields` shows Executable and Args for `chromium`, Command for `command` and Webview GUI for `pywebview`. `browser` shows none. Hidden entries are still saved, as before.
- A failed Parent folders validation opens the Output page and focuses the field before the error.

## Delivery slices and risks

1. **Separation, inline titles and rows.** Rule and gap, the row and column renderer, no vertical rules, width classes, tab overflow. New homes of Background and frame and Include in contents.
2. **Compact header, readable sizes and focus.** Header sizes, text sizes, target sizes, focus modality.
3. **Publication and DesignProfile tabs.** Merged Design tab, the Outputs toggles, Structure, Date, Design profile chip, group titles.
4. **Toggles and symbols.** State marks, page-flow and column pictograms, Linear in document glyph.
5. **Help placement.**
6. **Retirement.** The four presentation fields first, then the chapter overview with the revised Slide reference vectors.
7. **Documentation and evidence.**

Slices 1 to 5 are independent of slice 6, except that the retired-input notice of slice 6 replaces the Compatibility detail removed in slice 1. Until slice 6 lands, slice 1 keeps the current Compatibility detail at the end of More. Each slice leaves a working ribbon.

**Compatibility.**
- All written values are valid for earlier plugin builds.
- Retired values stay stored. Reverting the plugin and the Publishing build restores the earlier status, as ADR-suite-011 states.
- An earlier plugin build shows the retired fields as before.

**Risks:**
- Retired values cause one warning per element on every export until removed.
- An arrangement per tab can still crowd a row at widths between the measured cases. The narrow-width scenarios and a width sweep in the fixture check this.
- The compact header reduces the visual size of the type and Visibility segments. The 24 px floor keeps them operable.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/authoring-ribbons/spec.md` of this change | Integrate six modified and three added requirements | `openspec/specs/authoring-ribbons/spec.md` | Compare with the implementation and with the then-current baseline, including the visibility requirement if `default-title-slides-to-presentation` was integrated first. |
| `specs/presentation-contents/spec.md` of this change | Integrate one modified and one added requirement | `openspec/specs/presentation-contents/spec.md` | Read the whole spec for remaining references to legacy chapter overviews. |
| `specs/suite-foundation/spec.md` of this change | Integrate one modified and one added requirement | `openspec/specs/suite-foundation/spec.md` | Compare with the vectors and both reference implementations. |
| Implementation map, sections "Task-oriented Edit publication binding", "Presentation roadmap and Chapter contents bindings" and "Contract and qualification ownership" | Prepare `companions/implementation-map.md` during Apply with the actual modules, symbols and the new extension | `openspec/specs/suite-foundation/architecture/implementation-map.md`, same sections | Verify each named module and symbol against the code. |
| `openspec/system-architecture/implementation-map.md` | No action; the page includes the owned map | Same page | Render check after the companion is published. |
| `contracts/README.md` | Reuse; add the new extension to its list if it enumerates extensions | Same file | `npm run contracts:check`. |
| `apps/lecturer-plugin/docs/RIBBON.md` | Update during Apply: tab lists, rows, separation, header sizes, help rule, retired-input notice; remove Compatibility | Same file | Read the whole file against the delivered ribbon. |
| User guide pages | See "User documentation plan" | `user-doc/` | See that plan. |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Tab lists of Slide, Publication and DesignProfile; homes of Background and frame, Include in contents, defaults, transition, Design profile; no home for retired fields | Extend `tests/ribbon-organization.test.js` and `tests/ribbon-model.test.js` | Pure model, every schema type. |
| Row arrangement and columns per tab | New cases in `tests/ribbon-model.test.js` | Pure model. |
| Control forms of Outputs (including the last-output rule and stored `none`), Structure, Date, Columns, Design profile | New cases in `tests/ribbon-model.test.js` | Pure model. |
| Separation rule and gap, inline titles, no vertical rules, column reflow at 980 px and 440 px, Subtitle width, tab overflow, compact header sizes, text and target sizes, focus modality, help placement | Extend `tests/ribbon-layout-ui-smoke.mjs`, `tests/ribbon-controls-ui-smoke.mjs` and `tests/outline-header-ui-smoke.mjs` behind `scripts/ribbon-smoke.mjs`, measuring bounding boxes and computed styles | SDK fixture in Chromium. Not a real Logseq host. |
| Real writes: Outputs toggle, Date with input, Columns segment; opening and expanding the retired-input notice writes nothing, and deleting the property natively removes the notice | Extend `tests/e2e/specs/ribbon.spec.mjs` | Isolated Logseq 2.0.2. |
| Retired inputs ignored with one warning; output equal to output without the values | New cases in the Publishing native tests for the four presentation fields and in `tests/native/test_presentation_contents.py` for the chapter overview | Real native adapter and renderers. |
| Identical Slide references in both deployments after retirement | Revised vectors in `contracts/slide-reference-vectors.json`, `tests/native/test_slide_reference.py` and `tests/slide-reference.test.js` | Shared vectors. |
| Contract revision | `npm run contracts:check` and `npm run migration:check` | Producer projection against the packaged contract. |
| Source dependencies of the pure presentation subset | `npm run test:architecture` | Static source graph with negative controls. |
| Whole suite | `npm run check`, `npm test`, `npx --no-install openspec validate --all --strict`, `python3 scripts/check-slide-reference-impact.py` | Local and CI. |
| Desktop Settings dialog: page navigation, footer inside the fitted window, runtime-dependent fields, unchanged persistence, cancel without save | `apps/lecturer-app/tests/native/test_config_editor.py` with real Tk widgets, and `scripts/installed_smoke.py` for Copy template and Save | Real Tk on the X display; skipped without a display. Visual review by screenshots of every page and of a 700 × 420 px window. |

Readability is measured in the fixture with Logseq's default base font set explicitly to 16 px. A session with the real Logseq theme and a screen reader is recorded as a manual review item.

## arc42 views

Use the mapping above. No handbook page, diagram, navigation entry or ADR index link changes during Apply.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Authors who edit Slide, Group and Block settings | `user-doc/README.md`, section "Edit publication settings" | Rewrite the tab and group description: Slide tab with Layout, Show and Align; Background and frame in Design; Include in contents in More; state marks; help rule; retired-input notice. Keep the anchor `#edit-publication-settings`. | Read the whole section against the isolated Logseq procedure; verify every label against the build. |
| Authors who configure a Publication | `user-doc/README.md` and `user-doc/themes.md` | Describe the six tabs, the Outputs toggles, Date and the Design tab with the Design profile. | Whole-unit review for overlap. |
| Authors who used chapter overviews | `user-doc/presentation-contents.md` | Remove "More → Compatibility → Chapter overview". Explain that stored values are retired and reported, and name Chapter-start slide modes and placed Contents as the current routes. | Source link check; follow the Chapter-start procedure once. |
| Authors who read default states | `user-doc/defaults.md`, section "Read the ribbon's default states" | Add the state mark of text toggles. | Whole-section review. |
| Desktop users who change settings | `apps/lecturer-app/README.md` and `user-doc/README.md`, paths "Settings → Edit Configuration → Output Settings" and "Settings → Edit Configuration" | Name the new pages **Output** and **Advanced** in these paths. | Read each paragraph against the delivered dialog; `docs-check.py --source-only`. |
| All readers | `user-doc/SUMMARY.md`, `book-builder.toml` | Reuse. | `./scripts/book.sh build`, then `docs-check.py --source-only` and `docs-check.py`. |

Rendering and link checks support review only. The isolated Logseq run is the procedure test for the README sections.
