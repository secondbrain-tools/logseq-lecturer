# Verification: Actionable publication diagnostics

## Current conclusion

Apply implemented all five slices locally on 2026-12-01 against commit `17fd040` plus the pre-existing uncommitted work in the checkout. The checks below pass, except for failures that also occur on the baseline without this change.

The isolated Logseq 2.0.2 e2e run confirmed two things:

- The outline badge behaves as specified.
- A `logseq://graph/<name>?block-id=<uuid>` link, delivered to the running host, navigates to the block.

Registration of the `logseq://` protocol handler with the desktop environment was not tested. "Open in Logseq" therefore still copies the block reference as well. A user report showed that an unknown-field error did not name the field. This was fixed and tested. Nothing has been committed. Integration is pending: see `integration.json`.

## Environment

Linux, Node v24.15.0, Python 3.13.7 (project `uv` environment for Publisher tests; system Python for unit-only runs), OpenSpec CLI 1.13.2, Tk display `:0`.

## Results

| Check | Command | Result |
| --- | --- | --- |
| Slide reference vectors (Python) | `pytest tests/native/test_slide_reference.py` | 3 passed: 5 shared cases, malformed outline, formatting. |
| Slide reference vectors and resolver (JS) | `node --test tests/slide-reference.test.js` | 4 passed: vectors fed in reverse order, ambiguous order returns `null`, resolver numbers 3/2/1 by native order, badge text, accessible name and setting. |
| References from the full outline | `test_snapshot.py::SlideReferenceSnapshotTests` | Passed. A Slide filtered out of the target snapshot keeps S1, and the next Slide is S2. |
| Locations and error collection | `test_diagnostic_locations.py` | 5 passed. Two `PRESENTATION_SLIDE_REQUIRED` errors were located after S1 "Components" and after S2 "Results", with the full 54-character excerpt. With 53 loose blocks, 50 errors plus `DIAGNOSTICS_TRUNCATED` with `omitted=3` were reported. Valid Slides plan without errors. The native field title for `view` comes from the schema. |
| Catalog | `test_diagnostic_text.py` | 7 passed. Spec scenario text, generic warning fallback, support text without titles or excerpts, summary sentence. Coverage: 242 raised codes in `authoring`, `logseq`, `renderer` and `media`, none generic. |
| GUI | `test_problem_list.py` | 4 passed with real Tk: grouping and ordering, quoted deep link, panel actions with injected fakes, and `PresentationApp.generate` selecting the Problems tab with "2 errors prevented the Presentation.". |
| CLI | `test_cli_problems.py` | Passed. Failure JSON contains the `problems` summary, a location including the Publication, and technical details. Raw `diagnostics` carry `location`. |
| Unknown field named (user report) | `test_diagnostic_locations.py::test_unknown_field_is_named_in_the_message` | Passed. An unknown native attribute on the Publication root yields 'This block uses the Publisher field "chapter_start_mode", which this version does not know.' The full ident appears under Technical details and in the support text. Fixed in `boundary.native_diagnostic`, which translates normalization notices and names their field. |
| Graph name for deep links | `test_problem_list.py::test_graph_name_from_logseq_db_graph_path` | Passed for the observed path shape `…/logseq/graphs/Publisher Extension Test` and for a `db.sqlite` path. |
| Outline badge in real Logseq | `npx playwright test specs/slide-reference.spec.mjs` (test 1), isolated Logseq 2.0.2, profile `slide-reference` | Passed. Badges S1–S4 with accessible names. Inserting Scope gives S1–S5, and moving Interfaces first renumbers all Slides. Slide rows are unchanged by rendering, and no reference attribute was written. The setting off removes all badges without changing rows, and on restores them. |
| Deep link in real Logseq | same file, test 2 (spike) | Passed. The URL `logseq://graph/Publisher%20Extension%20Test?block-id=<uuid>` was delivered through Electron `second-instance`/`open-url`. The route changed to `#/page/<block-uuid>`. `getCurrentGraph` reports name `logseq_db_Publisher Extension Test` with path `…/graphs/Publisher Extension Test`, so the derived name is correct. |
| Existing traceback guarantee | `test_ui_pipeline.py` | Passed after restoring raw `add_note` details for tracebacks, which my first edit had regressed. |
| Focused set | the nine modules above plus `test_boundary.py`, `test_planner.py` | 46 passed. |
| Full Publisher suite | `uv run --frozen --extra dev python -m pytest -q -rf tests` | 513 passed, 18 failed. 17 of the failures also fail on the baseline. The 18th (`test_ui_pipeline`) was fixed and re-run: passed. |
| Plugin suite | `npm test --workspace logseq-plugin-publisher` | 502 of 503 passed. The failing bundle sync test also fails on the baseline. |
| Architecture | `npm run test:architecture` | Passed. 119 Python modules, no new violations. New Python negative controls reject tkinter, gateway and UI imports into `diagnostic_text`, `source_location` and `slide_reference`. New JS negative controls reject direct, re-export and dynamic imports from `slide-reference.js`. |
| Suite check | `npm run check` | Version, inventory and plugin `check` passed. It stopped at plugin `check:build`, the same stale tracked `dist/` condition as the bundle test (pre-existing). The remaining steps (contracts, architecture, docs) were run individually; see their rows. |
| OpenSpec | `npx --no-install openspec validate --all --strict` | 17 passed, 0 failed. |
| Books | `sh scripts/book.sh build`; `docs-check.py --source-only`; `docs-check.py` | Built. Sources, local links and anchors verified. |
| Protected paths | sha256 snapshot of `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` before and after | Identical. All lines added by pre-existing uncommitted edits are still present. |

## Pre-existing failures (baseline comparison)

A temporary worktree at `17fd040` with the pre-session uncommitted patch applied (no files of this change) was used as the baseline. Results:

- The full Publisher suite failed 43 tests in that worktree. The additional 26 are attributable to the fresh worktree environment. Every failure in this checkout except `test_ui_pipeline` is in the baseline set: `test_presentation_contents` (8), `test_web_link_migration` (3), `test_neutral_theme` (2), `test_target_snapshot`, `test_performance`, and others. For example, `test_target_snapshot` fails with `KeyError: 'chapter_start_mode'`, a field of the concurrent `add-presentation-roadmap` work.
- `npm run contracts:check` fails on the baseline with "Unapproved producer projection revision: authoring-contract.json".
- `npm run migration:check` fails on the baseline. At integration, the full comparison (undeclared paths and stale declared hashes) found 37 inconsistent imported files on the baseline and the same 37 after this change. This change declared or refreshed only files that it changed and that were consistent on the baseline: `structure-context.js`, `boundary.py`, `diagnostics.py`, `snapshot.py`, `test_snapshot.py`, `cli.py`, `gui.py`, `native_processor.py`, `ui_calls.py`, `outline-fields.js`, `ribbon-view.js`, `startup.js`, `openspec/catalog.json`, and the arc42 `SUMMARY.md`, `architectural-decisions.md` and `glossary.md`. It did not refresh files that were already stale before this change (`planner.py`, `main.js`, `outline-controls.js`, `user-doc/README.md`), so that other changes' unreviewed edits are not declared. An earlier Apply note compared only undeclared paths; this entry supersedes it.
- The plugin bundle sync test fails on the baseline because tracked `dist/` predates uncommitted source edits. `dist/` was deliberately not rebuilt, so that pre-existing work is not bundled into a tracked artifact.

## Not run and limitations

- **Deep link:** the e2e spike delivers the URL to the running Electron app, as the OS does for a second instance. Whether the installed AppImage or package registers `logseq://` with the desktop environment, so that `webbrowser.open` reaches it, was not tested. The copied `((uuid))` fallback is always provided.
- **e2e environment:** the e2e run used a scratch copy of the plugin, so the build did not overwrite the tracked `dist/`, and reused the cached Logseq host. It needed `LANG=en_US.UTF-8 LANGUAGE=en_US:en`, because a fresh profile otherwise starts Logseq in German and the harness's graph-creation step looks for English labels ("Create db graph"). That is a pre-existing harness limitation.
- **Badge scope:** the badge appears only while inline outline controls are enabled.
- **Collection scope:** error collection covers the outline build. Reference and citation errors are still reported one stage at a time, as the delta states.
- **End-to-end collection:** error collection was verified through the real `validate_model` boundary, not through a new `NativeProcessor` export test. The commit gate (`raise_if_errors` before commit) is unchanged and is covered by the existing failed-target lifecycle tests.
- **Auto Generate:** keeps its existing error path (message box and log). Only the manual Generate action opens the Problems tab.
- **Excerpt source:** excerpts use the raw Logseq title, so reference markup such as `[[uuid]]` can appear in an excerpt.

## Integration status

Integrated on 2026-12-01 after the user's explicit request to start integration. Each target was re-read before merging, and the uncommitted edits of other changes in those files were preserved.

- **Requirements:** both ADDED deltas were appended to `openspec/specs/suite-foundation/spec.md` (four requirements) and `openspec/specs/authoring-ribbons/spec.md` (one requirement). No existing requirement was renamed or overlapped. `openspec validate --all --strict`: 17 passed.
- **Companions:**
  - The definitions of Diagnostic and Source location (Publishing) and Slide reference (new Shared section) were published to `domain-model.md`.
  - The implementation-map companion was published: a *Report problems* row and the section *Diagnostics and Slide references*, including `boundary.native_diagnostic`.
  - ADR-suite-005 was published with status **Proposed**, unchanged, together with its handbook page `adr-suite-005.md`. No identity collision: ADR-suite-004 is the latest existing record.
- **Reconciliation:**
  - Glossary entries were added in alphabetical order, including the new Shared section.
  - The ADR index entry and the SUMMARY navigation entry were added.
  - The ownership paragraph for `contracts/slide-reference-vectors.json` was added to `contracts/README.md`.
  - The catalog now lists the vectors and ADR-suite-005 for `suite-foundation` and `authoring-ribbons` (`catalog.py update --write --expect-sha256`). `check.py` status: ok.
  - Migration declarations were updated as described above.
  - No keys were renamed and no meanings became obsolete.
- **Rendered check:** the arc42 and user books were rebuilt. Both `docs-check.py` modes passed, and the rendered anchors `#diagnostic`, `#source-location` and `#slide-reference` resolve from the glossary.
- **Not done:** no commit, no push, no deployment.
