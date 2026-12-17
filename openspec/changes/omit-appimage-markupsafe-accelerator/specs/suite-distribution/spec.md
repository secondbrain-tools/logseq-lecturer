## ADDED Requirements

### Requirement: Package the Python implementation of MarkupSafe

The Linux AppImage SHALL omit the optional MarkupSafe native accelerator and verify template autoescaping with the bundled Python implementation.

#### Scenario: An installer builds the optional module

- **WHEN** the installed package contains a locally compiled MarkupSafe accelerator
- **THEN** the staged AppImage uses markupsafe._native and rendering the value `<a>&` with autoescaping produces `&lt;a&gt;&amp;`

#### Scenario: An unexpected native dependency is added

- **WHEN** a second shared object appears next to the MarkupSafe Python files
- **THEN** the product inspection reports the unexpected file and stops the build
