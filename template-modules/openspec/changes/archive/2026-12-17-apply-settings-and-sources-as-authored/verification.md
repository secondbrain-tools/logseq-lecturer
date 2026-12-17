# Verification: apply-settings-and-sources-as-authored

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `block-type-defaults`, `document-heading-numbering`, `recycled-pages` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `docs/migration/destination-changes.json`
- `openspec/catalog.json`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-13 in the worktree `logseq-publisher-suite-findings-2`, branch `fix-demo-graph-findings-2`, on top of the uncommitted change `typeset-content-with-the-text`.

- **Delivered:** tasks 1.1 to 5.3. Each scenario of `recycled-pages`, `block-type-defaults` and the modified `document-heading-numbering` requirement is proved by an automated test.
- **Changed in Apply:**
  - The recycle check in the snapshot keeps its own cache of ancestors (finding 1).
  - `demo/graph/exclusions.yaml` no longer gives the A12 defect as a reason (finding 2).
  - The plugin test that pins the schema version expects 20 (finding 3).
  - A new Suite Default receipt is sealed (finding 4).
- **Limits:**
  - The recycle tests mark captured Logseq 2 rows the way `todo.md` A2 describes Logseq 2.0.2; no test deletes a page in a running Logseq.
  - The plugin's picker filter is tested as the function the inspector calls, with the mock gateway; the inspector's rendering of the list is not tested.
  - `test_tray_icon.py` failed once in the full app run and passed alone (finding 5).
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of `openspec/specs/**`, `openspec/system-architecture/**`, `openspec/catalog.json` before the first edit | 56 entries. |
| 1.2 Tests first | The new test modules against the sources of `typeset-content-with-the-text` | `test_recycled_pages.py`: 7 of 7 fail (the deleted rows are listed, a Group keeps the member, no error for profile and root, both Sources recorded). `test_block_type_defaults.py`: 5 fail with `('callout', 'info')` for cells, picture, code and formula; the two tests of a local View and of text with inline code pass, as they must stay. `test_heading_numbering_profile.py`: the profile test fails with unnumbered headings, the contract test with empty scopes; the test of the Publication's own value passes. `node-candidates.test.js`: the module is missing. |
| 2.1 Recycle bin | `test_recycled_pages.py`; `test_repository.py`, `test_snapshot.py`, `test_selection.py`, `test_target_snapshot.py` | 38 pass. |
| 2.2 Picker | `tests/node-candidates.test.js` | 3 of 3 pass: a recycled page and a block on a recycled page are not offered; ancestors are read in one batch per level. |
| 3.1 Text blocks | `test_block_type_defaults.py`, `test_resolver.py`, `test_tables.py` | 39 pass, both outputs. |
| 4.1 Heading numbering | `test_heading_numbering_profile.py`, `test_contract_revisions.py`, `test_document_renderer.py`; `npm run contracts:check` | 35 pass; the PDF numbers the headings 1, 1.1, 2, 2.1 from the profile, and not with the Publication's None. Contracts check: "Current producer projections match source and approved Lecturer app fields". |
| 5.1 Receipt | `scripts/migration/proof_templates.py --template suite-default`; `scripts/migration/vendor_qualifications.py --name authored-settings`; `tests/native/test_neutral_theme.py` | Sealed as `app/qualifications/authored-settings-f456f975aa0729b7.json`; 15 pass. |
| 5.2 Documentation | `user-doc/defaults.md`; `contracts/README.md`; `todo.md` A2, A12, A13 | Written and read as whole paragraphs. |
| 5.3 Linter | `ruff check` per changed file, before and after | `repository.py` 60 → 67, `resolver.py` 55 → 57: one-line statements (E701, E702), the style of these modules. `snapshot.py` 75 → 75; the new test modules none. |
| 5.3 Test suites | `npm test` | Exit 0: plugin 588 of 588, demo tools 63 of 63, app 1133 passed. |
| 5.3 Demo graph | `npm run demo:generate` | Exit 0; the three Publications pass `check --strict` and `generate`; `output/demo/report.json` holds 785 information entries and no warning or error. The run built a new graph with schema version 20; because the folders of the run for `typeset-content-with-the-text` remained in `output/demo/builds`, the new Publications were written to `*_2` folders, as the app does for a taken folder name. During the run the plugin sources (not `dist`) and the user guide were edited for the next change; the run uses `dist`. |
| 5.3 Repository checks | `npm run check`; `npm run contracts:check`; `npm run migration:check`; `npm run test:architecture`; `npm run -s check:build` in the plugin | All exit 0. Migration: "3872 files verified, 376 reviewed changes"; the changed imported files are declared in `docs/migration/destination-changes.json`. |
| 5.3 Documentation | `docs-check.py --source-only`; `./scripts/book.sh build`; `docs-check.py` | Sources verified; the books build; links and anchors verified. |
| 5.3 OpenSpec | `npx openspec validate --all --strict` | 38 passed, 0 failed. |
| 5.3 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256` | 56 of 56 identical. |

## Findings during Apply

1. **The snapshot's rows must not hold ancestors read for the recycle check.** Passing the snapshot's `external` rows as the cache changed them while they were iterated (`RuntimeError` in five tests of `test_target_snapshot.py`); it would also have added ancestors to the snapshot. The check now copies them into its own cache.
2. **The Demo graph's exclusion reason named the defect.** The reason for leaving out **Default block view** Callout and **Default block tone** Info said that they apply to cells, pictures and code; it now gives the general reason of the other default choices.
3. **A plugin test pins the schema version.** `design-authoring.test.js` asserted version 19, as it was raised by the previous contract change.
4. **The Suite Default receipt hashes the resolver.** `test_neutral_theme.py` failed with `unsupported` until a new receipt was sealed.
5. **`test_tray_icon.py` depends on timing.** `test_with_a_tray_watcher_the_icon_is_a_status_notifier_item` failed once in the full run under load and passed alone (14 of 14); the change does not touch the tray.

## History

- 2026-12-13: Planned and applied on the same day; the lecturer decided A12 (text blocks only) and A13 (inherit from the Design profile) before planning.

## Merge into fix-demo-graph-findings, 2026-12-15

The receipt that this change sealed is removed, because the change `remove-capability-receipts` removed all receipts. The contract revision of the heading numbering has the schema version 25.
