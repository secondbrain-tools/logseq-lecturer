# Delta: neutral-default-theme

## ADDED Requirements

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

### Requirement: Select Theme and App Preset independently in Publisher

The Publisher desktop app SHALL display two single-selection Theme lists, Presentation and Document, alongside the independent App Preset list. Each Theme list SHALL offer only Themes whose declared outputs include its target and identify Themes that support both. A single selection SHALL change only its own target. Double-clicking a Theme marked Both SHALL apply that Theme to both targets. Each list SHALL allow independent restoration of its native field. A shared reset SHALL clear all three desktop overrides. Overrides SHALL affect the corresponding export requests and preserve stored native fields and advanced Template overrides.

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
- **WHEN** the user selects the Esslingen Presentation Theme and the Standard ANN App Preset in Publisher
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

#### Scenario: Preserve the independent Template selection
- **GIVEN** a Publication resolves a compatible custom Template through its Design profile
- **WHEN** the user selects the HS Esslingen LLM App Preset in Publisher
- **THEN** the export retains the custom Template and includes LLM Explainer

#### Scenario: Resolve an existing general Preset
- **GIVEN** a catalog Preset explicitly selects a Template
- **WHEN** Publisher loads the catalog and exports a Publication that selects that Preset natively
- **THEN** the App Preset list excludes that Preset and native resolution continues to use its declared Template under the existing precedence rules
