# Domain model and language changes

## Assessment

- **Change required — Publishing selection language.** Native discovery and the desktop picker already support selection. This change names the process and gives it an owning capability.
- **Reuse existing — Publication and publication identity.** A Publication is still an eligible native Page or Block, and Publisher uses the graph/publication UUID pair throughout selection and generation.
- **Reuse existing — Publication Group.** Curated membership remains the responsibility of the existing native type and its reference contract.
- **Not affected — Capture snapshot, Plan output, and Publish generation.** Page ancestry here describes browsing context for selection.

## Changed meaning and terminology

**Select presentations** is the Publishing process specified in the [presentation-selection delta](specs/presentation-selection/spec.md#requirement-select-presentations-by-parent-page).

**Parent page** reuses Logseq's terminology for its native hierarchy. The feature specification owns how this relationship appears in Publisher. A separate Publisher entity or language definition is unnecessary.

## Consequences and open questions

The process name applies to the desktop control, its tests and its user procedure. The proposed toggle uses existing Logseq terminology and requires no stored name, configuration migration or translation alias. The supported host fixture must confirm the external representation of a move and a block's containing page before qualifying the adapter.

## Publication mapping

| Existing source or basis | Proposed section | Maintained destination |
| --- | --- | --- |
| `apps/publisher/app/logseq/selection.py` and `apps/publisher/app/gui.py` | [Select presentations process](specs/presentation-selection/spec.md#requirement-select-presentations-by-parent-page) | `openspec/specs/presentation-selection/spec.md`, Select presentations by parent page |
| `openspec/system-architecture/domain-model.md` | Use the [model view addition](companions/model-view.md) to render the supported process definition from the published requirement. | `openspec/system-architecture/domain-model.md` |
| `openspec/system-architecture/glossary.md`, Publishing | Use the [glossary entry](companions/glossary.md) to link to the rendered Select presentations definition. | `openspec/system-architecture/glossary.md`, Publishing |
