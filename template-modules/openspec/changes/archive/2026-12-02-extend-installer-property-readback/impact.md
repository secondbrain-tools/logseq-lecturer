# Impact: Extend installer property read-back

## Reviewed baseline

The suite foundation defines Install schema and its Authoring ownership. The implementation map and runtime handbook describe the existing installer composition. The reported bundle trace and gateway source locate the failure after upsertProperty, during the DataScript pull. The follow-up trace shows the same deadline on the first native tag validation query for a new Slide field. The user guide covers additive updates in Setup.

## Owners and consumers

| Capability | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-foundation` | Authoring owner | Requirement delta | Add bounded handling of slow DataScript requests within explicit Install schema operations. |
| `suite-foundation` | Publishing consumer | Reuse contracts | Native definitions and producer projections keep their existing shapes. |

## Boundary assessment

Setup drives SchemaInstaller.install. The installer calls its injected createProperty operation. LogseqGateway implements that operation through Editor.upsertProperty, Editor.getProperty and DB.datascriptQuery. Setup also checks native type and membership when attaching a field. The existing report callback surfaces wait feedback. Background inventory uses the ordinary gateway. No cross-context call or new outbound port is needed.

## Model, architecture, and documentation effects

The Install schema definition, glossary link, field mappings, configuration and record identities remain applicable. The implementation map already covers these bindings. No durable decision changes.

## arc42 impact

Reuse the runtime and implementation map pages. The workflow and dependency structure remain applicable.

## User documentation impact

| Audience and task | Existing unit | Action |
| --- | --- | --- |
| Plugin operator applying an update | User guide, Updates | Explain the waiting message and the Preview changes recovery action alongside update instructions. The initial install section already directs readers to Setup. |

## Slide reference impact

- `openspec/changes/extend-installer-property-readback/specs/suite-foundation/spec.md` no-impact — The existing Install schema requirement concerns native query timing and preserves presentation eligibility and Slide references.
- `openspec/changes/archive/2026-12-02-extend-installer-property-readback/specs/suite-foundation/spec.md` no-impact — Archiving the Setup requirement preserves the presentation reference calculation.
