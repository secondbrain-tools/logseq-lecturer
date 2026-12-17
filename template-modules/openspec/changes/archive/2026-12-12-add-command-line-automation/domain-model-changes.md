# Domain model and language changes for command-line automation

## Assessment

| Scope | Disposition | Sources and reasons |
| --- | --- | --- |
| Authoring | Not affected | No authoring concept, field or process changes. |
| Publishing: Publication reference | Change required (addition, proposed) | Today Publications are addressed by the key `graphUuid/publicationUuid` (`NativeSelection.identity`) or chosen in the picker. Operators need a textual way to name one; the matching rule needs a single meaning. |
| Publishing: Current build | Change required (meaning extension, proposed) | The model defines the Current build at an *assigned readable location*. The Explicit build location is a second, operator-chosen placement. |
| Publishing: Check publication | Change required (process addition, proposed) | Capture snapshot followed by Plan output without publication exists only inside export. Operators need it as a named process whose completion produces Diagnostics but no output. |
| Publishing: Select presentations | Reuse existing, scope widened | The process meaning is unchanged; only its start gains a command-line entry. Behaviour lives in the `presentation-selection` delta. |
| Publishing: Theme, Template, App Preset, Diagnostic, Source location, Generation, Copy template | Reuse existing | The CLI passes and reports the same values. |
| CLI vocabulary (command, option, format, exit code, JSON envelope) | Not domain language | Technical terms owned by the `command-line-automation` spec, not glossary entries. |

## Changed meaning and terminology

### Publication reference (addition, proposed)

Before: not established. Proposed meaning: an operator-supplied text that identifies exactly one Publication of the connected graph. It is one of: the Publication key `graphUuid/publicationUuid`; a Publication UUID of the connected graph; or a title that matches exactly one eligible Publication case-insensitively after whitespace normalisation, optionally qualified by its parent-page path (`Courses/Software Design/Intro`). A reference that matches no Publication or more than one is unresolved; it never selects by prefix or similarity. A reference is evaluated against one session; a later session may resolve it differently after renames. Identity of the result remains the Publication UUID. Resolution rules and outcomes are owned by the [command-line-automation delta](specs/command-line-automation/spec.md#requirement-resolve-publication-references).

### Explicit build location (addition, proposed)

Before: not established. Proposed meaning: an operator-chosen directory that holds the Current build of exactly one Publication in a flat layout: the Presentation closure with `index.html` at the top of the directory and, when requested, the PDF beside it, named from the Publication title. The directory belongs to the Publication identity recorded in its ownership metadata; it is not allocated, not suffixed and not registered in an output directory's location registry. It exists only in direct mode. Placement rules are owned by the [suite-foundation delta](specs/suite-foundation/spec.md).

### Current build (meaning extension, proposed)

Add to the existing definition: *A Current build can alternatively be placed in an Explicit build location; it then has the same completion, ownership and recovery meaning but is not found through the output directory.*

### Check publication (process addition, proposed)

Scope: one Publication and the requested outputs. Start: an operator requests a check. Performs Capture snapshot and Plan output with the same settings and selections as an export. Completion: the Diagnostics of that run are reported; no Generation, Current build or artifact store entry is created or changed. Behaviour is owned by the [command-line-automation delta](specs/command-line-automation/spec.md#requirement-check-a-publication-without-publishing).

## Consequences and open questions

- Code symbols: `app.application.selection.resolve_reference`, `app.application.generation.check_publication`, `ExplicitBuildWriter` in `app.artifacts.current_build`. Tests use the same names.
- Compatibility: the Publication key format is unchanged. Graph/Publication UUID pairs used by former `export` scripts remain valid as Publication keys.
- Open: Q1 in the proposal (both outputs in one Explicit build location) changes only the layout sentence above.
- No ADR is required for naming; ADR-suite-014 covers the CLI contract.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/specs/suite-foundation/domain-model.md` § Publishing | *Publication reference*, *Explicit build location*, *Check publication* above | Same file, new sections in § Publishing (alphabetical by existing convention of the file) |
| `openspec/specs/suite-foundation/domain-model.md` § Current build | *Current build* extension above | Same section, appended sentence |
| `openspec/system-architecture/glossary.md` § Publishing | Rows: Check publication (Process), Explicit build location (Value), Publication reference (Value) | Same table, alphabetical |
