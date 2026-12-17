# ADR-suite-002: Embedded CPython AppImage and coordinated versions

Status: Accepted
Date: 2026-11-18
Scope: Suite distribution

## Context

Publisher invokes isolated Python workers and reads package resources/source fingerprints. The first standalone Linux package must preserve those behaviors and pair with the Logseq plugin.

## Decision

Use an AppDir containing relocatable CPython 3.13.7 and the locked runtime dependencies installed from the same wheel being released. Retain the interpreted Python code and subprocess semantics. Use one product version and exactly one attached plugin ZIP per release. Authority: the user-approved migration plan, with stable tool pins and explicit extracted/mounted qualification boundaries documented in user-doc/releases.md.

## Alternatives considered

Nuitka/freezing: adds worker dispatch and source-resource compatibility changes. Wheel only: does not meet standalone Linux delivery. Independent component versions: adds a compatibility matrix despite coordinated delivery.

## Consequences

Larger standalone artifact, but stable runtime resource and subprocess behavior. System display libraries, FUSE for mounted mode and optional conversion tools remain prerequisites. CI transfers built bytes between jobs; changing any artifact invalidates release qualification. Historic feature receipts retain their old code hashes and are not re-sealed as new evidence.

The Linux interpreter version is amended by ADR-suite-013.
