# ADR-project-steps-001 — Authorize changes to a session copy from the desktop

Status: Proposed

Date: 2026-12-31

Scope: Publishing for Prepared steps

## Context

The same Lecture can be opened in several windows and reused for several workshops. Reveal navigation, reconnection and repeated blocks are normal. A page can host third-party code. Neither a visible Slide nor an authored string establishes a presenter's intent to discard work.

## Decision

Propose a local Workspace selected by the operator and a private Working copy owned by the active runtime session. Let the desktop approve a specific reviewed file operation. Bind it to the delivery, session and occurrence. Keep authoring declarative. Reuse the protected Preview control channel and keep its authority separate from a browser's read access.

## Alternatives considered

Editing prepared folders directly makes later sessions depend on an earlier class. Shipping the prepared tree with the deck exposes future material to every recipient. Automatic application on Slide entry can replay changes on navigation. A general command runner would require a separate execution and trust policy.

## Consequences

The presenter needs the desktop for changes. Copies consume disk space and live work is temporary. Deliberate replacement can require a fresh editor destination. Folder selection and copy boundaries organize the exercise but do not constrain an editor terminal running under the user's account.

## References

See the [process contract](../specs/project-steps/spec.md#requirement-apply-a-project-step) and the [realization and verification plan](../design.md).
