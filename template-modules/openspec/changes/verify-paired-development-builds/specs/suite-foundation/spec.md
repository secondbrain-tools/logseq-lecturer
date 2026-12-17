# Delta for suite-foundation

## ADDED Requirements

### Requirement: Verify paired development builds

The suite SHALL verify compatibility between the plugin build offered for development and the Publisher contract loaded by the development start. It SHALL use the integrated inputs by default and SHALL require explicit selection of active change companions. Successful verification SHALL identify the selection, actual plugin build fingerprint and effective Publisher authoring manifest digest. Incompatible, missing or stale inputs SHALL stop the affected command before handing off a plugin build or starting Publisher, with a diagnostic identifying the input to reconcile. The development check SHALL preserve the maintained baseline and the current Logseq graph.

#### Scenario: An unregistered field reaches the development boundary
- **WHEN** the current plugin producer includes Chapter-start slide and the default Publisher manifest does not register its extension
- **THEN** the development command exits before opening Publisher and identifies the incompatible producer and Publisher inputs.

#### Scenario: Both components use the selected roadmap inputs
- **WHEN** a developer selects the roadmap change and verifies a fresh matching plugin build against its registered Publisher companion
- **THEN** the harness identifies both actual input fingerprints, and after explicit schema installation in a disposable graph the paired Publisher exports a roadmap with only Chapter titles.

#### Scenario: A selected pair contains a stale plugin build
- **WHEN** the editor schema changes after the selected plugin build was created
- **THEN** the harness reports the stale building input and exits before starting Publisher.
