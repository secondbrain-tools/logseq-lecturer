# Tasks: Streamline the content ribbons

All slices belong to the process Edit publication in Authoring. Checks refer to the verification strategy in `design.md`.

## 1. Baseline and boundary checks

- [x] 1.1 Snapshot the protected paths and the existing dirty work. Run the retained ribbon gate (`npm run test:ribbon --workspace logseq-plugin-lecturer`) and record its state before any edit.
- [x] 1.2 Add `src/ribbon-linking.js` to the pure presentation set in `scripts/architecture-js.mjs` with a negative control that fails on a deliberate import of a view module, and confirm that the real production graph is scanned.

## 2. Homes and tabs

- [x] 2.1 Test first, then implement the new homes in the pure model: Slide opens on Slide with the tabs Slide, Design, Animation and More; Group and Block keep Layout and Design; Text and Spacing are groups of Design; the caption follows the media or Table task and otherwise More; page flow, per-Slide sources, font size and compatibility fields are in More; the tab label is More. Every field keeps exactly one owner for every schema type.
- [x] 2.2 Render the new homes in the outline and the inspector, remove the duplicated search and action buttons, and correct the help texts that name "Additional settings". Verify search routing and local-value marks in the fixture.

## 3. Toggles, segments and header

- [x] 3.1 Test first, then implement `ribbonControl` with the control forms, the three toggle states, the neutral fallback from the packaged default, and the treatment of stored Inherit and unknown values.
- [x] 3.2 Implement the toggle, text chip and segmented control in the view with keyboard movement, non-colour states and accessible names, including the explicit fallback route. Present Slide type and Visibility as segments in the header. Verify one-activation edits, reset on the second activation and unchanged commit triggers in the fixture and in isolated Logseq.

## 4. Layout gallery and alignment grid

- [x] 4.1 Implement the Layout gallery with its value word and the alignment grid with stretch options. Verify centring with one activation, preservation of a value stored on one axis, and the batch report for a failed second write.

## 5. Linked settings

- [x] 5.1 Test first, then implement link state, linked edit and Join plans for View and Tone in `src/ribbon-linking.js`; render Set per output, Join with the presentation value named at the control, and the output marks. Verify that content with only output-specific values opens split and that opening, navigating and searching write nothing.
- [x] 5.2 Implement the linked Bullets toggle with Set per output and Join, its two writes and the partial-failure display.
- [x] 5.3 Export a fixture with each shared layout to the document and record the result and its diagnostics. On an acceptable result implement the linked Layout with its options and Linear in document; otherwise keep the presentation-specific write for Centered stack and Rows and record the open decision.

## 6. Media task and lengths

- [x] 6.1 Implement the two size rows with word segments, Crop to fill in the Size group, and the caption with References on the second row. Verify the row count, the caption width and the preserved cropping value when the frame becomes incomplete.
- [x] 6.2 Test first, then implement `completeLength` in the commit path of both surfaces with placeholders and help. Verify completion in presentation and document fields, unchanged zero, keywords, units and expressions, and unchanged rejection of invalid input.

## 7. Help on controls

- [x] 7.1 Extend the shared help to controls, options and group titles with the name stage, the full help stage and long press; keep label help for lists and inputs. Verify that focus opens no help, that help never covers its control and that help performs no graph call.

## 8. Documentation and evidence

- [x] 8.1 Update `apps/lecturer-plugin/docs/RIBBON.md` and the four mapped user guide units. Review each whole unit, follow the two README procedures in isolated Logseq, build the configured books and run the source and rendered documentation checks.
- [x] 8.2 Run the full check set from the verification strategy, including the contract, migration and architecture checks with their negative controls.
- [x] 8.3 Prepare `companions/implementation-map.md`, compare the protected snapshots, record actual commands, revisions, results and limitations in `verification.md`, and prepare `integration.json` with pending states that reference the mappings in `design.md`.

## Integration handoff - not executed by Apply

Under separate authorization: reconcile the current `authoring-ribbons` baseline, including the visibility requirement if `default-title-slides-to-presentation` was integrated first; integrate the four modified and four added requirements; publish the implementation-map companion into the sections named in `design.md`; confirm that the Purpose section, the handbook page that includes the map, `contracts/README.md` and the glossary need no edit; and reconcile the catalog. Record the checks and final snapshots in `integration.json`, follow the installed archive guidance and run `closure.py` before the archive move. Required unfinished publication blocks closure. Deployment and release remain separate.
