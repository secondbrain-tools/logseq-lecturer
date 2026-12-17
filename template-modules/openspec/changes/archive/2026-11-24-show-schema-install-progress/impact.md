# Impact: Show schema install progress

## Reviewed baseline

The suite foundation owns Install schema. The active `extend-installer-property-readback` delta covers slow queries, checkpoints and recovery. The implementation map identifies the Authoring setup boundary. The current module emits a chronological text report and retains its final verification result.

## Owners and consumers

| Capability | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-foundation` | Authoring owner | Add a separate requirement | Provide feedback for the explicit Install / update action. |

## Boundary assessment

Reuse the Setup action, SchemaInstaller, LogseqGateway and local settings store. Add an optional per-attempt progress callback to the installer entry point. Setup owns presentation and the wait hint. No public schema, data contract or host API changes.

## Model, architecture, and documentation effects

Existing meanings, links and dependency direction remain applicable. No companion publication or descriptive architecture edit is needed.

## User documentation impact

The Updates section already gives the recovery path. Update it to explain that the bar tracks completed phases and that Setup can report a wait while a phase remains active. Review the adjacent Install and connect guidance and the rendered guide.
