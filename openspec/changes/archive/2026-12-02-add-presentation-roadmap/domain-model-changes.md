# Domain model and language changes for Presentation roadmap

## Assessment

| Scope | Assessment | Basis |
| --- | --- | --- |
| Publishing orientation and slide lists | Change required | The legacy chapter list and the suite's existing per-chapter slide list have distinct purposes. The ribbon's former Chapter Overview label covers two different expectations. |
| Publication, Chapter and Slide identity | Reuse existing | The filtered output plan already carries ordered Chapters and Slide occurrences. Repeated titles do not establish identity. |
| Edit publication, Plan output and Publish generation | Reuse existing | The existing process triggers, boundaries and completion remain authoritative. The new behavior is specified in the presentation-contents and authoring-ribbons deltas. |
| Snapshot and Generation lifecycle | Not affected | Generated lists are derived from one captured Publication and target plan and rendered within the existing generation. They have no independent lifecycle. |

## Changed meaning and terminology

### Chapter contents

Chapter contents is a generated list of Slide titles belonging to one Chapter in a presentation. It uses the Slide occurrence to identify a destination and respects author selection of which slide titles belong in the list. It names the existing chapter-local concept more precisely. Earlier chapter-local output remains a valid historical form.

### Presentation roadmap

A Presentation roadmap is a generated list of Chapters that orient the audience within a presentation. Relative position is measured against the Chapter containing the roadmap's placement, when there is one. A generated roadmap is specific to its Publication, target plan and placement. Chapter identity comes from the plan, independent of the displayed title.

### Presentation contents choices

Both is a composition choice for these two lists at one placement. Side by side and Stacked arrange that composition. These are presentation choices on the existing Publication, Chapter and Contents authoring surfaces. They introduce no new native element, layout model or named process.

Each list can have an authored display heading. The heading is presentation text. List kind, entry membership, occurrence identity and destination selection retain their existing meaning. Generated contents slides use the existing presentation transition setting. No new glossary entry or model term is needed for either control.

## Consequences and open questions

The former Chapter Overview label remains meaningful for historical evidence. New UI help presents the two terms and the fallback to previous behavior. The existing `chapter_contents*` keys, explicit scope values and Slide `p.toc` compatibility alias retain their contract identities. A missing presentation mode is a valid state and differs from an authored Off value. No public configuration or API rename is needed. See the design mapping for affected code paths, contract projections and verification.

## Publication mapping

| Existing source or inspected basis | Proposed section | Maintained destination |
| --- | --- | --- |
| `openspec/specs/suite-foundation/domain-model.md` Publishing; existing planner and legacy chapter list | Chapter contents and Presentation roadmap above | Add the two definitions under Publishing in `openspec/specs/suite-foundation/domain-model.md`. Verify the rendered inclusion in `openspec/system-architecture/domain-model.md`. |
| `openspec/system-architecture/glossary.md` Publishing index | Add links for Chapter contents and Presentation roadmap in alphabetical order | `openspec/system-architecture/glossary.md`, with links to the verified rendered model anchors. Publish after the definitions exist. |
