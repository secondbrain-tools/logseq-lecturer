# Domain model and language changes: rename-to-logseq-lecturer

## Assessment

| Scope | Disposition | Sources and reason |
| --- | --- | --- |
| Product and component names | Change required | `openspec/specs/suite-distribution/spec.md` (Distinguish component display names), `README.md`, `user-doc/README.md`. The user decided on 2026-12-05 that the product is Logseq Lecturer, the plugin is Lecturer and the desktop application is Logseq Lecturer. These are names of deliverables, not domain concepts, but they appear in model definitions (for example "the Publisher publication type"). |
| Authoring: Publication | Change required (wording) | `openspec/specs/suite-foundation/domain-model.md#publication`. The definition names "the Publisher publication type". The meaning is unchanged; the type now belongs to the Lecturer namespace. |
| Authoring: Install schema, Setup status, Installed schema fingerprint | Change required (wording and identity scope) | `domain-model.md#install-schema`, `#setup-status`, `#installed-schema-fingerprint`. "Publisher definitions" becomes "Lecturer definitions". The fingerprint covers tag and property keys and UUIDs, so its value changes for every graph; the meaning of the concept is unchanged. |
| Authoring: Migrate from Publisher | Change required (addition) | Not established. New process proposed below; behavior is owned by the `authoring-setup` delta. |
| Authoring: Edit publication, App Component | Reuse existing | Meanings do not depend on the product name. |
| Publishing: Generation, Snapshot, Publish generation, Publish direct output, Plan output, Diagnostic and all other entries | Reuse existing | `domain-model.md#publishing`. "Publish", "Publication" and "Publishing" name the domain activity, not the product. They are not renamed. Code symbols such as `GenerationPublisher` and `DirectPublisher` name the role that publishes a build and also stay. |
| Shared: Slide reference | Not affected | No product name in the definition. |
| Glossary (`openspec/system-architecture/glossary.md`) | Change required (index only) | Entries that link the changed definitions keep their anchors; one entry for Migrate from Publisher is added under Authoring. |

## Changed meaning and terminology

### Product names (rename, wording only)

| Before | After | Kind |
| --- | --- | --- |
| Logseq Publisher Suite | Logseq Lecturer | product name |
| Publisher (plugin display name) | Lecturer; "Lecturer plugin" in prose | component display name |
| Logseq Publisher (desktop) | Logseq Lecturer; "Lecturer app" in prose | component display name |
| Publisher panel | Lecturer panel | UI term |

"Publisher" remains valid only in three scoped uses: the historical product name in
dated records, the source of Migrate from Publisher, and code symbols that name the
publishing role (see Assessment).

### Native schema identity (identity change, meaning preserved)

The identity of every plugin-owned native definition changes. Meaning, type,
cardinality, choices and scope of each field and tag stay as they are.

| Identity element | Before | After |
| --- | --- | --- |
| Plugin ID and native namespace | `logseq-publisher` | `logseq-lecturer` |
| Property API key | `logseq_publisher_<key>` | `logseq_lecturer_<key>` |
| Deterministic schema UUID namespace (tag and choice UUIDs) | `urn:logseq-publisher:schema` | `urn:logseq-lecturer:schema` |
| Default tag title prefix | `lp.` (for example `lp.Slide`) | `ll.` (for example `ll.Slide`) |
| Class ident (derived by the Logseq host from namespace and tag title) | `:plugin.class.logseq-publisher/lpSlide` | `:plugin.class.logseq-lecturer/llSlide` |

Tags are identified by their UUID, not by their class ident or title. A graph whose
author chose a custom prefix keeps that prefix through Migrate from Publisher.

The field key `source_publisher` names the publishing house of a cited source. It
is a domain value, not the product name, and is never renamed; only its API-key
prefix changes like every other field.

Invariant: for every Publisher definition there is exactly one Lecturer definition
with the same contract `key`, and for every Lecturer definition at most one
Publisher predecessor. This one-to-one correspondence is the **native identity
mapping**. It is a storage-level mapping used by Migrate from Publisher and by
checks; it is not a domain concept and it is not an alias that the app reads.

### Migrate from Publisher (addition, process)

- **Context:** Authoring.
- **Meaning:** the process that transfers an author's existing graph content from
  the Publisher native definitions to the Lecturer native definitions, so that the
  Lecturer plugin and the Lecturer app can work with that content.
- **Start:** the author starts it from Setup after Install schema has completed for
  the Lecturer definitions in the current graph and Publisher definitions were
  detected. Detection is read-only.
- **Scope:** tag assignments of Publisher tags, values of Publisher properties on
  Pages and Blocks, the author's custom tag titles and tag prefix, and plugin-local
  settings that the Publisher plugin stored for the graph where they are readable.
- **Completion:** every node that carries a Publisher tag or value carries the
  corresponding Lecturer tag or value, and a verification over the native identity
  mapping reports no differences. Publisher definitions and values still exist
  after completion. Their removal is a separate, later maintenance step.
- **Outcomes:** *Completed*, *Stopped* (interrupted or failed; can be repeated and
  converges), *Blocked* (a conflict found in review; nothing written).
- Behavior, review contents and confirmations are owned by the `authoring-setup`
  delta, requirement "Migrate from Publisher".

## Consequences and open questions

- **Requirements:** `suite-distribution` (display names), `authoring-setup` (new
  process, labels, default prefix in scenarios), `suite-foundation` (Install schema
  namespace, Capture snapshot of an unmigrated graph). See the deltas.
- **Contracts:** contract `pluginId`, field `apiKey` values, tag and choice UUIDs and
  schema `$id`s change once, by an in-place rewrite before the first publication
  (design, One-time contract rewrite). ADR-suite-011 is unchanged.
- **Code and test symbols:** constants such as `PLUGIN_ID`, the UUID namespace, the
  hard-coded ident prefixes in the app (`:plugin.property.logseq-publisher/`), and
  CSS/data-attribute prefixes. The design lists them.
- **Data compatibility:** graphs are not compatible without Migrate from Publisher.
  Machine-local settings get a one-time read fallback (design).
- **Translations/aliases:** none maintained. User documentation is English.
- **Open question (blocks migration tasks, owner: Apply probe):** host support for
  bulk writes and for removing definitions of another plugin namespace; see design.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/specs/suite-foundation/domain-model.md#publication`, `#install-schema`, `#setup-status` (revision at `0421c60`/`382d1c1`) | Replace "Publisher" by "Lecturer" in the definitions; meaning unchanged | same sections |
| Not established | `drafts/domain-model-migrate-from-publisher.md` (prepared in Apply from the section above) | new section "Migrate from Publisher" under Authoring in `openspec/specs/suite-foundation/domain-model.md`, after "Installed schema fingerprint" |
| `openspec/system-architecture/glossary.md` (Authoring group) | add row "Migrate from Publisher" (Process, link `domain-model.md#migrate-from-publisher`); existing rows contain no product name and stay | same file, alphabetical within Authoring |
| `openspec/system-architecture/domain-model.md` (handbook view) | product-name wording | same file |
