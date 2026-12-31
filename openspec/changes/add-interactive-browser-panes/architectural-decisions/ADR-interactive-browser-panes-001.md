# ADR-interactive-browser-panes-001: Separate live page identity from Slide layout

Status: Proposed\
Date: 2026-12-31\
Scope: Publishing, Presentation runtime and Preview

## Context

A presenter wants to switch a pair of pages for documentation and return to an edited example. Two panes can use the same URL for independent exercises. Moving a frame between parents or recreating a Slide can navigate it again. The existing session service resolves destinations by source UUID. A source UUID alone cannot distinguish repeated output occurrences or express intentional sharing across different blocks.

## Decision

Propose a deck-owned collection of live frames with occurrence-local layouts. Keep each loaded frame attached to one persistent host. Project placement and visibility into the active Slide. Key ordinary instances by occurrence and explicitly shared instances by the authored session name and page key within the open deck and its delivery. Keep destination authorization and process ownership with the existing private runtime service. A user-provided name is never an access credential.

## Alternatives considered

- Mount on each selection. This is straightforward, but returning from Docs can lose unsaved editor state.
- Share by normalized URL. This couples independent exercises and confuses repeated placements with intentional sharing.
- Retain the old deck across replacement. That would extend the lifetime of revoked bindings and stale resources.

## Consequences

The runtime must coordinate geometry, focus, resource use and teardown. Lazy first activation bounds initial work. Retaining activated pages costs memory. Unloading a hidden page to save memory would break the required return behavior. Projection across Reveal scaling and speaker windows needs production browser tests. Review the decision before depending on cross-Slide sharing.

## References

The proposed feature owns Present browser panes and Preserve page identity and control focus. The suite foundation owns Follow preview and the publication lifecycle. ADR-suite-008 governs Preview resource addressing.
