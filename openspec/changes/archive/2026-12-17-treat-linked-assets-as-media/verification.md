# Verification: treat-linked-assets-as-media

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `slide-context-formatting` against the approved deltas and the adjacent requirements.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-13 on branch `fix-demo-graph-findings`, on top of change `report-only-real-generation-problems`.

- **Delivered:** tasks 1.1 to 5.1. Each scenario of the requirement is proved by an automated test in the app and in the plugin.
- **Changed in Apply:** a new Suite Default receipt is sealed, because `content.py` and `planner.py` are its inputs (finding 1). The planner test now plans with the real settings resolver and `prepare_generated`, because a caption is a resolved setting and "Figure 1" a generated text.
- **Limits:**
  - The app tests plan the output; the rendered HTML and PDF are covered by the Demo graph run only.
  - The plugin test proves the outline model; the rendered ribbon of a linking block is covered by the existing ribbon tests for media kinds.
  - The final `npm test`, the second Demo graph run and the repository checks ran in the shared checkout while it also held the uncommitted work of change `refresh-suite-default-slides` (Suite Default template, built-in artifacts, Demo profile and screenshots, from 19:37 on 2026-12-13). The receipt of this change was sealed before that work (19:21) and hashes only this change's modules.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of `openspec/specs/**`, `openspec/system-architecture/**`, `openspec/catalog.json` before the first edit | 56 entries. |
| Tests first | `tests/native/test_linked_assets.py` against the sources of change `report-only-real-generation-problems`; `node --test tests/outline-fields.test.js` against the unchanged plugin | App: the reference and the caption tests fail, the two media tests pass (they describe behaviour that is kept). Plugin: the new test fails at "the linking block has Lecturer controls". |
| 2.1 Caption | `test_the_caption_of_an_asset_block_is_its_text_in_both_outputs` | Pass for the Presentation and the Document. Negative control: with the old caption row the test fails with `['image'] == ['markdown']`. |
| 2.2 Reference | `test_a_reference_to_a_captioned_asset_block_is_a_figure_reference`, `test_a_link_to_an_uncaptioned_asset_block_is_its_media`, `test_an_empty_caption_does_not_make_a_figure` | Pass. |
| 2.3 Receipt | `scripts/migration/proof_templates.py --template suite-default`; `scripts/migration/vendor_qualifications.py --name linked-assets`; `tests/native/test_neutral_theme.py` | 12 of 12 cases passed; sealed as `app/qualifications/linked-assets-86aad31461ba55dd.json`; the native app tests pass. |
| 3.1 Plugin | `tests/outline-fields.test.js`, "a block that links a native asset block has the media fields of that asset"; whole plugin suite after `npm run build` | Pass; the linking block offers `presentation_media_size`, `media_border` and `figure_caption`; a captioned asset block gives no media fields; no write. |
| 5.1 Demo graph | `npm run demo:generate` (second run; the first was cut off, see finding 2) | Exit 0; the three Publications pass `check --strict` and `generate`; the report holds 785 information entries and no warning or error. The tour's figure "The plugin edits the graph …" appears once in the Presentation and the PDF, with its caption text. The tour has no native asset block with a Caption, so the reference rule is proved by the unit tests only. |
| 4.1 Documentation | `user-doc/README.md`, `todo.md` A7 and P3 | Written and read as whole paragraphs. |
| Linter | `ruff check` per changed file against the staged sources of the previous change | `content.py` 60 and 60, `planner.py` 156 and 156 lines of findings; the new test module has none. |
| 5.1 Test suites | `npm test` (final run of the branch) | Exit 0: plugin 585 of 585, demo tools 63 of 63, app 1109 passed, scripts 72 tests OK. |
| 5.1 Repository checks | `npm run check`; `npm run migration:check`; `npm run test:architecture` | All exit 0. Migration: "3872 files verified, 375 reviewed changes"; the changed imported files are declared in `docs/migration/destination-changes.json`. |
| 5.1 Documentation | `docs-check.py --source-only`; `./scripts/book.sh build`; `docs-check.py` | Sources verified; the books build; links and anchors of the built HTML verified. |
| 5.1 OpenSpec | `npx openspec validate --all --strict` | 37 passed, 0 failed. |
| 5.1 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256`; `git status` on the protected paths | 56 of 56 identical; no change under the protected paths. |
| 5.1 Commit state alone | A separate worktree with only this change on top of `report-only-real-generation-problems`, the plugin built from its sources: `npm run check`; `npm run migration:check`; `npm test` | All exit 0: plugin 582 of 582, demo tools 63 of 63, app 1109 passed, scripts 72 tests OK. |

## Findings during Apply

1. **The Suite Default receipt hashes the changed modules.** `test_neutral_theme.py` failed with `unsupported` for `view.general` until a new receipt was sealed.

2. **The first Demo graph run was cut off.** The first `npm run demo:generate` failed after 24 minutes with "Target page, context or browser has been closed" while the graph was written. The plugin bundle had been rebuilt twice during that run; whether that closed the window was not examined. The second run, with no change to the tree during the run, passed.

## History

- 2026-12-13: Planned and applied on the same day, after the lecturer chose to fix `todo.md` A7 and P3 together.
