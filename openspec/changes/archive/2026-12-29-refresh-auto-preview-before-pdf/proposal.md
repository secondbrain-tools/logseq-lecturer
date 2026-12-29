# Refresh Preview before PDF compilation finishes

## Why

Before this change, Auto Generate sent the selected output targets through one export. When an edit needed both HTML and PDF, live Preview had to wait for PDF compilation and publication even after the slides were ready.

## What Changes

- Publish the changed Presentation first during Auto Generate and let the existing live Preview follow it while the Document compiles.
- Keep the last available Document with its recorded freshness until a successful Document publication. Report a Document failure through existing diagnostics while keeping the published Presentation available.
- Preserve the combined publication behavior of manual Generate and CLI export. Respect the current target selections and Lecture output policy.
- Validate the visible ordering, edit cancellation and both publication modes through the production Preview and export paths.

Publishing owns the added requirement in `specs/suite-foundation/spec.md`. The user guide’s Auto Generate instructions and the arc42 Runtime view describe the changed workflow. In Generation History, an edit that changes both outputs can retain two Generations.
