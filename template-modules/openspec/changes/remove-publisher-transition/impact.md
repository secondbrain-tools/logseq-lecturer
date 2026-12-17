# Impact: Remove the Publisher transition features

## Reviewed baseline

The baseline is `main` at `50d98d0` (2026-12-07), after the archive of `rename-to-logseq-lecturer` in pull request #3. The archived design of that change, section "Transition features (temporary)", isolated each transition feature and named its removal. The current specifications `authoring-setup`, `suite-foundation` and `suite-distribution`, the domain model section "Migrate from Publisher" in `openspec/specs/suite-foundation/domain-model.md`, the glossary and the implementation map rows "Migrate from Publisher", "Capture snapshot (native identity)" and "Publishing transition" describe the current state.

The inventory comes from `python3 scripts/rename/check_names.py --no-transition` on that revision: 876 findings in 43 files, all of them transition code, tests, fixtures, check allowances, CI and the user guide page. A repository search for `remove-publisher-transition`, `transition/` and the transition symbols found the same files plus `scripts/rename/identity-map.mjs`, `scripts/tests/test_check_names.py` and the call sites listed below.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `authoring-setup` | Authoring owns Setup and Migrate from Publisher | Requirement delta | Remove five Migrate from Publisher requirements; Maintenance no longer lists it. |
| `suite-foundation` | Authoring owns Install schema; Publishing owns Capture snapshot | Requirement delta | Remove "Report an unmigrated Publisher graph"; Install schema no longer refers to the removed process. |
| `suite-distribution` | Distribution owns product names, settings location, output ownership across the rename and runtime aliases | Requirement delta | Remove three transition requirements; current text no longer names Publisher. |
| `authoring-ribbons`, `slide-context-formatting`, `neutral-default-theme`, `release-ci` and other specs | No reference to the transition | Unchanged | They use the Lecturer names only. |

## Boundary assessment

| Use case and owner | Entry point and boundary | Ports and adapters | Disposition |
| --- | --- | --- | --- |
| Migrate from Publisher (Authoring) | Setup notice and Maintenance section in `index.html`, `PublisherMigrationView` composed in `src/main.js` | `src/transition/publisher-migration.js`, pure `publisher-migration-plan.js`, `publisher-identity.js`, transition block of `src/api.js` (`namespaceDefinitions`, `readNamespaceUses`, `addTag`, `setPropertyValue`, `removeForeign*`, `foreignEntity`) | Remove. Methods of the transition block that other code also uses stay; the design names the check. |
| Install schema (Authoring) | Setup, `SchemaInstaller` | `src/api.js`, `LECTURER_IDENTITY` | Reuse; only the requirement wording changes. |
| Capture snapshot (Publishing) | `SnapshotAcquirer._require_publication` in `app.logseq.snapshot` | `app.transition.publisher_graph`, diagnostic text in `app.authoring.diagnostic_text` | Remove the call and module; `PUBLICATION_TAG_REQUIRED` remains. |
| Application start (Publishing composition) | `app.gui`, `app.cli` | `app.transition.publisher_settings` | Remove the calls, the Log line and the module. |
| Output locations and retention (Publishing) | `app.artifacts.locations.read_owner`, `adopt_owner`; `app.artifacts.retention.ArtifactRetention` | `app.transition.publisher_output` | Remove the fallback names; keep `OWNER_FILE` and the Lecturer roots. |
| Render presentation (Publishing) | `app.renderer.runtime.stage_runtime_html`, `runtime_resources`; `app.renderer.template_shell` | `resources/runtime/publisher-aliases.js`, `app.transition.publisher_templates` | Remove the file, its name in `NAMES` and `OWNED`, its script tag and the base alias. |

## Model, architecture, and documentation effects

- Domain model: remove the section "Migrate from Publisher" from `openspec/specs/suite-foundation/domain-model.md` (`domain-model-changes.md`).
- Glossary: remove the row "Migrate from Publisher" from `openspec/system-architecture/glossary.md`.
- Implementation map: remove the rows "Migrate from Publisher" and "Publishing transition" and the last sentence of "Capture snapshot (native identity)" (companion `companions/implementation-map.md`).
- Architecture checks: `scripts/architecture.py` (`TRANSITION_IMPORTERS`, `app.transition` in `IDENT_OWNERS`, `logseq_publisher_` in `IDENT_LITERAL`) and `scripts/architecture-js.mjs` (transition directory, pure-set entries and their negative controls).
- Name checks: `scripts/rename/check_names.py` (`TRANSITION_FILES`, `TRANSITION_LINES`, `--no-transition`), its test `scripts/tests/test_check_names.py`, and `scripts/rename/lecturer_display.py` (transition exclusions).
- CI and packages: the `test:transition` step in `.github/workflows/ci.yml` and the script in `apps/lecturer-app/tests/e2e/package.json`.
- Tests and fixtures: five plugin unit tests `tests/transition-publisher-*.test.js`, three live specs `tests/e2e/specs/transition-publisher-*.spec.mjs`, the fixture `tests/fixtures/publisher-identity-0.9.json`, the app test `tests/native/test_publisher_transition.py`, the class `PublisherGraphTransitionTests` in `test_snapshot.py`, the alias test in `test_presentation_templates.py` and `tests/e2e/production-specs/transition-publisher-aliases.spec.mjs`.
- Plugin build output `apps/lecturer-plugin/dist/` is rebuilt.
- Migration declarations: `docs/migration/destination-changes.json` must record deleted and changed imported files; `npm run migration:check` detects omissions.
- Current descriptive text: `apps/lecturer-app/README.md` (alias paragraph), `apps/lecturer-app/contracts/drafts/artifact-lifecycle-contract.json` (ownership sentence) and `apps/lecturer-plugin/docs/LIVE-HOST-CHECKLIST.md` (the finding is the tag title `lp.Block`; the design decides it).
- Runtime inputs: removing `publisher-aliases.js` changes the staged runtime files. `apps/lecturer-app/docs/design-authoring-inputs.current.json` lists it as a migration baseline input; generation fingerprints and template qualification records may depend on the runtime file set.

Kept, with reason: the build "publisher" of Publishing and the `.publisher/` metadata folder of output roots are domain terms on the keep-list of the name check, not product names. Historical records keep their wording.

## arc42 impact

The handbook pages under `openspec/system-architecture/` describe no transition feature, except the glossary row above. The building-block and runtime views can be reused. `goals-and-stakeholders.md` uses "Publishers" for the people who produce output, a kept domain term.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Authors who used Logseq Publisher | `user-doc/migrate-from-publisher.md`, linked from `user-doc/SUMMARY.md` and the install section of `user-doc/README.md` | Remove the page, its navigation entry and the README sentence. The procedure no longer exists in the product. |
| Authors installing Lecturer | Install section of `user-doc/README.md` | Update the paragraph so that it ends after the install steps; no other unit references the migration. |
| Template authors | `apps/lecturer-app/README.md`, alias paragraph | Remove the paragraph; the Lecturer runtime names stay documented in the same section. |

## Slide reference impact

- `openspec/changes/remove-publisher-transition/specs/suite-foundation/spec.md` no-impact — The delta changes Install schema wording and removes the unmigrated-graph diagnostic; presentation eligibility and Slide references are untouched.
- `apps/lecturer-app/app/logseq/snapshot.py` no-impact — Only the Publisher branch of the publication tag check is removed; slide reference capture and presentation eligibility are unchanged.
- `apps/lecturer-plugin/src/main.js` no-impact — Only the Migrate from Publisher call sites are removed; the presentation visibility and reference controls are unchanged.
- `apps/lecturer-plugin/src/api.js` no-impact — Only methods used by Migrate from Publisher are removed; reads and writes of presentation and Slide reference fields are unchanged.
- `.github/workflows/ci.yml` no-impact — Only the Publisher alias step is removed; the presentation and Slide reference checks keep running.
