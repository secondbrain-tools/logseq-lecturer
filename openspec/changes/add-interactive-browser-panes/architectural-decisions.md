# Architectural decisions for interactive Browser Panes

## Assessment

Reuse accepted ADR-suite-011 for versioned extensions, ADR-suite-019 for authored image inputs and ADR-interactive-app-components-001 for the distinction between an independent iframe and an in-page module. Group reuse follows its existing containment semantics. Menu placement and the three-page limit belong to the feature contract.

A durable choice is needed for page identity across Slides and its relationship to the private runtime. The [proposed record](architectural-decisions/ADR-interactive-browser-panes-001.md) covers that choice. It supersedes no existing decision.

## Records and publication mapping

At separately authorized integration, review the proposal and its status. Publish the record to `openspec/specs/interactive-browser-panes/architecture/ADR-interactive-browser-panes-001.md` and reconcile the [handbook mapping](design.md#publication-and-reconciliation). A completed implementation or green test does not imply acceptance.
