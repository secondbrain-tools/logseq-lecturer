# Delta: command-line-automation

The term Theme token is defined in `domain-model-changes.md` of this change; its declaration and resolution are owned by `neutral-default-theme`, requirement "Declare and resolve Theme tokens".

## MODIFIED Requirements

### Requirement: Query the composition catalog

`templates list`, `themes list`, `presets list` and `app-presets list` SHALL list the artifact IDs of the effective catalog, each with its declared outputs and source root; `--output presentation|document` SHALL restrict the list to artifacts declaring that output. The Theme, Template and App Preset sets SHALL equal those offered by the desktop menus for the same settings. `catalog show ID` SHALL report one artifact's type, version, outputs, parent and source root. For a Template it SHALL also report each declared Theme token with its name, type, outputs and default; for a Theme it SHALL also report each token that the Theme itself sets, with its value. An invalid catalog SHALL be reported with its diagnostics and exit code 1.

#### Scenario: List document Themes

- **WHEN** the effective catalog has Theme `campus` for both outputs and Theme `standard` for document only
- **THEN** `themes list --output document` lists both and `themes list --output presentation` lists only `campus`

#### Scenario: Look up what a Theme can set

- **WHEN** the operator runs `catalog show suite-default`
- **THEN** the output lists `accent-secondary` as a colour without a default, `slide-inset` as a length with the default `56px` and `slide-text-size` as a length with the default `36px`, each for the Presentation

#### Scenario: Look up what a Theme sets

- **WHEN** the Theme `campus` sets `slide-text-size` to `34px` and inherits every other value, and the operator runs `catalog show campus --format json`
- **THEN** the result lists exactly one token, `slide-text-size` with the value `34px`
