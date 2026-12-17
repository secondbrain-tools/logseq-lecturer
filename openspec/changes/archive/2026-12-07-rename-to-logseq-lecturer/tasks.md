# Tasks: rename-to-logseq-lecturer

Preconditions for Apply: the four active changes (`accelerate-generation-and-preview`,
`default-title-slides-to-presentation`, `refresh-auto-preview-before-pdf`,
`verify-paired-development-builds`) are archived or rebased; work starts on a fresh branch from a clean `main`.

## 1. Foundation and boundary checks

- [x] 1.1 Snapshot protected paths (`openspec/specs/**`, maintained models, ADRs, `openspec/catalog.json`) and record the snapshot in `verification.md`.
- [x] 1.2 Probe the Logseq host for Migrate from Publisher (design, Probe): foreign-namespace reads, write throughput for 1,000 values, removal of foreign definitions, on 2.0.2 and 2.1.x. Record results; select the removal fallback if needed. Stop and return to planning if foreign reads fail.
- [x] 1.3 Register the transition modules (design, Transition features) in both architecture checks and reject any other importer; prove it with a negative control.
- [x] 1.4 Add `scripts/rename/check_names.py` with the keep-list from design ("Names kept on purpose") and history exclusions; prove it fails on a fixture with a stray `logseq-publisher` ident.

## 2. Rewrite the native identity (Install schema, Capture snapshot)

- [x] 2.1 Test and add the parameterized identity function and `LECTURER_IDENTITY` in `src/model.js`, and `PUBLISHER_IDENTITY` in `src/transition/publisher-identity.js`; prove that `PUBLISHER_IDENTITY` reproduces the current Publisher UUIDs (captured before the contract rewrite).
- [x] 2.2 Run the one-time contract rewrite (design, One-time contract rewrite; Apply refinement 2): rewrite base, extensions, projections, drafts and integration matrix in place and propagate their hash links; `npm run contracts:check` passes.
- [x] 2.5 Re-freeze (Apply refinement 1) after all code changes: capture inputs, write gate LR-01, select it, run `sync_contracts.py --sync` and `check_runtime_contracts.py` (input `fb51446e…`). The integration matrix consumer hashes are informational and were not regenerated.
- [x] 2.6 Requalify the renderer receipts (Apply refinement 11) with the proof scripts and `vendor_qualifications.py`; the app test suite passes without `CAPABILITY_UNQUALIFIED`.
- [x] 2.3 Test and add `app/logseq/native_identity.py`; replace the hard-coded idents in `snapshot.py`, `decoding.py`, `repository.py`, `assets.py`, `native_adapter.py`, `planner.py`, `boundary.py`, `page_monitor.py`, `gui.py`; add the literal-ident architecture rule and its negative fixture.
- [x] 2.4 Rewrite the selected fixtures (Apply refinement 4); pass `verify_fixtures.py`; re-capture a 2.0.2 fixture with the Lecturer plugin and compare (`docs/migration/evidence/LR-01/live-capture-comparison.json`). Logseq 2.1.x was not available.

## 3. Rename packages, folders and display names (Name the Logseq Lecturer components)

- [x] 3.1 `git mv` both app folders; update root and app manifests, `pyproject.toml`, scripts, workflows, architecture checks and their negative controls, impact path registry; `npm run test:architecture` passes and every negative control still fails.
- [x] 3.2 Rename display text, commands, menus, window title, AppImage desktop entry and icon, download file names, product-meaning symbols (design, Names changed), default prefix `ll.`; keep the keep-list.
- [x] 3.3 Rename release assets; make the release checker reject old names; set version 0.10.0 with `npm run version:sync`; `npm run build` and `npm run release:check` pass. `release:check` passed on the receipts of release run 47846445125 on `main` (`4e274c1`); the release workflow needed the fixes of pull request #2 first (verification, "Release check on main").

## 4. Migrate from Publisher (authoring-setup)

- [x] 4.1 Test and implement `src/transition/publisher-migration-plan.js` (pure): copy, skip-equal, conflicts, prefix rule, choices, references, cardinality many; add it to the pure set with negative controls.
- [x] 4.2 Extend `src/api.js`; implement `src/transition/publisher-migration.js` with detection, review, migrate, verify and progress/stop behavior; fake-SDK tests for stop and repeat.
- [x] 4.3 Add the Setup notice, Maintenance entries, review summary, "Migrate now", result and "Remove Publisher definitions" (or the fallback guidance from 1.2); UI tests for each scenario in the delta.
- [x] 4.4 Live-host E2E: Publisher 0.9 data → Install schema → migrate → verify → export with the app to the same output location. Passed on Logseq 2.0.2, including removal of the Publisher definitions (`evidence/publisher-migration-2.0.2.json`; design, Apply refinement 12).

- [x] 4.5 Correct the removal blocker check for graphs with images, number values and tag-page views (design, Apply refinement 13): host probe, reference rows in the `usage` port method, `hostManagedEntities` in the pure plan module, unit tests with negative controls, and the extended live-host E2E of 4.4.

- [x] 4.6 Keep the window responsive when the Publisher 0.9 plugin and the Lecturer plugin both show a header on a migrated block (design, Apply refinement 14): tolerant header and fallback-hint placement in `src/outline-host.js`, unit tests with negative controls, the responsiveness check in the live-host E2E of 4.4, and a bounded harness diagnostic.

## 5. Publishing transition features (suite-foundation, suite-distribution)

- [x] 5.1 Test and add `PUBLISHER_GRAPH_NOT_MIGRATED` in `app/transition/publisher_graph.py` (snapshot call, Apply refinement 5; diagnostic text).
- [x] 5.2 Add settings adoption in `app/transition/publisher_settings.py` (GUI and CLI call sites) and the owner-file fallback and Publisher lease roots in `app/transition/publisher_output.py` (Apply refinement 6).
- [x] 5.3 Add `Lecturer*` runtime objects; put the `Publisher*` aliases and `data-publisher-*` reading in `publisher-aliases.js`; switch built-in templates and artifacts (done, with the `publisher/base.html` alias test); browser runtime alias test `transition-publisher-aliases.spec.mjs`, wired into CI (verification.md).

## 6. Documentation and evidence

- [x] 6.1 Deliver the User documentation plan (design): new `user-doc/migrate-from-publisher.md`, updated README, releases, themes, defaults, app components, contents, SUMMARY; review whole units; walk the migration procedure on the E2E graph. The procedure was walked by the 4.4 E2E with the guide's controls and order (verification.md).
- [x] 6.2 Update developer docs, `contracts/README.md`, book titles and the arc42 pages listed in impact; `./scripts/book.sh build` and both `docs-check.py` runs pass.
- [x] 6.3 Prepare change-local drafts: `drafts/domain-model-migrate-from-publisher.md`, implementation-map row drafts, glossary row (`drafts/integration-reconciliation.md`); compare protected paths with the 1.1 snapshot (unchanged).
- [x] 6.4 Run `npm run check`, `npm run migration:check`, `npm test`, `npx --no-install openspec validate --all --strict`, `scripts/rename/check_names.py`; record commands, revisions, results and limitations in `verification.md`; prepare `integration.json` with pending states. Recorded in verification.md (final check record); `npm run check` fails only at the protected catalog paths; the app test premise was corrected (verification.md).

## Integration handoff - executed on 2026-12-06 after the user's authorization (verification.md, integration record)

Separate authorization is required. Integration merges the three requirement deltas,
reconciles product-name wording in the other specs (design, publication mapping),
publishes the model section and glossary row (`domain-model-changes.md`, Publication
mapping), reconciles the implementation map paths and new rows, updates `openspec/README.md`
and the catalog, and runs `helpers/closure.py`
before the archive move. Release qualification of the renamed artifacts and renaming
the GitHub repository remain maintainer actions. After the user's graphs and settings
are migrated, the follow-up change `remove-publisher-transition` removes the
transition features before the first public release.
