# Design: Render Bermaid diagrams

## Approach and decisions

Use the source saved by Logseq, not a screenshot of the editor. Treat the optional width and scale as editor metadata. Use the standalone, user-installed mmdr converter because it works offline without shipping another JavaScript runtime or launching a browser per diagram. Its syntax support may differ from the editor. Never execute arbitrary macros. Treat SVG output as untrusted and apply existing validation.

## Hexagonal realization

### Edit lecture in Authoring

In apps/lecturer-plugin/src, content-context.js supplies diagram hints to outline-fields.js and main.js. Existing saves, sizing and captions remain authoritative. There is no new gateway operation.

### Plan output and publish in Publishing

Under apps/lecturer-app/app, authoring/lexing.py and content.py recognize the formats. TargetPlanner consumes visible source children as literal data before ordinary content processing and maps diagrams to generated inputs. logseq/target_snapshot.py binds those inputs to SnapshotAsset without opening a graph path. NativeProcessor binds NativeMediaProcessor to the existing converter runner, with timeout, cancellation, executable fingerprint and verified derivative cache. Convert once per distinct source and converter. The normal HTML and Typst adapters use the resulting asset. Source errors are local planning failures; converter errors retain the owner. The publication adapters retain commit authority. No core imports a converter or plugin implementation.

## Delivery slices and risks

Keep ordinary code, hidden content and Draw.io separate. Verify source edits invalidate reuse and that examples do not invoke a converter. No persisted data migration is involved. Reverting the implementation restores prior interpretation.

## Publication and reconciliation mapping

At authorized integration merge specs/suite-foundation/spec.md into openspec/specs/suite-foundation/spec.md and use Hexagonal realization above to update Rendering and design inputs in openspec/specs/suite-foundation/architecture/implementation-map.md. Check the existing catalog entry and handbook include. See the model and ADR assessments for reuse.

## Verification strategy

Exercise content hints and target planning, real mmdr conversion, missing source and tools, captured native fixture export to HTML and compiled PDF, and cache behavior. Run Python and JS module checks and their negative controls. Check the protected snapshot and strict change validation.

## arc42 views

Reuse openspec/system-architecture/runtime.md and implementation-map.md. The shared entry points remain accurate. Check both rendered books.

## User documentation plan

For authors choosing a format, add user-doc/supported-content.md under Reference in SUMMARY.md. Show the parent and child, output differences and prerequisites. Link from media.md and troubleshooting.md, keeping tool recovery with the failed action. Use the existing book-builder profile, source and rendered checks, inspect navigation and examples and exercise the diagram procedure with isolated fixture data. Preserve existing tool anchors.
