## ADDED Requirements

### Requirement: Preserve a traceable monorepo snapshot
A fresh source snapshot SHALL retain source provenance, unchanged historical evidence and stable application identities.

#### Scenario: Guard an invalid transition
- **WHEN** A destination change is undeclared
- **THEN** the migration checker reports a failure

### Requirement: Install schema
The Authoring installation process SHALL preserve existing owned identities and values when applying additive native definitions. Reload alone SHALL NOT migrate graph content.

#### Scenario: Reload the plugin
- **WHEN** an existing installation is reloaded without applying Setup
- **THEN** authored graph content is not migrated

### Requirement: Edit publication
The Authoring editing process SHALL preserve native typed values and distinguish plugin-local settings from graph fields.

#### Scenario: Change a plugin-local display policy
- **WHEN** the native-control display policy is saved
- **THEN** native graph field values remain unchanged

### Requirement: Capture snapshot and plan output
Publishing SHALL read native snapshot inputs and plan target-specific output using the packaged contracts, without loading plugin source at runtime.

#### Scenario: Run installed Publisher without Node
- **WHEN** an installed Publisher is given a captured publication and Node is absent
- **THEN** normalization and compilation use packaged Python/resources

### Requirement: Publish generation
Publishing SHALL commit complete requested outputs atomically and retain the previous generation if the job fails.

#### Scenario: One requested target fails
- **WHEN** a combined HTML/PDF export fails during either target
- **THEN** the existing current pointer and committed files remain unchanged
