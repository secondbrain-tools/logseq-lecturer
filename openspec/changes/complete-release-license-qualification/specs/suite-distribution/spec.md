# Launcher qualification

## ADDED Requirements

### Requirement: Enable replacement of libfuse in the launcher

For the statically linked LGPL 2.1 libfuse launcher, distribution SHALL provide the license, prominent attribution, exact library sources including changes and sufficient launcher inputs and instructions to relink with a compatible modified library.

#### Scenario: Exercise replacement of the linked library
- **WHEN** a maintainer follows the delivered instructions with a compatible test modification to libfuse
- **THEN** the rebuilt launcher demonstrates the modification and can open the test AppImage payload
