# Browser Pane model and language changes

## Assessment

The [suite model](../../specs/suite-foundation/domain-model.md) owns Edit lecture, Plan output, Follow preview and the distinction between authored content and a running presentation. The native Browser Pane and Group already exist. The following additions describe the proposed meaning within those contexts.

## Authoring

### Browser

A Browser is a Slide content block that presents its direct entries together. Its outline order, initial layout and display settings describe the starting view. It is distinct from the external web browser used to open Preview.

### Browser Pane

A Browser Pane is one authored destination with a native block UUID. A page at a URL, a runtime editor and a local preview can each supply one. Its label and icon describe the destination to the audience. Neither identifies the destination. A standalone Browser Pane also represents a complete single placement.

### Group in a Browser

An ordinary Group retains its ordered children and layout. As a direct Browser entry it also represents one selectable tab whose contents stay together. Its title can name that tab. A Group elsewhere has no such behavior. A Lecture group identifies Lectures and is unrelated.

## Publishing

### Browser tab

A Browser tab selects one Browser Pane or a Group as a unit. A visible tab occupies a region. A group can occupy one region while displaying several pages. The active tab is the reference for the next command. A lock protects the tab's occupancy. It has no effect on input to the page.

### Browser layout

A Browser layout is the ordered arrangement of visible entries, split axes and divider positions for one Browser occurrence. A temporary group is a composite entry in that layout. It has no Logseq identity. The initial plan and the mutable layout are distinct values.

### Live page

A live page is the running instance of a destination in one open deck. By default its identity is local to one placement. An explicit session name and page key can identify a shared live page across Slides. An equal URL alone conveys no sharing intent. A named demonstration is scoped to the current deck and its authorized delivery. It is distinct from the server's runtime session identifier and credentials.

### Present browser panes

Publishing owns this new process. Its trigger, commands, completion and failures are defined in the [feature contract](specs/interactive-browser-panes/spec.md#requirement-present-browser-panes). Edit lecture and Follow preview retain their existing scope.

## Consequences and publication mapping

| Basis | Proposed source | Destination at integration |
| --- | --- | --- |
| Plugin schema and existing Authoring model | Authoring sections above | `openspec/specs/suite-foundation/domain-model.md` under Authoring |
| Presentation renderer, Preview and existing Publishing model | Publishing sections above | The same model under Publishing, with the process link adjusted to the integrated requirement |
| `openspec/system-architecture/glossary.md` and its domain-model include | Index Browser, Browser Pane and Group in a Browser under Authoring. Index Browser layout, Browser tab, Live page and Present browser panes under Publishing. | Insert alphabetically by context and kind in that glossary. Resolve links through `openspec/system-architecture/domain-model.md` and test rendered anchors. |

These additions introduce no alias or rename. Keep the existing storage keys and custom tag prefix. The [design](design.md#native-contract) maps proposed identifiers. The named sharing policy requires the proposed decision review. No existing content opts into sharing through migration.
