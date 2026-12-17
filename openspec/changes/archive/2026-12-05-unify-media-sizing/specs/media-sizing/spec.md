# Delta: media-sizing

## Purpose

Publishing renders an image, video or diagram at a size the author chooses separately for the Presentation and the Document. This capability owns *Media size*, *Preferred media height* and *Media cropping*, as defined in [domain-model-changes.md](../../domain-model-changes.md#changed-meaning-and-terminology). It also owns the retirement of the media inputs these values replace. How Fit to slide and Fill free space media take part in *Fit slide content* is owned by [slide-content-fitting](../slide-content-fitting/spec.md). Background media are not covered.

## ADDED Requirements

### Requirement: Choose a Presentation media size

Authoring SHALL offer a presentation-only Media size with the choices Fit to slide, Fill free space, Fixed size and Original size on content nodes that contain an image, a video or a diagram. A missing value SHALL mean Fit to slide. The choice SHALL use the existing settings precedence and contextual field rules for media fields. Fields SHALL be offered only for the choices they affect:
- the presentation width and height only for Fixed size;
- the preferred height and the minimum height only for Fit to slide and Fill free space.

Publish generation SHALL reject a stored Media size outside the four choices, or an invalid length in these fields, with a Diagnostic at the content node, and the current build SHALL remain unchanged.

#### Scenario: Fields follow the chosen size
- **WHEN** an author opens the Image tab of a Slide child block that contains an image, and changes Presentation Media size from Fit to slide to Fixed size
- **THEN** Preferred height and Minimum height disappear, and Width and Height appear. The Document fields of the same tab are unchanged.

#### Scenario: Reject an unknown size
- **WHEN** a graph stores the Presentation Media size `stretch` on an image and the author generates the Presentation
- **THEN** generation reports a Diagnostic at that block, and the previously current Presentation remains available.

### Requirement: Render the Presentation media size

The Presentation renderer and runtime SHALL size each medium by its Presentation Media size before *Fit slide content* changes any height:
- **Fit to slide:** starts at its Preferred media height. That is the author's preferred height or, without one, the declared default of 500 px, which a template can override. The width follows the picture's proportions.
- **Fill free space:** starts like Fit to slide.
- **Fixed size:** uses the set width and height. When only one of them is set, the other follows the picture's proportions.
- **Original size:** uses the intrinsic size of the file.

In every choice the frame SHALL NOT be wider than its column. When the column limits the width, the height SHALL follow the proportions. Except for a Fixed size frame with Fill frame and crop edges, the frame SHALL have the picture's proportions, so the whole picture is visible and the media alignment positions it within the column. Without the browser runtime, media SHALL render at this starting size.

#### Scenario: A portrait image no longer enlarges the Slide
- **WHEN** the Slide *Ralph Wiggum Loop* has a 350×572 image with Fit to slide and no preferred height in a 776 px wide column, and a 714 px content area
- **THEN** the image frame is about 306×500 px, the applied content scale is 1, and the two-column group spans the full content width.

#### Scenario: Fill free space enlarges a diagram
- **WHEN** a Slide contains only a 513×646 diagram in a 1568 px wide column and a 714 px content area, once with Fit to slide and once with Fill free space
- **THEN** the frame is about 397×500 px with Fit to slide, and about 567×714 px with Fill free space. Both apply content scale 1.

#### Scenario: Original size is limited by the column
- **WHEN** a 2000×1000 image with Original size is placed in a 776 px wide column
- **THEN** its frame is 776×388 px, and it does not change before the uniform content scale.

#### Scenario: Left alignment applies to a narrow picture
- **WHEN** a portrait image with Fit to slide and media alignment Left is shown in a column wider than the picture
- **THEN** the left edge of the visible picture equals the column's left edge within 1 px.

### Requirement: Choose and render a Document media size

Authoring SHALL offer a document-only Media size with the choices Text width, Original size and Fixed size on the same content nodes. A missing value SHALL mean Text width. Fields SHALL be offered only for the choices they affect:
- the document width and height only for Fixed size;
- the document maximum height only for Text width.

The Document renderer SHALL size each medium as follows:
- **Text width:** the width of the text column. The height follows the picture's proportions and is at most the maximum height. The maximum height is the author's value, as a length or as a percentage of the page's body height; without one it is the declared default of 50 % of the body height. When the maximum height limits the medium, its width SHALL shrink proportionally, and the media alignment SHALL position it.
- **Original size:** the file's intrinsic size, at most the column width.
- **Fixed size:** the set document width and height.

Publish generation SHALL reject an unknown choice or an invalid length with a Diagnostic at the content node. Presentation-only values SHALL NOT affect the Document.

#### Scenario: A tall image stays on one page
- **WHEN** a 350×572 image with Text width is placed in a 160 mm text column on a page whose body is 240 mm high
- **THEN** the image is rendered 120 mm high and about 73 mm wide, aligned by its media alignment.

#### Scenario: A landscape image uses the text width
- **WHEN** a 2000×1000 image with Text width is placed in the same text column
- **THEN** the image is rendered 160 mm wide and 80 mm high.

#### Scenario: Presentation size does not reach the Document
- **WHEN** an image has Presentation Media size Fill free space and no Document value
- **THEN** the Typst source for the image equals the source generated for Text width without any presentation value.

### Requirement: Crop media only in a fixed frame

Authoring SHALL offer Media cropping, shared by both outputs, with the choices Show whole image and Fill frame and crop edges, only while at least one output has Media size Fixed size with both its width and height set. A missing value SHALL mean Show whole image. In such an output, Fill frame and crop edges SHALL make the picture cover the whole frame and cut off its edges outside the frame, and Show whole image SHALL keep the whole picture visible inside the frame. In every other output Media cropping SHALL have no effect.

#### Scenario: Crop a photo into a banner
- **WHEN** a 1200×900 photo has Presentation Media size Fixed size with width 600 px and height 300 px, and Media cropping Fill frame and crop edges
- **THEN** the photo fills the 600×300 px frame without empty space, and its top and bottom are cut off.

#### Scenario: Cropping is hidden where it has no effect
- **WHEN** an author opens the Image tab of an image whose Presentation Media size is Fit to slide and whose Document Media size is Text width
- **THEN** Media cropping is not offered.

### Requirement: Retire the replaced media inputs

The schema update SHALL retire the shared fields *Media width* (`media_width`) and *Media height* (`media_height`), the field *Presentation media autoscale* (`presentation_media_autoscale`), and the choice `natural` of `media_fit`, using the existing retired-input handling. Stored values SHALL remain in the graph. They SHALL NOT be offered for editing and SHALL NOT be converted. Publish generation SHALL ignore them with a warning at the content node. The output SHALL equal the output of the same node without those values. The presentation and document width and height fields and the choices `contain` and `cover` of `media_fit` SHALL remain.

#### Scenario: Old values are kept but ignored
- **WHEN** an image block stores Media width `80%` and Media fit `natural`, the author updates the schema, and generates the Presentation
- **THEN** the block renders with Fit to slide, generation reports one warning for each retired input at that block, and the graph still stores both values.

#### Scenario: An output-specific width becomes a Fixed size dimension
- **WHEN** an image block stores Presentation media width `400px`, and the author sets Presentation Media size to Fixed size
- **THEN** the image renders 400 px wide with the height following its proportions, and no retired-input warning is reported for that width.
