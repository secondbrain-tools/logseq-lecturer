# Tasks: Refine the content ribbons

All slices except slice 6 belong to the process Edit publication in Authoring. Slice 6 also belongs to Capture snapshot, Plan output and Publish generation in Publishing. Checks refer to the verification strategy in `design.md`.

## 1. Baseline and boundary checks

- [x] 1.1 Snapshot the protected paths and the existing dirty work, including the untracked `apps/publisher/`. Run the retained ribbon gate (`npm run test:ribbon --workspace logseq-plugin-lecturer`) and `npm run test:architecture`, and record their state before any edit.
- [x] 1.2 Confirm the claimed reuse: the Design profile title is available in the model values, and the inspector's reference editing can be opened from the outline. Record the result. If either fails, report it before slice 3.

## 2. Separation and rows

- [x] 2.1 Test first, then implement in the pure model: `RIBBON_ROWS` per tab, columns, the homes of Background and frame (Design) and Include in contents (More). Every field keeps exactly one owner for every schema type.
- [x] 2.2 Render rows with inline titles, whole-group flow, the Align column and its reflow, no vertical rules, the closing rule and gap, width classes and the tab overflow. Verify at 980 px and 440 px in the fixture, including the plain-text Slide.

## 3. Header, sizes and focus

- [x] 3.1 Make the header controls compact (24 px high, 14 px pictograms), raise text and target sizes, and show the focus ring only after keyboard focus. Measure sizes, contrast and focus modality in the fixture.

## 4. Publication and DesignProfile tabs

- [x] 4.1 Test first, then implement the Publication tab list and the merged Design tab for Publication and DesignProfile. Implement the control forms for Outputs (last-output rule and stored `none` notice), Structure, Date with its inline input, and the Design profile chip with Choose. Implement the group titles Chapter numbering, Bibliography and Citations.
- [x] 4.2 Verify Outputs, Date and the Design profile route in isolated Logseq, including that opening a Publication with stored `none` writes nothing.

## 5. Toggles, symbols and help

- [x] 5.1 Add the state mark to text toggles, the page-flow and column pictograms, the Columns segments and the Linear in document glyph. Verify forced colours and accessible names.
- [x] 5.2 Change help placement and the name stage; add the option help texts of citation markers. Verify that help covers neither its field label, its group title nor the tab bar, and performs no graph call.

## 6. Retirement

- [x] 6.1 Add the retirement extension for `position`, `float_position`, `table_custom_classes` and `background_size`. Retire the fields in `config/authoring-scope.js`, and make the Publishing renderers ignore them with `RETIRED_INPUT`. Implement the read-only retired-input notice, and remove the Compatibility detail. Run `contracts:check`, `migration:check` and the native tests.
- [x] 6.2 Retire the six `chapter_contents*` fields in the same extension, and remove their reading from `resolver.py`, `contents.py`, `snapshot.py` and both Chapter-start reference implementations.
- [x] 6.3 After 6.2, revise the three legacy vectors in `contracts/slide-reference-vectors.json` and the vector tests in both deployments. Run `python3 scripts/check-slide-reference-impact.py` for the branch range.

## 7. Documentation and evidence

- [x] 7.1 Update `apps/lecturer-plugin/docs/RIBBON.md` and the user guide units mapped in `design.md`. Review each whole unit, follow the README procedures in isolated Logseq, build the configured books and run the source and rendered documentation checks.
- [x] 7.2 Run the full check set from the verification strategy.
- [x] 7.3 Prepare `companions/implementation-map.md`. Compare the protected snapshots. Record the actual commands, revisions, results and limitations in `verification.md`. Prepare `integration.json` with pending states that reference the mappings in `design.md`.

## 8. Desktop Settings dialog (added 2026-12-10)

- [x] 8.1 Restructure `ConfigEditor` into navigable pages with a footer that stays visible, a screen-fitted size, runtime-dependent fields, a masked token and keyboard shortcuts. Keep every configuration key and the save path unchanged.
- [x] 8.2 Add `tests/native/test_config_editor.py`, run the Publishing suite and the installed smoke, and review screenshots of every page.
- [x] 8.3 Update the settings paths in `apps/lecturer-app/README.md` and `user-doc/README.md`, and run the documentation checks.

## Integration handoff - not executed by Apply

The following work needs separate authorization:

- Reconcile the current `authoring-ribbons`, `presentation-contents` and `suite-foundation` baselines, including the visibility requirement if `default-title-slides-to-presentation` was integrated first.
- Integrate the requirement deltas.
- Publish the implementation-map companion into the sections named in `design.md`.
- Confirm that the Purpose sections, the handbook page that includes the map, `contracts/README.md` and the glossary need no edit, and reconcile the catalog.
- Record the checks and final snapshots in `integration.json`, follow the installed archive guidance, and run `closure.py` before the archive move.

Required unfinished publication blocks closure. Deployment and release remain separate.
