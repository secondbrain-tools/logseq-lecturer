# ADR-suite-003: Curated built-ins and user-owned template copies

Status: Proposed  
Scope: Suite distribution and Publishing template ownership  
Provenance: Requested follow-up to the built-in template and AppImage design discussion on 2026-11-20.

## Context

Publisher discovers its built-ins through its installed Python package, and the AppImage installs the same wheel under ADR-suite-002. Shared source and broad development discovery make private content easy to include unintentionally. Maintainers need a visible repository reference and a practical way to copy the installed template for editing.

## Decision

Keep built-ins release-owned and resolve them directly from the installed package. Generate the bundled catalog from a reviewed public inventory. Keep the editable Suite Default source in the suite root template directory. Compose independently identified Themes against Templates that opt into the appearance interface. A derived Theme has one parent, and multiple Base themes may coexist. Ship the neutral Base theme as the first public Theme. Give template copies an independent identity and user-managed destination. Settings select catalogs and store user choices.

## Alternatives considered

- Seed a template directory inside user configuration. That makes files readily accessible but creates an update conflict between package-owned versions and user edits.
- Ship a separate template download. That supports independent releases but adds a distribution step for the default and its matching Reveal dependencies.
- Package every development template. That simplifies vendoring but ties public release contents to whatever happens to be discoverable in the checkout.

- Encode every brand as a Template copy. That duplicates the structural entrypoints and their future fixes.
- Compose multiple parents in the first release. That requires a precedence policy for conflicting branches and their resources.

## Consequences

AppImage relocation leaves catalog discovery independent of the mount path. A brand can share a Template and its structural updates with other brands. Changes to an inherited Theme affect new generations, while captured generations keep their resolved bytes. Users can keep an editable template copy through upgrades. Shared plugins and runtimes may change with the installed version unless supplied by the user's own catalog. Previously bundled designs excluded by review require an external catalog and retain their existing IDs. An explicit inventory review becomes part of the release workflow.

See the [distribution delta](../specs/suite-distribution/spec.md), [neutral-default-theme delta](../specs/neutral-default-theme/spec.md), and [implementation and verification design](../design.md).
