## MODIFIED Requirements

### Requirement: Compose built-in and custom template catalogs explicitly

Logseq Lecturer SHALL compose the installed built-in catalog with every configured custom root, without requiring a platform-dependent built-in path. A user SHALL be able to leave the built-in catalog out by the setting "Use only custom directories" (`templates.only-custom-directories`), which SHALL be off by default and SHALL have no effect without a custom root. The Settings dialog SHALL let the user turn the setting on only while the listed custom roots together contain at least one Template and at least one Theme, and SHALL otherwise say what is missing. A setting that is on SHALL stay on while a listed root cannot be read. The earlier setting `templates.include-builtins` SHALL have no effect. Logseq Lecturer SHALL preserve exact artifact selection and report conflicting artifact IDs or invalid roots using existing catalog error and GUI recovery guarantees. When a selected artifact is not in the composed catalog, the problem report SHALL name its type and ID.

#### Scenario: Resolve built-ins from mixed roots after relocation
- **WHEN** a user lists a valid catalog containing the distinct template ID `my-theme` and starts the AppImage from a new location
- **THEN** the loaded catalog contains `suite-default` and `my-theme` and does not depend on the previous mount path

#### Scenario: A folder with Themes only
- **GIVEN** saved settings that list one folder with the Theme `campus` and no Template, and that still hold `include-builtins: false`
- **WHEN** the user generates a Publication with the Theme `campus`
- **THEN** the Template `suite-default` is taken from the built-in catalog, and "Use only custom directories" is not available in Settings because the folder contains no Template

#### Scenario: Preserve explicit custom-only roots
- **GIVEN** the listed folders contain the Template `campus-template` and the Theme `campus-theme`
- **WHEN** the user turns on "Use only custom directories" and saves
- **THEN** the composed catalog contains only the artifacts of the listed folders

#### Scenario: A missing template is named
- **GIVEN** "Use only custom directories" is on and no listed folder contains `suite-default`
- **WHEN** the user generates a Publication that uses the default Template
- **THEN** the report says that the template "suite-default" was not found and names the setting that can supply it

#### Scenario: Report duplicate IDs
- **WHEN** the user lists a custom catalog that also defines a template called `suite-default` and does not use only custom directories
- **THEN** validation reports the duplicate ID with its remedies, and the recovery path preserves the saved YAML until an explicit save
