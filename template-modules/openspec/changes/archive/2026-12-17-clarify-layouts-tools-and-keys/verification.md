# Verification: clarify-layouts-tools-and-keys

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `authoring-ribbons` against the approved deltas and the adjacent requirements.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-14 in the worktree `logseq-publisher-suite-findings-2`, branch `fix-demo-graph-findings-2`, on top of the uncommitted changes `typeset-content-with-the-text` and `apply-settings-and-sources-as-authored`.

- **Delivered:** tasks 1.1 to 4.2. Both scenarios of "Name each layout once" and the scenario of "Start the groups of a media tab at the top" are proved by automated tests; the user guide sections are documentation and are checked by the documentation checks only.
- **Changed in Apply:**
  - The media tab scenario requires Size and Align to start at one top edge, not Effects: in the narrow column Effects stands below Align (finding 1).
  - The handout of the Demo graph also used the old names and was changed (finding 2).
  - The test that pins the schema version expects 21; the heading numbering contract test of the previous change now expects at least 20 (finding 3).
- **Limits:**
  - The media tab test runs the compiled plugin with the SDK fixture in Chromium, not in a running Logseq.
  - The key table of the user guide was read against the key handlers of the four Plugins; no test presses the keys in a presentation.
  - The Draw.io, FFmpeg and Chromium section was read against `app/settings` and the problem codes; no test runs the documented commands.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of `openspec/specs/**`, `openspec/system-architecture/**`, `openspec/catalog.json` before the first edit | 56 entries. |
| 1.2 Tests first | `tests/layout-names.test.js` against the unchanged sources; `tests/media-tab-ui-smoke.mjs` against the unchanged `dist/index.js` | `layout-names.test.js`: 3 of 3 fail (`Centered-stack`, `Split-x`). Media tab smoke fails: on the Image tab Align starts at 97 px and Size at 207 px. |
| 2.1 Layout names | `tests/layout-names.test.js`; `tests/native/test_layout_names.py`; `npm run contracts:check` | 3 of 3 pass; the app test of the loaded contract passes with schema version 21; contracts verified (11 files). Extension `layout-names-authoring-extension.json` revises the five layout fields. |
| 2.2 Media tab | `node tests/media-tab-ui-smoke.mjs` after `npm run build`; `ribbon-layout-ui-smoke.mjs`, `ribbon-details-ui-smoke.mjs`, `ribbon-controls-ui-smoke.mjs`, `panel-polish-ui-smoke.mjs` | Image, Video and Diagram: Size and Align start at the same top edge (97/97, 464/464, 833/833 px), Caption stands below. The four existing ribbon smokes pass. |
| 3.1 Documentation | `user-doc/README.md` § Set up Draw.io, FFmpeg and Chromium, § Keys while you present, layout names; `demo/graph/tour/04-layouts.yaml`; `demo/graph/handouts.yaml` | Written and read as whole sections; no old layout name remains in `demo/graph`. |
| 4.1 Records | `todo.md` P4, P5, A3, A5; `docs/migration/destination-changes.json` | Written; no receipt input changed (`test_neutral_theme.py` passes in `npm test`). |
| 4.2 Test suites | `npm test` | Exit 0: plugin 591 of 591, demo tools 63 of 63, app 1134 passed. |
| 4.2 Demo graph | `npm run demo:generate` | Exit 0 after 1,912 seconds; the run installed schema version 21 into a new graph; the three Publications pass `check --strict` and `generate` (written to `*_3` folders, because earlier runs' folders remained); `output/demo/report.json` holds 785 information entries and no warning or error. During the run the sources of the next change were edited; the run uses `dist`, which was not rebuilt. |
| 4.2 Repository checks | `npm run check`; `npm run contracts:check`; `npm run migration:check`; `npm run test:architecture`; `npm run -s check:build` in the plugin | All exit 0. Migration: "3872 files verified, 376 reviewed changes"; the changed imported files are declared. |
| 4.2 Documentation | `docs-check.py --source-only`; `./scripts/book.sh build`; `docs-check.py` | Sources verified; the books build; links and anchors verified. |
| 4.2 OpenSpec | `npx openspec validate --all --strict` | 39 passed, 0 failed. |
| 4.2 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256` | 56 of 56 identical. |

## Findings during Apply

1. **Effects wraps below Align.** The first measurement showed Size at 207 px, Align at 97 px and Effects at 152 px: Align and Effects share the column beside Size. Only Size was misplaced; the scenario now compares Size with Align.
2. **The handout used the old names.** `demo/graph/handouts.yaml` named the groups Split-x and Split-y; they now read Side by side and Top and bottom.
3. **Tests pin the schema version.** `design-authoring.test.js` asserted 20; `test_heading_numbering_profile.py` asserted exactly 20 and now asserts at least 20, because it tests the scope, not the version.

## History

- 2026-12-14: Planned on 2026-12-13 and applied on 2026-12-14.

## Merge into fix-demo-graph-findings, 2026-12-15

The contract revision of the layout names has the schema version 26, after the revisions of the design changes.
