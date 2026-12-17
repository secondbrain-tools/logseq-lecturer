# Impact: apply-settings-and-sources-as-authored

## Reviewed baseline

- Branch `fix-demo-graph-findings-2`, on top of change `typeset-content-with-the-text`.
- **A2.**
  - `app/logseq/repository.py`: `discover` finds Publications and Groups by tag and fetches their parent chain, but filters nothing. `group_members` accepts every tagged target.
  - `app/logseq/snapshot.py`: the Design profile, the root and the Sources are accepted by their tags.
  - Of the app, no module mentions `deleted-at` or `Recycle` (checked with `grep` on 2026-12-13).
  - The plugin checks `logseq.property/deleted-at` for schema definitions and choices only (`choices.js`, `tag-properties.js`, `outline-fields.js`). The inspector's node picker (`src/main.js`, `taggedNodes`) offers every tagged node.
- **A12.** `app/authoring/resolver.py`, `_type_default_specs`: every node whose kind descends from `block` takes `defaults.block.view` and `defaults.block.tone`. Cell texts and row and column labels are ordinary `block` nodes below the table node (`app/authoring/tables.py`); a picture, code or display formula block is a `block` node with one part of that kind (`app/authoring/content.py`).
- **A13.**
  - `document_heading_numbering` comes from `document-heading-numbering-authoring-extension.json`, with `defaultScopes: []`.
  - The resolver offers a Design profile value only for fields whose `defaultScopes` include `design-profile`.
  - `contents.py` reads the resolved value of the root.
  - The producer of the scopes is `apps/lecturer-plugin/config/authoring-semantics.js`.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `recycled-pages` | New owner | New capability | "Leave the recycle bin out of the graph's Publications". |
| `block-type-defaults` | New owner | New capability | "Apply the default block view and tone to text blocks". |
| `document-heading-numbering` | Owner | Modified | "Number headings in document outline order": an unset Publication value takes the Design profile's value. |
| `presentation-selection` | Consumer: eligibility of presentations | Unchanged | Its requirement refers to eligible presentations; `recycled-pages` defines what is not eligible. |
| `authoring-ribbons` | Consumer: "Edit independent document heading numbering", "Present meaningful default states" | Unchanged | The ribbon shows the field as before; with a default scope its unset state reads as following defaults (`ribbonFallback`), which the requirement already demands. |
| `command-line-automation` | Consumer: `publications list`, `generate --all` | Unchanged | Uses the same discovery. |

## Boundary assessment

- **Native graph adapter.** `Repository.recycled` is the one predicate; `discover`, `group_members` and `snapshot` use it. Group diagnostics gain the warning `GROUP_MEMBER_RECYCLED`.
- **Authoring resolution.** `_type_default_specs` gains the ancestors and the parts of the node.
- **Authoring contract.** A new extension revises `document_heading_numbering` (schemaVersion 20) under ADR-suite-011; the producer projections of the plugin change; `manifest.json` lists the extension and its hash.
- **Plugin.** The node picker filters recycled candidates through `pullMany`.
- **Template receipts.** `resolver.py` is an input of the Suite Default receipt; a new receipt is sealed.

## Model, architecture, and documentation effects

- Domain model and glossary: not affected; see `domain-model-changes.md`.
- `openspec/specs/recycled-pages`, `openspec/specs/block-type-defaults`: new capabilities during integration; `document-heading-numbering` merged then.

## Slide reference impact

- `apps/lecturer-app/app/contracts/document-heading-numbering-scope-authoring-extension.json` no-impact — The extension lets a Design profile set the heading numbering of the PDF; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/contracts/manifest.json` no-impact — The manifest only adds the checksum and order of the extension of this change; the fields that decide Slide references and presentation eligibility keep their definitions.
- `apps/lecturer-plugin/config/authoring-semantics.js` no-impact — The PDF heading numbering gains default scopes; no default of a field that decides presentation eligibility changes.
- `apps/lecturer-plugin/src/main.js` no-impact — Choices of nodes omit recycled pages; the presentation of Slide references in the editor is unchanged.
- `apps/lecturer-app/app/authoring/resolver.py` no-impact — Default view and tone apply only to text blocks; settings that decide presentation eligibility are unchanged.
- `apps/lecturer-app/app/logseq/repository.py` no-impact — Recycled Publications are not listed; the Slides of a listed Publication keep each Slide reference.
- `apps/lecturer-app/app/logseq/snapshot.py` no-impact — A recycled Publication or Design profile stops generation and a recycled Source is ignored; a generated Presentation keeps its Slide references.

## arc42 impact

No view changes.

## User documentation impact

- `user-doc/defaults.md`: the precedence table says that **Default block view** supplies a style for eligible descendants; it gains which blocks are eligible.
- `user-doc/themes.md` already describes the heading numbering as now implemented.
- The user guide does not mention the recycle bin; the Publication list behaves as an author expects, so no sentence is needed.
- `todo.md` A2, A12, A13 are updated.
