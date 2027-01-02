# ADR-workspaces-001 — Bind a Project to the selected source at opening

Status: Proposed

Date: 2027-01-02

Scope: Publishing

## Context

One Lecture can occur in two groups with different examples. Flattening the selection to a Lecture identifier loses that distinction. A shared graph or a copied Workspace may contain values the operator has never reviewed.

## Decision

Propose a portable key in Authoring and local assignments in Publishing. Carry the selected Workspace and Lecture source alongside the existing graph and Lecture identity. Bind the resolved Project and mode to the actual opening. Separate machine-local permission to edit an original from the choice of materials and from service launch approval. Use the existing session model for temporary material.

## Alternatives considered

Embedding absolute paths in a Lecture ties it to a machine. One global mapping per key makes two groups compete for the same name. Looking up the active Workspace on every request can redirect a running editor after a switch. Treating every folder as disposable risks deleting an original.

## Consequences

The application can preserve original output identities and reuse a Lecture across events. Selection, Artifacts and the service controller must retain enough context to disambiguate openings. Local folder access requires a separate review. Cleanup must distinguish operator-owned sources from session-owned directories.

## References

See [resolution](../specs/workspaces/spec.md#requirement-resolve-projects-in-the-selected-context), [folder access](../specs/workspaces/spec.md#requirement-control-local-project-access) and the [step decision](ADR-project-steps-001.md).
