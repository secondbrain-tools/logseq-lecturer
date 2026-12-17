# Verification: remove-capability-receipts

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `neutral-default-theme` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `apps/lecturer-app/docs/migration/evidence/README.md`
- `docs/migration/destination-changes.json`
- `openspec/catalog.json`
- `openspec/specs/suite-foundation/architecture/ADR-suite-020.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/specs/suite-foundation/spec.md`
- `openspec/system-architecture/SUMMARY.md`
- `openspec/system-architecture/adr-suite-020.md`
- `openspec/system-architecture/architectural-decisions.md`

- Removed the old capability gate from the implementation map and reconciled the proof-log requirement with the removal of capability receipt sealing. Release candidate qualification remains in its existing release process.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-15 on branch `fix-demo-graph-findings`, on top of `d387de8`, in the same uncommitted checkout as the four changes named in `impact.md`.

- **Delivered:** tasks 1.1 to 5.1. A copy of Suite Default made with the real copy operation, with an edited stylesheet, generates the Presentation and the Document.
- **Notices:** the Demo graph reports the same kinds of notices before and after. The removed duplicates of notices that the renderer reports for a block named no block.
- **Limits:** the outputs with and without the check were compared for one simple Publication (`impact.md`). Reduced PDF forms are covered by renderer tests and by the Demo graph's notices, not by a file comparison.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Results

| Check | Result |
| --- | --- |
| `test_template_copies.py` | Both tests failed first (`CAPABILITY_UNQUALIFIED`), then pass. |
| `test_generation_notices.py`, `test_input_resources.py`, `test_neutral_theme.py` | Pass. |
| `npm test` | Plugin 596, Demo tools 63 and app 1187 passed. One app test failed, `test_list_grouping.py::test_open_all_survives_a_refresh_and_the_flat_view_hides_the_buttons`; that file passed in three repeated runs. Another test of the file failed once in the run recorded in `fill-slide-footer-from-publication`. The cause is not established. |
| Production browser suite | 58 of 75 passed. The 17 failures are those recorded before, without the two removed receipt tests. |
| `npm run demo:check` | The first run stopped in test 5 with an internal error of Logseq (`Editor.getBlock`), before the Lecturer app ran. The second run passed, 7 of 7. |
| Installed package | A wheel built in a separate folder contains no receipts; `installed_smoke.py` passed in a clean environment without its GUI part. |
| `npm run check`, `contracts:check`, `test:architecture`, `migration:check`, book build, `docs-check.py`, strict OpenSpec validation | Passed. |
