# Verification of adding a Demo graph

## Current conclusion

ADR-suite-017 records the isolated graph build. The Demo graph and Build the Demo graph have one definition each in the owning specification, included by the handbook and linked from the glossary. The current source has four Lectures and eight Source pages. The generation failure in the original Apply record was resolved by report-only-real-generation-problems. Strict checking now passes without granting an exception. The example walkthrough moved to demo/lessons.md.

The maintainer authorized local integration and archival on 2026-12-21. The accepted scope is the reviewed local change. No release, external deployment or platform qualification is implied.

## Integration checks on 2026-12-21

Checked the merged requirements and scenario inventory against the change, then reviewed the affected references, symbols, catalog and handbook navigation. The repository checks passed with npm run check and npm run test:architecture, including 103 script tests. Both configured books built and both docs-check.py modes passed. Strict OpenSpec validation passed for 39 items before the moves. The closure receipt records the final targets. The isolated Logseq 2.0.2 demo runner passed all three selected tests for strict generation, slide fitting and the interactive short tour. All four website tests passed with the dependency controls.

The plugin and demo suites passed 636 and 73 tests respectively. On the host display, test_closing_remembers_the_window_geometry received 780 by 764 instead of the requested 1000 by 820. It passed unchanged in a separate 1440 by 1100 Xephyr display.
The full npm test command stopped at this one display-dependent failure after 1,355 passing app tests and 145 passing subtests. The remaining script suite ran separately under npm run test:architecture and passed. No test or product code was changed to obtain these results.

## Historical Apply record

### Apply conclusion

Apply is complete: tasks 1.1 to 7.2 are done. The Demo graph source, its build, generation and capture tools, the built-in demonstration App, 31 screenshots and the documentation exist, and the checks below pass on the basis named under "Checked basis".

One scenario of the delta is **not met**: *Generate with fresh settings* requires that `logseq-lecturer check --strict` exits with code 0 for the three Publications. The app reports five composition notices for every Document output with the default composition (`todo.md`, entry A1), so `check --strict` reports problems for the tour and the cheat sheet. The demo's generate command tolerates exactly these notices, counts them and fails on every other problem. Acceptance criterion 2 of the proposal is therefore met for generation and not met for "reports no problem". Meeting it needs a change of the app, which this change does not make, or a change of the requirement at integration.

The other scenarios of both deltas are demonstrated by automated tests, with the limits named in the tables. Nothing is accepted: acceptance, the merge of the deltas and the publication of the companions belong to the integration handoff.

Problems of the Lecturer app and the Lecturer plugin that Apply met are recorded in `todo.md` in the root of the repository (entries A1 to A13 and P1 to P8). They are findings, not parts of this change; none was fixed.

**Integration status:** prepared, all sections pending (`integration.json`).

## Checked basis

- Date and platform: 2026-12-13, Linux, Node.js 24.15.0, Python 3.13.18, Playwright 1.58.2 with its Chromium, the pinned Logseq 2.0.2 of the plugin's end-to-end harness, product version 0.10.0 (plugin schema 19).
- Checkout: branch `add-demo-graph` in its own worktree, commit `3bff445` plus the files of the commit that contains this record. The branch starts at `cc1650c` (`origin/main`).
- The checks of the demonstration App (rows V6 to V10) were first run on 2026-12-12 on branch `plan-platforms-and-shared-rules` at `4167729`, before the user moved the change to its own branch. They were repeated on the current basis. The App's inventory entries, vendored copy, tests and browser spec were taken over from `4167729`; the vendored copy was regenerated with `vendor_artifacts.py`.
- The planning baseline `e59e825` named in `impact.md` no longer exists on a branch. The active change `share-generation-rules` that `impact.md` lists is not part of this basis; this change does not depend on it.
- The protected-path snapshot was taken for the basis `cc1650c`: 56 protected files.
- Branch `plan-platforms-and-shared-rules` still contains the App's inventory entries, vendored copy and tests in `4167729` without the App's source folder, so that branch alone fails `scripts/builtin_inventory.py`. Removing them there is outside this change.

## Results

| Check (design) | Command | Result |
| --- | --- | --- |
| Source validation (V1) | `npm test --workspace lecturer-demo-tools`, `source.test.mjs` | Part of 64 tests, all passed: 18 tests reject unknown types, fields and choices, a field on a type that does not allow it, constraint violations, missing assets and a second use of a native asset, each with file, entry and key |
| Coverage of the authoring contract (V2) | `pytest tests/native/test_demo_graph_source.py` | 11 passed. The source uses every applicable type, every implemented field and every choice that is not legacy, except the 4 types, 16 fields and 48 choices of 12 fields in `exclusions.yaml`, each with a reason. Fixtures prove that a field, a choice or a type without demonstration fails and is named, and that an outdated exclusion, an exclusion outside the contract and an exclusion without reason fail |
| Build, rebuild, isolation (V3) | `npm run demo:check`, `build.spec.mjs` tests 1 to 5; `plan.test.mjs` (13 tests) | 7 tests of the run passed in 7.2 minutes (profile `lecturer-demo-check`; run of 2026-12-13 after the rework of the cheat sheet). Tests 1 to 5: the read-back equals the source, a second build applies nothing, a changed title is one updated text, a changed source is applied and restored in place, a faulty source stops in less than five seconds. The 13 plan tests passed in `npm test` |
| Generation and outputs (V4) | Same run, test 6; `generate.test.mjs` (7 tests) | Passed: the three Publications are generated, every enabled output exists and no other output does, every tolerated problem is one of entry A1. The 7 tests of the preflight and of the problem classes passed in `npm test` |
| Slides at full scale (V5) | Same run, test 7 | Passed: in both Presentations only the marked Slide is reduced; no request of a deck fails except the preview session and the site icon |
| Experiment state (V6) | `npm test --workspace lecturer-demo-tools`, `experiment.test.mjs` | 14 tests passed |
| The App reads nothing outside its artifact (V8) | Same command, `app-boundary.test.mjs` | 4 tests passed; the negative fixture `outward-app` is reported |
| Export of the App (V7) | `pytest tests/native/test_neutral_theme.py tests/native/test_app_components.py` | 26 passed |
| Reviewed public catalog (V10) | `python3 scripts/builtin_inventory.py` | "Public catalog: 73 files verified" |
| The App in the browser (V9) | In `apps/lecturer-app/tests/e2e`: `npx playwright test --config production.config.mjs app-components.spec.mjs` | 3 passed |
| Screenshot manifest (V11) | `pytest tests/native/test_demo_graph_source.py`; `manifest.test.mjs` | The source shows 31 screenshots; each is listed with its digest. Fixtures prove that an unlisted, a changed and a missing file and a missing manifest fail and are named |
| Capture comparison and version report (V12) | `manifest.test.mjs` (8 tests); `node demo/tools/check.mjs --screenshots-only` | Tests passed. The command printed "Every screenshot was captured for version 0.10.0 and Logseq 2.0.2." and exited with code 0 |
| Repository gates | `npm run check`; `npm run migration:check`; `npx openspec validate --all --strict` | Exit 0; "Import: 3872 files verified, 373 reviewed changes"; 32 passed, 0 failed |
| All suite tests | `npm test` | Exit 0: 581 plugin tests, 64 tests of `demo/tools`, 1072 Python tests with 136 subtests, 72 script tests; no failure |
| Documentation (V13) | `docs-check.py --source-only`; `./scripts/book.sh build`; `docs-check.py` | Sources verified; books built; "Freshly built local HTML links and anchors verified." |
| Protected paths | `sha256sum -c evidence/protected-snapshot-before.sha256`; `git status` of the protected paths | 56 files unchanged; no new file |

Scenarios of the `demo-graph` delta and what demonstrates each:

| Scenario | Demonstrated by | Limit |
| --- | --- | --- |
| Build into an empty profile | `build.spec.mjs` "a build writes the source into the isolated graph and reads it back": `buildGraph` fails unless every page, block, type, value and asset that it read back equals the plan of the source; the test also compares the counts and the names of the Publications | The run of 2026-12-13 used the existing profile `lecturer-demo-check`. A build into an empty profile ran on the same day through `npm run demo:screenshots` in the profile `lecturer-demo`: Setup installed 24 tags and 240 fields, the build applied 1075 differences and 3 more in a second pass, and the read-back matched. That run is a command, not a test |
| Rebuild after an edit of the source | "a changed Slide title is updated in place": one text is updated, the number of blocks of the page is the same, no UUID and no title exists twice. "a changed source updates the graph in place…" covers a written and a removed value, a removed block, a changed order and an added typed block | None |
| Reject an unknown field before writing | "a faulty source stops before Logseq starts…": `slide_layuot` is named with file and Slide in less than five seconds, and the next build finds nothing to change. `source.test.mjs` covers the message | None |
| Leave the maintainer's Logseq untouched | Test 1: the Logseq process of the build reports home and user-data directories below the repository's cache, and the newest modification time below `~/logseq`, `~/.logseq` and `~/.config/Logseq` is the same before and after | The comparison reads two levels of directories |
| Generate with fresh settings | Test 6: every enabled output of the three Publications exists | **Not met** for "`check --strict` exits with code 0", see "Current conclusion" |
| Keep Slides at full scale | Test 7 visits every Slide of both Presentations in Chromium at the native size: only "A Slide that is too full" is reduced, to a scale between 0.6 and 1 | Chromium only |
| Name a missing media tool | `generate.test.mjs`: a missing FFmpeg is named with the Chapter and the Slide that hold video; a source without video does not ask for it | The Draw.io part of the preflight is tested, but the source contains no Draw.io diagram (U4) |
| Detect a new field without a demonstration; Detect an outdated exclusion; Accept a reasoned exclusion | `test_demo_graph_source.py`, the tests of the same names | The fixtures use fields of the real contract |
| Reject an unlisted screenshot | `test_a_shown_screenshot_outside_the_manifest_fails_and_is_named` | None |
| Report screenshots of an earlier version | `manifest.test.mjs` "screenshots of an earlier product or Logseq version are listed…"; `check.mjs` exits with code 0 after the report | The stored screenshots are all of the current version, so the real command printed no such line |
| Keep an unchanged screenshot | `manifest.test.mjs` "a capture is added, kept when its pixels are unchanged, and replaced when they differ" | In the real capture of 2026-12-13, 7 of 31 scenes were unchanged against the capture before it. The other scenes had changed content |

The scenarios of *Supply the built-in demonstration App* are demonstrated as recorded on 2026-12-12: the browser tests "shares one experiment between its occurrences" and "pauses automatic rolling", and the export tests `test_builtin_demonstration_app_exports_from_the_public_catalog` and `test_demonstration_app_is_selected_by_no_default_and_no_preset`. The negative control for the pause (the served `include.js` with `visibleOccurrences.size > 0` replaced by `true`) made the pause assertion fail.

Acceptance criteria of the proposal:

| Criterion | State |
| --- | --- |
| 1 Build | Met by V3. The graph holds three Publications, two Design profiles and seven Source pages, more than the proposal named (design § History) |
| 2 Generate | Generation met by V4; "`check --strict` reports no problem" not met (A1) |
| 3 Coverage | Met by V2 |
| 4 Shared experiment in the tour | The behaviour is met by V9 in a fixture deck. In the generated tour the capture of `preview-experiment.png` rolls on the Slide of the controls and shows 300 samples in the histogram of the next Slide; this is a capture, not a test |
| 5 PDF fallback | The export tests of V7 show that a Document output contains no file of the App. The text of the tour's PDF contains the fallback of the controls ("In the Presentation this place holds the controls of a sampling experiment…") and of the histograms; this was read from the generated file with `pdftotext`, not asserted by a test |
| 6 Screenshots | Met: 31 scenes from the real plugin, the real app window and the generated Presentation, all of the Demo graph. Several scenes differ from the planned shot list (design § History) |
| 7 User guide page | Met: `user-doc/demo.md` |

## Answers to the unknowns of the proposal

- **U1:** The command `npm run demo:open` opens the built graph in the isolated Logseq. It was run once: the graph opened on the page of the tour and the command ended with code 0 after a termination signal. Copying the graph into another Logseq was not tried, and the user-guide page says so.
- **U2:** Each window of the app is captured by its X window ID in a nested X server (Xephyr). Dialogs come out complete. The explanation that the app shows for the focused control came out as a black rectangle without a compositor; the capture closes it before each picture.
- **U3:** Not verified. The Browser Pane type and its five fields are excluded with that reason.
- **U4:** FFmpeg is present and the Slides with video generate. No Draw.io executable was available; downloading one was not permitted in this session. The seven Draw.io fields are excluded with that reason, and the diagrams of the tour are SVG files.
- **U5:** The source sets fields of every kind that the authoring contract has (text and choice, checkbox, number, date, address, node reference, and fields with several values) and files as assets, and the read-back of the build compares each value. No field is excluded because the tool could not write it.
- **U6:** Open. `default-title-slides-to-presentation` is not applied on this basis; `npm run demo:screenshots` retakes the pictures after it.

## Findings during Apply

- The plugin froze Logseq when a typed block was opened as a view of its own (`todo.md` P2). Every plugin scene therefore stays on the page of the Publication, and both documentation pages warn at the action.
- With 1062 blocks the Demo graph reached two limits of the plugin: a read that fails while Logseq loads the long page is kept as "no controls" (P7), and blocks outside the window have no controls (P8). Three capture runs failed before the capture tool was adapted (design § History).
- `npm run demo:check` had not been run as a whole since the media model and the content of the first Chapter changed. On 2026-12-13 it failed four times, each time because of the test and not of the tools: the first test expected the pages of the source without the page "Media library"; the fourth wrote its changed source as YAML 1.2, which turned the quoted date into a date value, and expected exact counts that depend on the position of entries without an id; the fifth expected an older wording of the message. The tests were corrected, the fourth now removes a value on an entry with an id, and the sixth run passed. The first run had printed nothing for 18 minutes while it brought an old graph up to date; the spec now prints the lines of the build as they come.
- A graph that is built in a new profile is a new graph for the app, so its Publications get new build folders (`…_2`) in an output folder that an earlier graph used. `output/demo` was removed before the final generation, and both documentation pages name the rule.
- The Slides of Chapters 2, 3 and 11 were reduced by content fitting in their first form (to 47 % in one case). They were rewritten with fewer words and wider pictures until only the marked Slide is reduced.
- `tests/native/test_tray_window.py::test_minimizing_hides_the_window_in_the_tray` failed twice on 2026-12-13 while a window of the isolated Logseq was open on the same display (the window was not restored to its position), and passed in the run of `npm test` recorded above, when no such window was open. The test belongs to the change `add-tray-icon`; this change does not touch it.
- The cheat sheet was wrong in its first form, and no check of this change said so: it had 13 pages, lacked its first Slide and showed every text, table cell, picture and code block as a callout. The user found this by reading the PDF on 2026-12-13, after the first Apply commit. The causes are four behaviours of the app (`todo.md` A10 to A13) and a source that did not allow for them; the source was changed (design § History), and the PDF now has three pages. The tests of this change compare the graph with the source and the outputs with the enabled outputs; they do not judge the pages of a PDF.
- The findings of the App slice of 2026-12-12 (the stale browser spec, the histogram corrections, the narrowed task 1.2) remain as recorded in the commit `8feea58` and in `tasks.md`.

## Semantic and boundary review

- Owner: the Demo graph source and its tools are development content of the suite foundation. No file of the plugin or of the Lecturer app's runtime, renderer or authoring code changed. The demonstration App is a built-in artifact of Publishing and uses only the published App Component contract.
- The build writes through the plugin's own Setup and through Logseq's editing interface for plugins in the harness; it has no access to the graph's database file. The generation runs the app's command line as a process with a settings file of its own.
- Inward dependencies of the tools: `source.mjs` and `plan.mjs` use neither Logseq nor the file system of the graph and are tested without Logseq; `build-graph.mjs`, the capture tools and `generate.mjs` compose them with the harness.
- The tolerated problems are a closed list (`KNOWN_PROBLEMS` in `generate.mjs`) with tests that any other problem, also beside a known one, fails the command.

## Documentation review

- `user-doc/demo.md`, whole page, new: prerequisites, generation, table of the Chapters, looking at the graph, changing the graph. The commands `demo:generate` and `demo:open` were executed as written; the output paths of the table exist after a generation into an empty `output/demo`. The warning about typed blocks stands at the step that opens the graph. The sentence about closing the Logseq window was not executed by a person; the command was ended with a signal.
- `user-doc/SUMMARY.md` and `user-doc/README.md`: one navigation entry and one sentence that link the page; both render.
- `demo/README.md`, whole page, new: commands, source format, screenshots and their limits, known limits. Its statements about the capture were checked against the runs of 2026-12-13.
- Root `README.md`: one section with the four commands.
- `user-doc/app-components.md` and `apps/lecturer-app/MODULAR_TEMPLATES.md`: as reviewed on 2026-12-12. The procedure of `app-components.md` through the ribbon is now also shown by the build, which selects the App in the tour's Apps list through the plugin.
- The paragraph for `openspec/system-architecture/building-blocks.md` is drafted in the design and not written, because the file is protected during Apply.

## Apply write-boundary review

- Protected paths (`openspec/specs/**`, `openspec/system-architecture/**`, `openspec/catalog.json`, maintained models and ADR records): unchanged against the snapshot.
- New folders: `demo/` and `template-modules/apps/lecturer-demo/`. New files outside them: `user-doc/demo.md`, `todo.md`, `apps/lecturer-app/tests/native/test_demo_graph_source.py`.
- Files of other owners changed: `package.json` and `package-lock.json` (workspace and the commands `demo:*`), `scripts/suite.py` (`test` runs the workspace), `apps/lecturer-app/builtin-public-inventory.json` and the generated `apps/lecturer-app/app/builtin_artifacts/`, the test files of the App slice, `README.md`, `user-doc/README.md`, `user-doc/SUMMARY.md`, `user-doc/app-components.md`, `apps/lecturer-app/MODULAR_TEMPLATES.md`, and `docs/migration/destination-changes.json`, whose digests of four changed documentation files were updated so that `npm run migration:check` passes.
- Build products stay outside the repository's tracked files: the isolated Logseq profiles below `apps/lecturer-plugin/.cache/`, `output/demo/` and `output/demo-check/`.

### Integration and closure at Apply

Not started. `integration.json` lists the three sections as pending. The integration handoff in `tasks.md` names the writes that need separate authorization. The unmet scenario above has to be decided there: change the requirement to the tolerated notices, or wait for a correction of the app.

## Remaining limitations

- The native checks ran on one Linux machine with one Logseq version. `npm run demo:check` is not part of `npm test` and of no CI wrapper, because it needs a display and up to 45 minutes.
- The screenshots are deliverables and were inspected by a person's eye only through this session's review of every picture; no test judges whether a screenshot is current or correct. Three pictures change with every capture (`demo/README.md`).
- The demonstration App was exercised in Chromium only. Accessibility was checked by role and name; no screen reader was used.
- No test judges the pages of a PDF. The PDF of the tour was reviewed by inspection of the pages of Chapters 2, 3 and 11 and of earlier Chapters in the previous slices; the orphaned Group titles of `todo.md` A9 remain. The three pages of the cheat sheet were inspected on 2026-12-13 after its rework; its first form had not been inspected as a whole. The change `span-columns-in-place` adapted the cheat sheet later on the same day (design, History); its three pages were read again after that change, and `npm run demo:check` passed with 7 of 7 tests (that change's `verification.md`).
- The Demo graph shows no Draw.io diagram and no Browser Pane (U3, U4).
