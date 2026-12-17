# Proposal: Show schema install progress

## Why and outcome

Setup writes the full Install schema operation report below the controls. During a long Install / update, the operator needs to see the current phase and whether the attempt is still running beside the action that started it.

## Scope and acceptance

Show a progress bar that advances when installation phases finish, along with the current phase and specific step when available. Show a wait message during a long pause and keep a clear terminal result. Only successful stored schema verification and checkpointing complete the bar. A failed attempt keeps its last progress and offers recovery using Preview changes.

## Owning contexts and architecture

Authoring owns Install schema. The existing installer supplies progress events to Setup. The browser renders them using the existing panel styles.

## Capabilities

### Modified Capabilities

- `suite-foundation` adds a distinct Install schema progress requirement.

## Decisions and risks

Phases differ in duration. The UI displays completed phases and does not estimate time remaining. Retain the active installer read-back change and operation history.
