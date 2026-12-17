# Proposal: remove-capability-receipts

## Why

A copy of Suite Default cannot be generated. The requirement "Copy a bundled template" promises that editing a copy affects later exports, and the user guide describes how to customize a copy. Generation stops with `CAPABILITY_UNQUALIFIED`, because it demands a stored receipt for each used feature, and a receipt names the ID of the template it was made for. A copy has an ID of its own. The code of `d387de8` behaves in the same way.

The receipts do not influence an output. The renderers decide themselves when the PDF uses a simpler form. By default, the hashes in a receipt are not compared, so a changed template that keeps the ID `suite-default` passes.

## What changes

Outcome: every template that the catalog accepts can be generated, under any ID.

In scope:
- Generation no longer asks for receipts. The package `app.qualifications`, the capability check and the scripts that make receipts are removed.
- A file that a manifest declares in `resources` and that is missing still stops generation. The message names the template and the file.
- The notice that the PDF shows animated content without animation stays; it was produced by the capability check.
- The render proof of Suite Default (`proof_templates.py`) stays as a test tool and writes no receipt.

Out of scope:
- The release receipts in `build/qualification` for Ubuntu and Logseq. They bind the released files and are a different mechanism.
- The frozen contract `capability-materialization-contract.json`. It also defines asset modes and the resource cache; its part on claims and qualification is no longer applied.

Compatibility:
- Generated files do not change. The manifest key `capabilities` of an existing template copy is accepted and has no effect.
- **Development: verify application and template hashes** keeps its other comparisons and no longer compares with receipts.

## Owning contexts and architecture

Publishing owns the change: Template composition and the process Publish generation. No port is added; one check and one packaged data set are removed.

## Capabilities

### Modified Capabilities
- `neutral-default-theme`: added requirement "Generate with a customized template".

## Decisions and risks

- **Remove the receipts instead of extending them (decided by the lecturer on 2026-12-15).** See `architectural-decisions/ADR-suite-020.md`.
- **Risk: a broken custom template is not refused in advance.** Its author sees the fault in the output or as a generation error.
