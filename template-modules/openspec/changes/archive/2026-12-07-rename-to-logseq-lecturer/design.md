# Design: rename-to-logseq-lecturer

## Approach and decisions

The rename runs as one coordinated change on a branch cut after the four active
changes are archived or rebased (proposal). It has four parts:

1. **One-time native identity rewrite.** One parameterized identity function
   produces both the Publisher and the Lecturer identities. The authoring contract
   files are rewritten in place under the Lecturer namespace before the first
   publication. The product is unpublished, so no historical chain is kept and no
   ADR is needed (user decision 2026-12-05); ADR-suite-011 is unchanged.
2. **Migrate from Publisher** in the plugin: a pure migration planner, an
   application module and a small extension of the SDK port.
3. **Publishing reads one namespace.** The app derives every native ident from the
   packaged contract's `pluginId` instead of hard-coded literals, and reports
   `PUBLISHER_GRAPH_NOT_MIGRATED` for Publisher-only nodes.
4. **Mechanical rename** of folders, packages, scripts, CI, display text and current
   documentation, with explicit keep-lists for domain terms and history.

The product version becomes the next minor version, 0.10.0, unless the maintainer
chooses another number before Apply. Release qualification starts from scratch for
the renamed artifacts.

### Names kept on purpose

| Kept | Reason |
| --- | --- |
| `GenerationPublisher`, `DirectPublisher`, `app.artifacts.publisher`, all `publication` / `publish` symbols | Domain role (publishes a build), Publishing context language. |
| Field key `source_publisher` | Publishing house of a cited source. Only its API-key prefix changes. |
| Seed `publisher:web-source:` in `app/authoring/sources.py` | Renaming changes derived web-source IDs and output identity. |
| `PublisherDeck`, `PublisherSession`, `PublisherContentFit` | Aliases next to the new `Lecturer*` objects (suite-distribution delta). |
| `.publisher-owner.json` (read only) | Ownership of existing output locations (ADR-suite-009). |
| Archived changes, `*-history.md`, `FIX-*`, `UPGRADE-*`, `docs/migration/**` evidence, frozen Publisher contracts under `history/` | Historical records; bytes are preserved. |
| `urn:logseq-publisher:migration-fixture:v1:` in `tests/e2e/native-schema.mjs` | Identifies historical fixtures; a new `…lecturer…` namespace is added for new fixtures. |

### Names changed (product meaning)

Plugin: `PLUGIN_ID`, `KEY_PREFIX`, UUID namespace, default prefix `lp.` → `ll.`
(`src/setup-status.js`, `src/startup.js`, `src/main.js`, `src/installer.js`,
`src/ribbon-model.js`, regex example in `src/model.js`), `package.json`
(`name`, `logseq.id`, `logseq.title`), command and menu labels, `publisherOnly`,
`assessPublisherOnlyNode`, `nativePublisherOnly`, `publisherSuppressed`,
`publisherGraphs` (store key), `__logseqPublisher*` globals, provideStyle key,
download file names, localStorage key. CSS prefix `lp-` / `data-lp-*` becomes
`ll-` / `data-ll-*` (not persisted).

App: `pyproject.toml` name and script, `cli.py` `prog`, `gui.py` title, version
lookup and frame symbols, `config.py` settings directory, `diagnostic_text.py`,
`publisher_defaults` → `lecturer_defaults`, housekeeping dot-directories
(`.lecturer-sessions`, `.lecturer-preview`, `.lecturer-resource-cache`),
`PUBLISHER_RUNTIME_OWNER` and test environment variables (`LECTURER_*`),
`data-publisher-*` attributes (runtime reads both during the alias period).

### Transition features (temporary)

The product is unpublished, so the transition serves only the user's own graphs,
settings and templates. Every transition feature is isolated so that the follow-up
change `remove-publisher-transition` can delete it without touching the rest:

| Transition feature | Isolated location | Removal in the follow-up change |
| --- | --- | --- |
| Migrate from Publisher (detection, review, migrate, verify, remove old definitions) | `src/transition/publisher-migration.js`, `src/transition/publisher-migration-plan.js`, `PUBLISHER_IDENTITY` in `src/transition/publisher-identity.js`, one Setup section | delete modules and Setup section; remove the `authoring-setup` requirements |
| Unmigrated-graph diagnostic | `app/transition/publisher_graph.py`, called from `app.authoring.boundary` | delete module, code and call; remove the `suite-foundation` requirement |
| Settings adoption | `app/transition/publisher_settings.py`, called from the composition roots | delete module and calls; remove the requirement |
| Owner-file fallback and stale housekeeping cleanup | `app/transition/publisher_output.py`, called from `locations.py` and `retention.py` | delete module and calls; remove the requirement |
| `Publisher*` runtime aliases and `data-publisher-*` reading | `app/renderer/resources/runtime/publisher-aliases.js`, included by the runtime entry; browser test `tests/e2e/production-specs/transition-publisher-aliases.spec.mjs`, run by the `test:transition` script of the app E2E package and its CI step | delete file, include, test, script and CI step; remove the requirement |

Rules: production code outside these locations does not import them except at the
named call sites; `scripts/architecture.py` and `scripts/architecture-js.mjs` list
the transition modules and reject any other importer (negative control).
`scripts/rename/check_names.py` allows `publisher` names only inside the transition
modules, the keep-list and history. The follow-up change is proposed with an empty
transition check as its acceptance: after removal, the name check runs without the
transition allowance.

## Hexagonal realization

### Install schema (Authoring) — change

- Driving adapter and entry point: Setup view in `src/main.js` → `SchemaInstaller`
  (`src/installer.js`), unchanged.
- Domain rules: `src/model.js` gains `nativeIdentity({namespace, keyPrefix, uuidNamespace})`;
  `LECTURER_IDENTITY` is its production instance; the temporary `PUBLISHER_IDENTITY` instance lives in `src/transition/publisher-identity.js`. Every existing
  caller uses `LECTURER_IDENTITY`. `assertOwned` checks the Lecturer namespace.
- Outbound port: `src/api.js` (SDK API module), reused.
- Composition: `src/main.js`, unchanged.
- Source dependency direction: model ← installer ← main; model stays pure.
- Verification: existing installer tests with the renamed identities; new unit test
  that both identity instances reproduce the frozen Publisher UUIDs and the new
  Lecturer UUIDs from the contracts.

### Migrate from Publisher (Authoring) — create

- Driving adapter: Setup Maintenance section and notice (`src/main.js`, `src/ui/*`).
- Application entry point: `src/transition/publisher-migration.js` — `detectPublisherData`,
  `reviewMigration`, `migrate`, `verifyMigration`, `removePublisherDefinitions`.
- Domain rules: `src/transition/publisher-migration-plan.js` (pure) — given Publisher rows, Lecturer rows,
  both identity instances and the schema, returns copy operations, skipped equal
  values, conflicts and target prefix. Added to the pure set in
  `scripts/architecture-js.mjs` with direct, re-export and dynamic-import negative
  controls.
- Outbound port: `src/api.js` gains `readNamespaceUses(identity, …)` (DataScript,
  read-only, any namespace), `addTag`, `setPropertyValue` for owned definitions, and
  `removeForeignDefinitions(identity, …)` subject to the probe below.
- Driven adapter: Logseq SDK (`logseq.DB.datascriptQuery`, `logseq.Editor.*`).
- Progress, deadlines and stopped state reuse the Install / update reporter
  (`src/report.js`) and checkpoint store (`src/store.js`, new `migration` entry).
- Runtime flow: detect (read) → review (read, plan) → confirm → write in batches per
  node with progress → verify (read, compare) → Completed / Stopped. Every write is
  idempotent; a restart recomputes the plan from the graph, so no write journal is
  needed. No rollback: Publisher data is never changed, so the old state remains
  usable and the Lecturer values can be repaired by repeating the run.
- Verification: unit tests of `publisher-migration-plan.js` (copy, skip-equal, conflicts,
  custom prefix, choices, references, cardinality many); application tests against
  the fake SDK; one live-host E2E in `apps/lecturer-plugin/tests/e2e` that installs
  Publisher 0.9.0 data from a captured fixture, migrates, verifies and exports
  through the app.

**Probe (first Apply slice, blocks the migration slices).** Against Logseq DB 2.0.x
and 2.1.x confirm: (a) DataScript reads of `:plugin.property.logseq-publisher/*`
from the Lecturer plugin; (b) write throughput for 1,000 values; (c) whether
`logseq.Editor` can remove property and class entities of another namespace.
Fallback for (c): "Remove Publisher definitions" is not offered; Setup and the user
guide direct the author to run Uninstall unused schema in the Publisher 0.9.x plugin
after removing the Publisher tags from nodes. Fallback for (b): batch size and
progress granularity are tuned; no behavior change. A failure of (a) stops the
change and returns to planning.

### Plugin-local settings (Authoring) — change

Logseq stores plugin settings per plugin ID, so the Lecturer plugin cannot read
`publisherGraphs`. No settings transfer is attempted: Setup shows "Not checked on
this device" in a migrated graph, and Verify stored schema establishes the
checkpoint. The tag prefix is read from the Publisher tag titles during the review.
The operation history in localStorage starts empty.

### Capture snapshot (Publishing) — change

- Entry points: `app.ui.ui_calls.UiCalls`, `app.cli.main`, unchanged.
- Domain rule: new `app/logseq/native_identity.py` (core, pure) —
  `NativeNamespace.from_contract(contract)` with `property_ident(api_key)`,
  `class_ident(...)`, `owns(attribute)`; `PUBLISHER_NAMESPACE` constant used only for
  the unmigrated-graph check.
- Adapters changed to use it: `app/logseq/snapshot.py`, `decoding.py`,
  `repository.py`, `assets.py`; consumers `app/authoring/native_adapter.py`,
  `planner.py`, `boundary.py` (`removeprefix`), `app/watcher/page_monitor.py`,
  `app/gui.py`.
- Diagnostic: `PUBLISHER_GRAPH_NOT_MIGRATED` added to the code catalog and
  `app/authoring/diagnostic_text.py`; raised by `app.authoring.boundary` when a
  requested node has the Publisher publication class and no Lecturer class.
- Source dependency: adapters → `native_identity` (core); `scripts/architecture.py`
  classifies the new module as core. A new negative fixture rejects a literal
  `:plugin.property.` prefix in `app/logseq/**` and `app/authoring/**` outside
  `native_identity.py` (text rule in the architecture check).
- Verification: unit tests for `native_identity`; existing snapshot/decoding tests
  on rewritten fixtures; a boundary test for the new diagnostic.

### Machine-local data (Publishing) — change

`app/config.py` gains `settings_dir()` (Lecturer path) and
`adopt_publisher_settings()`, called once by the composition roots (`gui.py`,
`cli.py`) before configuration is loaded. It copies `config.yaml`, `state.json` and
`artifacts/` from the Publisher directory when the Lecturer directory is absent; the
Chromium profile is not copied. `app/artifacts/locations.py` reads
`.lecturer-owner.json` first and `.publisher-owner.json` second and writes only the
Lecturer name. Retention (`app/artifacts/retention.py`) removes stale
`.publisher-sessions` / `.publisher-preview` directories it owns, using the same
ownership checks as today.

### Presentation runtime (Publishing) — change

Runtime JS in `app/renderer/resources/runtime/` defines `LecturerDeck`,
`LecturerSession`, `LecturerContentFit` and assigns the `Publisher*` names to the same
objects; `data-lecturer-*` attributes are written, and readers accept both prefixes.
Built-in templates and artifacts switch to the new names. The Preview shell
(`app/presentation/native_preview.py`) uses `LecturerDeck`.

### Distribution and foundation checks — change

`git mv apps/publisher apps/lecturer-app` and `git mv apps/logseq-plugin
apps/lecturer-plugin`; root `package.json` (`name: logseq-lecturer`, workspaces,
`dev:app` / `dev:plugin` scripts); `scripts/suite.py`, `release.py`, `appimage.py`
(`Lecturer.AppDir`, `lecturer.desktop`, `Name=Logseq Lecturer`, `lecturer.svg`),
`installed_smoke.py`, `builtin_inventory.py`, `contracts-check.mjs`,
`architecture.py`, `architecture-js.mjs` (including the negative control path),
`slide-reference-impact-paths.json`, `.github/workflows/ci.yml`, `release.yml`,
`book*.toml` if they reference app paths, `.gitattributes`, `.gitignore`. The
release checker rejects old asset names. `npm run version:sync` sets 0.10.0.

## One-time contract rewrite

`scripts/rename/rewrite-contracts.mjs` rewrites every authoring contract file in
place: the frozen base, each extension in the runtime manifest, the producer
projections in `apps/lecturer-plugin/docs/`, the drafts and `integration-matrix.json`.
It changes only `pluginId`, `apiKey` prefixes, tag and choice UUIDs (UUID namespace
`urn:logseq-lecturer:schema`) and schema `$id` URNs. Field keys, types, cardinality,
choices, statuses including retired fields, scopes, layer order and operations stay
as they are. The freeze fingerprints that `npm run contracts:check` reproduces are
recomputed once by the same script. The existing contract rules, including the
ADR-suite-011 identity rule, apply unchanged afterwards. The script is run once in
Apply and then removed; its run is recorded in `verification.md`.

## Test fixtures

`scripts/rename/rewrite_fixtures.py` rewrites the 22 content-addressed captures in
`tests/fixtures/logseq2/` with the native identity mapping, recomputes their hashes,
renames their directories and updates `manifest.json`, `generated-manifest.json` and
`source-manifest.json`; `verify_fixtures.py` must pass afterwards. Because class
idents are derived by the host from tag titles, one 2.0.2 capture and one
generated capture are re-captured from a real host with the Lecturer plugin and
compared with their rewritten counterparts; a difference other than timestamps
stops the slice. Plugin unit fixtures (37 files) are updated by the same mapping.
The script stays in the repository as the record of the rewrite.

## Apply refinements (2026-12-05)

These refinements replace the corresponding statements above where they differ.

1. **Contract freeze.** The archived freeze cannot be recomputed in place:
   `sync_contracts.py` reproduces the frozen drafts from the archived input snapshot,
   and the inheritance audit rejects any identity change. User decision 2026-12-05
   (option B): capture new inputs with `baseline.py --capture-current`, record the new
   gate `docs/migration/evidence/LR-01/result.json` with `identityRewrite` and the
   inherited M1-07 freeze, select it through `tests/e2e/input-baseline.json`
   (`gate`), regenerate the packaged contracts with `sync_contracts.py --sync`, and
   requalify all renderer receipts. The old freeze and evidence stay unchanged as
   history. The capture pins plugin and app sources, and the E2E harness refuses a
   plugin that differs from it, so the re-freeze runs after all code changes.
2. **Contract content.** The rewrite was performed by `scripts/rename/lecturer_rename.py`
   (identities) and `scripts/rename/lecturer_display.py` (wording) instead of a
   separate `rewrite-contracts.mjs`. Besides identities, the product wording in help
   texts, the defaults level `publisher` (now `lecturer`), the occurrence anchor seed
   `logseq-lecturer-occurrence-v1` and the Typst theme binding `lecturer-theme`
   changed. Field keys, types, cardinality, choices and statuses are unchanged.
   Generated anchors therefore change once; outputs are regenerated.
3. **App namespace.** `app/logseq/native_identity.py` holds the namespace as
   constants; a test binds them to the packaged contract's `pluginId` and `apiKey`
   values, because the core module may not import the contract loader. The
   literal-ident rule in `scripts/architecture.py` covers every app module.
4. **Fixtures.** Only the selected captures (`manifest.json`, `generated-manifest.json`,
   `source-manifest.json`) were rewritten, into new content-addressed directories.
   The earlier capture directories stay unchanged because the import evidence lists
   them. Lecturer copies of the M0-02 and M1-01 reports that tests read are in
   `tests/fixtures/logseq2/derived/`.
5. **Unmigrated graph.** `app.logseq.snapshot` raises `PUBLISHER_GRAPH_NOT_MIGRATED`
   at its publication-type check, where the requested node's tags are read, instead
   of `app.authoring.boundary`.
6. **Housekeeping.** Publisher preview and session roots are read for active leases
   so that a running Publisher preview keeps protecting its generations; they are
   not deleted. A new transition module `app/transition/publisher_templates.py` keeps
   `publisher/base.html` as an alias of `lecturer/base.html`.
7. **Selection type.** The app selection type "Publisher Group" is now
   "Publication Group"; settings adoption maps the stored value.
8. **Further names kept.** `UNKNOWN_PUBLISHER_FIELD` (named by ADR-suite-011); the
   historical `publisher.*` property aliases and the runtime parameter keys of the
   template-module runtimes; the configuration keys `publisher-enabled-runtimes` and
   `publisher-last-activation` read for backward compatibility; the repository key
   `publisher` in input capture manifests (evidence format); `PublisherID` in vendored
   highlight.js; versioned plugin documents (`*-0.x.y.md`).
9. **Probe.** The host probe stays as the transition spec
   `tests/e2e/specs/transition-publisher-namespace-probe.spec.mjs`.
10. **Migrate from Publisher details.** These points refine the migration design above:
    - Removal runs in two stages, each behind its own blocker check. The first stage
      clears Publisher tags and values from migrated nodes. The second stage then
      removes the Publisher definitions.
    - A tag-title conflict ignores the Publisher tag with the same key. Migrate gives
      Lecturer tags the titles of the Publisher tags, with `lp.` replaced by `ll.`.
    - The verify step is labeled "Verify the migration".
    - Publisher definitions outside the schema are not migrated.
    - The tag prefix and custom tag titles are derived from the Publisher tags in the
      graph. The Publisher plugin's own plugin-local settings are not read.
    - Detection results stay in memory only.
    - The start-value hook may fill empty fields.
    - The view module also lives in `src/transition/`. `scripts/check.mjs` does not
      syntax-check `src/transition/`; the unit tests and the build cover it.
    - Whether Logseq accepts the same class title in two namespaces is not settled.
      The live-host E2E (task 4.4) uses the default prefixes, so the Publisher and
      Lecturer tag titles differ there.
11. **Requalification.** These points refine how the receipts are requalified:
    - The runtime uses the first receipt that matches a capability claim.
      `vendor_qualifications.py --name NAME --report PATH` therefore seals one checked
      report and places its receipt first. Earlier receipts stay in place.
    - Suite Default is requalified with `proof_templates.py --template suite-default`
      (receipt `lecturer-rename-*`).
    - The five-template receipt (`templates-*`) covers templates that are no longer
      shipped. It is neither rerun nor removed, and it never matches.
    - The behavior and generated receipts name the renamed artifact
      `lecturer-native-inputs`. They were requalified with the live input-qualification
      spec on Logseq 2.0.2, with draw.io 32.6.1 and Playwright's headless shell 1208.
    - That run exposed a defect that predates this change: draw.io chooses its export
      format from the output file name, so the document derivative `diagram.pdf`
      received a PDF instead of an SVG. `app/media/converters.py` now exports to an
      `.svg` name first; `test_svg_pdf.py` covers it with a fake draw.io that behaves
      this way. The fix changes no contract. It was made after the LR-01 capture, so the
      LR-01 snapshot holds the earlier converter; the receipts were sealed afterwards.
    - Two harness fixes came out of this work. The app E2E harness sizes and shows the
      host window before it creates a graph, as the plugin harness does. It also creates
      its tags with the `ll.` prefix; `check_names.py` now catches the `` `lp.${…}` `` form.
    - `scripts/suite.py contracts-check` maps historical import targets through
      `renamedPrefixes`, as `migration_check.py` does.

12. **Live migration test (task 4.4).** The live-host E2E
    `apps/lecturer-plugin/tests/e2e/specs/transition-publisher-migration.spec.mjs`
    loads the Publisher 0.9 plugin and app from commit `382d1c1` next to Lecturer on
    Logseq 2.0.2. It exposed these points, all fixed in transition code or the harness:
    - The Publisher app runs in a dependency-only environment built from its own
      `uv.lock`. The development environment carries an editable Lecturer install
      whose path hook reaches the Publisher compiler worker process.
    - A schema install takes about 13 minutes per plugin when both plugins are loaded,
      so the test waits up to 40 minutes for each.
    - The removal blocker check accepts the bare attribute names `tags` and `refs` that
      Logseq 2.0.2 returns for `:block/*` attributes in query rows. Before the fix, the
      check counted the migrated nodes' own tag uses as blockers.
    - Logseq 2.0.2 does not remove a node value while its property has a native default
      (Publisher Structure, default *Chapters and slides*). The removal therefore first
      clears the native defaults of the Publisher properties through the transition
      port method `clearForeignDefault`, and then removes the values.
    - When a migration or removal stops, Setup keeps the "Stopped at: <step>" result.
      Before the fix, the generic error handler replaced it with the bare error text;
      the view now marks the error as shown (`resultShown`).
    - The test follows the user guide: it removes the Publisher plugin before it
      removes the Publisher definitions. The first slide carries the Title Slide start
      value, whose Visibility defaults to Presentation only, so the test checks that
      slide in the presentation and the other content in the document.

13. **Removal check on a graph with real content (2026-12-06).** On a migrated copy
    of a graph with 1,639 Publisher nodes, "Check what blocks removal" reported 195
    uses, although no content of the author used a Publisher definition. The test
    graph of refinement 12 had neither images nor number values nor a visited tag
    page, so it did not show this. A host probe on Logseq 2.0.2
    (`tests/e2e/specs/transition-publisher-removal-probe.spec.mjs`, evidence
    `evidence/removal-probe-2.0.2.json`) established the following host behavior,
    and the check now follows it:
    - The use query `[?e ?a ?v]` by entity ID also returns plain numbers that equal
      an entity ID, for example an image width or the number of a number value. The
      host pulls a reference as an entity and a scalar as a plain value. The port
      method `usage` in `src/api.js` therefore pulls the source entities and keeps
      only reference rows (`referenceRows`). A row whose source or attribute cannot
      be read back stays, so an unknown shape still blocks. This also corrects
      Uninstall unused schema, which uses the same port method. Filtering by the
      attribute's declared value type inside the query was not chosen, because a
      reference attribute that the host does not declare this way would be dropped
      without notice.
    - The host keeps the value of a number field in a value block on the page of its
      property and shares it between nodes. It deletes the block when the last node
      value is removed, and with the property.
    - The host creates a table view for a tag page or property page when the page is
      opened, and deletes the view with that page.
    - `hostManagedEntities` in `src/transition/publisher-migration-plan.js` names
      these two kinds: an entity that was created from a Publisher property and has
      that property as its parent, and an entity that is a view for a Publisher tag
      or property. `removalBlockers` treats them as Publisher data in both checks.
      The removal itself is unchanged, because the host deletes them.
    - Still blocking: content on a schema page that the host did not create from the
      property, a view of another page that uses a Publisher field, and a node that
      was not migrated and holds a Publisher value. A reference to a value block
      arises through its field and is covered by the last case; the check does not
      query references to value blocks separately.
    - The live migration test now carries a slide outside the Publication with a
      number value that equals the entity ID of a Publisher tag, and opens that tag's
      page before the migration.

14. **Both plugins on a migrated page (2026-12-06).** The first run of the live
    migration test with the fixture of refinement 13 froze the Logseq window right
    after the migration. That run was the first that displayed a migrated page
    while the Publisher 0.9 plugin and the Lecturer plugin were both loaded; the
    earlier runs created the Publication without opening its page. A browser trace
    of the reopened graph (`evidence/coexistence-freeze-2.0.2.json`) shows the
    cause. After the migration a block carries a Publisher tag and a Lecturer tag,
    so both plugins show a header on it. Each plugin required its header to be the
    first child of the block element and moved it there when it was not. The
    mutation observers of the two plugins therefore answered each other without
    end inside one microtask run, and the window answered nothing else. The same
    holds for the fallback hint of an app component, which each plugin required
    directly before the child area.
    - The Publisher 0.9 plugin is released and stays as it is. Lecturer no longer
      competes for the position. `headerPlaced` and `placedBefore` in
      `src/outline-host.js` accept the header anywhere above the native block
      content and the hint anywhere between the block content and the child area.
      The native parts of a block element on Logseq 2.0.2 are
      `.block-main-container`, `.ls-block-content-indent` and
      `.block-children-container`. A block element without a known native part
      keeps the first-child rule.
    - The rule names no Publisher element. It holds for any other extension that
      places an element at the same position, so it is part of the outline
      controls and not a transition feature.
    - `tests/outline-placement.test.js` covers the rules with negative controls and
      lets Lecturer and an extension with the strict rule answer each other: they
      come to rest within two rounds, while two strict extensions never do.
    - The live migration test now checks, after the migration and before the
      export, that the window still answers and that the migrated slide shows both
      headers. It opens the Publication page only for this check and keeps the home
      page open otherwise, because an authored page that stays open slows the
      schema installations beyond the limits of the test. The harness bounds its
      failure diagnostic to 30 seconds, because a frozen window had kept the failed
      run open.
    - The user guide tells the author to remove the Publisher plugin after the
      migration. This refinement covers the time between the two steps.

## Delivery slices and risks

1. Probe (blocks 3).
2. Identity function, one-time contract rewrite, app `native_identity`, fixture rewrite,
   folder/package rename, display names — the codebase builds and all existing checks
   pass under the new names; no migration yet.
3. Migrate from Publisher with tests and live-host E2E.
4. Unmigrated-graph diagnostic, settings adoption, ownership fallback, runtime
   aliases.
5. Documentation and evidence.

Risks: merge conflicts (mitigated by sequencing after active changes); host API
limits (probe); fixture drift (re-capture comparison); users installing both
plugins long-term (user guide says to remove Publisher after migration). Rollback:
before migration, authors can keep using Publisher 0.9.x; Migrate from Publisher
does not change Publisher data, so reinstalling Publisher 0.9.x restores the old
setup until "Remove Publisher definitions" has run.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| Spec deltas in `specs/` | Merge at integration | `openspec/specs/authoring-setup/spec.md`, `suite-distribution/spec.md`, `suite-foundation/spec.md` | strict validate |
| Product-name wording in other specs (`neutral-default-theme`, `slide-context-formatting`, `authoring-ribbons`, `presentation-*`, `slide-content-fitting`, `media-sizing`, `document-heading-numbering`, `interactive-app-components`, purpose of `authoring-setup` and `suite-distribution`) | Replace Publisher (product) by Lecturer / Logseq Lecturer; keep domain terms | same files | grep keep-list review, strict validate |
| Model mapping | see `domain-model-changes.md` | `openspec/specs/suite-foundation/domain-model.md`, `openspec/system-architecture/glossary.md` | mdBook build, link check |
| `openspec/specs/suite-foundation/architecture/implementation-map.md` | Replace `apps/publisher` / `apps/logseq-plugin` paths; add rows for Migrate from Publisher and `native_identity` | same file | link and path existence check |
| `contracts/README.md` | Replace paths and the plugin namespace in the text | same file (outside protected tree; Apply) | docs-check |
| `openspec/README.md` | Product name and title | same file at integration | docs-check |
| `openspec/system-architecture/*.md` pages listed in impact | Apply: names, paths, asset names in `deployment.md` | same files | `./scripts/book.sh build`, `docs-check.py` |
| `book-builder.toml`, `book.*.toml` titles | Book titles "Logseq Lecturer …" | same files | book build |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Identity instances reproduce historical and new UUIDs | plugin unit test against both contract bases | deterministic |
| Contract rewrite changed identities only | `npm run contracts:check` with recomputed fingerprints, plus a one-time diff in the rewrite script that every non-identity property is unchanged | all fields, choices, retired fields |
| Migration plan (copy, skip-equal, conflicts, prefix, choices, refs, many) | plugin unit tests of `publisher-migration-plan.js` | pure |
| Migration application flow, stop and repeat | plugin tests with the fake SDK (`tests/`) | no host timing |
| Real host behavior and throughput | probe and live-host E2E on Logseq 2.0.2 and 2.1.x | needs a desktop host; recorded in verification.md |
| App reads only Lecturer namespace; diagnostic for Publisher-only node | Python unit and boundary tests on rewritten fixtures | — |
| Settings adoption and owner-file fallback | Python tests with temporary home and output directories | Linux paths; Windows/macOS paths by unit test of `settings_dir()` only |
| Runtime aliases | browser test `transition-publisher-aliases.spec.mjs` in Chromium: a generated deck rewritten to `data-publisher-*` attributes and `publisher-*` listeners; `PublisherDeck === LecturerDeck` | `LecturerSession` exists only with a session context, so the static deck checks the alias getter, not a session object |
| Architecture rules after the folder move | `npm run test:architecture`; negative controls updated to new paths still fail; new literal-ident rule rejects a fixture | static resolution limits as documented |
| No product-name leftovers in current sources | `scripts/rename/check_names.py`: fails on `publisher` (case-insensitive) outside the keep-list and history paths | review keep-list changes |
| Packaging | `npm run build`, `npm run release:check`, installed smoke on wheel and AppImage | full qualification is a separate release step |
| Fixtures | `verify_fixtures.py` and re-capture comparison | — |

## arc42 views

Use the publication mapping above. No new diagram; `runtime.md` links Migrate from
Publisher to its requirement.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Existing Publisher users upgrading | `user-doc/README.md`, `SUMMARY.md`; no upgrade page exists | Create `user-doc/migrate-from-publisher.md`: back up the graph (warning at the step), install Lecturer plugin and app, Install schema, Review migration, Migrate now, check an export, remove the Publisher plugin, optionally remove Publisher definitions (or the fallback route). Link from README and SUMMARY. | whole-page review; procedure tested on the live-host E2E graph; docs-check |
| New users installing | `user-doc/README.md`, `releases.md` | Update names, plugin ID, asset names, CLI | docs-check; asset names match `release.py` |
| Template authors | `user-doc/themes.md`, `app-components.md`, `apps/lecturer-app/MODULAR_TEMPLATES.md` | `LecturerDeck` with alias note | example code runs in the runtime test |
| Authors using defaults and contents | `defaults.md`, `presentation-contents.md` | names and default prefix `ll.` | whole-unit review |
| Developers | root `README.md`, `apps/*/README.md`, plugin `docs/ARCHITECTURE.md`, `RIBBON.md`, `TESTING.md`, `LIVE-HOST-CHECKLIST.md`, `TEMPLATE_MONITORING.md` | names, paths, commands | docs-check; commands run |
