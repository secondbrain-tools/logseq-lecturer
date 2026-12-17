# Delta: neutral-default-theme

## ADDED Requirements

### Requirement: Provide an editable Suite Default reference

Publishing SHALL provide the complete editable Suite Default template at `template-modules/templates/suite-default/` in the suite repository, including the presentation and document entrypoints and their template-local resources. The bundled default Theme SHALL also have an editable reference at `template-modules/themes/default/`. The bundled artifact SHALL be derived from that source. The reference SHALL identify the manifest and the supported appearance entrypoints for both outputs.

#### Scenario: Find both source entrypoints
- **WHEN** a maintainer follows the repository README link to Suite Default in a clean checkout
- **THEN** the linked directory contains the `suite-default` manifest, the HTML and Typst entrypoints, and the appearance files for both formats

### Requirement: Copy a bundled template

Publishing SHALL let a desktop user start Copy template from a bundled template, provide a destination catalog and a new template ID, and confirm or cancel. Success SHALL create a complete, discoverable artifact with the requested own ID, its declared template-local resources and its existing plugin and runtime references. The result SHALL identify the destination and explain how to enable and select it. The action SHALL preserve the current saved settings and every existing file on cancellation, invalid input, ID or destination conflict, or failure. A failed or interrupted copy SHALL NOT expose a partial artifact to catalog discovery. Publisher upgrades SHALL NOT update successful copy files.

#### Scenario: Customize Suite Default from an AppImage
- **WHEN** a user copies installed `suite-default` as `my-theme` into a new user catalog, enables that catalog alongside built-ins, and selects `my-theme`
- **THEN** both targets resolve the new ID with their default plugin and runtime dependencies and editing the copy's appearance affects later exports using that copy

#### Scenario: Preserve the copy across upgrades
- **WHEN** a later installed version includes a changed Suite Default stylesheet
- **THEN** the copy's edited stylesheet bytes remain intact and its template ID is unchanged

#### Scenario: Reject a conflicting destination
- **WHEN** the user requests an ID already in the active template catalog or chooses a destination that already exists
- **THEN** Publisher reports the conflict and leaves the existing artifact and settings intact

#### Scenario: Interrupt a copy before completion
- **WHEN** writing a declared resource fails before the copy is published
- **THEN** the action reports failure and native catalog discovery does not see the requested copy ID

### Requirement: Select and inherit an independent Theme

Publishing SHALL let a Publication or its Design profile select a compatible Theme by exact ID independently of the Template. An explicit output request SHALL take priority over the Publication choice, which SHALL take priority over the Design profile choice and then the Template's declared default Theme. Suite Default SHALL declare the bundled `default` Theme as its default. Existing Templates without Theme support SHALL continue to render when no Theme is selected.

A Theme SHALL be able to reference one parent Theme. A catalog SHALL support multiple Base themes. Resolution SHALL merge from Base theme to derived Theme, with values and resource roles supplied by the derived Theme taking priority. Missing values SHALL inherit. Explicit publication or Design profile values and authored content SHALL retain their existing precedence over applicable Theme defaults. The effective Theme SHALL supply shared appearance values and may supply target-specific decoration and assets. For a shared Theme selection, Reveal and Typst SHALL use the same resolved Theme identity and capture the resources applicable to each requested output. An unknown Theme or parent, a parent cycle, an incompatible Template or a missing declared asset SHALL fail with a diagnostic before any new generation is committed.

#### Scenario: Apply a derived Theme to both outputs
- **WHEN** a Publication selects `hochschule` with `suite-default`, and `hochschule` inherits the text color from `default` and supplies its own accent, supported font and cover image
- **THEN** Reveal and Typst retain the Suite Default structure and use the inherited text color and the child accent and font, and place the captured cover image according to each target's Theme settings

#### Scenario: Resolve a different Base theme and keep a local override
- **WHEN** a Design profile selects a derived Theme whose parent is a second Base theme, and the Publication specifies its own accent
- **THEN** the exports inherit the second Base theme's applicable defaults and retain the Publication accent

#### Scenario: Reject invalid inheritance
- **WHEN** a selected Theme names a missing parent or participates in an inheritance cycle
- **THEN** export reports the offending Theme and reference or cycle, and leaves the last committed output in place

#### Scenario: Preserve a previously generated skin
- **WHEN** a Theme asset is edited after a generation has captured it
- **THEN** the previous generation retains the original asset bytes and a later export can capture the updated asset

## MODIFIED Requirements

### Requirement: Ship a captured and compatible resource closure

The new template SHALL be discoverable and usable from development and installed built-in catalogs. Its declared closure SHALL contain all runtime-required styles, fonts, scripts and configured assets, and SHALL NOT depend on the reference worktree or mutable sibling-template files at rendering time. Existing designs, IDs, aliases and preset bindings SHALL retain their meaning when the configured catalog supplies their artifacts. Publishing SHALL diagnose an explicitly selected missing design without substituting a different design or rewriting the selection. The public package boundary is owned by suite-distribution. Publication failure SHALL retain the existing generation according to suite-foundation.

#### Scenario: Render from installed resources
- **WHEN** an installed Publisher resolves `suite-default` without any source checkout present
- **THEN** presentation rendering and document compilation succeed using packaged and captured resources only

#### Scenario: Keep a captured generation stable
- **WHEN** a maintainer edits source theme files after a generation has captured its resources
- **THEN** that generation's rendered resource bytes remain unchanged and the edited appearance is eligible only for a later capture

#### Scenario: Restore an explicit local design
- **WHEN** a saved selection names a design omitted from the installed catalog and the user then enables a valid local catalog containing the original ID and dependencies
- **THEN** the first export reports the missing ID and the next export uses the original design without changing the saved template ID
