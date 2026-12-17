# Proposal: curate-builtin-template-catalog

## Why and outcome

Publication authors need a usable starting design on first launch and template maintainers need editable reference files. The wheel currently contains a generated catalog derived from broad development discovery. That catalog can include artefacts intended for local use. A mounted AppImage also makes its internal files an unsuitable editing location.

Ship a reviewed catalog with the Publisher, expose the actual Suite Default source at the repository root under `template-modules/templates/suite-default/`, and add a desktop action that creates an independent copy with its own template ID. Make Theme a separate selection so publications can reuse the same template while changing their appearance.

## Scope and acceptance

- A fresh wheel or AppImage resolves `suite-default` and its approved Reveal extensions without a checkout, a writable package, or a seeded configuration directory. Both HTML and PDF export work.
- The checkout contains the editable HTML and Typst source at `template-modules/templates/suite-default/`. Releases generate packaged resources from that source.
- A maintainer can copy Suite Default into a user-selected catalog using Publisher, enable that catalog alongside the built-ins, and select the copy by its own ID. If a later Publisher version changes the bundled template, the copy's files remain intact.
- Release checks reject undeclared template payload and incomplete dependency sets in the build products. A saved selection for an artifact excluded from a release remains explicit and reports the missing ID until its catalog is made available.
- A publication can use `suite-default` with `hochschule`, a Theme that inherits from the bundled `default` Theme. The child can change shared colors and supported font selections and supply target-specific decoration and assets for Reveal and Typst. Catalogs may provide multiple Base themes.
- Marketplace, automated upgrades of user copies, multiple Theme parents, a visual Theme editor, and custom font installation are out of scope.

## Owning contexts and architecture

Publishing owns catalog composition for Plan output and the desktop template-copy operation. Reuse the native catalog, manifest closure and existing renderer bindings. Distribution owns the public package inventory and exact-byte qualification. Authoring owns the additive native Theme selection field and schema installation. Existing Template selection fields retain their meaning.

The affected handbook view is deployment. The user guide serves AppImage users, template maintainers and release maintainers. The root README provides direct source navigation.

## Capabilities

### New Capabilities

None. Extend existing Publishing and distribution requirements.

### Modified Capabilities

- `neutral-default-theme` covers source availability, catalog-compatible template copies, Theme selection and inheritance for both output targets.
- `suite-distribution` covers the public release inventory and explicit composition of packaged and user catalogs.

## Decisions and risks

Interpret the requested root folder as the suite repository root. The proposed initial public set is Suite Default, the `default` Theme, their required closure, and any additional Reveal extensions or templates explicitly approved for release. The maintainer must approve the exact artifacts and files before an updated candidate can qualify. Review the Suite Default closure before moving it into the root reference path. Any omitted formerly bundled design needs a migration note, including how to point Publisher at an existing local catalog. The location of private files and authorization to publish individual contents have not been established.
