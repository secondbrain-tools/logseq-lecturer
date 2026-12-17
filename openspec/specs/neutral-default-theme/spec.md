# neutral-default-theme Specification

## Purpose

Specialize Publishing's existing Plan output and Publish generation processes with a neutral, customizable template. Foundation process definitions and atomic generation guarantees remain authoritative in suite-foundation. This capability introduces no separate process or native field.

## Requirements

### Requirement: Resolve the neutral suite fallback

Publishing SHALL provide the exact template artifact `suite-default` for presentation and document output and use it when neither existing selection precedence nor an explicit Logseq Lecturer default supplies a template. Existing explicit request, publication, Design profile, preset and configured default selections SHALL retain their existing precedence and exact-ID validation. Resolving the fallback SHALL NOT write graph values or migrate saved explicit configuration.

#### Scenario: Export without a template choice
- **WHEN** a publication has no request, publication, Design profile or preset template and Logseq Lecturer uses fresh defaults
- **THEN** both requested targets resolve to `suite-default` without creating a template field in the graph

#### Scenario: Keep an explicit existing design
- **WHEN** a publication explicitly selects an installed or configured `custom-design` while fresh Logseq Lecturer defaults select `suite-default`
- **THEN** its output uses `custom-design` with the saved selection intact

#### Scenario: Honor a saved Logseq Lecturer default
- **WHEN** Logseq Lecturer settings explicitly select `native` as the default and the publication has no overriding selection
- **THEN** presentation output resolves to `native` and the saved default is unchanged

#### Scenario: Reject a missing explicit artifact
- **WHEN** a publication explicitly names an artifact absent from its configured catalog
- **THEN** export reports the existing unknown-artifact failure rather than substituting `suite-default`

### Requirement: Render a neutral starting design

The new template SHALL retain the reference design's supported content, layout, tables, semantic views, chapter heading defaults and metadata behavior while providing an institution-independent light default with dark text and a restrained accent. Uncustomized presentation title and content slides SHALL have no decorative photograph, institutional brand rails or literal `I` prefixes before headings/list items. Lists SHALL use conventional bullets where existing bullet visibility settings permit them. The document shell SHALL start without the inherited dotted notes background or reserved notes column. Authored content, target-specific bullet visibility, backgrounds, bare-slide settings and semantic tone choices SHALL remain effective.

#### Scenario: Render a title and nested content list
- **WHEN** the neutral template renders title metadata, a content heading and a two-level unordered list without appearance overrides
- **THEN** the title has a plain surface, the heading has no decorative prefix, the list has conventional markers, and each authored text and metadata value appears once

#### Scenario: Hide bullets explicitly
- **WHEN** a list has explicit presentation bullets disabled
- **THEN** that presentation list has no visible default markers while unrelated lists retain theirs

#### Scenario: Preserve an authored background
- **WHEN** a title slide has an explicit supported background image
- **THEN** that image renders with its authored settings despite the absence of a template background image

#### Scenario: Compile the neutral document
- **WHEN** the same publication is exported as a document using fresh appearance defaults
- **THEN** a PDF is produced with the authored content, a plain page background and no empty notes column

### Requirement: Customize appearance through existing boundaries

The new template SHALL consume existing resolved Design profile theme fields for palette, typography, spacing, radius and semantic tones wherever those values apply. It SHALL offer a documented, centralized template customization surface for list marker shape, optional heading decoration and optional presentation background. These options SHALL NOT require editing renderer code or unrelated component stylesheets. Marker customization SHALL preserve list semantics and respect existing explicit bullet visibility. Template defaults SHALL remain lower priority than authored supported overrides. Theme styling values are treated as data. Title Slide style is authored through the separate requirement for its selection and resolution.

#### Scenario: Change a palette once
- **WHEN** a Design profile sets accent to `#245b78`, text to `#20252b` and background to `#fafafa`
- **THEN** the new presentation's accent-bearing headings, links, tables and applicable decoration use the resolved accent, its content uses the resolved text/surface colors, and document output uses the same applicable resolved palette

#### Scenario: Restyle markers independently
- **WHEN** a template maintainer changes the documented list marker setting from round to square and leaves heading decoration disabled
- **THEN** visible unordered lists use square markers, headings remain unprefixed, numbered lists retain their numbers and bullet-disabled lists remain unmarked

#### Scenario: Add optional decoration
- **WHEN** a maintainer enables the documented optional heading decoration and a captured background asset in a custom copy of the template
- **THEN** those decorations appear without renderer changes and an explicitly authored slide background retains precedence

### Requirement: Ship a captured and compatible resource closure

The new template SHALL be discoverable and usable from development and installed built-in catalogs. Its declared closure SHALL contain all runtime-required styles, fonts, scripts and configured assets, and SHALL NOT depend on the reference worktree or mutable sibling-template files at rendering time. Existing designs, IDs, aliases and preset bindings SHALL retain their meaning when the configured catalog supplies their artifacts. Publishing SHALL diagnose an explicitly selected missing design without substituting a different design or rewriting the selection. The public package boundary is owned by suite-distribution. Publication failure SHALL retain the existing generation according to suite-foundation.

#### Scenario: Render from installed resources
- **WHEN** an installed Logseq Lecturer resolves `suite-default` without any source checkout present
- **THEN** presentation rendering and document compilation succeed using packaged and captured resources only

#### Scenario: Keep a captured generation stable
- **WHEN** a maintainer edits source theme files after a generation has captured its resources
- **THEN** that generation's rendered resource bytes remain unchanged and the edited appearance is eligible only for a later capture

#### Scenario: Restore an explicit local design
- **WHEN** a saved selection names a design omitted from the installed catalog and the user then enables a valid local catalog containing the original ID and dependencies
- **THEN** the first export reports the missing ID and the next export uses the original design without changing the saved template ID

### Requirement: Provide an editable Suite Default reference

Publishing SHALL provide the complete editable Suite Default template at `template-modules/templates/suite-default/` in the suite repository, including the presentation and document entrypoints and their template-local resources. The bundled default Theme SHALL also have an editable reference at `template-modules/themes/default/`. The bundled artifact SHALL be derived from that source. The reference SHALL identify the manifest and the supported appearance entrypoints for both outputs.

#### Scenario: Find both source entrypoints
- **WHEN** a maintainer follows the repository README link to Suite Default in a clean checkout
- **THEN** the linked directory contains the `suite-default` manifest, the HTML and Typst entrypoints, and the appearance files for both formats

### Requirement: Copy a bundled template

Publishing SHALL let a desktop user start Copy template from a bundled template, provide a destination catalog and a new template ID, and confirm or cancel. Success SHALL create a complete, discoverable artifact with the requested own ID, its declared template-local resources and its existing plugin and runtime references. The result SHALL identify the destination and explain how to enable and select it. The action SHALL preserve the current saved settings and every existing file on cancellation, invalid input, ID or destination conflict, or failure. A failed or interrupted copy SHALL NOT expose a partial artifact to catalog discovery. Logseq Lecturer upgrades SHALL NOT update successful copy files.

#### Scenario: Customize Suite Default from an AppImage
- **WHEN** a user copies installed `suite-default` as `my-theme` into a new user catalog, enables that catalog alongside built-ins, and selects `my-theme`
- **THEN** both targets resolve the new ID with their default plugin and runtime dependencies and editing the copy's appearance affects later exports using that copy

#### Scenario: Preserve the copy across upgrades
- **WHEN** a later installed version includes a changed Suite Default stylesheet
- **THEN** the copy's edited stylesheet bytes remain intact and its template ID is unchanged

#### Scenario: Reject a conflicting destination
- **WHEN** the user requests an ID already in the active template catalog or chooses a destination that already exists
- **THEN** Logseq Lecturer reports the conflict and leaves the existing artifact and settings intact

#### Scenario: Interrupt a copy before completion
- **WHEN** writing a declared resource fails before the copy is published
- **THEN** the action reports failure and native catalog discovery does not see the requested copy ID

### Requirement: Select and inherit an independent Theme

Publishing SHALL let a Publication or its Design profile select a compatible Theme by exact ID independently of the Template. An explicit output request SHALL take priority over the Publication choice, which SHALL take priority over the Design profile choice and then the Template's declared default Theme. Suite Default SHALL declare the bundled `default` Theme as its default. Existing Templates without Theme support SHALL continue to render when no Theme is selected.

A Theme SHALL be able to reference one parent Theme. A catalog SHALL support multiple Base themes. Resolution SHALL merge from Base theme to derived Theme, with values and resource roles supplied by the derived Theme taking priority. Missing values SHALL inherit. Explicit publication or Design profile values and authored content SHALL retain their existing precedence over applicable Theme defaults. The effective Theme SHALL supply shared appearance values and may supply target-specific decoration and assets. For a shared Theme selection, Reveal and Typst SHALL use the same resolved Theme identity and capture the resources applicable to each requested output. An unknown Theme or parent, a parent cycle, an incompatible Template or a missing declared asset SHALL fail with a diagnostic before any new generation is committed.

#### Scenario: Apply a derived Theme to both outputs
- **WHEN** a Publication selects `hochschule` with `suite-default`, and `hochschule` inherits the text color from `default` and supplies its own accent, supported font and cover image
- **THEN** Reveal and Typst retain the Suite Default structure and use the inherited text color and the child accent and font, and place the captured cover image according to each target's Theme settings

#### Scenario: Resolve a different Base theme and keep a local override
- **WHEN** a Design profile selects a derived Theme whose parent is a second Base theme, and the Publication specifies its own accent
- **THEN** the exports inherit the second Base theme's applicable defaults and retain the Publication accent

#### Scenario: Reject invalid inheritance
- **WHEN** a selected Theme names a missing parent or participates in an inheritance cycle
- **THEN** export reports the offending Theme and reference or cycle, and leaves the last committed output in place

#### Scenario: Preserve a previously generated skin
- **WHEN** a Theme asset is edited after a generation has captured it
- **THEN** the previous generation retains the original asset bytes and a later export can capture the updated asset

### Requirement: Compose local appearance from Suite Default and a Theme

Publishing SHALL provide supported local document designs as Themes usable with Suite Default. A document Theme MAY supply its own page-layout module, including a running header or an optional reserved note area. The document renderer SHALL retain publication title and supported column settings when a compatible page-layout Theme is selected. Local branding resources SHALL remain outside the installed public catalog.

#### Scenario: Compile a two-column document with a note area
- **WHEN** a publication selects Suite Default, the local Standard Vscode Theme and two document columns
- **THEN** the compiled PDF retains its title above the body columns and its dotted note area, with the running header starting on page two

#### Scenario: Apply legacy Typst heading accents
- **WHEN** a publication selects Suite Default and the local Legacy Typst Headings Theme for document output
- **THEN** the PDF shows larger bold chapter headings with a thick red left rule and section headings with a thin blue-gray left rule
- **AND** the publication title retains its layout and the styled headings retain their outline entries

#### Scenario: Retire a development Template ID
- **WHEN** a publication explicitly names the removed local Template ID standard-vscode
- **THEN** the current unknown-artifact diagnostic names the obsolete selection and the stored value remains available for manual correction

#### Scenario: Use a local preset with Suite Default
- **WHEN** an author selects the local HS Esslingen LLM App Preset and no source explicitly selects a Template
- **THEN** the resolved Template is Suite Default and the App Preset supplies the LLM Explainer app

### Requirement: Select Theme and App Preset independently in Logseq Lecturer

The Logseq Lecturer desktop app SHALL display two single-selection Theme lists, Presentation and Document, alongside the independent App Preset list. Each Theme list SHALL offer only Themes whose declared outputs include its target and identify Themes that support both. A single selection SHALL change only its own target. Double-clicking a Theme marked Both SHALL apply that Theme to both targets. Each list SHALL allow independent restoration of its native field. A shared reset SHALL clear all three desktop overrides. Overrides SHALL affect the corresponding export requests and preserve stored native fields and advanced Template overrides.

#### Scenario: Override only the Theme
- **GIVEN** a Publication inherits the HS Esslingen LLM App Preset from its Design profile
- **WHEN** the user selects the Esslingen Presentation Theme and leaves the App Preset list on native selection
- **THEN** the Reveal export uses the Esslingen Presentation Theme and includes LLM Explainer from the inherited App Preset

#### Scenario: Override only the App Preset
- **GIVEN** a Publication has the Esslingen Presentation Theme
- **WHEN** the user selects the Standard ANN App Preset and leaves the Theme list on native selection
- **THEN** the Reveal export preserves the Esslingen Presentation Theme and includes ANN Demonstrator from the selected App Preset

#### Scenario: Apply both desktop overrides
- **GIVEN** a Publication has a native Theme and a native Preset
- **WHEN** the user selects the Esslingen Presentation Theme and the Standard ANN App Preset in Logseq Lecturer
- **THEN** the Reveal export uses the Esslingen Presentation Theme and the ANN Demonstrator bundle, while the saved Publication selections retain their original values

#### Scenario: Clear either override and restore both native values
- **GIVEN** both desktop overrides are set and the Publication resolves distinct native values for both fields
- **WHEN** the user restores native selection in the Theme list alone
- **THEN** the next export uses the native Theme and the desktop App Preset
- **AND WHEN** the user restores native selection with the shared reset
- **THEN** the next export uses both native values and any existing advanced Template override remains effective

#### Scenario: Pair output-specific Themes
- **WHEN** a user selects Esslingen Presentation under Presentation and HS Esslingen under Document
- **THEN** one combined export binds the Esslingen Presentation Theme to Reveal and HS Esslingen to Typst

#### Scenario: Apply a shared Theme deliberately
- **GIVEN** Document is set to HS Esslingen
- **WHEN** the user single-clicks Default under Presentation
- **THEN** Document retains HS Esslingen
- **AND WHEN** the user double-clicks Default under Presentation
- **THEN** both lists select Default
- **AND WHEN** the user then chooses HS Esslingen under Document
- **THEN** Presentation retains Default

### Requirement: Limit App Presets to composition dependencies

An App Preset SHALL use the existing Preset artifact type and contain only app selections and plugin or runtime additions and removals as composition settings. The desktop App Preset list SHALL offer only Presets that meet that restriction. The four local project Presets SHALL retain their IDs and dependency declarations. Existing general Presets SHALL remain resolvable through native selection, CLI and configuration.

<!-- ANCHOR: app-preset -->
An App Preset is a Preset artifact that supplies composition dependencies under the composition requirements. Its identity is independent of Template and Theme selection.
<!-- ANCHOR_END: app-preset -->

#### Scenario: Preserve the independent Template selection
- **GIVEN** a Publication resolves a compatible custom Template through its Design profile
- **WHEN** the user selects the HS Esslingen LLM App Preset in Logseq Lecturer
- **THEN** the export retains the custom Template and includes LLM Explainer

#### Scenario: Resolve an existing general Preset
- **GIVEN** a catalog Preset explicitly selects a Template
- **WHEN** Logseq Lecturer loads the catalog and exports a Publication that selects that Preset natively
- **THEN** the App Preset list excludes that Preset and native resolution continues to use its declared Template under the existing precedence rules

### Requirement: Resolve a Title Slide style independently of the Theme

Publishing SHALL resolve the presentation style of a Title Slide in this order: explicit Slide value, referenced Design profile value, effective Theme default, and the Template default. Suite Default SHALL support the stable style IDs `plain` and `banner` and default to `plain`. A style SHALL arrange the same authored title content and metadata once and preserve authored background precedence and existing title visibility. Document rendering SHALL retain its current behavior. A legacy presentation with no style choice SHALL render using its existing shell. An explicit style that the selected Template cannot apply SHALL produce a visible diagnostic and SHALL NOT replace the prior committed generation.

#### Scenario: Apply different title styles within one presentation
- **WHEN** a publication uses a Theme that defaults to Banner and two Title Slides inherit and explicitly select Plain respectively
- **THEN** the first slide uses the Theme's Banner arrangement, the second uses Plain and each slide renders its authored title and metadata once

#### Scenario: Fail an unsupported explicit variant
- **WHEN** a Title Slide explicitly selects Banner with a legacy Template that does not expose the style interface
- **THEN** the publication reports the incompatible style and retains the previous successful output

### Requirement: Apply Theme-owned edge decoration in the shared frame

A compatible Theme MAY declare an edge-decoration stylesheet. Publishing SHALL bind the declared resource and its declared assets to a single optional edge-decoration region in the shared Reveal frame. The effective Theme inheritance chain SHALL resolve that resource using its existing child-overrides-parent rule. The renderer SHALL keep the region outside the scaled slide canvas and hide it on Title Slides, Bare slides and slides with Hide decoration enabled. The Default Theme SHALL render without edge decoration. Theme decoration SHALL leave content and interactions reachable and SHALL NOT require a separate authored selector or artifact type. An explicitly configured incompatible or missing resource SHALL produce a diagnostic before publishing a new generation.

#### Scenario: Style edges for a local Theme
- **WHEN** a local Theme declares right and bottom rails and a presenter navigates from a standard slide to a Title Slide and then to a slide with Hide decoration enabled
- **THEN** the rails are present on the standard slide and hidden on the other two slides while content remains usable

#### Scenario: Reuse the same frame with the neutral Theme
- **WHEN** an author switches from the local branded Theme to Default for a new export
- **THEN** the shared Template renders without rails and the selected Slide layout and Table view remain effective

### Requirement: Style existing layouts and Table views

Suite Default SHALL expose documented, scoped presentation styling hooks for existing layouts and Table views. A compatible Theme MAY use those hooks to style the selected variant while retaining authored structure, layout resolution, table semantics and constraints. This capability SHALL reuse the existing Authoring controls for layout and Table view.

#### Scenario: Change appearance while preserving arrangement
- **WHEN** a publication uses a two-column layout and an existing highlighted Table view and selects a local Theme that styles those variants
- **THEN** the rendered output retains its columns, rows and header semantics and applies the Theme's appearance to those variants

### Requirement: Paint the presentation frame in the Slide's background

Suite Default SHALL paint the frame, the area of the presentation window outside the scaled slide canvas, in the resolved background colour of the Theme. A standard Slide without an authored background SHALL therefore show no border of another colour, whatever the proportions of the window are. An authored Slide colour and an authored Slide background SHALL keep covering the frame.

#### Scenario: Use a background that is not white
- **WHEN** a Design profile sets Theme background to `#fdfcf9` and a standard Slide is shown in a window of 1280 × 720 pixels
- **THEN** the frame around the Slide has the colour `#fdfcf9`, the same as the Slide

#### Scenario: Show a Slide in a window of other proportions
- **WHEN** the same Presentation is shown in a window of 1024 × 768 pixels
- **THEN** the bands above and below the Slide have the colour `#fdfcf9`

#### Scenario: Keep an authored Slide colour
- **WHEN** a Slide has the authored Slide colour `#cfe6e1`
- **THEN** the Slide and the frame around it show that colour

### Requirement: Scale the footer with the Slide

Suite Default SHALL size the footer text in proportion to the displayed Slide, using the placement specified by Show three footer texts in Suite Default.

#### Scenario: Present in a small and a large window
- **WHEN** a standard Slide is shown in a window of 1280 × 720 pixels and then in a window of 1920 × 1080 pixels
- **THEN** the height of the footer's text is the same share of the height of the Slide title in both windows

#### Scenario: Align the footer with the content
- **WHEN** a standard Slide with a title, the default left and right footer text is shown
- **THEN** the left footer text begins at the horizontal position at which the title begins, and the right footer text ends at the right edge of the content area

### Requirement: Space the content of a Slide relative to its text size

Suite Default SHALL derive the distances that it sets itself from the text size of the Slide or block that they belong to: the inset of the content from the Slide's edge, the padding of a Card and of a Callout, the distance between two paragraphs of one block, and the default gap between the parts of a layout. A **Theme spacing** that a Design profile or a Theme supplies as a length SHALL keep that length.

#### Scenario: Lay out two Cards without any spacing setting
- **WHEN** a Slide with the layout Columns holds two Cards, and neither the Publication nor its Design profile nor its Theme sets a spacing or a gap
- **THEN** the distance between the Cards is at least half the Slide's text size, and each Card's padding is at least half the Slide's text size

#### Scenario: Reduce the text of one Card
- **WHEN** one of two otherwise equal Cards has **Font scale** 0.8
- **THEN** its padding is 0.8 times the padding of the other Card

#### Scenario: Keep an authored spacing
- **WHEN** a Design profile sets Theme spacing to `8pt` and a layout uses the gap Medium
- **THEN** the gap between the parts of the layout is 8 pt on the slide canvas, as before this requirement

### Requirement: Show a clear order of text sizes on a standard Slide

Suite Default SHALL display a Slide title in the capitalization that the author wrote, and as the largest text of a standard Slide, at least one and a half times the size of body text. The chapter heading above the title and a figure caption SHALL be smaller than body text. The title of a Card, a Callout or a Group that has children SHALL be heavier than the text of those children; a block without children SHALL keep the weight of body text.

#### Scenario: Read a Slide title as written
- **WHEN** a Slide has the title "One outline, two outputs" and body text
- **THEN** the title is displayed as "One outline, two outputs", and its text size is at least 1.5 times the size of the body text

#### Scenario: Read a figure caption
- **WHEN** a Slide shows a picture with a caption beside a paragraph
- **THEN** the caption's text size is smaller than the paragraph's

#### Scenario: Tell a Card's title from its content
- **WHEN** a Card "The Lecturer plugin" has three child texts and another Card "First, this block fades in." has no children
- **THEN** "The Lecturer plugin" is displayed heavier than its three children, and "First, this block fades in." is displayed in the weight of body text

### Requirement: Draw semantic surfaces and tone labels consistently

Suite Default SHALL give a Card and a Callout the same corner radius, taken from the resolved Theme radius, and SHALL mark a Callout with its tone colour. Each tone label SHALL show an icon of its own tone before the name of the tone, so that no two of Information, Success, Warning, Danger and Important share an icon. The icon is decoration; the accessible name of the label SHALL remain the name of the tone.

#### Scenario: Tell Warning from Danger
- **WHEN** a Slide shows a Callout with the tone Warning beside a Callout with the tone Danger
- **THEN** the two tone labels show different icons, each in its own tone colour, and their accessible names are "Warning" and "Danger"

#### Scenario: Nest a Callout in a Card
- **WHEN** a Card contains a Callout and no Theme radius is set
- **THEN** both have rounded corners of the same radius

#### Scenario: Set square corners
- **WHEN** a Design profile sets Theme radius to `0`
- **THEN** the Card and the Callout both have square corners

### Requirement: Open a Chapter with its title as the headline

On a generated chapter-start slide Suite Default SHALL display the Chapter's title in the capitalization that the author wrote and as the largest text of the slide, larger than the title of a standard Slide. The entries of a Presentation roadmap and of Chapter contents SHALL be smaller than body text. When the current Chapter is highlighted, its entry SHALL differ from the other entries in colour and in weight, and the other entries SHALL use the muted text colour. Which lists, entries, headings and links the slide has remains defined by `presentation-contents`.

#### Scenario: Open the second of twelve Chapters with a roadmap
- **WHEN** the Chapter "Set up" of a Publication with twelve Chapters starts with a Presentation roadmap that highlights the current Chapter
- **THEN** "Set up" is displayed as written and larger than the title of the following standard Slide, the entry "Set up" is displayed in the accent colour and heavier than the eleven other entries, and those entries use the muted text colour

#### Scenario: Open a Chapter with both lists
- **WHEN** a Chapter starts with the mode Both
- **THEN** the Chapter's title is still the largest text of the slide, and both lists are complete and readable without overlapping it

### Requirement: Order the texts of a Title Slide by importance

In the Title Slide styles Plain and Banner Suite Default SHALL display the title as the largest text, the subtitle smaller and in regular weight, and the date and the author as the smallest texts, each in the capitalization that the author wrote. In the style Banner, with the colours of the bundled Theme `default`, the text on the banner SHALL have a contrast of at least 4.5 : 1 against the banner.

#### Scenario: Read a Banner Title Slide
- **WHEN** a Title Slide in the style Banner has the title "Logseq Lecturer tour", the subtitle "From a Logseq outline to slides and a handout", a date and an author
- **THEN** the subtitle is displayed as written, the title's text size is larger than the subtitle's, and the subtitle's is larger than the date's and the author's

#### Scenario: Read a Plain Title Slide
- **WHEN** a Title Slide in the style Plain has a title, a subtitle, a date and an author
- **THEN** the four texts have the same order of sizes, and the title is displayed in the capitalization that the author wrote

### Requirement: Declare and resolve Theme tokens

Publishing SHALL let a Template declare Theme tokens. A declaration SHALL give the token's name, its type and the outputs it applies to, and MAY give a default. The token types `color` and `length` SHALL be supported. A compatible Theme SHALL be able to set a declared token by name.

For each requested output Publishing SHALL resolve every token that the selected Template declares for that output from the first of these sources that has a value: **Theme extensions** of the referenced Design profile, the Themes of the effective chain from the selected Theme to its Base theme, and the Template's default. A token for which no source has a value SHALL remain unset. Publishing SHALL make each resolved token available to the Template and to the Theme's resources of that output under the token's name, as data of the declared type.

Publishing SHALL fail with a diagnostic before any new generation is committed when a Theme's value for a declared token or a Template's default does not match the token's type, or when **Theme extensions** gives a value of the wrong type for a declared token. The diagnostic SHALL name the token and the Theme, Template or field that supplied the value. When a Theme of the effective chain sets a token that the selected Template does not declare for any output, Publishing SHALL ignore the value, SHALL complete the generation and SHALL report a warning that names the Theme, the token and the Template. A token that is declared for the other output only SHALL be ignored for the requested output without a diagnostic. A key of **Theme extensions** that is not the name of a declared token SHALL be passed on as data, as before. A Template without declarations and a Theme without tokens SHALL render as before.

#### Scenario: Inherit a token and replace it in a derived Theme
- **WHEN** a Template declares the length token `slide-text-size` with the default `36px`, the Base theme `campus` sets it to `34px`, the derived Theme `campus-seminar` sets nothing and the derived Theme `campus-lecture-hall` sets `40px`
- **THEN** a Presentation with `campus-seminar` resolves the token to `34px`, one with `campus-lecture-hall` to `40px`, and one with a Theme outside that chain to `36px`

#### Scenario: Replace a token for one Design profile
- **WHEN** the Theme `campus` sets `slide-text-size` to `34px`, and the Design profile of one Publication has the **Theme extensions** `{"slide-text-size": "30px"}`
- **THEN** that Publication's Presentation resolves the token to `30px`, and a Publication with the same Theme and no such value resolves it to `34px`

#### Scenario: Report a misspelled token
- **WHEN** the Theme `campus` sets `slide-text-sise: 34px` and is selected with Suite Default
- **THEN** the Presentation is generated with body text of 36 px on the slide canvas, and a warning names `campus`, `slide-text-sise` and `suite-default`

#### Scenario: Reject a value of the wrong type
- **WHEN** the Theme `campus` sets the colour token `accent-secondary` to `34px`
- **THEN** generation fails with a diagnostic that names `campus` and `accent-secondary`, and no new generation is committed

#### Scenario: Keep other extension data
- **WHEN** a Design profile has the **Theme extensions** `{"brand-code": "HE"}` and the selected Template declares no token `brand-code`
- **THEN** generation succeeds, and the theme data of the output contains `brand-code` with the value `HE`

#### Scenario: Export the other output of a shared Theme
- **WHEN** a Theme for both outputs sets a token that the Template declares for the Presentation only, and the author exports the Document
- **THEN** the PDF is produced without a diagnostic about that token

#### Scenario: Use a token in a Document Theme module
- **WHEN** a Template declares the colour token `rule-colour` for the Document, a Theme sets it to `#c8102e`, and the Theme's Document module draws a rule in the colour it receives under that name
- **THEN** the PDF is produced and its rule has the colour `#c8102e`

### Requirement: Offer Slide text size, Slide inset and a second accent as Theme tokens of Suite Default

Suite Default SHALL declare three Theme tokens for the Presentation:

- `slide-text-size`, a length with the default `36px`: the size of body text on the 1600 × 900 slide canvas. The text sizes and distances that Suite Default derives from the body text SHALL follow it.
- `slide-inset`, a length with the default `56px`: the distance between the left and right edge of the Slide and its content. The top and bottom insets SHALL keep their proportion to it, and the footer and the slide number SHALL keep starting at it.
- `accent-secondary`, a colour without a default: the colour of the short rule of a Plain Title Slide, of the highlighted current entry of a contents list, and of the optional heading marker. While the token is unset, these three SHALL use the resolved accent.

The bundled Theme `default` SHALL set `accent-secondary` to `#b5541c` and SHALL set neither of the other two tokens. A Theme that extends `default` SHALL inherit that value unless it sets its own.

#### Scenario: Present with larger text
- **WHEN** a Theme sets `slide-text-size` to `40px` and a standard Slide has a title, a paragraph and a Card
- **THEN** the paragraph's text size on the slide canvas is 40 px, the title's text size is 64 px, and the Card's padding has the same proportion to its text size as without the token

#### Scenario: Present with a wider inset
- **WHEN** a Theme sets `slide-inset` to `84px` and a standard Slide has a title and a date in the footer
- **THEN** the title begins 84 px from the left edge of the slide canvas, the date begins at the same horizontal position, and the top inset of the Slide is 60 px

#### Scenario: Mark with a second accent
- **WHEN** a Theme sets the accent `#245b78` and `accent-secondary` to `#c8102e`, and a Presentation has a Plain Title Slide, a chapter-start slide that highlights the current Chapter, and a standard Slide with a chapter heading and a link
- **THEN** the rule of the Title Slide and the highlighted entry have the colour `#c8102e`, and the chapter heading and the link have the colour `#245b78`

#### Scenario: Present with the bundled Theme
- **WHEN** a Publication uses Suite Default with the bundled Theme `default` and no **Theme extensions**, and has a Plain Title Slide and a standard Slide with a chapter heading and a link
- **THEN** body text is 36 px on the slide canvas, the title begins 56 px from the left edge, the rule of the Title Slide has the colour `#b5541c`, and the chapter heading and the link have the colour `#1b5f7a`

#### Scenario: Fall back to the accent
- **WHEN** a Base theme that does not extend `default` sets the accent `#245b78` and no `accent-secondary`
- **THEN** the rule of a Plain Title Slide and the highlighted entry of a contents list have the colour `#245b78`

### Requirement: Use the font families that a Template or Theme ships

Publishing SHALL let a Template and a Theme declare font families, each with the font files that provide it. A declared file SHALL be part of the artifact's declared resources and SHALL hold exactly one static face in TrueType or OpenType format.

For a requested output a font family SHALL be available when it is a bundled family or when the selected Template or a Theme of the effective chain declares it. When several of them declare the same family, the declaration of the most derived Theme SHALL replace the others, and a Theme's declaration SHALL replace the Template's. A family that is installed on the generating machine and is not shipped SHALL NOT be available.

When the resolved **Theme font** names an available family, the Presentation and the Document SHALL both set their body text in that family, with the weights and styles that its files provide, and SHALL show a character that the family lacks in DejaVu Sans. The files of every family that an output uses SHALL be part of that output, so that it shows the same family on a machine that has none of them installed. Code SHALL keep its present font.

When the resolved **Theme font** names a family that is not available, both outputs SHALL be generated with DejaVu Sans as before, and Publishing SHALL report a notice that names the requested family and lists the available families.

Publishing SHALL fail with a diagnostic before any new generation is committed when a declared file is missing, is not a font file of a supported kind, holds a face of another family than the declared one, or is declared under the name of a bundled family. The diagnostic SHALL name the artifact, the family and the file.

#### Scenario: Use a Theme's family in both outputs
- **WHEN** the Theme `campus` ships a regular and a bold file of the family `Source Serif 4`, declares that family and sets **Theme font** to `Source Serif 4`, and an author generates the Presentation and the PDF of a Publication with a paragraph that contains bold text
- **THEN** the paragraph is set in Source Serif 4 in both outputs, its bold text uses the bold file, and no notice about the font is reported

#### Scenario: Present on a machine without the font
- **WHEN** the generated Presentation of that Publication is copied to a machine on which Source Serif 4 is not installed and is opened there
- **THEN** the paragraph is still set in Source Serif 4, loaded from a file inside the copied folder

#### Scenario: Show a character that the family lacks
- **WHEN** the family of the Theme has no glyph for `→` and a paragraph contains "Outline → Slides"
- **THEN** both outputs show the arrow, taken from DejaVu Sans, and the words in the Theme's family

#### Scenario: Name a family that is not shipped
- **WHEN** a Design profile sets **Theme font** to `Helvetica Neue`, which is installed on the author's machine, and the Publication uses Suite Default with the Theme `default`
- **THEN** both outputs are generated with DejaVu Sans, and a notice names `Helvetica Neue` and lists `DejaVu Sans`, `DejaVu Sans Mono` and `Source Sans Pro` as available

#### Scenario: Reject a file of another family
- **WHEN** the Theme `campus` declares the family `Campus Sans` with a file whose face belongs to the family `Source Serif 4`
- **THEN** generation fails with a diagnostic that names `campus`, `Campus Sans`, the file and `Source Serif 4`, and the previous committed output is still in place

#### Scenario: Replace a family in a derived Theme
- **WHEN** the Base theme `campus` declares `Campus Sans` with two files, and the derived Theme `campus-2027` declares `Campus Sans` with two newer files
- **THEN** a Publication with `campus-2027` uses only the newer files, and a Publication with `campus` uses the original ones

### Requirement: Offer Source Sans Pro and a heading font in Suite Default

Publishing SHALL support the Theme token type `font`. Its value is the name of a font family. A token of this type whose family is not available SHALL be treated as unset, with the notice that the requirement "Use the font families that a Template or Theme ships" defines for an unavailable family.

Suite Default SHALL declare the family `Source Sans Pro` with the four files it ships. Without a **Theme font** its Presentation SHALL keep Source Sans Pro and its Document SHALL use the family that the requirement "Set the Document of Suite Default for reading" defines.

Suite Default SHALL declare the Theme token `font-heading` of the type `font` for the Presentation. While it is set, Slide titles, chapter headings, content headings and the title of a Title Slide SHALL use that family, and body text SHALL keep its own. While it is unset, these texts SHALL use the family of body text. The bundled Theme `default` SHALL NOT set the token.

#### Scenario: Print a handout in the font of the Slides
- **WHEN** a Design profile sets **Theme font** to `Source Sans Pro` and the Publication uses Suite Default with the Theme `default`
- **THEN** the body text of the Slides and of the PDF is set in Source Sans Pro, and no notice about the font is reported

#### Scenario: Keep both defaults
- **WHEN** a Publication uses Suite Default with the Theme `default` and no **Theme font**
- **THEN** the Slides are set in Source Sans Pro and the PDF in Source Sans 3

#### Scenario: Set a heading font for Slides
- **WHEN** the Theme `campus` ships and declares `Source Serif 4` and sets the token `font-heading` to `Source Serif 4`, and a standard Slide has a title and a paragraph
- **THEN** the title is set in Source Serif 4 and the paragraph in Source Sans Pro

#### Scenario: Name a heading font that is not shipped
- **WHEN** a Theme sets `font-heading` to `Georgia` and ships no such family
- **THEN** the Slide title is set in the family of body text, and a notice names `Georgia` and lists the available families

### Requirement: Set the Document of Suite Default for reading

Suite Default SHALL ship the family `Source Sans 3` with a regular, an italic, a bold and a bold italic face, and SHALL declare three Theme tokens for the Document:

- `document-font`, a font with the default `Source Sans 3`: the family of body text, lists, tables and headings;
- `document-text-size`, a length with the default `11pt`: the size of body text;
- `document-page-margin`, a length with the default `25mm`: the distance between the edges of the page and the text area on all four sides.

When the field **Theme font** of the effective Theme names an available family, the Document SHALL use that family instead of `document-font`. Code SHALL stay in DejaVu Sans Mono, and a character that the family lacks SHALL be set in DejaVu Sans. Bold text SHALL use the bold face. The distances between lines and paragraphs, and before and after headings, SHALL follow the size of their text. Two text columns SHALL stand 8 mm apart. The gap between blocks SHALL stay the one of the field **Theme spacing**.

Paragraphs, including the paragraphs of notes, SHALL be justified. Bullet lists, numbered lists, tables and headings SHALL be left-aligned.

A `document-font` whose family is not available SHALL be treated as unset, with the notice for an unavailable family; the Document then uses DejaVu Sans.

#### Scenario: Print an existing handout
- **WHEN** a Publication without **Theme font** and without tokens uses Suite Default with the bundled Theme `default` and is generated as a PDF
- **THEN** its body text is set in Source Sans 3 at 11 pt, the first line of the first page begins 25 mm from the left edge of the page, and a word in bold is set in the bold face of Source Sans 3

#### Scenario: Keep a Theme's own font
- **WHEN** the effective Theme sets **Theme font** to `DejaVu Sans`
- **THEN** the body text of the PDF is set in DejaVu Sans at 11 pt

#### Scenario: Adjust size and margin in a Theme
- **WHEN** a Theme sets `document-text-size` to `10pt` and `document-page-margin` to `20mm`
- **THEN** the body text is set at 10 pt and begins 20 mm from the left edge of the page

#### Scenario: Align paragraphs and lists
- **WHEN** a Slide holds a paragraph, a bullet list, a table and a note for the PDF, each with text of several lines
- **THEN** every full line of the paragraph and of the note ends at the same right edge, and the lines in the bullet list and in the table cells end where their last word ends

#### Scenario: Print in two columns
- **WHEN** a Publication with Suite Default sets the Document columns to 2
- **THEN** the PDF has two text columns within margins of 25 mm, its body text is set in Source Sans 3 at 11 pt, and a code block inside a column wraps within that column

#### Scenario: Show code
- **WHEN** a Slide of such a Publication holds a code block
- **THEN** the code in the PDF is set in DejaVu Sans Mono

### Requirement: Render a Slide in a variant that the Template supports

The stable variant IDs SHALL be `standard` and `inverse`. Publishing SHALL resolve the default Slide variant of a Publication in this order: the Publication's Slide variant, its Design profile's Slide variant, the Template's default, and `standard`. Publishing SHALL take the variant of an authored Slide from the Slide's own value and otherwise from the default Slide variant. Publishing SHALL take the variant of a generated Chapter-start Slide from the Chapter-start variant of its Chapter, then of the Publication, then of the Design profile, and otherwise from the default Slide variant. Other generated Slides SHALL take the default Slide variant. A Template SHALL declare the variants it supports; a Template without a declaration SHALL support `standard` only.

Publishing SHALL tell the Template the variant of each Slide. When a Slide asks for a variant that the selected Template does not support, Publishing SHALL render the Slide as `standard` and SHALL report a notice that names the Slide, the variant and the Template; the Presentation SHALL still be generated. When the unsupported variant is a default, the notice SHALL name the Publication once instead of every Slide.

Publishing SHALL also tell the Template for each Slide whether it is dark. A Slide SHALL be dark when the text colour of its variant is lighter than the background colour of its variant, compared by relative luminance.

A variant SHALL NOT change the content, the type, the layout or the visibility of a Slide, and SHALL NOT affect the Document.

#### Scenario: Use a Template without variants
- **WHEN** a Slide titled "Why sampling matters" has the variant Inverse and the Publication uses a Template that declares no variants
- **THEN** the Presentation is generated, the Slide has the colours of the other Slides, and a notice names the Slide, `inverse` and the Template

#### Scenario: Print the handout
- **WHEN** a Publication with one inverse Slide is generated as a PDF
- **THEN** the content of that Slide is printed like the content of the other Slides, with dark text on the page's background

#### Scenario: Make a whole deck inverse with one light Slide
- **WHEN** a Design profile sets the Slide variant Inverse, a Publication with that profile sets none, and one Slide of the Publication sets Standard
- **THEN** every authored Slide, the generated contents Slide and the bibliography Slide are inverse, and the one Slide is standard

#### Scenario: Open every Chapter on a dark Slide
- **WHEN** a Publication sets the Chapter-start variant Inverse and no default Slide variant, and has three Chapters with Chapter-start Slides
- **THEN** the three Chapter-start Slides are inverse and the authored Slides are standard

#### Scenario: Keep one Chapter opener light
- **WHEN** that Publication's second Chapter sets the Chapter-start variant Standard
- **THEN** the Chapter-start Slide of the second Chapter is standard and the other two are inverse

#### Scenario: Follow the deck's default at a Chapter start
- **WHEN** a Publication sets the Slide variant Inverse and no Chapter-start variant
- **THEN** its Chapter-start Slides are inverse

### Requirement: Offer an inverse Slide variant in Suite Default

Suite Default SHALL support the variants `standard` and `inverse`, and SHALL declare three Theme tokens of the type `color` for the Presentation, none with a fixed default:

- `inverse-background`: the background of an inverse Slide. While it is unset, the Theme's text colour SHALL be used.
- `inverse-text`: the text colour of an inverse Slide. While it is unset, the Theme's background colour SHALL be used.
- `inverse-accent`: the accent and the second accent of an inverse Slide. While it is unset, Suite Default SHALL derive it from the Theme's accent so that it differs from the inverse background with a contrast ratio of at least 3 to 1 for the bundled Theme `default`.

The bundled Theme `default` SHALL NOT set these tokens. A Theme therefore has an inverse variant without declaring anything.

On an inverse Slide every colour that Suite Default derives from background, text and accent — muted text, surfaces, borders, the fills of tones, the title rule, list markers and table bands — SHALL be derived from the inverse colours. Body text, titles and links SHALL keep a contrast ratio of at least 4.5 to 1 against the inverse background for the bundled Theme `default`. While an inverse Slide is the current Slide, the area around the Slide and the footer SHALL use the inverse colours as well.

A Slide background that the author sets SHALL lie above the variant's background as it does on a standard Slide, and the text SHALL keep the variant's colours. A code block SHALL keep the surface and the colours it has on a standard Slide.

On a dark Slide, whatever its variant, Suite Default SHALL show a formula light, so that a formula with black glyphs is readable.

#### Scenario: Make one Slide stand out
- **WHEN** a Publication uses Suite Default with the Theme `default`, and the Slide "Why sampling matters" with a title, a paragraph and a list is inverse
- **THEN** the Slide's background is `#20252b`, its title, paragraph and list text are `#ffffff`, its list markers contrast with the background by at least 3 to 1, and the Slides before and after it have a white background and the text colour `#20252b`

#### Scenario: Present the inverse Slide
- **WHEN** the presenter moves from a standard Slide to that inverse Slide in a window wider than the Slide
- **THEN** the area beside the Slide is `#20252b` and the footer's texts are light, and both return to the standard colours on the next Slide

#### Scenario: Give a branded Theme its own inverse colours
- **WHEN** the Theme `campus` sets `inverse-background` to `#00305e` and `inverse-accent` to `#ffd200` and leaves `inverse-text` unset
- **THEN** an inverse Slide has the background `#00305e`, white text and links in `#ffd200`

#### Scenario: Use a Theme that sets nothing
- **WHEN** a Theme sets only the background `#fdf6e3` and the text colour `#002b36`
- **THEN** an inverse Slide has the background `#002b36` and the text colour `#fdf6e3`

#### Scenario: Put light text on a photo
- **WHEN** an inverse Slide has a Slide background block with a dark photograph and the title "Field measurements"
- **THEN** the photograph covers the Slide and the title is white

#### Scenario: Show a callout and a table
- **WHEN** an inverse Slide holds a callout with the tone Warning and a table with banded rows
- **THEN** the text in the callout and in every table row contrasts with its own background by at least 4.5 to 1

#### Scenario: Show a formula
- **WHEN** an inverse Slide with the Theme `default` holds the formula `E = mc^2`
- **THEN** the glyphs of the formula are light on the dark background

#### Scenario: Show a formula in a dark deck
- **WHEN** a Design profile sets the background `#101418` and the text colour `#f2f4f6`, one Slide is standard and one is inverse, and both hold the formula `E = mc^2`
- **THEN** the formula is light on the standard Slide and dark on the inverse Slide

#### Scenario: Show code
- **WHEN** an inverse Slide holds a Python code block
- **THEN** the code block has the same background and text colours as the same block on a standard Slide

### Requirement: Fill a Template's image tokens from files of the Theme

Publishing SHALL support the Theme token type `image`. A Theme SHALL set an image token to one of its declared files, which SHALL be an SVG, PNG or JPEG image. A Template SHALL NOT give an image token a default. A text in **Theme extensions** SHALL NOT be a valid value of an image token and SHALL be rejected as a value of the wrong type.

Publishing SHALL capture the file of each resolved image token with the generation and SHALL give the Template its location in the output. The file of a derived Theme SHALL replace the file that its Base theme sets for the same token.

Publishing SHALL fail with a diagnostic before any new generation is committed when the file of an image token is not among the Theme's declared files, is missing, or is not an image of a supported kind. The diagnostic SHALL name the Theme, the token and the file.

#### Scenario: Replace a logo in a derived Theme
- **WHEN** the Base theme `campus` sets the token `logo-corner` to `logos/mark.svg` and the derived Theme `campus-anniversary` sets it to `logos/mark-50.svg`
- **THEN** a Presentation with `campus-anniversary` shows `mark-50.svg` and shows `mark.svg` nowhere, and a Presentation with `campus` shows `mark.svg`

#### Scenario: Name a file that the Theme does not ship
- **WHEN** the Theme `campus` sets `logo-corner` to `logos/mark.svg` and does not list that file among its declared files
- **THEN** generation fails with a diagnostic that names `campus`, `logo-corner` and `logos/mark.svg`, and the previous committed output is still in place

#### Scenario: Try to set a logo by text
- **WHEN** a Design profile's **Theme extensions** contain `{"logo-corner": "assets/mark.svg"}`
- **THEN** generation fails with a diagnostic that names `logo-corner` and the field, and no logo is taken from that text

### Requirement: Show a title logo and a corner logo in Suite Default

Suite Default SHALL declare these Theme tokens for the Presentation:

- `logo-title`, an image: the logo of a Title Slide. While it is unset, the Theme's logo resource SHALL be used.
- `logo-title-dark`, an image: the logo of a dark Title Slide. While it is unset, the logo of a Title Slide SHALL be used.
- `logo-corner`, an image: the logo of every other Slide.
- `logo-corner-dark`, an image: the logo of every other dark Slide. While it is unset, `logo-corner` SHALL be used.
- `logo-corner-height`, a length with the default `40px`: the height of the corner logo on the Slide.

A Title Slide SHALL show its logo before the title, in the place and within the size limits that the Theme's logo has today. Every other Slide that shows its decoration SHALL show the corner logo at the top right corner of the Slide's content area, level with the Slide title, in the height of `logo-corner-height` and in the proportions of the image. The Slide title SHALL end before the logo and SHALL NOT overlap it. A Slide with hidden decoration SHALL show no logo. A slot without a logo SHALL take no space. A logo SHALL NOT reduce the height available to the Slide's content, and SHALL NOT be announced as content by assistive technology.

#### Scenario: Keep a Theme that ships a logo today
- **WHEN** a Theme sets the resource `presentation-logo` and no logo token
- **THEN** the Title Slide shows that logo before its title as before, and no other Slide shows a logo

#### Scenario: Show a logo on every Slide
- **WHEN** the Theme `campus` sets `logo-corner` to a mark that is twice as wide as it is high, and a Slide has the title "Sampling theorem"
- **THEN** the mark is 40 px high and 80 px wide on the Slide of 1600 × 900 px, its right edge is the right edge of the content area, and the Title Slide of the same Presentation shows no corner logo

#### Scenario: Write a long Slide title
- **WHEN** that Presentation has a Slide whose title has 120 characters
- **THEN** the title wraps before the mark and no part of it lies under the mark

#### Scenario: Use a light logo on a dark Slide
- **WHEN** the Theme `campus` sets `logo-corner` to `mark.svg` and `logo-corner-dark` to `mark-white.svg`, and a Presentation has a standard Slide followed by an inverse Slide
- **THEN** the standard Slide shows `mark.svg` and the inverse Slide shows `mark-white.svg`

#### Scenario: Hide the decoration of one Slide
- **WHEN** a Slide of that Presentation has its decoration hidden
- **THEN** the Slide shows no logo, and its title may use the full width

#### Scenario: Enlarge the corner logo
- **WHEN** a Theme sets `logo-corner-height` to `56px`
- **THEN** the corner logo is 56 px high on the Slide of 1600 × 900 px

### Requirement: Take a logo from the Design profile

Publishing SHALL read the blocks of the type Logo that are direct children of the Design profile to which a Publication refers. Each such block SHALL hold exactly one image and nothing else. Other children of the Design profile SHALL be ignored. A block of the type Logo anywhere else SHALL be left out of the output and reported with a notice that names the block.

A Logo block SHALL state what it is used for — all slots, the Title Slide or the corner — and for which Slides — all, light or dark. A block without a statement SHALL apply to all. For a slot and a Slide, the matching block SHALL be chosen in this order: a block that names light or dark before one for all Slides; then a block that names the slot before one for all slots; then the first in the order of the outline.

A matching Logo block SHALL replace the Theme's logo for that slot and Slide. Where no block matches, the Theme's logo SHALL be shown as the Template defines. In the Document, the block that matches the Title Slide and a light Slide SHALL replace the Theme's logo in the title block. With a Template that declares no logo token, a matching block SHALL be shown where that Template shows the Theme's logo resource.

The image of a Logo block SHALL be captured with the generation like the media of the Publication, and a change to a Logo block of the referenced Design profile SHALL count as a change of the Publication's sources.

Publishing SHALL fail with a diagnostic that names the block, before any new generation is committed, when a Logo block under the Design profile does not hold exactly one image.

#### Scenario: Give all Publications of a profile a logo
- **WHEN** the Design profile "Lecture design" has one Logo block with the image of the university's mark and no statement, and a Publication with that profile uses Suite Default and the Theme `default`
- **THEN** the Title Slide shows the mark before its title, every other Slide shows it at the top right, and the PDF shows it in its title block

#### Scenario: Show the logo on the Title Slide only
- **WHEN** that Logo block is used for the Title Slide
- **THEN** the Title Slide and the PDF's title block show the mark, and no other Slide shows a logo

#### Scenario: Keep a white logo for dark Slides
- **WHEN** the Design profile has a Logo block with the dark mark and no statement, followed by a Logo block with the white mark for dark Slides
- **THEN** a standard Slide shows the dark mark and an inverse Slide shows the white mark

#### Scenario: Replace the logo of a Theme
- **WHEN** the Theme `campus` sets `logo-corner`, and the Design profile has a Logo block with the department's mark and no statement
- **THEN** every Slide shows the department's mark and none shows the Theme's

#### Scenario: Put two images into one Logo block
- **WHEN** a Logo block under the Design profile holds two images
- **THEN** generation fails with a diagnostic that leads to that block, and the previous committed output is still in place

#### Scenario: Keep notes on the profile page
- **WHEN** the Design profile also has a child block with the text "Used in the winter term"
- **THEN** that block appears in no output and causes no diagnostic

#### Scenario: Replace the image while previewing
- **WHEN** a Presentation is followed in Preview and the author replaces the image in the Logo block
- **THEN** a new generation is produced without a change to the Publication, it shows the new image, and the earlier generation still holds the earlier image

#### Scenario: Leave a Logo block inside a Slide
- **WHEN** a block inside a Slide has the type Logo
- **THEN** the image appears nowhere in the output, and a notice names the block

### Requirement: Generate with a customized template

Publishing SHALL generate each output that a selected Template supports independently of the Template's ID and of whether its files differ from a bundled Template. When a file that the Template's manifest declares as a resource is missing, Publishing SHALL fail before a new generation is committed, with a diagnostic that names the Template and the file.

#### Scenario: Generate with an edited copy
- **WHEN** a user copies `suite-default` as `course-look`, changes a rule in the copy's `template/layout.css`, and generates the Presentation and the Document of a Publication that selects `course-look`
- **THEN** both outputs are generated, and the Presentation contains the changed stylesheet

#### Scenario: Miss a declared file
- **WHEN** the manifest of `course-look` declares the resource `logo: template/logo.svg` and the file does not exist
- **THEN** generation fails with a diagnostic that names `course-look` and `template/logo.svg`, and no new generation is committed

### Requirement: Show the date in numeric form in Suite Default

Suite Default SHALL set the default date format `numeric`, and SHALL show on its Title Slide the date text that Publishing gives it, without changing its form.

#### Scenario: Open an existing Presentation and its PDF
- **WHEN** a Publication with the fixed date `2026-12-14` and no Date format uses Suite Default and is generated in both outputs
- **THEN** the Title Slide shows "14.12.2026", as before this change, and the PDF title block shows "14.12.2026" instead of "2026-12-14"

#### Scenario: Choose another format with Suite Default
- **WHEN** that Publication sets the Date format `long-en`
- **THEN** the Title Slide and the PDF title block show "14 December 2026"

### Requirement: Fill the footer of a Slide from the Publication

Publishing SHALL take three footer texts for a Presentation: left, center and right. Each text SHALL be resolved on its own, in this order: the value of the Publication, the value of its Design profile, the default of the selected Template, and the default of the Lecturer app. The defaults of the Lecturer app SHALL be `{author}` for left, `{date}` for center and `{slide}` for right.

A footer text SHALL be plain text on one line. Before a Slide is rendered, Publishing SHALL replace these placeholders in it:

| Placeholder | Replaced by |
| --- | --- |
| `{title}` | the title of the Publication |
| `{subtitle}` | the subtitle of the Publication |
| `{author}` | the author of the Publication |
| `{date}` | the date of the Publication, as the requirement "Show the date of a Publication in its date format" of `suite-foundation` gives it |
| `{chapter}` | the title of the Chapter that contains the Slide, with its number when Chapters are numbered |
| `{slide}` | the number of the Slide |
| `{slides}` | the number of Slides in the generated Presentation |

A placeholder without a value SHALL be replaced by nothing. A text that consists only of `{none}` SHALL be empty. Any other name in braces SHALL be shown as typed, and Publishing SHALL report one notice for the field that names the field and the unknown placeholder and lists the placeholders above.

A Template SHALL receive the three texts of each Slide and decide where they appear. A Template that draws no footer of its own SHALL get a footer with the three texts in the order left, center, right.

This requirement does not change on which Slides a footer is shown, with one addition: a Slide whose three texts are all empty SHALL show no footer. The footer texts SHALL NOT affect the Document.

#### Scenario: Put the author and the Chapter in the footer
- **WHEN** the Publication "Signals and Systems" has the author "Dr. Ada Brandt" and sets the left text to `{author}` and the center text to `{chapter}`, and a Slide lies in the Chapter "2 Fourier series"
- **THEN** the footer of that Slide shows "Dr. Ada Brandt" on the left and "2 Fourier series" in the center, and the right text is the Template's default

#### Scenario: Share one footer through a Design profile
- **WHEN** a Design profile sets the left text to "Institute of Signal Processing", one Publication with that profile sets no footer text, and a second one sets the left text to `{author}`
- **THEN** the Slides of the first show "Institute of Signal Processing" on the left, the Slides of the second show its author, and both keep the Template's center and right texts

#### Scenario: Leave a slot empty
- **WHEN** a Publication sets the center text to `{none}`
- **THEN** its Slides show nothing in the center, and the left and right texts are shown

#### Scenario: Misspell a placeholder
- **WHEN** a Publication sets the left text to `{autor}`
- **THEN** the Presentation is generated, the footer shows `{autor}`, and one notice names the left footer text and `{autor}` and lists the seven placeholders

#### Scenario: Show a Slide outside a Chapter
- **WHEN** the center text is `{chapter}` and a Slide precedes the first Chapter
- **THEN** that Slide shows nothing in the center

#### Scenario: Count generated Slides
- **WHEN** a Presentation consists of a Title Slide, a generated contents Slide and 22 further Slides, and the right text is `{slide} / {slides}`
- **THEN** the third Slide shows "3 / 24"

#### Scenario: Keep the footer of a Template without its own
- **WHEN** a Publication with the author "Dr. Ada Brandt" and the date `2026-12-14` sets no footer text and uses a Template that draws no footer and sets no default
- **THEN** the fifth Slide shows "Dr. Ada Brandt", "2026-12-14" and "5" from left to right, as before this change

#### Scenario: Hide the footer of one Slide
- **WHEN** a Publication sets all three texts and one Slide has its footer hidden
- **THEN** that Slide shows no footer, and the next Slide shows all three texts

### Requirement: Show three footer texts in Suite Default

Suite Default SHALL set the defaults `{date}` for the left text, `{title}` for the center text and `{slide} / {slides}` for the right text. The footer SHALL show the date in the same form as the Title Slide.

Suite Default SHALL begin the left text at the left edge and end the right text at the right edge of the Slide's content area, and SHALL center the center text in that area. An empty text SHALL leave the positions of the others unchanged. Each text SHALL stay on one line. A text that does not fit SHALL be shortened with an ellipsis and SHALL NOT overlap another text. While a Presentation is shown, the footer SHALL show the texts of the current Slide.

#### Scenario: Open an existing Presentation
- **WHEN** the Publication "Signals and Systems" with the fixed date `2026-12-14` and 24 Slides sets no footer text, and its third Slide is shown
- **THEN** the footer shows "14.12.2026" on the left, "Signals and Systems" in the center and "3 / 24" on the right

#### Scenario: Move to a Slide of another Chapter
- **WHEN** the center text is `{chapter}`, the third Slide is the last of "1 Signals" and the presenter moves to the fourth Slide, the first of "2 Fourier series"
- **THEN** the center of the footer changes from "1 Signals" to "2 Fourier series" and the right text from "3 / 24" to "4 / 24"

#### Scenario: Enter a text that is too long
- **WHEN** the center text has 200 characters
- **THEN** it is shown on one line and ends with an ellipsis, and the left and right texts are shown in full without touching it

#### Scenario: Show only the number
- **WHEN** the left and center texts are `{none}`
- **THEN** the number of the Slide still ends at the right edge of the content area
