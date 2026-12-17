# Impact: fill-slide-footer-from-publication

## Reviewed baseline

- Revision `83ecac6` on branch `fix-demo-graph-findings`, with the uncommitted work of `refresh-suite-default-slides` in the checkout.
- `openspec/specs/neutral-default-theme/spec.md`: no requirement states what a footer contains.
- Unsynced delta of `refresh-suite-default-slides`, requirement "Scale the footer with the Slide": the footer's first entry starts at the left edge and the slide number ends at the right edge of the content area; the text scales with the displayed Slide.
- Unsynced delta of `declare-theme-tokens`: the footer keeps starting at the Slide inset.
- `openspec/specs/authoring-ribbons/spec.md`: the Footer toggle of a Slide ("Match the control form to the kind of value"), the assignment of fields to tabs ("Give settings one discoverable task-oriented home"), and the precedent "Edit independent document heading numbering" for one added field.
- Unsynced delta of `refine-content-ribbons`: a Publication has the tabs Publication, Design, Document, Contents, Sources and Composition; Design holds the Design profile reference, the font scale, the content and layout defaults and the transition.
- `openspec/specs/suite-foundation/domain-model.md`: "A presentation footer number identifies a position in a rendered deck"; ADR-suite-005 keeps it apart from the Slide reference.
- ADR-suite-011 (additive contract revisions) and ADR-suite-018 (tokens before fields; accepted on 2026-12-14, not yet published).
- Code read on 2026-12-14:
  - `apps/lecturer-app/app/renderer/presentation.py`: a Slide with chrome and without "Hide footer" gets `<footer class="pub-slide-footer">` with author, date and the Slide's number; the Slide element carries `data-hide-footer`.
  - `app/renderer/resources/presentation-base.html`: the block `footer` prints that markup.
  - `template-modules/templates/suite-default/presentation.html`: the block `footer` is empty; one footer element for the whole deck holds the date (macro `display_date`: `DD.MM.YYYY` for a fixed or generated date; removed by `add-date-format-setting`) and the title; a second element holds the slide number.
  - `template/layout.js` of Suite Default: hides both elements on a Title Slide and on a Slide with a hidden footer, and writes "position / count" from the running deck.
  - `app/template_architecture/resolver.py`: a Template's `authoring-defaults` may set any contract field except selections and source data; a Theme's may set only fields with a `theme.` path and the Title Slide style.
  - `app/authoring/resolver.py`: the order local, Publication, Design profile, Template, Lecturer app.
  - `apps/lecturer-plugin/config/editor-schema.js`, `src/ribbon-model.js`, `config/property-help.js`: how a field is defined, placed and explained; `app/contracts/document-heading-numbering-authoring-extension.json` and `app/contracts/manifest.json`: how a revision is packaged.
- Evidence gaps:
  - Whether a Logseq text property keeps `{title}` unchanged was not tried; the Logseq connection failed during planning.
  - Whether the number that Suite Default computes in the browser equals the renderer's number for every deck was not compared.
  - Whether the shell renderer can render one named block of a Template alone was not tried (`design.md`, "Remaining choices").
  - How a graph without the new fields and an app with them behave together was read from the resolver (an absent field resolves to its default) and not run.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `neutral-default-theme` | Owner of resolution toward a Template and of the look of Suite Default | Contract delta | Two added requirements on the footer's content and on Suite Default's footer. |
| `authoring-ribbons` | Owner of the ribbons of Publication and Design profile | Contract delta | One added requirement for the three fields. |
| `suite-foundation` | Owner of the implementation map and of "Install schema" | Companion publication, no requirement delta | One sentence in the map. Install schema installs three more fields by its existing rules. |
| `authoring-setup` | Owner of Setup and the schema status | Unchanged | The existing status reports that an update is available after the schema version rises. |
| `presentation-contents` | Consumer: generated contents Slides are Slides of the deck | Unchanged | They are counted as today and show the footer as today. Its tests are re-run. |
| `slide-content-fitting` | Consumer of the Slide's layout | Unchanged | Suite Default's footer stays outside the scaled Slide. |
| `command-line-automation`, `suite-distribution` | Consumers of the packaged contract and catalog | Unchanged | No command and no packaged file kind changes; the contract hash list gains one file. |
| `demo-graph` (unsynced delta of `add-demo-graph`) | Consumer | Unchanged | The demo sets no footer text and gets Suite Default's defaults. |

## Boundary assessment

- **Edit publication (Authoring).** The plugin's schema gains three text fields on the tags Publication and Design profile; the ribbon places them. Changed: `config/editor-schema.js` or `config/design-schema.js`, `config/property-help.js`, `src/ribbon-model.js`, the exported projection `apps/lecturer-plugin/docs/authoring-contract.json` and `schema-manifest.json`.
- **Contract Authoring → Publishing.** A new revision file `slide-footer-authoring-extension.json` in `apps/lecturer-app/app/contracts/`, registered in `manifest.json`; additive under ADR-suite-011. `contracts/README.md` names the revision.
- **Plan output and Publish generation (Publishing).** Driving entry points are unchanged. Created: the placeholder rule as pure functions in `app/authoring/`. Changed: `PresentationRenderer` (footer texts per Slide), the shell renderer `app/renderer/template_shell.py` (context for a Template), the base shell, the Template artifact `suite-default`. No outbound port is added.
- **Bundled catalog.** Derived copies, public inventory and the sealed Suite Default receipt follow the changed Template.

## Model, architecture, and documentation effects

- Domain model and glossary: not affected (`domain-model-changes.md`).
- `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Template composition and neutral design": one sentence on the footer texts.
- ADRs: none added (`architectural-decisions.md`).
- `contracts/README.md`: the list of Authoring-owned revisions gains "Slide footer".
- `apps/lecturer-app/MODULAR_TEMPLATES.md`: what a Template receives for the footer and how it sets defaults.
- `template-modules/templates/suite-default/README.md`: the three defaults.
- `apps/lecturer-app/app/authoring/diagnostic_text.py`: the text of the new notice.
- `todo.md`, entry A16: the wish this change covers.

## Slide reference impact

- `openspec/changes/fill-slide-footer-from-publication/specs/authoring-ribbons/spec.md` no-impact — The delta adds three footer text fields; it does not change Outline references or presentation eligibility.
- `apps/lecturer-app/app/contracts/slide-footer-authoring-extension.json` no-impact — The extension adds only the three footer texts. They are shown on Slides and do not decide presentation eligibility or references.
- `apps/lecturer-app/app/contracts/manifest.json` no-impact — The manifest only adds the checksum and order of the extension of this change; the fields that decide Slide references and presentation eligibility keep their definitions.
- `apps/lecturer-plugin/config/authoring-semantics.js` no-impact — The footer texts gain defaults and scopes; no default of a field that decides presentation eligibility changes.
- `apps/lecturer-plugin/config/design-schema.js` no-impact — The three footer fields are added; no field that decides Slide references or presentation eligibility changes.
- `apps/lecturer-plugin/src/main.js` no-impact — An empty footer field shows a placeholder text; the presentation of Slide references in the editor is unchanged.
- `apps/lecturer-plugin/src/outline-controls.js` no-impact — An empty footer field shows a placeholder text; the Outline keeps its Slide reference labels.

## arc42 impact

No view changes. The contract between Authoring and Publishing, the renderer and the Template artifacts are shown as they are; the change adds fields to an existing contract. The implementation map follows at integration.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Author who wants another footer | `user-doc/README.md`, the passage on the Lecturer editor and its tabs: the Footer toggle is explained, the content of the footer is not | Add: where the three fields are, the placeholders with one example, `{none}`, and that the PDF is not affected. |
| Author who reads a slide number | `user-doc/README.md`, the paragraph that distinguishes Slide references from the footer's count | Update: name `{slide}` and `{slides}` as that count. |
| Author who relies on defaults | `user-doc/defaults.md`: how an unset field shows its default | Review: a footer field without a value shows that the Template decides. Add a row only if the page lists such fields. |
| Maintainer of a Template or a template copy | `user-doc/themes.md`, "Customize a template copy": the row for `template/layout.css` and the note on older copies | Update: `authoring-defaults` sets the three defaults; an older copy keeps its own footer; how to adopt the new one. |
| Author who has not updated the schema | `user-doc/README.md`, Setup | No new text if the existing passage on Install / update covers new fields; verify during Apply. |
