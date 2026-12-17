# Design: apply-settings-and-sources-as-authored

## Approach and decisions

- **Recycle predicate (A2).** `Repository.recycled(row, ancestors)` is true when the row or a node of its parent chain carries `:logseq.property/deleted-at`. The chain is taken from `ancestors`, which `discover` already fetches; missing links are pulled with `pull_ids`.
  - `discover` drops recycled rows before summaries are built.
  - `group_members` skips a recycled target and adds `NativeDiagnostic('GROUP_MEMBER_RECYCLED', child, 'warning')`.
  - `snapshot`: `_require_publication` treats a recycled root as not a Publication (`PUBLICATION_TAG_REQUIRED`); a recycled Design profile is not a profile (`DESIGN_PROFILE_INVALID`); a recycled Source does not become a Source record.
- **Plugin picker (A2).** `src/recycle.js` exports `withoutRecycled(gateway, entities)`: it walks `block/parent` with `gateway.pullMany` in batches and drops entities whose chain carries `logseq.property/deleted-at`. The inspector applies it to the candidates of a node field; the current reference is still shown, so an author sees and can replace a recycled profile.
- **Text blocks (A12).** `_type_default_specs(node, ancestors, path)` returns no block-family defaults for `view` and `tone` when an ancestor's kind descends from `table`, or when the node's parts are exactly one block-level part of kind image, video, diagram, code or math. Tables keep **Default table view**; local values and the remaining candidates are unchanged.
- **Heading numbering (A13).** `config/authoring-semantics.js` gives `document_heading_numbering` the scopes `publication` and `design-profile`, as `bibliography_style`. `npm run schema:export` regenerates the producer projections. `document-heading-numbering-scope-authoring-extension.json` (schemaVersion 20) revises the field with the projected record and is registered after `compatibility-retirement-authoring-extension.json`.

## Hexagonal realization

### Native graph adapter (Publishing)

- Entry points: `NativeSelection.refresh` (desktop list, CLI `publications`, `groups`, `generate`), `group_members`, `NativeSnapshot.capture`.
- Adapter: `app/logseq/repository.py`, `app/logseq/snapshot.py`.

### Authoring resolution (Authoring)

- `app/authoring/resolver.py` (`_type_default_specs`, `candidates`); called by the planner with the node's parts and ancestors.

### Contract chain

- Producer: `apps/lecturer-plugin/config/authoring-semantics.js`, projections in `apps/lecturer-plugin/docs/`.
- Consumer: `app/contracts/manifest.json`, the new extension file, `app/contracts/extensions.py` (unchanged).
- Checks: `npm run contracts:check`, `scripts/suite.py`.

### Plugin inspector

- `src/main.js` (node field), new `src/recycle.js`; gateway `pullMany` unchanged.

## Delivery slices and risks

1. Tests first: repository and snapshot tests with the captured graph, resolver tests, a document test with a profile value, a contract test, plugin tests for the picker filter.
2. Recycle predicate and its uses; plugin filter.
3. Text-block rule.
4. Contract extension and projections; plugin `dist`.
5. Receipt, user guide, `todo.md`, checks.

Risks: see the proposal. The plugin's schema version rises to 20, so the plugin updates its schema in a graph on the next start, as for every contract change.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/recycled-pages/spec.md` | Create the capability | `openspec/specs/recycled-pages/spec.md`; catalog entry | `openspec validate --all --strict` |
| `specs/block-type-defaults/spec.md` | Create the capability | `openspec/specs/block-type-defaults/spec.md`; catalog entry | same |
| `specs/document-heading-numbering/spec.md` | Replace the requirement | `openspec/specs/document-heading-numbering/spec.md` | same |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Deleted Publication page, block Publication on a deleted page | `test_repository.py` with the captured graph, rows marked with `deleted-at`; `test_selection.py` | Captured Logseq 2 rows; the mark is added by the test |
| Group member | `test_repository.py`, `group_members` | — |
| Design profile, Source | `test_snapshot*.py` with the captured graph | — |
| Picker | plugin unit test of `withoutRecycled` and of the inspector's node field with the mock gateway | Mock gateway |
| Text blocks | `test_resolver.py` with a table, picture, code, inline code and local view; one rendered check in both outputs | — |
| Heading numbering from the profile | `test_document_renderer.py`: profile value, Publication None | Real resolver and renderer |
| Contract | `test_contract_revisions.py` (field scopes after load), `npm run contracts:check` | — |
| Demo graph | `npm run demo:generate` | Isolated Logseq |

## arc42 views

No view changes.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author setting block defaults | `user-doc/defaults.md`, precedence table and the paragraph after it | Say which blocks take **Default block view** and **Default block tone** | `docs-check.py`, read the section whole |
| Maintainer | `todo.md` A2, A12, A13 | Add **Implemented** lines and table rows | — |
