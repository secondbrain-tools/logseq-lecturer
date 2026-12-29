# Proposal: Default Title Slides to Presentation only

## Why and outcome

When authors publish the same outline as a presentation and a Typst document, a Title Slide with unset Visibility currently appears in both outputs. The document already builds its own title from Publication metadata. Plan output should keep the authored Title Slide in the presentation and omit its branch from the document by default.

## Scope and acceptance

- Publishing applies the default to existing and new Slides explicitly typed Title with unset Visibility. A combined export contains the authored title and subtitle in the presentation and the Publication title and ordinary document content in the PDF.
- Edit publication displays the Title Slide fallback in the Visibility control. Explicit visibility choices retain their stored meanings. Selecting Always includes eligible Title Slide content in both outputs. Reset restores the applicable default.
- The rule is independent of Title Slide style and position in the outline. Publication metadata, native field identities, and template interfaces retain their meanings.

## Owning contexts and architecture

Authoring owns the ribbon display and guarded edits. Publishing owns target eligibility in Plan output. Both reuse the suite foundation implementation map and native field contract.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-foundation` owns the Plan output rule for Title Slide visibility.
- `authoring-ribbons` owns how Edit publication presents the default and explicit overrides.

## Decisions and risks

Graphs that relied on unset Visibility to include a Title Slide in the document can retain that behavior by selecting Always. Existing explicit values require no migration. References to an excluded Title Slide branch follow the existing hidden-reference behavior. Authors need the Visibility and reset instructions in the existing user guide. The system boundaries and deployment views still describe the same flow.
