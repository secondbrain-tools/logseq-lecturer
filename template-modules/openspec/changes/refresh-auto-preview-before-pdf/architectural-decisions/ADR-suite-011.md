# ADR-suite-011: Publish the automatic Presentation before the Document

Status: Proposed
Date: 2026-12-04
Scope: Publishing application and live Preview

## Context

An automatic export with both targets currently publishes one completed result. The request to refresh Preview before the PDF is finished changes which completed result becomes visible during that operation. [ADR-suite-010](../../../specs/suite-foundation/architecture/ADR-suite-010.md) establishes the existing direct completion and recovery boundary.

## Decision

When Auto Generate requests both enabled targets, publish the Presentation and then the Document through separate completed publication requests. Make the later request conditional on the earlier request retaining authority to continue. Keep the existing combined operation for manual Generate and CLI export.

## Alternatives considered

A single combined publication retains one revision and one successful completion for both targets, with the current wait for PDF. Serving staged HTML offers earlier visibility without a second history entry, but would introduce a delivery authority outside the established completed-output and recovery paths.

## Consequences

The browser can follow a completed Presentation while the existing PDF is still available with recorded freshness. A later Document failure preserves the Presentation. Keep generation history can retain two Generations for one automatic edit. Shared acquisition may run more than once, so verification compares both time to the updated Slide and total time to the new PDF.
