# Delta: neutral-default-theme

## Purpose

Specialize Publishing's existing Plan output and Publish generation processes with a neutral, customizable template. Foundation process definitions and atomic generation guarantees remain authoritative in suite-foundation. This capability introduces no separate process or native field.

## ADDED Requirements

### Requirement: Resolve the neutral suite fallback

Publishing SHALL provide the exact template artifact `suite-default` for presentation and document output and use it when neither existing selection precedence nor an explicit Publisher default supplies a template. Existing explicit request, publication, Design profile, preset and configured default selections SHALL retain their existing precedence and exact-ID validation. Resolving the fallback SHALL NOT write graph values or migrate saved explicit configuration.

#### Scenario: Export without a template choice
- **WHEN** a publication has no request, publication, Design profile or preset template and Publisher uses fresh defaults
- **THEN** both requested targets resolve to `suite-default` without creating a template field in the graph

#### Scenario: Keep an explicit existing design
- **WHEN** a publication explicitly selects `standard-vscode` while fresh Publisher defaults select `suite-default`
- **THEN** its output still uses the existing `standard-vscode` design

#### Scenario: Honor a saved Publisher default
- **WHEN** Publisher settings explicitly select `native` as the default and the publication has no overriding selection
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

The new template SHALL consume existing resolved Design profile theme fields for palette, typography, spacing, radius and semantic tones wherever those values apply. It SHALL offer a documented, centralized template customization surface for list marker shape, optional heading decoration and optional presentation background. These options SHALL NOT require editing renderer code or unrelated component stylesheets. Marker customization SHALL preserve list semantics and respect existing explicit bullet visibility. Template defaults SHALL remain lower priority than authored supported overrides. No new native field or executable theme data is introduced.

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

The new template SHALL be discoverable and usable from development and installed built-in catalogs. Its declared closure SHALL contain all runtime-required styles, fonts, scripts and configured assets, and SHALL NOT depend on the reference worktree or mutable sibling-template files at rendering time. Existing template identities, aliases, preset bindings and designs SHALL remain available. Publication failure SHALL retain the existing generation according to suite-foundation.

#### Scenario: Render from installed resources
- **WHEN** an installed Publisher resolves `suite-default` without any source checkout present
- **THEN** presentation rendering and document compilation succeed using packaged and captured resources only

#### Scenario: Keep a captured generation stable
- **WHEN** a maintainer edits source theme files after a generation has captured its resources
- **THEN** that generation's rendered resource bytes remain unchanged and the edited appearance is eligible only for a later capture
