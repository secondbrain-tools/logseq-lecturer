# Proposal for direct exports with optional Generation history

## Why and outcome

Most exports need the current HTML or PDF in a stable folder. Publish generation currently prepares an immutable Generation under `artifacts/` before it installs the Current build under `builds/`. Authors who work from the latest output should be able to skip that permanent intermediate copy and still receive a complete build and a working live Preview.

## Scope and acceptance

- Default to updating the assigned Current build directly. A successful export creates or updates the existing readable paths under `builds/`. Temporary staging for safe installation is permitted. The export creates no retained Generation.
- Offer **Keep generation history** in Publisher settings and `export.keep-generations: true` in YAML. This enables the existing versioned flow, including pinned Preview and the configured retention policy.
- Keep live Preview and first-preview export available in direct mode. Keep numbered slide links and update an already-open deck after a successful changed build. Existing retained Generations and pins remain accessible when direct mode is selected.
- Stage all requested outputs before replacing published files. If Typst fails, the previous PDF stays usable. For a combined request, a failure in either renderer preserves the previous completed output. Cancelled or superseded work cannot replace it.
- Reuse the current readable hierarchy and directory ownership rules. Switching modes does not move or prune existing files. An unchanged direct export verifies or repairs its Current build without creating history.

## Owning contexts and architecture

Publishing owns the export process, the Current build and Follow preview. Keep the existing snapshot, target planning, rendering and ownership boundaries. A mode-specific publication adapter changes how successful results become current. Authoring remains unchanged.

## Capabilities

### New capabilities

Extend the existing Publishing capability with direct publication.

### Modified capabilities

- `suite-foundation` owns the default and opt-in modes, publication and failure outcomes, Current build and CLI reporting. Its active Preview overlay supplies the existing live-link behavior, and the readable output paths overlay supplies location and ownership.
- `interactive-app-components` is a compatibility consumer of live Preview and runtime configuration. Both modes must preserve the current app interface and resource integrity.

## Decisions and risks

Keep direct mode as the default even when the new setting is absent from an existing configuration. Existing artifact data stays available, and a Publication keeps its previously published live result until a successful export makes a replacement current. A direct build has a current revision for Preview and change detection. It does not expose a Generation ID or create a history entry. Verify the mode-aware CLI report and document the history setting for automation that needs a Generation UUID.

Updating stable files and serving live HTML safely need separate guarantees. Preview must observe only a completed Current build and serve only resources authorized for the requested revision. Direct output should reduce duplicate installation work. Measure that claim against the same source and requested targets in both modes.
