# Proposal: Streamline the content ribbons

## Why and outcome

During Edit publication, an author who formats a Slide meets 11 tabs and 48 directly visible fields. 30 of these fields are lists, and 14 of those lists only hold a yes/no value. Tabs are named partly after tasks (Layout, Design, Text, Spacing) and partly after outputs (Presentation, Document), and the same two output names are also group titles inside Layout, Design and Text. Layout, View and Tone each appear three times, although only 11 of the 48 fields exist for more than one output. Centring a Slide's content takes six activations. These figures were measured on 2026-12-05 from the plugin's ribbon model for each element type and from captures of the compiled plugin fixture at 1180 px width.

The author stated the goals as comprehensibility, overview and fewer activations. The outcome of this change is a Slide ribbon with four tabs (Slide, Design, Animation, More), symbol controls where a picture shows the option better than a word, and one value for both outputs until an author deliberately makes them differ. Group and Block ribbons receive the same order and controls. Stored values, native field identities and export meaning stay as they are.

## Scope and acceptance

In scope are the ribbons of Slide, Group and Block, including their media, Code, Diagram and Table tasks and the overlapping contextual formatting editors.

- An author opens a Slide and sees the tabs Slide, Design, Animation and More. The Slide tab holds Layout, Align, Show, Background and frame, and a separate Contents group.
- An author centres a Slide's content with one activation of the alignment grid, hides the footer with one activation of a toggle and reverts it with a second activation.
- An author chooses a layout once for both outputs and keeps the document linear with one switch. An author who needs different values per output splits the setting explicitly and can join it again explicitly.
- Existing content that stores only a presentation-specific or document-specific value opens with exactly those values shown per output. Opening, navigating and closing write nothing.
- An author sizes an image per output on two permanently visible rows, turns on Crop to fill beside a fixed width and height, and edits the caption in the same tab.
- An author types `18` into a length field and the ribbon stores `18em`.
- An author rests the pointer on a symbol control and reads the same help text that the field label offers today.

Non-goals:

- No schema, native field, contract or export change. The schema candidates from the concept (one layout model, one alignment model, `font_size` beside `font_scale`, figure fields on Slides, cropping per output, `bare` beside the four hide fields) need usage evidence from real graphs and the exporter and belong to later changes.
- No reorganization of the Publication, Chapter, Source, DesignProfile and Lecturer tabs. They receive the shared control forms where a field qualifies and the renamed More tab, and keep their own task tabs.
- No unification of the unset captions Design default, Use defaults and Not set. "Present meaningful default states without changing resolution" stays unchanged.
- No effective-export preview. A toggle without a local value shows the normal fallback under the limits the baseline already states.
- No change to draft, save, conflict, reset and local-value rules.

## Owning contexts and architecture

Authoring owns Edit publication and the ribbon presentation. Publishing owns the meaning of every stored value in each output and is not changed. The change reuses the suite foundation implementation map, section "Task-oriented Edit publication binding": the pure presentation model decides placement, control form and link state without host I/O, the view renders it, and the existing guarded save path writes native values. No new port or adapter is needed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `authoring-ribbons`: content tabs and primary homes of Slide, Group and Block fields; control form by kind of value; linked and split presentation of settings that exist per output; help access on symbol controls; completion of a length entered without a unit; width rules for the new rows.

## Decisions and risks

Decided by the author on 2026-12-05 and 2026-12-06: the Slide tab order and content; Contents as its own group; cropping as one toggle beside a fixed frame; size modes as word segments; width and height as one text field each with the unit in the field; `em` as the completed unit; help on hover of the control itself; the caption on the second row of the Image tab; Bullets as one toggle for both outputs that can be split per output like View and Tone. Bullets has no shared native field, so the linked toggle writes the same value to both output fields. Join stays in the ribbon as the way back from a split setting and applies the presentation's value to both outputs.

Proposed and not yet confirmed by the author:

- Spacing shorthand fields stay outside the `em` completion because they use a different validation. This blocks nothing.

Open questions and the work each one blocks:

- A shared layout reaches the document. The document renderer `apps/lecturer-app/app/renderer/typst_renderer.py` was read on 2026-12-06; no export was run. It renders Stack as ordinary vertical flow, treats Centered stack like Stack and Rows as natural flow with one document diagnostic each, and builds real columns for Columns and Split-x unless the content is nested or carries page-flow controls. Linear in document therefore changes the document only for Columns and Split-x. Open is whether the additional document diagnostics for a shared Centered stack or Rows layout are acceptable. One export answers this before the Layout part of the linked settings is implemented.
- How often Bare, Expand height and per-Slide source lists are used is unknown. The proposal places them in a detail and under More. A different answer changes only placement.
- Whether "linear in document" should become the default is a Publishing default and outside this change. Here it is a per-element switch that stores the existing document layout value Flow.

Risks: a neutral toggle shows the normal fallback, not a configured profile or template default, so an author with such defaults can read a state that the export does not produce. The existing help text and user guide limits apply and are repeated at the toggle. Splitting a setting costs one activation more than today; the concept accepted this for the rare case. The active change `default-title-slides-to-presentation` modifies the visibility requirement of the same capability; this change therefore leaves that requirement untouched.
