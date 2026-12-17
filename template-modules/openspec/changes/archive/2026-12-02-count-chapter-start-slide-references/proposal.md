# Count Chapter-start slides in Slide references

## Why and outcome

The Outline currently numbers authored Slides. An automatic Chapter-start slide occupies a position in the presentation but has no corresponding authored Slide block. Authors need to see where this extra position comes from and use the same reference when reading Publisher diagnostics.

Extend the existing Slide reference sequence to reserve one position at a Chapter when its automatic Chapter-start slide can be established from the shared graph rules. Derive the number from the current Publication outline in each deployment. Keep graph properties, export feedback channels and publisher-local settings out of the reference calculation.

## Scope and acceptance

- Show a compact **Chapter-start slide** annotation at the Chapter. Show its `S<number>` when the shared calculation confirms the position. When a relevant input is unresolved, show an unnumbered annotation only if the graph shows that an automatic slide is requested or may be inherited. A confirmed exclusion adds no annotation and consumes no position.
- With a closing Slide at S5 and a confirmed automatic slide opening Methods, Methods shows S6 and its first authored Slide shows S7. The same authoring data gives S7 in Publisher diagnostic locations for that Slide.
- Account for Publication output selection, effective graph visibility, ancestor exclusion, saved overrides, visible Slide membership, empty lists and per-list suppression by eligible placed Contents. Both consumes one position when either list remains.
- Continue counting authored Slides across the whole outline, including hidden Slides. Other generated slides and the exact presentation footer numbering are outside the reference sequence. Graph edits can recompute references before any export.
- Establish an explicit OpenSpec impact review and an executable gate for future changes to visibility or other rules that affect the reserved Chapter-start positions.

## Owning contexts and architecture

The suite foundation owns the shared numbering rule and compatibility fixtures. Authoring owns graph reads and badge display. Publishing owns Capture snapshot, diagnostic Source locations and the independent final presentation plan. Each deployment evaluates the same graph-derived reference inputs using its existing boundary.

## Capabilities

### Modified capabilities

- `suite-foundation` updates *Number Slides by outline position* and adds the impact-review obligation.
- `authoring-ribbons` updates *Show Slide references in the outline* to include Chapter annotations and their states.

## Decisions and risks

The reference describes graph-resolved structure. The existing authoring contract's final fallbacks are used when the graph gives no further applicable input. Explicitly referenced or unreadable inputs that could change the decision remain unresolved. Publisher-only runtime overrides may change the actual deck and footer numbers. Full parity tests must distinguish a graph-derived result from the exported position.

This proposal builds on the adopted Presentation contents specification and the Title Slide Visibility overlay. Apply uses a matched plugin and Publisher candidate with those rules.
