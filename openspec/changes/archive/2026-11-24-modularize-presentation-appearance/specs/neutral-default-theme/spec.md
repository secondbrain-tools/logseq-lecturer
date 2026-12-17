# Delta: neutral-default-theme

## ADDED Requirements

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

## MODIFIED Requirements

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
