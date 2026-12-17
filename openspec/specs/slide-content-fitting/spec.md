# slide-content-fitting Specification

## Purpose

Publishing fits the content of the displayed presentation Slide into its content area through the *Fit slide content* process defined in the [Publishing model](../suite-foundation/domain-model.md#fit-slide-content). The process starts whenever the displayed Slide's layout can change. It completes when the content fits within tolerance or the pass limit is reached. Authors control how media take part through the Presentation [Media size](../suite-foundation/domain-model.md#media-size), whose choices and starting sizes are owned by [media-sizing](../media-sizing/spec.md). This capability owns the fitting order, the media choices and their limits, the alignment of scaled content, and the author notice in Preview. It does not change exported files or Document output.

## Requirements

### Requirement: Bound media adjustment by a minimum height

Authoring SHALL offer a presentation-only media minimum height as a length on content nodes whose Presentation Media size is Fit to slide or Fill free space. *Fit slide content* SHALL NOT reduce such a medium below its minimum height before the uniform content scale applies. When the minimum height is unset, it SHALL be 25 % of the height of the bounded box that contains the medium. A percentage SHALL refer to that box. The box height SHALL be measured before any uniform content scale, so the minimum does not change when scaling begins. When the minimum height is not smaller than the starting height, the medium SHALL keep its starting height. Publish generation SHALL reject an invalid length with a Diagnostic at the content node.

#### Scenario: Default minimum in a full Slide
- **WHEN** an image with Fit to slide, preferred height 420 px and no minimum is in a 714 px content area whose other content needs 655 px
- **THEN** the image is reduced to 178.5 px (25 % of 714 px), and only the remaining overflow is resolved by uniform scaling.

#### Scenario: Minimum at or above the starting height
- **WHEN** an image with Fit to slide has a preferred height of 6em and a minimum height of 8em on an overflowing Slide
- **THEN** the image keeps 6em before uniform scaling, and the result equals the result with Fixed size and height 6em.

### Requirement: Fit slide content in a fixed order

When the displayed Slide becomes current, the stage is resized, media or fonts finish loading, or the content changes, the Presentation runtime SHALL fit the Slide's content area in this order:
1. Every medium starts at the size given by its Presentation Media size, as defined by [media-sizing](../media-sizing/spec.md#requirement-render-the-presentation-media-size).
2. Within each bounded box (the content area, or a bounded row or column cell), Fill free space media SHALL grow to share the box's free height equally. A medium SHALL NOT grow beyond the height at which its width reaches its column width.
3. While a box overflows, Fit to slide and Fill free space media in that box SHALL give up height in proportion to the difference between their current and minimum heights, down to their minimum heights.
4. Only if overflow remains SHALL the runtime apply one uniform content scale to the whole content area.

Fixed size and Original size media SHALL keep their size in steps 2 and 3. A medium's frame SHALL keep the picture's proportions while its height changes. Overflow SHALL be measured as the height that a bounded box's content needs. Margin or ink overhang of an auto-height cell, which no scale can remove, SHALL NOT cause scaling. The process SHALL complete when no measured box overflows by more than 2 px, or after a bounded number of passes. It SHALL record the applied content scale on the Slide, using 1 when no scale was applied. Slides with Expand content height SHALL NOT take part. Without the browser runtime, media SHALL render at their starting size.

#### Scenario: Text keeps full size when the image can yield
- **WHEN** a Slide needs 900 px in a 714 px content area and its image with Fit to slide can yield 250 px before reaching its minimum
- **THEN** the image becomes 186 px shorter, the applied content scale is 1, and the text renders at the template's normal font size.

#### Scenario: The image yields first, then everything scales
- **WHEN** a Slide needs 1000 px in a 750 px content area and its only image uses Fit to slide with a preferred height of 420 px and the default minimum
- **THEN** the image is reduced to 187.5 px, and the applied content scale is about 0.977 instead of the 0.75 that Fixed size produces.

#### Scenario: A heading margin does not shrink a fitting Slide
- **WHEN** Slide 6 of the *Command Line Agents* Publication (an H3 heading, an image at 10em and three lines) needs slightly less than its content area, and its heading cell reports 3 px of margin overhang
- **THEN** the applied content scale is 1, not the 0.70 that repeated overhang measurement produced before `add-slide-media-autoscale`.

#### Scenario: Fill free space uses free height
- **WHEN** a Slide with a title, one line of text and one landscape image with Fill free space has 400 px of free height in its content area, and the column is wide enough
- **THEN** the image frame grows by up to 400 px without overflow, the applied content scale is 1, and the image keeps its proportions.

#### Scenario: Growth stops at the column width
- **WHEN** a 2000×1000 image with Fill free space and the Suite Default preferred height of 500 px is placed in a 776 px wide column, and its box has 600 px of free height
- **THEN** the image starts at 776×388 px because the column limits its width, and it does not grow, so 600 px of free height remain unused and the applied content scale is 1.

#### Scenario: Two media share the adjustment
- **WHEN** two images with Fit to slide in the same column have starting heights of 300 px and 200 px, minimum heights of 100 px, and the column overflows by 150 px
- **THEN** the first image gives up 100 px and the second 50 px, and the applied content scale is 1.

#### Scenario: Fixed size keeps its size
- **WHEN** a Slide whose media all use Fixed size overflows by a factor of 1.5
- **THEN** the media keep their set sizes, and the applied content scale is about 0.667.

#### Scenario: An expanded Slide is not fitted
- **WHEN** a Slide with Expand content height contains an image with Fit to slide
- **THEN** the image keeps its starting size, the Slide scrolls, and no content scale is applied.

#### Scenario: Late media loading
- **WHEN** an image whose starting size depends on its natural proportions finishes loading after the Slide was first fitted
- **THEN** the runtime fits the Slide again with the image's natural proportions, and the result equals fitting with the image already loaded.

### Requirement: Keep scaled content aligned and stable

A uniform content scale SHALL keep the content area's top-left corner fixed, so that scaled content stays aligned with the Slide title's left edge. The layout width before scaling SHALL remain the authored content width. Fitting SHALL measure fragments that are not yet revealed, so the applied scale SHALL NOT change while the presenter steps through fragments on the same Slide. Fitting the same Slide again under the same viewport SHALL give the same result. A fitted content area SHALL NOT be scrollable; overflow within the fitting tolerance is clipped.

#### Scenario: Scaled content starts under the title
- **WHEN** the runtime scales the content of a Slide to 0.66
- **THEN** the left edge of the first content line equals the left edge of the Slide title within 1 px.

#### Scenario: No scrollbar for a residual margin
- **WHEN** a fitted flow Slide's last block leaves 2 px of trailing margin below the content area and the deck is shown in Firefox
- **THEN** no scrollbar appears in the content area, and neither the layout nor its cells are scroll containers.

#### Scenario: Stepping through fragments
- **WHEN** an overflowing Slide with three fragments is shown and the presenter reveals each fragment
- **THEN** the applied content scale and the media heights stay the same at every step.

#### Scenario: Returning to a Slide
- **WHEN** the presenter leaves an autoscaled Slide and navigates back to it
- **THEN** the media heights and the applied content scale equal those of the first visit.

### Requirement: Report reduced content in Preview

When the Slide displayed in live or pinned Preview has an applied content scale below 0.95, Preview SHALL show a status message that names the rounded percentage, for example *Slide content reduced to 66 %*. The message SHALL disappear when the displayed Slide's scale is 0.95 or higher. Existing availability, freshness and connection messages SHALL take precedence over it. The message SHALL NOT appear in the exported Presentation, in the presenter view or in Document output.

#### Scenario: Navigate to an overfull Slide
- **WHEN** an author navigates in Preview from a Slide with scale 1 to a Slide with scale 0.66
- **THEN** Preview shows *Slide content reduced to 66 %*. Navigating back hides the message.

#### Scenario: A connection problem takes precedence
- **WHEN** the displayed Slide has scale 0.66 and Preview loses its connection
- **THEN** Preview shows the existing reconnecting message instead. After reconnection it shows the reduction message again.

#### Scenario: The exported deck has no notice
- **WHEN** a reader opens the exported Presentation of the same Publication directly
- **THEN** no reduction message appears on any Slide.
