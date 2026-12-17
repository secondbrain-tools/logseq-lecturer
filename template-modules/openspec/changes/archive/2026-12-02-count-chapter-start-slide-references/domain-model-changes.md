# Domain model and language changes for Slide references

## Assessment

| Scope | Assessment | Basis |
| --- | --- | --- |
| Shared Slide reference | Change required. | The baseline counts only authored Slides. The proposal adds one position for a confirmed automatic Chapter-start slide. |
| Authoring Edit publication | Reuse existing. | A Chapter annotation is derived display state. The Chapter remains the editable native node. |
| Publishing Capture snapshot and Plan output | Reuse existing. | The reference calculation uses the full outline read. The effective presentation still depends on the selected export inputs. |
| Publishing Publish generation | Reuse existing. | A render can include other generated slides or omit authored ones, and the footer reflects the rendered deck. Output storage remains unchanged. |

## Proposed definition

A Slide reference identifies a position in the reference sequence of a Publication, written as `S` followed by a positive integer. The sequence follows native outline order and includes authored Slides and established automatic Chapter-start slide positions. The Chapter UUID anchors its automatic position. No new graph node or property is implied. Authored Slide UUIDs remain the identifiers for diagnostic navigation.

The reference describes one graph revision. An unresolved Chapter-start slide may have a Chapter annotation without a number. The same Chapter can acquire a reference once its relevant graph inputs become determinate. A slide's displayed reference may change when an earlier Chapter gains or loses its position.

A presentation footer number identifies a position in a rendered deck. Existing View, Visibility, Output, Chapter-start slide, Include in contents and placed Contents meanings stay with their owners. The [suite foundation delta](specs/suite-foundation/spec.md) owns the reference calculation and the review obligation.

## Consequences

The numbered Chapter annotation and authored Slide badges describe the same ordered reference sequence. The first authored Slide still drives the original authoring initialization behavior even when its reference exceeds S1. Both diagnostic exports and Outline annotations must use the same graph rules. Previous generations keep the references in their historical diagnostic evidence.

## Publication mapping

| Basis | Proposed section | Maintained destination |
| --- | --- | --- |
| `openspec/specs/suite-foundation/domain-model.md` and the existing Slide reference definition | Revise the existing Slide reference definition using the text above. | Shared model, Slide reference. |
| `openspec/system-architecture/glossary.md` | Keep its existing definition link, and reconcile the description or anchor if required. | Shared entries, Slide reference. |
