# Proposal for readable hierarchical output paths

## Why and outcome

Authors and operators should be able to find a Publication's Current build and retained Generations by browsing names they recognize from Logseq. Publish generation currently writes the artifact history under a graph digest and two UUIDs. The Current build has readable names, but it always includes a graph directory, drops the native ancestor hierarchy and exposes part of an ID when names collide.

## Scope and acceptance

- Apply the same naming policy under `builds/` and `artifacts/`. Add a setting for including the graph name and a setting for the maximum number of parent page or block titles to use. The Publication title supplies the leaf.
- For example, with the graph name off and two ancestor levels, publish a Current build under `builds/engineering/tools/command-line-agents/` and a Generation under `artifacts/engineering/tools/command-line-agents/generations/generation-1/`.
- Use the plain directory name first. On an ownership conflict, try the same name with `_2`, `_3` and so on. Recover the assigned name for the same owner from metadata. Keep graph, Publication and Generation identities in metadata and use them for lookup and validation.
- Preserve valid committed output, history, live and pinned Preview URLs, and earlier Current build files on upgrade. Retain the existing atomic publication, retention and incremental Current build guarantees.

## Owning contexts and architecture

Publishing owns Capture snapshot, Publish generation and Follow preview. Reuse the [suite implementation map](../../specs/suite-foundation/architecture/implementation-map.md), native repository ancestry reads, and the existing filesystem publication and preview boundaries. Authoring continues to own editing Logseq titles and ancestry.

## Capabilities

### New capabilities

The naming policy extends the existing Publishing capability.

### Modified capabilities

- `suite-foundation` owns the configurable hierarchy, metadata ownership checks, safe allocation and compatibility with earlier on-disk layouts.
- The active `accelerate-generation-and-preview` overlay supplies the direct preview lookup, retained history and numbered links that must continue to work.

## Decisions and risks

Default to including the graph name and zero extra ancestor levels. Count the nearest titled native ancestors and preserve their outline order. Apply these settings when allocating a location in an output root. A location already allocated in the new layout survives renames, moves and later setting edits. Earlier paths remain readable during upgrade. A new output root can be used to select a different layout for a Publication that already has an allocation.

Duplicate titles, unsafe path segments and writers sharing one destination need deterministic ownership checks. Replacing positional path construction affects Preview, pinned generations, recovery and retention, so those consumers need the same validated identity lookup. Existing UUID-based folders may remain as sources for retained artifacts under the compatibility policy.
