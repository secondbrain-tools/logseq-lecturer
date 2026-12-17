# Delta: suite-distribution

## ADDED Requirements

### Requirement: Distribute the reviewed public catalog

Distribution SHALL ship Suite Default, the `default` Theme and their required dependency closure as built-in artifacts. Additional Templates, Themes, Reveal extensions and other catalog artifacts SHALL be included only through the reviewed public inventory. The inventory SHALL identify the approved artifacts and files in the repository-root `template-modules/` source catalog. The release gate SHALL reject a missing required artifact, a missing declared file, or an unexpected catalog artifact or file in the release source archive, wheel or AppImage. Publisher SHALL read the built-ins from the installed package without copying or unpacking them into user settings during startup or upgrades.

#### Scenario: Reject an undeclared release file
- **WHEN** a test release wheel, source archive or AppImage contains an unapproved template file or a removed local design, even if a generated inventory includes it
- **THEN** qualification rejects the candidate against the reviewed public inventory

#### Scenario: Reject an incomplete default composition
- **WHEN** an approved archive omits a Reveal extension required by Suite Default
- **THEN** the candidate fails closure or package verification before promotion

#### Scenario: Start from the read-only installed package
- **WHEN** a mounted AppImage starts from an unrelated working directory with fresh settings
- **THEN** the Publisher can resolve Suite Default from the installed resources and creates no copy of the built-in catalog in the settings directory

### Requirement: Compose built-in and custom template catalogs explicitly

Publisher SHALL support a user opting into the installed built-in catalog alongside configured custom roots, without requiring a platform-dependent built-in path. Existing settings with only custom roots SHALL keep their custom-only interpretation unless the user opts in. Publisher SHALL preserve exact artifact selection and report conflicting artifact IDs or invalid roots using existing catalog error and GUI recovery guarantees.

#### Scenario: Resolve built-ins from mixed roots after relocation
- **WHEN** a user enables built-ins alongside a valid catalog containing the distinct template ID `my-theme` and starts the AppImage from a new location
- **THEN** the loaded catalog contains `suite-default` and `my-theme` and does not depend on the previous mount path

#### Scenario: Preserve explicit custom-only roots
- **WHEN** a saved configuration lists a valid custom catalog and has no mixed-catalog opt-in
- **THEN** the selected roots still contain only that configured catalog

#### Scenario: Report duplicate IDs
- **WHEN** the user enables built-ins alongside a custom catalog that also defines a template called `suite-default`
- **THEN** validation reports the duplicate ID and the recovery path preserves the saved YAML until an explicit save
