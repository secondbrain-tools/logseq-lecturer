# Impact: rename-to-logseq-lecturer

## Reviewed baseline

- Repository revision `382d1c1` (main, clean). Baseline specs under `openspec/specs/`,
  `openspec/specs/suite-foundation/domain-model.md`, ADR-suite-001 … ADR-suite-011,
  the maintained implementation map
  `openspec/specs/suite-foundation/architecture/implementation-map.md` and
  `contracts/README.md`.
- Precedent: archived change `2026-12-02-align-product-display-names`, which
  introduced the current display names and explicitly preserved technical identities.
- Active changes that overlap almost every touched file:
  `accelerate-generation-and-preview`, `default-title-slides-to-presentation`,
  `refresh-auto-preview-before-pdf`, `verify-paired-development-builds`. The user
  decided that this change is applied only after they are archived or rebased.
- Evidence gap: host behavior for bulk value writes and for removing definitions of
  another plugin namespace is not verified (see design, probe slice).

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `suite-distribution` | owner of product names and release assets | Contract delta | "Distinguish component display names" is replaced; release asset names change. |
| `authoring-setup` | owner of Setup behavior | Contract delta | Adds "Migrate from Publisher"; panel and command labels and the default prefix change in requirements and scenarios. |
| `suite-foundation` | owner of Install schema and Capture snapshot | Contract delta | Install schema names the Lecturer namespace; Capture snapshot rejects a graph with only Publisher definitions with a diagnostic. |
| `suite-release-ci` | consumer of artifact names | Implementation only | Requirement text is name-neutral; workflows and scripts change. |
| `authoring-ribbons`, `slide-context-formatting`, `neutral-default-theme`, `presentation-contents`, `presentation-selection`, `slide-content-fitting`, `media-sizing`, `document-heading-numbering`, `interactive-app-components` | mention "Publisher" as the subject of obligations | Wording reconciliation at integration, no obligation change | The obligations are unchanged; "Publisher" there means the app or plugin. Integration replaces the product name in the merged text (design, publication mapping). No delta files are created for wording only. |
| Authoring contract chain (`apps/logseq-plugin/docs/*.json`, `apps/publisher/app/contracts/*.json`, `apps/publisher/contracts/drafts/*.json`) | Authoring → Publishing contract | Contract change, one-time in-place rewrite | `apiKey` values, `pluginId`, tag/choice UUIDs and `$id` URNs change. The product is unpublished, so the files are rewritten in place with updated freeze fingerprints; no ADR (user decision 2026-12-05). |

## Boundary assessment

- **Install schema (Authoring).** Entry: Setup in `src/main.js` → `SchemaInstaller`
  (`src/installer.js`). Ports: SDK API module `src/api.js`. Change: identity
  constants in `src/model.js` only; ownership guards keep working against the new ID.
  Reuse otherwise.
- **Migrate from Publisher (Authoring, new use case).** Entry: Setup Maintenance.
  Application: new `src/transition/publisher-migration.js` (review, apply, verify; temporary, design Transition features). Port: existing
  `src/api.js` extended with read-only queries for foreign-namespace entities and
  with value/tag writes for owned entities. Adapter: Logseq SDK. Create.
- **Plugin-local settings (Authoring).** Port: `src/store.js`. Change: read the
  Publisher settings once when the Lecturer settings are empty, where the host
  exposes them; otherwise Setup starts with the defaults.
- **Capture snapshot (Publishing).** Entry: `app.ui.ui_calls.UiCalls`, `app.cli.main`.
  Adapters `app.logseq.snapshot`, `decoding`, `repository`, `assets`; consumers
  `app.authoring.native_adapter`, `planner`, `boundary`, `app.watcher.page_monitor`,
  `app.gui`. Change: derive the ident prefix from the packaged contract's
  `pluginId` instead of eleven hard-coded literals; add the unmigrated-graph diagnostic.
- **App configuration and output housekeeping (Publishing).** `app/config.py`
  (`~/.config/logseq-publisher`), `.publisher-sessions`, `.publisher-preview`,
  `.publisher-resource-cache`, `.publisher-owner.json`. Change with a read fallback
  (design). `.publisher-owner.json` identifies existing output ownership (ADR-suite-009),
  so the app reads both names and writes the new one.
- **Reveal runtime API (Publishing).** `window.PublisherDeck`, `PublisherSession`,
  `PublisherContentFit`, `data-publisher-*`. Built-in and custom templates use them.
  Change: new `Lecturer*` names with the old names kept as aliases.
- **Distribution (Suite).** `scripts/suite.py`, `release.py`, `appimage.py`,
  `installed_smoke.py`, `builtin_inventory.py`, `contracts-check.mjs`,
  `architecture.py`, `architecture-js.mjs`, `slide-reference-impact-paths.json`,
  `.github/workflows/ci.yml`, `release.yml`, root `package.json`,
  `apps/publisher/pyproject.toml`. Change paths and names.

## Model, architecture, and documentation effects

- Model: see `domain-model-changes.md`.
- Code symbols to rename (product meaning): `publisherOnly`,
  `assessPublisherOnlyNode`, `nativePublisherOnly` (`src/native-properties.js`),
  `publisherSuppressed`, `publisherGraphs`, `publisher_frame`, `show_publisher`,
  `_publisher_keys`, `__logseqPublisher*`, `publisherFields`, provideStyle key
  `publisher-authoring`, download file names in `src/main.js`.
- Symbols kept (domain meaning): `GenerationPublisher`, `DirectPublisher`,
  module `app.artifacts.publisher`, all `publication`/`publish` names, field key
  `source_publisher`, the web-source UUID seed `publisher:web-source:` in
  `app/authoring/sources.py` (renaming would change derived IDs).
- Ambiguous, decided in design: `publisher_defaults` (`authoring/resolver.py`) →
  product defaults, renamed.
- Test fixtures: 22 content-addressed captures in
  `apps/publisher/tests/fixtures/logseq2/` plus 23 other files in
  `apps/publisher/tests` and 37 in `apps/logseq-plugin/tests`.
- Evidence and history kept unchanged: `docs/migration/import-manifest.json`,
  `docs/migration/destination-changes.json`, `apps/*/docs/migration/evidence/**`,
  `apps/logseq-plugin/docs/*-history.md`, `FIX-*`, `UPGRADE-*`, archived changes.
- Maintained implementation map: almost every row names `apps/publisher` or
  `apps/logseq-plugin` implicitly or explicitly; path reconciliation at integration.

## arc42 impact

`openspec/system-architecture/` pages `runtime.md`, `deployment.md`,
`system-context.md`, `quality-requirements.md`, `goals-and-stakeholders.md`,
`building-blocks.md`, `architectural-decisions.md` (9 mentions) get the new names;
`deployment.md` also the new asset and folder names; `runtime.md` gains Migrate from
Publisher only as a link to its owner, no new diagram. The ADR index is unchanged.
`glossary.md` gains one row (model mapping).

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Authors and operators installing the suite | `user-doc/README.md` (naming sentence, install steps), `user-doc/releases.md` | Update: new names, plugin ID, asset names, CLI `logseq-lecturer`. |
| Existing Publisher users upgrading | Gap: no upgrade page | Create `user-doc/migrate-from-publisher.md`: install Lecturer, run Migrate from Publisher, verify, remove the Publisher plugin and old definitions; backup warning at the action. Add to `user-doc/SUMMARY.md`. |
| Authors using themes, defaults, app components, contents | `themes.md`, `defaults.md`, `app-components.md`, `presentation-contents.md` | Update names; `themes.md` documents `LecturerDeck` and the kept `PublisherDeck` alias. |
| Plugin and app developers | `README.md` (root), `apps/*/README.md`, `apps/publisher/MODULAR_TEMPLATES.md`, `TEMPLATE_MONITORING.md`, `apps/logseq-plugin/docs/ARCHITECTURE.md`, `RIBBON.md`, `TESTING.md`, `LIVE-HOST-CHECKLIST.md` | Update names, paths and commands; whole-unit review. |

## Slide reference impact

- `.github/workflows/ci.yml` no-impact — Adds the browser test of the Publisher runtime aliases; the presentation reference vector tests still run unchanged.
- `apps/lecturer-app/app/authoring/chapter_start_reference.py` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/authoring/contents.py` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/authoring/planner.py` no-impact — Native identities are now derived through `app.logseq.native_identity` for the renamed namespace; field meaning, presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/authoring/presentation_lists.py` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/authoring/resolver.py` no-impact — Only product names, comments or the native namespace and API-key prefix change; presentation eligibility, Visibility precedence and Slide reference numbering are unchanged.
- `apps/lecturer-app/app/authoring/slide_reference.py` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/authoring/structure.py` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/authoring/visibility.py` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/contracts/app-component-authoring-extension.json` no-impact — Packaged contract identities, fingerprints and API keys follow the renamed namespace; defaults, eligibility and presentation reference rules are unchanged.
- `apps/lecturer-app/app/contracts/authoring-contract.json` no-impact — Packaged contract identities, fingerprints and API keys follow the renamed namespace; defaults, eligibility and presentation reference rules are unchanged.
- `apps/lecturer-app/app/contracts/document-heading-numbering-authoring-extension.json` no-impact — Packaged contract identities, fingerprints and API keys follow the renamed namespace; defaults, eligibility and presentation reference rules are unchanged.
- `apps/lecturer-app/app/contracts/manifest.json` no-impact — Records the re-frozen contract and extension fingerprints for the renamed namespace; the selected presentation reference rules are unchanged.
- `apps/lecturer-app/app/contracts/media-sizing-authoring-extension.json` no-impact — Packaged contract identities, fingerprints and API keys follow the renamed namespace; defaults, eligibility and presentation reference rules are unchanged.
- `apps/lecturer-app/app/contracts/presentation-contents-authoring-extension.json` no-impact — Packaged contract identities, fingerprints and API keys follow the renamed namespace; defaults, eligibility and presentation reference rules are unchanged.
- `apps/lecturer-app/app/contracts/slide-media-autoscale-authoring-extension.json` no-impact — Packaged contract identities, fingerprints and API keys follow the renamed namespace; defaults, eligibility and presentation reference rules are unchanged.
- `apps/lecturer-app/app/contracts/theme-authoring-extension.json` no-impact — Packaged contract identities, fingerprints and API keys follow the renamed namespace; defaults, eligibility and presentation reference rules are unchanged.
- `apps/lecturer-app/app/contracts/title-slide-style-authoring-extension.json` no-impact — Packaged contract identities, fingerprints and API keys follow the renamed namespace; defaults, eligibility and presentation reference rules are unchanged.
- `apps/lecturer-app/app/logseq/decoding.py` no-impact — Native identities are now derived through `app.logseq.native_identity` for the renamed namespace; field meaning, presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/logseq/repository.py` no-impact — Native identities are now derived through `app.logseq.native_identity` for the renamed namespace; field meaning, presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/logseq/snapshot.py` no-impact — Adds the `PUBLISHER_GRAPH_NOT_MIGRATED` diagnostic where an unmigrated node fails the publication check, and derives idents through `native_identity`; outline capture, presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/logseq/target_snapshot.py` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/native_processor.py` no-impact — Renames housekeeping and input-artifact names; cross-target Slide reference consistency and presentation diagnostics are unchanged.
- `apps/lecturer-plugin/config/authoring-scope.js` no-impact — Only product names, comments or the native namespace and API-key prefix change; presentation eligibility, Visibility precedence and Slide reference numbering are unchanged.
- `apps/lecturer-plugin/config/authoring-semantics.js` no-impact — Only product names, comments or the native namespace and API-key prefix change; presentation eligibility, Visibility precedence and Slide reference numbering are unchanged.
- `apps/lecturer-plugin/config/design-schema.js` no-impact — Only product names, comments or the native namespace and API-key prefix change; presentation eligibility, Visibility precedence and Slide reference numbering are unchanged.
- `apps/lecturer-plugin/config/editor-schema.js` no-impact — Only product names, comments or the native namespace and API-key prefix change; presentation eligibility, Visibility precedence and Slide reference numbering are unchanged.
- `apps/lecturer-plugin/config/schema.js` no-impact — Only product names, comments or the native namespace and API-key prefix change; presentation eligibility, Visibility precedence and Slide reference numbering are unchanged.
- `apps/lecturer-plugin/src/api.js` no-impact — Adds the Migrate from Publisher transition methods, renames the namespace and makes the schema use query count references only; native value decoding for presentation eligibility and Slide references is unchanged.
- `apps/lecturer-plugin/src/authoring-defaults.js` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-plugin/src/chapter-start-reference.js` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-plugin/src/contents-settings.js` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-plugin/src/main.js` no-impact — Adds the Migrate from Publisher call sites and keeps a stopped result visible; graph-change handling and Slide reference revision invalidation are unchanged.
- `apps/lecturer-plugin/src/outline-controls.js` no-impact — Only product names, comments or the native namespace and API-key prefix change, and the header and fallback hint accept another extension's element at the same position; presentation eligibility, Visibility precedence and Slide reference numbering are unchanged.
- `apps/lecturer-plugin/src/outline-fields.js` no-impact — Only product names, comments or the native namespace and API-key prefix change; presentation eligibility, Visibility precedence and Slide reference numbering are unchanged.
- `apps/lecturer-plugin/src/outline-snapshot.js` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-plugin/src/slide-reference.js` no-impact — Moved to the renamed folder without content changes; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-plugin/src/structure-context.js` no-impact — Only product names, comments or the native namespace and API-key prefix change; presentation eligibility, Visibility precedence and Slide reference numbering are unchanged.
- `apps/logseq-plugin/config/authoring-scope.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/config/authoring-semantics.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/config/design-schema.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/config/editor-schema.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/config/schema.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/src/api.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/src/authoring-defaults.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/src/chapter-start-reference.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/src/contents-settings.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/src/main.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/src/outline-controls.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/src/outline-fields.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/src/outline-snapshot.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/src/slide-reference.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/logseq-plugin/src/structure-context.js` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/authoring/chapter_start_reference.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/authoring/contents.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/authoring/planner.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/authoring/presentation_lists.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/authoring/resolver.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/authoring/slide_reference.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/authoring/structure.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/authoring/visibility.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/contracts/*authoring-extension.json` no-impact — Earlier registry pattern replaced by the same pattern under the renamed folder; the reviewed presentation and Slide reference coverage stays the same.
- `apps/publisher/app/contracts/app-component-authoring-extension.json` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/contracts/authoring-contract.json` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/contracts/document-heading-numbering-authoring-extension.json` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/contracts/manifest.json` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/contracts/media-sizing-authoring-extension.json` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/contracts/presentation-contents-authoring-extension.json` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/contracts/slide-media-autoscale-authoring-extension.json` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/contracts/theme-authoring-extension.json` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/contracts/title-slide-style-authoring-extension.json` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/logseq/decoding.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/logseq/repository.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/logseq/snapshot.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/logseq/target_snapshot.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `apps/publisher/app/native_processor.py` no-impact — Removed from its earlier folder by the rename; the same file continues unchanged in meaning under the renamed folder, so presentation eligibility and Slide references are unchanged.
- `openspec/changes/rename-to-logseq-lecturer/specs/suite-foundation/spec.md` no-impact — The delta scopes Install schema to the Lecturer namespace and adds the unmigrated-graph diagnostic; neither changes presentation eligibility or Slide references.
- `openspec/changes/archive/2026-12-07-rename-to-logseq-lecturer/specs/suite-foundation/spec.md` no-impact — The archive move at closure keeps the same delta unchanged at its archive path, so presentation eligibility and Slide references stay as assessed above.
- `scripts/check-slide-reference-impact.py` no-impact — The check keeps an assessment line unchanged since before the range when a later pull request edits or archives its change, so the archive of a change implemented earlier passes; new and edited lines still need a changed path or a registered rule. Which paths require a presentation or Slide reference assessment is unchanged.
- `openspec/specs/authoring-ribbons/spec.md` no-impact — Product-name and default-prefix wording only; the Outline Slide reference annotation and refresh requirements are unchanged.
- `openspec/specs/presentation-contents/spec.md` no-impact — Product-name wording only; presentation placement, membership and suppression requirements are unchanged.
- `openspec/specs/suite-foundation/domain-model.md` no-impact — Adds the Migrate from Publisher section and renames the publication type; the Slide reference definition is unchanged.
- `openspec/specs/suite-foundation/spec.md` no-impact — Integration merges that delta and replaces the product name; the Visibility, output selection and Slide reference numbering requirements keep their meaning.
- `scripts/slide-reference-impact-paths.json` no-impact — Moves every registered path to the renamed folders with the same owners and reasons, so the Slide reference review covers the same files.
