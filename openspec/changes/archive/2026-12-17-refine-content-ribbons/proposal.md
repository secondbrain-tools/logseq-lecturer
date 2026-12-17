# Proposal: Refine the content ribbons

## Why and outcome

The change `streamline-content-ribbons` (archived 2026-12-07) gave the Slide, Group and Block ribbons task tabs, symbol controls and linked per-output settings. On 2026-12-09 the author reviewed the result in a real graph and reported five problems:

1. The ribbon is not separated well from the element's content, especially when the element is neither a heading nor an image.
2. The author prefers one topic per row over groups that wrap side by side.
3. More symbols and fewer options are wanted. Example: Publication Outputs offers Presentation, Document and No outputs, and No outputs has no use.
4. The Subtitle field is too short.
5. The Compatibility settings are no longer needed.

An Impeccable critique of the same day (two isolated assessments, a design review and a detector with a rendered fixture) confirmed all five points and scored the ribbon 24 of 40. The snapshot is `apps/lecturer-plugin/.impeccable/critique/2026-12-09T17-30-28Z__src-ribbon-view-js.md` (local, ignored by Git). Measured evidence from the compiled fixture:

- 5.6 px lie between the last control row and the content, with no rule, background change or font change.
- At 900 px the Slide, Design and More tabs wrap into two rows, and the wrapped rows keep vertical rules with up to 344 px of empty space after them.
- Every text input is 130 px wide and shows about 22 characters.
- Field labels render at about 72 % of the host font size.
- The alignment positions are 22 × 18 px and the Set per output tools 25 × 22 px.
- The Publication ribbon has 9 tabs. Design, Animation and More each hold a single field, and the content below jumps by 80 to 95 px when the tab changes.
- When Outputs is unset, no output is checked, although both outputs are produced.

The author compared mock-ups on a design canvas and decided on 2026-12-09:

- The ribbon is closed by a full-width rule and a gap. The author rejected an own tinted surface.
- Group titles stand in front of their controls, and whole groups flow. The author rejected a fixed topic column and titles above full-width rows, because both waste the available width.
- Each tab is arranged on purpose. On the Slide tab, Layout is the first row and Show the second, and Align stands as one column beside both. Background and frame moves to Design. Include in contents moves to More.
- The Compatibility fields are retired, not only hidden.
- Four further groups of findings belong to this change: fewer Publication tabs; readable toggles and more symbols; clearer wording; readability and help placement.

The outcome is a ribbon that reads as a tool above its content, shows each tab in two or three deliberate rows at ordinary widths, and offers no compatibility or needless options.

## Scope and acceptance

In scope: the Edit publication ribbons of Slide, Group, Block, Publication and DesignProfile in the outline editor and the inspector, and the retirement of the compatibility inputs in Authoring and Publishing.

- An author opens a Slide whose content is one line of ordinary text. A full-width rule closes the ribbon, and the content line starts at least 12 px below it.
- At an editor width of 900 px, the Slide tab shows Layout in the first row and Show in the second, with Align as one column beside both. No vertical rule appears. In a block indented to 440 px, the Align column moves below as a whole.
- Background and frame is in Design, and Include in contents is in More.
- The Publication ribbon offers Publication, Design, Document, Contents, Sources and Composition. Font scale, the former Defaults fields, Transition and the Design profile are in Design. The ribbon shows no More tab and no Compatibility group.
- Outputs shows two toggles with the presentation and the document pictograms. Unset, both show the default. The last output that is on cannot be turned off, and No outputs is not offered.
- A Subtitle of 60 characters is fully visible at 900 px.
- Date offers Auto, Date, Text and None, with the date or text input on the same line.
- Every text toggle shows a leading on or off mark.
- Help never covers its own field label, its group title or the tab bar.
- The header controls (Slide type, Visibility and the header actions) are compact: 24 px high with 14 px pictograms, still meeting the 24 × 24 px minimum target size. The author asked for this on 2026-12-09.
- After this change, a stored value of a retired compatibility field is not offered for editing. It is listed in a read-only notice that points to Logseq's own property editor for removal, it stays in the graph, and Publish generation ignores it with one warning at its element.

Non-goals:

- No change to linked and split settings, Join, length completion, the save and conflict rules, field search, local-value marks or the header Visibility and Slide type controls.
- No change to the native identities, stored values or meanings of the remaining fields.
- No change to the Chapter, Source and Lecturer ribbons apart from the shared row layout, separation, toggle form and help placement.
- No own tinted surface and no topic column. Both were compared on 2026-12-09 and rejected.
- No renaming of defined domain terms. Chapter-start slide, Presentation roadmap and Chapter contents keep their names.

### Addition on 2026-12-10: desktop Settings dialog

On 2026-12-10 the author reported that the Lecturer app's **Settings → Edit Configuration** dialog is overloaded and taller than the screen, so that Save and Cancel are not visible. The author asked to add a usable layout to this change.

Outcome: the dialog shows one topic at a time and its buttons are always reachable.

- The settings are grouped into the pages Connection, Templates, Output, Auto-generate, Presentation, Runtime options and Advanced, selected in a navigation list.
- Save and Cancel stay in a footer at the bottom of the window. A page that is taller than the window scrolls on its own.
- The dialog opens at most 85 % of the screen height and reopens on the page used last.
- The presentation window settings show only the fields that the selected runtime reads. Hidden fields keep their values.
- The token is masked by default and can be shown.
- Ctrl+S saves and Esc cancels.

Non-goals: no change to configuration keys, defaults, stored values, validation or the Copy template operation.

## Owning contexts and architecture

Authoring owns Edit publication and the ribbon presentation. Publishing owns the meaning of stored values, Plan output for chapter-start contents and the handling of retired inputs. The change reuses:

- the suite foundation implementation map, section "Task-oriented Edit publication binding": a pure presentation model, a view and the guarded save path;
- the contract revision rule of ADR-suite-011 (`reviseFields`) for the retirement.

No new port or adapter is needed. The retirement adds one authoring extension to the packaged contract chain.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `authoring-ribbons`: separation from content; tab homes of Slide, Publication and DesignProfile; composed rows with inline titles; Outputs as two toggles; control forms for Date, Structure, Columns and text toggles; the Design profile shown by name; help placement; minimum text and target sizes; no Compatibility group.
- `presentation-contents`: the stored chapter overview values are retired and no longer take part in chapter-start selection.
- `suite-foundation`: retirement of the presentation compatibility inputs Custom block position, Floating position, Additional table classes and Background size.

## Decisions and risks

Decided by the author on 2026-12-09:

- separation by rule and gap;
- inline titles with whole-group flow and an arrangement per tab;
- Background and frame in Design, Include in contents in More;
- retirement of the Compatibility fields;
- a read-only retired-input notice; retired values are removed only in Logseq's own property editor;
- retirement of the chapter overview fields, accepting that chapter-local contents lists are no longer generated in the document. Explicitly placed Contents blocks with the scope Current chapter remain the manual route.
- retirement of the overview *Image* and *Position* as well, although they also supplied the image of automatic Chapter-start slides (decided by the author on 2026-12-09 during Apply). A dedicated kind of chapter image, possibly as image properties similar to background images, is a possible later change and not part of this one.
- the four further finding groups listed above.

Proposed and not yet confirmed by the author:

- The last output that is on cannot be turned off. A stored No outputs value is shown as a notice with Reset.
- The Design profile moves to the Publication's Design tab.
- The minimum text size is 12 px at Logseq's default font size.

No question is open. The author settled the last two on 2026-12-09.

Risks:

- Retiring the chapter overview removes the only automatic chapter-local contents list in the document. Existing chapter overviews disappear from both outputs, and Slide references shift where a stored "Show contents: No" excluded a Chapter from its Chapter-start slide. The author accepted this on 2026-12-09.

- Retired values stay in graphs and cause one warning per element on every export until the author removes them.
- An arrangement per tab must still reflow at narrow widths. The narrow-width scenarios guard against clipping.
- The active change `default-title-slides-to-presentation` modifies "Show concise visibility choices without changing stored meaning" in `authoring-ribbons`. This change leaves that requirement untouched.
