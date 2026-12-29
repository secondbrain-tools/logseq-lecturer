# ADR-suite-023: Publish the automatic Presentation before the Document

Status: Accepted
Date: 2026-12-29
Scope: Publishing application and live Preview

## Context

A combined export makes readers wait for PDF compilation even when the slides are ready. Live Preview follows completed output. Authors also need to know which PDF remains available if an automatic update fails.

## Decision

When desktop Auto Generate requests both enabled targets, resolve the Presentation first. Publish changed slides through the selected output mode and notify Preview before starting PDF compilation. Reuse an unchanged Presentation. If the Document is already fresh, stop there.

Reserve any Document continuation only while the first job still controls the request in the same host session. Apply the existing completion and recovery rules to each job. If a damaged Document cannot be retained during the first phase, use combined repair. Keep manual Generate, CLI export and single-target requests unchanged.

## Alternatives considered

One combined publication would keep a single completion point at the cost of waiting for PDF compilation. Serving staged HTML would expose files before the output and recovery checks finish.

## Consequences

The live deck can show new slides while the previous PDF remains readable with its recorded freshness. A failed compilation leaves the slides available. Generation History can retain two Generations for one edit. Measure time to visible slides separately from total time to the new PDF because the extra publication can delay completion.

ADR-suite-010 governs the output modes. ADR-suite-008 governs delivery of a completed Presentation. The [implementation map](../../../../specs/suite-foundation/architecture/implementation-map.md#ordered-automatic-publication) traces the two jobs and their checks.
