# Proposal: rename-to-logseq-lecturer

## Why and outcome

The user decided on 2026-12-05 to rename the product. The combined product becomes
**Logseq Lecturer**, the authoring plugin is displayed as **Lecturer** ("Lecturer
plugin" in prose), and the desktop application is displayed as **Logseq Lecturer**
("Lecturer app" in prose). The rename is a full rename: display names, technical
identities in Logseq graphs, package and command names, and repository folders all
change.

The current names are fixed by the baseline requirement "Distinguish component
display names" in `suite-distribution`, which also requires the plugin ID
`logseq-publisher` to be kept. This change replaces that requirement.

Because the plugin ID namespaces every native definition the plugin owns
(`:plugin.class.logseq-publisher/…`, `:plugin.property.logseq-publisher/…`),
changing it disconnects existing graphs from the plugin and from the app. The
change therefore adds a new Authoring process, **Migrate from Publisher**, that the
author starts explicitly in Setup. It copies the authored values and tag
assignments from the Publisher definitions to the Lecturer definitions, verifies
the copy, and only then offers the removal of the old definitions.

Observable outcome: after installing the Lecturer plugin and the Lecturer app, an
author opens an existing Publisher graph, reviews and confirms Migrate from
Publisher, and then exports the same presentations with the same content and
output locations as before.

## Scope and acceptance

In scope:

- Display names in the plugin listing, panel, toolbar, commands, slash commands,
  context menus, diagnostics, generated HTML titles, desktop window title, AppImage
  desktop entry and current documentation.
- Native identities: plugin ID `logseq-lecturer`; property API keys
  `logseq_lecturer_*` (replacing `logseq_publisher_*`); class keys `ll*` (replacing
  `lp*`, for example `llSlide`); default tag prefix `ll.`; deterministic schema
  UUID namespace `urn:logseq-lecturer:schema`.
- Packages, commands and folders: `apps/publisher` → `apps/lecturer-app`,
  `apps/logseq-plugin` → `apps/lecturer-plugin`, Python distribution and CLI
  `logseq-lecturer`, npm package `logseq-plugin-lecturer`, root workspace
  `logseq-lecturer`, release asset names.
- Machine-local data that the app or plugin persists under the old name, with a
  one-time read fallback so that settings are not lost on upgrade.
- Migrate from Publisher in the Lecturer plugin.

Acceptance examples:

- In Logseq's plugin list, the plugin is shown as "Lecturer" with ID
  `logseq-lecturer`; the toolbar button and commands say "Lecturer".
- In a graph with 40 Publisher-tagged nodes, Setup shows a notice that Publisher
  data was found. The migration review counts the nodes, tags and values to be
  copied; nothing is written before confirmation. After confirmation, all 40 nodes
  carry the corresponding `ll*` tags and `logseq_lecturer_*` values, and the
  verification reports zero differences.
- After migration, the Lecturer app exports a migrated publication to the same
  readable output location as before the migration.
- The Lecturer app started on a machine with saved Publisher settings shows the
  previous template roots and output settings.

Non-goals:

- Renaming the domain process vocabulary of the Publishing context (Publication,
  Publish generation, Publish direct output, GenerationPublisher and similar).
  These name the act of publishing, not the product.
- Rewriting historical records: archived OpenSpec changes, dated history documents
  (`*-history.md`, `FIX-*`, `UPGRADE-*`), qualification receipts and evidence keep
  their original wording and bytes.
- Reading unmigrated Publisher graphs in the Lecturer app. The app reports a clear
  diagnostic and directs the author to Migrate from Publisher.
- Renaming the GitHub repository, its releases or its settings. That remains a
  maintainer action.
- Coexistence of the Publisher plugin and the Lecturer plugin as a supported
  long-term setup. During migration both may be installed; afterwards the
  Publisher plugin is removed by the author.

Transition period:

- The product is not published. The only existing Publisher data and settings are
  the user's own. Migrate from Publisher, the settings adoption, the
  `.publisher-owner.json` fallback, the `PUBLISHER_GRAPH_NOT_MIGRATED` diagnostic
  and the `Publisher*` runtime aliases are therefore **temporary transition
  features** (user decision 2026-12-05). They live in clearly marked transition
  modules and are removed by a follow-up change, `remove-publisher-transition`,
  once the user's graphs and settings are migrated and before the first public
  release of Logseq Lecturer.

Compatibility and failure limits:

- Migrate from Publisher never deletes or changes Publisher definitions or values.
  Removal of the old definitions is a separate, explicitly confirmed step that is
  offered only after a successful verification.
- An interrupted migration can be repeated; repeated runs converge and do not
  duplicate values.
- Release qualification evidence for 0.9.0 does not cover the renamed artifacts;
  new qualification is required.

## Owning contexts and architecture

- **Authoring** (plugin) owns the native schema identity, Install schema, Setup
  and the new Migrate from Publisher process.
- **Publishing** (app) consumes the packaged native contracts and owns Capture
  snapshot, which must read the new identities.
- Suite foundation and distribution own packaging, folder layout, release assets
  and architecture checks.

The adopted architecture and the maintained implementation map
(`openspec/specs/suite-foundation/architecture/implementation-map.md`) are reused.
The rename changes module paths but not boundaries; the architecture checks must be
updated for the new paths and still reject their negative fixtures.

## Capabilities

### New Capabilities

None. Migrate from Publisher belongs to the existing Setup capability.

### Modified Capabilities

- `suite-distribution`: replace "Distinguish component display names" with the
  Lecturer names and identities; release asset and package names.
- `authoring-setup`: add Migrate from Publisher; rename panel and command labels in
  "Organize the Publisher panel by author task" and the default tag prefix in
  scenarios; the removal guard texts.
- `suite-foundation`: Install schema states the Lecturer namespace; Capture
  snapshot reports a graph that contains only Publisher definitions.

## Decisions and risks

- **Decided by the user (2026-12-05):** full rename with migration; identifiers
  `logseq-lecturer` / `logseq_lecturer_*` / `ll*`; migration by an explicit action
  in the Lecturer plugin; the app reads only the Lecturer namespace; folders and
  packages are renamed; this change is applied only after the four active changes
  (`accelerate-generation-and-preview`, `default-title-slides-to-presentation`,
  `refresh-auto-preview-before-pdf`, `verify-paired-development-builds`) are
  archived or rebased.
- **Decided by the user (2026-12-05):** no new ADR; the contract is rewritten once in
  place. The transition features are temporary (see Transition period).
- **Unresolved, blocks the migration tasks:** whether the Logseq DB plugin API lets
  a plugin with ID `logseq-lecturer` write values to its own properties on blocks
  in bulk with acceptable speed, and whether it can remove property and class
  entities in another plugin's namespace. A probe against Logseq DB 2.x is the
  first Apply task; the design names a fallback.
- **Risk:** test fixtures captured from real Logseq exports embed the old idents.
  They must be regenerated or rewritten by a recorded script, not edited by hand.
- **Risk:** the rename touches most files. It must be applied on a clean branch
  after the active changes, as one coordinated change, with all checks green.
