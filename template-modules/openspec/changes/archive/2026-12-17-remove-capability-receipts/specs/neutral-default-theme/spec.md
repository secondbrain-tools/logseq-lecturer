# Delta: neutral-default-theme

## ADDED Requirements

### Requirement: Generate with a customized template

Publishing SHALL generate each output that a selected Template supports independently of the Template's ID and of whether its files differ from a bundled Template. When a file that the Template's manifest declares as a resource is missing, Publishing SHALL fail before a new generation is committed, with a diagnostic that names the Template and the file.

#### Scenario: Generate with an edited copy
- **WHEN** a user copies `suite-default` as `course-look`, changes a rule in the copy's `template/layout.css`, and generates the Presentation and the Document of a Publication that selects `course-look`
- **THEN** both outputs are generated, and the Presentation contains the changed stylesheet

#### Scenario: Miss a declared file
- **WHEN** the manifest of `course-look` declares the resource `logo: template/logo.svg` and the file does not exist
- **THEN** generation fails with a diagnostic that names `course-look` and `template/logo.svg`, and no new generation is committed
