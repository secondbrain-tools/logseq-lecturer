# Verification: streamline-content-ribbons

## Current conclusion

Checked on 2026-12-07 against a dirty working tree based on commit `a2e4887`. The first Apply run was checked on 2026-12-06.

- **Apply outcome:** Implemented in the local checkout and checked with the plugin's fixture checks and in isolated Logseq 2.0.2. All Apply tasks are complete. Nothing is committed.
- **Checks:** The full check set, the retained ribbon gate and the documentation checks pass.
- **Layout decision (task 5.3):** The export probe shows that the document renders Rows, Split-y and Centered stack as natural flow and reports a diagnostic. The user decided on 2026-12-07 that these layouts stay presentation-only and that the document stays linear. Such a layout is now shown as the linked value with Linear in document fixed on, and the setting does not split. The delta requirement "Present one value for both outputs until they differ" was amended with this exception and the scenario "Choose a layout the document cannot reproduce".
- **Isolated Logseq (tasks 3.2 and 8.1):** The five native specs that used the old ribbon now operate the visible control forms and pass. A new procedure spec follows the two README procedures and passes. Following them found two defects, both fixed test-first in `src/outline-controls.js`:
  1. After a text field was left with Tab, a completed length (`18` stored as `18em`) was stored but the field kept showing `18` until the next render.
  2. After such a save, fields whose visibility depends on the saved value, such as Crop to fill beside a fixed width and height, did not appear while focus was in the next text field.
- **Pre-existing native failures:** `app-component.spec.mjs` fails because the App component id is not saved by Enter, and `presentation-contents.spec.mjs` fails when it runs after `app-component`, `inline-save` and `native-empty-display` in one shared graph. The committed build `a2e4887` fails both in the same way.
- **Not run:** A screen-reader session.
- **Integration:** Completed on 2026-12-07 after the user authorized it. The requirement delta is merged into `openspec/specs/authoring-ribbons/spec.md`, the implementation map is published, the catalog lists the new `media-sizing` dependency, and `integration.json` records the final snapshots. See "Integration and closure".
- **Acceptance:** This record does not grant acceptance.

## Checked basis

- **Code:** Commit `a2e4887` plus the uncommitted Apply edits listed in "Apply write-boundary review". The dirty work that existed before Apply was snapshotted in task 1.1 and preserved.
- **Selected deltas:** `specs/authoring-ribbons/spec.md` of this change, overlaid on the current `openspec/specs/authoring-ribbons/spec.md`. No model or ADR revision was selected; `domain-model-changes.md` and `architectural-decisions.md` record no-change assessments.
- **Environment:**
  - Manjaro Linux and Node `v26.13.1`.
  - The app's Python environment `apps/lecturer-app/.venv`.
  - Headless browser smoke tests driven by `scripts/ribbon-smoke.mjs`.
  - Isolated Logseq 2.0.2 (pinned AppImage, harness `apps/lecturer-plugin/tests/e2e`) on XWayland. In this Wayland session the pinned host stopped before opening a window, so the native runs used `WAYLAND_DISPLAY` unset and `XDG_SESSION_TYPE=x11`. The runs open their own Logseq window and use only the harness profiles under `apps/lecturer-plugin/.cache/logseq-e2e/`.
- **Logs:** The command output was reviewed as proof logs during Apply and integration. They are development output and are not kept in the repository (ADR-suite-012); the Proof log column names the log each result was read from. The one-time layout probe script was not kept either.
- **Inspection versus execution:** The Results table distinguishes executed checks from inspection. A row with "Review" in the method column was inspected and not executed.

## Results

| Behavior / boundary / mapped target | Command or review method | Actual result | Proof log |
| --- | --- | --- | --- |
| Retained ribbon gate before any edit | `npm run test:ribbon` in a clean worktree of `a2e4887` | Passed: 30 PASS lines, exit 0 | `ribbon-gate-baseline.log` |
| Retained ribbon gate after Apply, including the new controls smoke | `npm run test:ribbon --workspace logseq-plugin-lecturer` | Passed: 41 PASS lines, exit 0 | `ribbon-gate.log` |
| Pure model, linking, `completeLength`, help and authoring contract | `npm test --workspace logseq-plugin-lecturer` | Passed: 602 tests, 0 failed | `test.log` |
| Linked state, linked edit, Join plans, Linear in document and presentation-only layouts | `tests/ribbon-linking.test.js`, 16 tests, inside the plugin test run | Passed. Includes the linked display of a presentation-only layout, the fixed Linear in document control, the removal of that layout by another linked edit or reset, and Join keeping it. | `test.log` |
| Presentation set includes `src/ribbon-linking.js`; negative control for a view import; real production graph scanned | `npm run test:architecture` | Passed | `test-architecture.log` |
| Frozen runtime contracts | `npm run contracts:check` | Passed: 11 files, 24 vectors | `contracts-check.log` |
| Migration destination hashes | `npm run migration:check` | Passed after refreshing the hashes of files this Apply edited (16 on 2026-12-06, 9 again on 2026-12-07) in `docs/migration/destination-changes.json`; the diff contains hash lines only | `migration-check.log` |
| Full repository check | `npm run check` | Passed | `check.log` |
| Build of plugin, app and public catalog | `npm run build` | Passed: 68 catalog files verified | `build.log` |
| OpenSpec artifacts | `npx --no-install openspec validate --all --strict` | Passed: 19 items | `openspec-validate.log` |
| Shared layouts in the document export (task 5.3) | A one-time probe script with the app's Python environment | Flow, Stack, Columns and Split-x produce no diagnostic. Rows and Split-y produce `DOCUMENT_ROWS_NATURAL_FLOW`. Centered stack produces `DOCUMENT_CENTERED_STACK_NATURAL_FLOW`. All keep the order. | `layout-probe.txt` |
| Toggle store and remove, explicit keyboard menu, grid store and clear, arrow keys without writes | `tests/ribbon-controls-ui-smoke.mjs` in the ribbon gate | Passed | `ribbon-gate.log` |
| One-axis preservation and the batch report "1 of 2 changes saved" | Same smoke | Passed | `ribbon-gate.log` |
| View Set per output without a write; Join removes the document value; Bullets linked across both outputs | Same smoke | Passed | `ribbon-gate.log` |
| Rows stays linked in the outline: the gallery shows Rows, no per-output control or Join appears, Linear in document is pressed and `aria-disabled`, a dispatched click and Shift+F10 write nothing; Columns then stores the shared layout and removes Rows | `tests/ribbon-controls-ui-smoke.mjs` in the ribbon gate | Passed | `ribbon-gate.log`, `output/playwright/ribbon-controls/slide-layout-presentation-only.png` (not retained in the change) |
| A saved Rows layout in the inspector shows as the linked gallery value with a fixed Linear in document | `tests/ribbon-ui-smoke.mjs` in the ribbon gate | Passed | `ribbon-gate.log` |
| Search reveals `document_tone` without a write; long press opens help without a write or query; a brief tap writes | Same smoke | Passed | `ribbon-gate.log` |
| New homes and tabs, caption on the second row at 1500 px, `30` becomes `30em`, crop preserved when the height is cleared | `ribbon-layout`, `slide-context`, `ribbon-ui`, `inline-save` and `ribbon-details` smoke tests in the gate | Passed | `ribbon-gate.log` |
| Gallery, toggles, segments and header in isolated Logseq (task 3.2): one-activation edits, reset on the second activation, the explicit toggle menu, unchanged save lock and native read-back | `inline-save`, `ribbon`, `ribbon-profile`, `slide-context-formatting`, `presentation-contents` and other native specs, run together in one profile | Passed: 8 specs. `app-component` and `presentation-contents` failed in this combined order; both fail identically on the committed build (pre-existing). `presentation-contents` passed alone. | `e2e.log`, `e2e-presentation-contents.log` |
| A Title Slide shows its Visibility fallback Presentation only without a stored value | `ribbon.spec.mjs` | Passed | `e2e.log` |
| `design-authoring-ui-smoke` | Run during Apply on the dirty tree and on clean `a2e4887` | Failed on both. It is a pre-existing failure and is not part of the ribbon gate. | No log retained |
| Configured books | `./scripts/book.sh build` | Passed | `books.log` |
| Documentation sources and rendered links | `docs-check.py --source-only` and `docs-check.py` | Passed | `docs-check-source.log`, `docs-check.log` |
| README procedures "Edit publication settings" and "Size images and other media" in isolated Logseq (task 8.1) | New `tests/e2e/specs/readme-procedures.spec.mjs` in its own profile (`LOGSEQ_E2E_PROFILE=readme-procedures`); every step read back from the native DB | Passed: tabs Slide, Design, Animation, More; Layout gallery; Linear in document; Rows stays linked; Align grid; Title toggle with its menu; Visibility reset; Tone Set per output and Join; Bullets for both outputs; margin sides; size rows with their segments; `18` stored and shown as `18em`; Crop to fill with both menu values; document Original; caption | `e2e-readme-procedures.log` |
| A completed length is shown after leaving the field with Tab; Crop to fill appears after such a save | `tests/slide-context-ui-smoke.mjs` (fixture, written first and failing before the fix) and the procedure spec | Passed | `ribbon-gate.log`, `e2e-readme-procedures.log` |
| Screen-reader announcement of toggle, segment, grid and link controls | Screen-reader session | Not run. The accessible names, `aria-pressed` and radiogroup roles are asserted in the smoke tests only. | none |

## Semantic and boundary review

Review method: reading the code and tests, plus the architecture check.

- **Context ownership:** All behavior stays in Authoring. The process is Edit publication. The plugin still submits edits through the existing guarded save paths.
  - Outline: `immediate` and the new `immediateMany`.
  - Inspector: `saveOutlineField` through `ribbonSaves.enqueue`.

  No new port or adapter was introduced.
- **Dependencies:** `src/ribbon-linking.js` imports only `compact-values.js`. The architecture script scans it as a pure presentation module. Its negative control rejects a deliberate view import.
- **Language:** Domain language is unchanged. Linked, Set per output, Join, Linear in document, toggle, segment and More are ribbon presentation terms owned by the `authoring-ribbons` delta. No glossary entry was added or changed.
- **Implementation map:** The companion `companions/implementation-map.md` was checked against the code. Its module and symbol names exist:
  - `linkStates`, `linkedEdit`, `joinPlan`, `PRESENTATION_ONLY_LAYOUTS` and `completeLength`.
  - `ribbonChoiceControl`, `ribbonAlignGrid`, `linkTool` and `arrangeRibbonGroups`.
  - `immediateMany`.
- **Deviations from the delta:**
  1. **Layout:** Rows, Split-y and Centered stack are written to `slide_layout` only, and a stored shared value is removed in the same plan. The delta now states this exception (user decision of 2026-12-07). Join keeps such a layout for the presentation and moves the presentation layout options to the shared fields.
  2. **View control form:** View has five choices and renders as segments. The concept had kept it as a list.
  3. **Inspector commits:** One activation stages a draft and Save commits. This keeps the inspector's existing commit trigger. The outline saves on activation.
  4. **Group name:** "Additional settings" remains as a group name inside More. The tab label is More.
- **Test placement:** `ribbon-saves.test.js` was not extended because the save coordinator is unchanged. The multi-field partial failure is covered by the controls smoke test.

## Documentation review

The units follow the user documentation plan in `design.md`.

| Unit | Review | Result |
| --- | --- | --- |
| `apps/lecturer-plugin/docs/RIBBON.md` | Whole file read against the delivered ribbon | Updated sections: header and navigation, control forms, linked and split settings, groups and details, default-state choices, search, help, and implementation and checks. The workspace name is corrected to `logseq-plugin-lecturer`. |
| `user-doc/README.md`, "Edit publication settings" | Whole section read; labels compared with the build | Rewritten. The anchor `#edit-publication-settings` and the visibility, save, conflict and Slide reference paragraphs are kept. |
| `user-doc/README.md`, "Size images and other media" | Whole section read; size semantics compared with `media-sizing` | Two size rows, word segments, Crop to fill, caption position and `em` completion added. The size semantics are unchanged. |
| `user-doc/defaults.md`, "Read the ribbon's default states" | Whole section read for overlap with the README | Toggle states, the explicit fallback route and the help sentence updated. The caption table is kept. |
| `user-doc/presentation-contents.md` | Source review and link check | "Additional settings" replaced by More, and the segment and toggle wording updated. |

Additional notes:

- **Checks:** The books build and both documentation checks pass. Navigation (`SUMMARY.md`, `book-builder.toml`) is reused unchanged.
- **Procedures:** The two README procedures were executed in isolated Logseq by the procedure spec. The margin step stores the value as entered, because margins are not length fields in the schema; the guide promises `em` completion only for media sizes.
- **Handbook:** No handbook page, diagram or ADR index changed.

## Apply write-boundary review

- **Protected paths:** All 41 protected files match the task 1.1 snapshot (`sha256sum -c`). The snapshot covers `openspec/specs/**`, models, ADRs, `openspec/catalog.json` and `contracts/`. `git status` shows no change under `openspec/specs`, `openspec/system-architecture`, `openspec/catalog.json` or `contracts`.
- **Outside-tree writes, all mapped or required by the checks:**
  - Plugin sources, tests, `dist/` and `scripts/ribbon-smoke.mjs` under `apps/lecturer-plugin/`.
  - `scripts/architecture-js.mjs`.
  - `apps/lecturer-plugin/docs/RIBBON.md` and the three `user-doc/` pages.
  - `docs/migration/destination-changes.json` (hash refresh only).
  - Native e2e harness: the five updated specs, the new `tests/e2e/ribbon-ui.mjs` and `specs/readme-procedures.spec.mjs`, and a section in `tests/e2e/README.md`.
- **Dirty work before Apply:** Preserved.
- **Temporary files:** The temporary baseline worktree was created outside the repository and removed after use. For the A/B runs the committed `dist/index.js` and `dist/BUILD.json` were swapped in temporarily and restored byte-identical; the temporary probe specs were deleted. Harness profiles created by probe runs were removed; the profile `readme-procedures` remains as documented.

## Integration and closure

Integrated on 2026-12-07 after the user's instruction "Yes, integrate". The protected snapshot of task 1.1 still matched before the first write.

- **Baseline reconciliation.** `openspec/specs/authoring-ribbons/spec.md` had not changed since this change was planned (last commit `a2fd6fb`, before the planning basis `a2e4887`). The other active change `default-title-slides-to-presentation` modifies only "Show concise visibility choices without changing stored meaning", which this delta does not touch; it has not been integrated, so no visibility reconciliation was needed here. When it is integrated later, it applies to an unchanged block.
- **Requirements.** Merged by hand, because the native CLI only offers sync together with the archive move. The four MODIFIED requirements replaced their blocks in place. The four ADDED requirements were placed beside related ones: "Match the control form to the kind of value" and "Present one value for both outputs until they differ" after "Keep navigation meaningful and preserve contextual scope", and "Reach field help from the control itself" and "Complete a length entered without a unit" after "Explain constrained input and background setup". A block comparison confirmed that the other ten requirements are byte-identical and that every changed or added block equals its delta text, including the presentation-only layout exception of 2026-12-07. The Purpose sentence still describes the capability and was kept.
- **Implementation map.** `companions/implementation-map.md` was published to `openspec/specs/suite-foundation/architecture/implementation-map.md`. The maintained map had not changed since the companion was copied from it, and a section comparison showed that only "Task-oriented Edit publication binding" and "Enforced dependencies" differ. All 39 paths and symbols named in these sections were checked: plugin paths and symbols in the source tree, and the six Python names (`GeneratedContent`, `NativeProcessor`, `PresentationRenderer`, `TargetSnapshotBuilder`, `TemplateCompositionResolver`, `plan_contents`) in `apps/lecturer-app/app`. The handbook page `openspec/system-architecture/implementation-map.md` includes the map unchanged; the rendered page contains the new sections.
- **Catalog.** The merged spec now states that the meaning of cropping remains governed by `media-sizing`, so `authoring-ribbons` gained the dependency `media-sizing` (preview, then guarded write with the previous hash). No cycle: `media-sizing` depends only on `suite-foundation`.
- **Unchanged dependents, reviewed.** `contracts/README.md` and the packaged projections (`npm run contracts:check` passes), the glossary and domain model (no new domain term; the ribbon terms are owned by the spec), the handbook page `building-blocks.md` (its description of one pure presentation model stays accurate) and the user guide (updated during Apply). No maintained page links into the change folder. A search of the maintained specs, handbook, contracts, user guide and `RIBBON.md` finds no tab called "Additional settings" or any other removed tab name.
- **Checks.** `openspec validate --all --strict --no-interactive`, `ddd.py check` (13 owners, no unlisted main spec), `check.py`, `npm run contracts:check`, the book build and `docs-check.py` (rendered links and anchors) passed. Proof logs: `integration-*.log`, not kept.
- **Receipt.** `integration.json` records the merged spec, the published map, and the reconciled catalog and handbook page. `closure.py check` ran before the archive move; the archive used the CLI's `--skip-specs` path so that the delta is not applied twice.
- **Acceptance and deployment.** Not granted by this record. Nothing is committed.

## Remaining limitations

- **Stored shared values:** Content that already stores Rows, Split-y or Centered stack as the shared layout keeps it and still produces the document diagnostic. The ribbon does not normalize it.
- **Native suite order:** `readme-procedures.spec.mjs` is skipped unless it runs in its own profile, because its linked Layout fields would hide the single Layout field other specs edit. `presentation-contents` depends on spec order in a shared graph (pre-existing).
- **Pre-existing native failure:** `app-component.spec.mjs` fails on the committed build too: the App component id is not saved by Enter.
- **Installed export legs:** `LECTURER_CONTEXT_INSTALLED` was not set, so the installed-wheel export legs of `ribbon-profile` and `slide-context-formatting` were not run.
- **Accessibility:** No screen-reader session was run.
- **Pre-existing failure:** `design-authoring-ui-smoke` fails on clean `a2e4887`.
- **Commits:** Nothing is committed.

## arc42 evidence

No handbook or view source changed during Apply. The handbook page `openspec/system-architecture/implementation-map.md` includes the owned map. It needs a render check after the companion is published at integration.

## User documentation evidence

See "Documentation review" and the Results rows for books and documentation checks. The product version is plugin `0.10.0` from the dirty tree. The readers are authors who edit publication settings in Logseq. Both procedures were executed in isolated Logseq 2.0.2.

## Dated history

- 2026-12-06: First Apply run. The Layout fallback was implemented, and choosing Rows split the setting. The decision was left open; 599 plugin tests and 41 gate checks passed.
- 2026-12-07: The user decided to keep the fallback and to show such a layout as linked with Linear in document fixed on. Implemented test-first; the evidence logs above were regenerated.
- 2026-12-07 (later): Native e2e specs updated to the new controls and run in isolated Logseq; the README procedures were followed by a new spec, which found and drove the fix of two outline defects. Tasks 3.2 and 8.1 completed.
- 2026-12-07 (integration): Delta merged, map published, catalog dependency added, receipt finalized and change archived.
- 2026-12-09: Before the merge into `main`, the proof logs in `evidence/` were removed to follow ADR-suite-012, and `integration.json` was refreshed to the remaining change files. The recorded results are unchanged.
