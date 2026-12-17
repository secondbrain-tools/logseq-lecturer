# Design: Remove the Publisher transition features

## Approach and decisions

Delete every transition feature at the isolated location that `rename-to-logseq-lecturer` gave it, remove its named call sites, and then remove the matching allowances from the architecture and name checks. The order matters: removing the allowances last turns each check into proof that no transition code is left. The acceptance is `python3 scripts/rename/check_names.py` with no transition allowance and 0 findings.

Remaining choices:

- **Shared API methods.** The transition block of `src/api.js` holds `namespaceDefinitions`, `readNamespaceUses`, `addTag`, `setPropertyValue`, the `removeForeign*` methods and `foreignEntity`. A method is deleted when, after the transition modules are gone, no production module and no remaining test calls it. A method that other code calls moves out of the block unchanged, and its comment no longer names the transition.
- **`check_names.py` keeps its name.** It stays the product-name check of the suite. The option `--no-transition` and both transition patterns are deleted; the default run is the strict run. Its keep-list is unchanged.
- **`lecturer_display.py` and `lecturer_rename.py`** are one-time rename tools under `scripts/rename/`, which the name check treats as history. Only the transition exclusions in `lecturer_display.py` are removed, so the tool does not refer to deleted paths. `identity-map.mjs` imports the deleted Publisher identity and is deleted.
- **`LIVE-HOST-CHECKLIST.md`, line 115.** The finding `lp.Block` was hidden only because the line contains the word "transitions", which the transition allowance matched. The current default prefix is `ll.`; the line becomes `ll.Block`.
- **Draft lifecycle contract.** The ownership sentence of `apps/lecturer-app/contracts/drafts/artifact-lifecycle-contract.json` drops "(or a .publisher-owner.json written before the rename)".
- **Leftover folders.** `.publisher-preview` and `.publisher-sessions` folders that a running Publisher created stay on disk. They hold no data that Lecturer needs; nothing deletes them.

## Hexagonal realization

### Migrate from Publisher (Authoring) — remove

- Driving adapter and application entry point: the notice `#publisher-notice` and the section `#publisher-migration` in `apps/lecturer-plugin/index.html`; `PublisherMigrationView` composed in `src/main.js` (import, `publisherMigration` variable, `render`, `detectDuringPreview`, `reset` and construction). All removed.
- Domain rules and application implementation: `src/transition/publisher-migration.js`, `publisher-migration-plan.js`, `publisher-identity.js`, `publisher-migration-view.js`. The folder `src/transition/` is deleted.
- Outbound ports: the transition block of `src/api.js`, per the rule above.
- Driven adapters: Logseq SDK, unchanged for the remaining callers.
- Composition: `src/main.js`, minus the transition call sites. CSS rules used only by the removed markup are deleted from `src/ui.css`.
- Source dependency direction: unchanged. `scripts/architecture-js.mjs` loses `transitionDir`, `isTransition`, `transitionImporter`, the pure-set entries `publisher-migration-plan.js` and `publisher-identity.js`, and the transition negative controls. The other negative controls keep running.
- Runtime flow: Setup opens and Preview changes runs without any Publisher detection.
- Verification: plugin unit tests, `npm run test:architecture`, `npm run build`, the ribbon and Setup live specs; see the matrix.

### Capture snapshot (Publishing) — change

- Entry point: `SnapshotAcquirer._require_publication` in `apps/lecturer-app/app/logseq/snapshot.py` raises `PUBLICATION_TAG_REQUIRED` for every node without the Lecturer publication type. The Publisher branch and the import of `app.transition.publisher_graph` are removed.
- `PUBLISHER_GRAPH_NOT_MIGRATED` leaves `app/authoring/diagnostic_text.py`.
- Tests: `PublisherGraphTransitionTests` in `tests/native/test_snapshot.py` is replaced by one test that a node tagged only with a Publisher publication class reports `PUBLICATION_TAG_REQUIRED`. That test uses a literal ident in test data, which the ident rule of `scripts/architecture.py` does not scan.

### Application start (Publishing composition) — change

- `app/gui.py` and `app/cli.py` no longer call `adopt_publisher_settings`; `gui.py` no longer writes `settings_adoption` to Log.
- `app/transition/publisher_settings.py` and `tests/native/test_publisher_transition.py` are deleted.

### Output locations and retention (Publishing) — change

- `app/artifacts/locations.py`: `read_owner` reads only `OWNER_FILE` (`.lecturer-owner.json`). `adopt_owner` is kept only if `require_owned` still needs it to write a missing Lecturer record for a recognized owner; otherwise `require_owned` returns the path directly. The decision follows the existing location tests.
- `app/artifacts/retention.py`: the preview and session roots are `.lecturer-preview` and `.lecturer-sessions` only.
- `app/transition/publisher_output.py` is deleted.

### Render presentation (Publishing) — change

- `app/renderer/runtime.py`: `publisher-aliases.js` leaves `NAMES`, `OWNED` and the script tags of `stage_runtime_html`.
- `app/renderer/resources/runtime/publisher-aliases.js` is deleted.
- `app/renderer/template_shell.py`: the alias loop and the import of `BASE_TEMPLATE_ALIASES` are removed; `app/transition/publisher_templates.py` is deleted.
- `tests/native/test_presentation_templates.py`: the alias test is replaced by a test that a template extending `publisher/base.html` fails with the existing unknown-template error and that the staged HTML has no `publisher-aliases.js`.
- `tests/e2e/production-specs/transition-publisher-aliases.spec.mjs`, the `test:transition` script and the CI step are deleted.
- `app/transition/__init__.py` is deleted, so the package `app.transition` no longer exists. `scripts/architecture.py` loses `TRANSITION_IMPORTERS`, the transition rule, `app.transition` in `IDENT_OWNERS` and `logseq_publisher_` in `IDENT_LITERAL`.

## Delivery slices and risks

1. **Plugin slice**: Migrate from Publisher, API block, tests, fixtures, live probes, plugin architecture allowances, plugin build.
2. **App slice**: snapshot, settings adoption, output fallback, runtime and template aliases, app tests, app architecture allowances, CI step.
3. **Checks and docs slice**: name check and its test, rename tools, user guide, app README, checklist, draft contract, migration declarations, change-local companion and verification.

Risks:

- **Runtime inputs.** The staged runtime file set changes. If a qualification record, generation fingerprint test or `docs/design-authoring-inputs.current.json` check fails, the record is regenerated with its own existing command, and verification names the command and the changed record. Historical evidence is not rewritten.
- **Migration declarations.** Deleting or changing files that came from the import needs entries in `docs/migration/destination-changes.json`; `npm run migration:check` fails until they are recorded.
- **Concurrent work.** The other session's change `streamline-content-ribbons` edits `src/main.js`, `index.html`-adjacent ribbon files and tests in the main checkout. This change works in its own worktree from `main`; merge conflicts in `src/main.js` are resolved when the second of the two is merged.
- **Rollback**: revert the change; no graph or settings data is written by it.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| Spec deltas in `specs/` | Merge the MODIFIED and REMOVED requirements | `openspec/specs/authoring-setup/spec.md`, `openspec/specs/suite-foundation/spec.md`, `openspec/specs/suite-distribution/spec.md` | `openspec validate --all --strict`; search the merged specs for "Migrate from Publisher" and `PUBLISHER_GRAPH_NOT_MIGRATED` (only REMOVED history in archives may remain) |
| `domain-model-changes.md`, publication mapping | Remove the model section and the glossary row | `openspec/specs/suite-foundation/domain-model.md`; `openspec/system-architecture/glossary.md` | Book build and `docs-check.py` (no broken anchor `#migrate-from-publisher`) |
| `companions/implementation-map.md` | Apply the three row edits | `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Boundaries and composition" | Every module the map names exists; `npm run test:architecture` |
| `openspec/README.md` | Reuse; it names no transition | — | Inspection |
| Catalog `openspec/catalog.json` | Reconcile the change entry as for earlier changes | `openspec/catalog.json` | `closure.py check` |
| User guide, app README, checklist, draft contract | Apply delivery (outside the protected tree) | See "User documentation plan" and "Approach and decisions" | Book build, `docs-check.py`, name check |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Setup without Migrate from Publisher | Plugin unit tests (`npm test` in the plugin workspace); a Setup test asserts that Maintenance has no Publisher entry and that Preview changes runs no Publisher query | Unit level with the fake host |
| Setup in a live graph with Publisher definitions | Live Logseq spec in the isolated harness: open Setup in a graph seeded with Publisher tags, run Preview changes and assert no Publisher notice or section; Install schema leaves Publisher definitions unchanged (existing install spec) | Logseq 2.0.2, the pinned harness version |
| Export of a Publisher-only page | `test_snapshot.py`: `PUBLICATION_TAG_REQUIRED` for a node tagged only with a Publisher publication class, for full and header capture | In-process fake host |
| Settings, owner files, retention | Existing location and retention tests pass; a new test asserts that a folder with only `.publisher-owner.json` is not owned (`read_owner` returns None) | Filesystem in a temporary directory |
| Runtime and template aliases removed | `test_presentation_templates.py`: no `publisher-aliases.js` in staged HTML and the runtime resources; a template extending `publisher/base.html` fails | Real renderer and template shell |
| Production wiring | `npm run check`, `npm test`, the app native test suite, `npm run build`, `npm run test:ribbon` | Local and CI |
| Dependency rules | `npm run test:architecture` with the remaining negative controls; a deliberate `import app.transition.publisher_graph` in a scratch copy fails with a missing-module error | Python and JavaScript production graphs |
| Name acceptance | `python3 scripts/rename/check_names.py` reports 0 findings; `scripts/tests/test_check_names.py` proves that a Publisher name in a former transition path such as `apps/lecturer-plugin/src/transition/x.js` is now reported (negative control) | Whole repository except history and kept terms |
| Migration declarations | `npm run migration:check` | Import manifest and declared changes |
| Specs and docs | `openspec validate --all --strict`, `./scripts/book.sh build`, `docs-check.py --source-only` and full `docs-check.py` | Source and rendered books |
| Release qualification | The release workflow on the merged result, if the user asks for a release candidate | Not part of Apply |

## arc42 views

Reuse the building-block, runtime and deployment views; none describes the transition. Reconcile the glossary row and the implementation map through the mappings above during integration.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Authors installing and connecting Lecturer | `user-doc/README.md`, "Install and connect" | Remove the last sentence of the first paragraph ("If the graph contains content from Logseq Publisher, see …"). Review the whole section for other Publisher references. | Book build, `docs-check.py`, name check |
| Authors who used Logseq Publisher | `user-doc/migrate-from-publisher.md`, `user-doc/SUMMARY.md` | Delete the page and its navigation entry. No current page links to it after the README edit. | `docs-check.py` (no dangling link), rendered navigation |
| Template authors | `apps/lecturer-app/README.md`, line 188 | Delete the alias paragraph; the Lecturer runtime names and events stay in the surrounding paragraphs. | Name check; inspection of the section |
