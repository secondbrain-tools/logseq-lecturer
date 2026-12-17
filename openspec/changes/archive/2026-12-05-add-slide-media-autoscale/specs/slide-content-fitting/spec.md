# Delta: slide-content-fitting

## Purpose

Publishing fits the content of the displayed presentation Slide into its content area through the *Fit slide content* process defined in [domain-model-changes.md](../../domain-model-changes.md#fit-slide-content-addition-publishing-process). The process starts whenever the displayed Slide's layout can change. It completes when the content fits within tolerance or the pass limit is reached. Authors control how media take part through the *Media autoscale* value. This capability owns the fitting order, the media choices and their limits, the alignment of scaled content, and the author notice in Preview. It does not change exported files or Document output.

## ADDED Requirements

### Requirement: Select media autoscale for presentation media

Authoring SHALL offer a presentation-only Media autoscale choice of Off, Shrink first or Fill space on content nodes that contain an image, a video or a diagram. The choice SHALL use the existing settings precedence and contextual field rules for media fields. A missing value SHALL behave as Off. Publish generation SHALL reject a stored value outside the three choices with a Diagnostic at the content node, and the current build SHALL remain unchanged. Document output SHALL ignore the choice.

#### Scenario: Offer the choice on an image block
- **WHEN** an author opens the contextual fields of a Slide child block that contains an image
- **THEN** the Media group offers Autoscale with Off, Shrink first and Fill space. A code-only block in the same Slide does not offer it.

#### Scenario: Reset to the default
- **WHEN** an author resets Autoscale on an image previously set to Fill space and regenerates the Presentation
- **THEN** the native property is absent on read-back, and the image renders at its authored height while the runtime applies only uniform scaling.

#### Scenario: Reject an invalid stored value
- **WHEN** a graph stores the value `stretch` for Autoscale on an image and the author generates the Presentation
- **THEN** generation reports a Diagnostic at that block, and the previously current Presentation remains available.

### Requirement: Bound media adjustment by a minimum height

Authoring SHALL offer a presentation-only media minimum height as a length on the same content nodes. Shrink first and Fill space SHALL NOT reduce a medium below its minimum height before the uniform content scale applies. When the minimum height is unset, it SHALL be 25 % of the height of the bounded box that contains the medium. A percentage SHALL refer to that box. The box height SHALL be measured before any uniform content scale, so the minimum does not change when scaling begins. When the minimum height is not smaller than the preferred height, Shrink first SHALL leave the medium at its preferred height. Publish generation SHALL reject an invalid length with a Diagnostic at the content node.

#### Scenario: Default minimum in a full Slide
- **WHEN** an image with Shrink first, preferred height 420 px and no minimum is in a 714 px content area whose other content needs 655 px
- **THEN** the image is reduced to 178.5 px (25 % of 714 px), and only the remaining overflow is resolved by uniform scaling.

#### Scenario: Minimum at or above the preferred height
- **WHEN** an image with Shrink first has a preferred height of 6em and a minimum height of 8em on an overflowing Slide
- **THEN** the image keeps 6em before uniform scaling, and the result equals the result with Off.

### Requirement: Fit slide content in a fixed order

When the displayed Slide becomes current, the stage is resized, media or fonts finish loading, or the content changes, the Presentation runtime SHALL fit the Slide's content area in this order:
1. Every medium starts at its preferred height: the authored presentation or shared media height, otherwise its rendered natural height under the existing media width and fit.
2. Within each bounded box (the content area, or a bounded row or column cell), Fill space media SHALL grow to share the box's free height equally.
3. While a box overflows, Shrink first and Fill space media in that box SHALL give up height in proportion to the difference between their current and minimum heights, down to their minimum heights.
4. Only if overflow remains SHALL the runtime apply one uniform content scale to the whole content area.

A medium's aspect ratio SHALL be preserved by its existing media fit. Overflow SHALL be measured as the height that a bounded box's content needs. Margin or ink overhang of an auto-height cell, which no scale can remove, SHALL NOT cause scaling. The process SHALL complete when no measured box overflows by more than 2 px, or after a bounded number of passes. It SHALL record the applied content scale on the Slide, using 1 when no scale was applied. Slides with Expand content height SHALL NOT take part. Without the browser runtime, media SHALL render at their preferred height.

#### Scenario: Text keeps full size when the image can yield
- **WHEN** a Slide needs 900 px in a 714 px content area and its image with Shrink first can yield 250 px before reaching its minimum
- **THEN** the image becomes 186 px shorter, the applied content scale is 1, and the text renders at the template's normal font size.

#### Scenario: The image yields first, then everything scales
- **WHEN** a Slide needs 1000 px in a 750 px content area and its only image uses Shrink first with a preferred height of 420 px and the default minimum
- **THEN** the image is reduced to 187.5 px, and the applied content scale is about 0.977 instead of the 0.75 that Off produces.

#### Scenario: A heading margin does not shrink a fitting Slide
- **WHEN** Slide 6 of the *Command Line Agents* Publication (an H3 heading, an image at 10em and three lines) needs slightly less than its content area, and its heading cell reports 3 px of margin overhang
- **THEN** the applied content scale is 1, not the 0.70 that repeated overhang measurement produced before this change.

#### Scenario: Fill space uses free height
- **WHEN** a Slide with a title, one line of text and one image with Fill space has 400 px of free height in its content area
- **THEN** the image frame grows by up to 400 px to fill the content area without overflow, the applied content scale is 1, and the image keeps its aspect ratio.

#### Scenario: Two media share the adjustment
- **WHEN** two images with Shrink first in the same column have preferred heights of 300 px and 200 px, minimum heights of 100 px, and the column overflows by 150 px
- **THEN** the first image gives up 100 px and the second 50 px, and the applied content scale is 1.

#### Scenario: Off keeps today's behavior
- **WHEN** a Slide whose media all use Off overflows by a factor of 1.5
- **THEN** the media keep their preferred heights, and the applied content scale is about 0.667.

#### Scenario: An expanded Slide is not fitted
- **WHEN** a Slide with Expand content height contains an image with Shrink first
- **THEN** the image keeps its preferred height, the Slide scrolls, and no content scale is applied.

#### Scenario: Late media loading
- **WHEN** an image without an authored height finishes loading after the Slide was first fitted
- **THEN** the runtime fits the Slide again with the image's natural size, and the result equals fitting with the image already loaded.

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
