## ADDED Requirements

### Requirement: Show Install schema progress

Setup SHALL show a labeled progress bar when Install / update begins and report the current installation phase. The filled portion SHALL represent completed phases. During a prolonged wait Setup SHALL keep the current phase visible and indicate that the operation is still running. The bar SHALL reach its maximum only after stored schema verification and the installed checkpoint succeed.

A stopped attempt SHALL retain its last progress in the current graph and direct the operator to Preview changes before retrying. Starting another attempt SHALL reset progress. Switching graphs SHALL clear visible progress from the previous graph.

#### Scenario: Field attachment takes longer than expected

- **WHEN** the installer begins attaching a field and the Logseq request remains pending for eight seconds
- **THEN** Setup identifies the active phase and step, shows that it is still working, and keeps the completed phase count while the request is pending

#### Scenario: Stored verification succeeds

- **WHEN** an update has finished applying changes but is still checking stored relationships
- **THEN** the bar remains below its maximum until verification and the installed checkpoint succeed, after which Setup shows completion and fills the bar

#### Scenario: An attempt stops and is retried

- **WHEN** a read fails during an installation and the operator previews and starts a new attempt in the same graph
- **THEN** the failed attempt never shows completion and the new attempt starts at the first phase with zero completed phases
