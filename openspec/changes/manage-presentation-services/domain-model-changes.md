# Presentation service model and language changes

## Assessment

The [suite model](../../specs/suite-foundation/domain-model.md) owns Lecture, Plan output and Follow preview. The [Browser Pane overlay](../add-interactive-browser-panes/domain-model-changes.md) describes the live page. Both remain compatible. The following proposed concepts separate what a Lecture needs from what a particular computer can run.

## Authoring

### Service reference

An optional Browser Pane destination naming one presentation runtime by its catalog ID. It expresses an intended connection. It carries no authority to run software. The existing Code server destination still identifies the editor and its relative directory. Local preview retains its port and domain meanings.

## Publishing

### Presentation service

A service made available to a Presentation through a selected presentation-scoped runtime. A runtime is the existing catalog declaration. A service is the operational capability it supplies, such as an editor or preview. A tool-only runtime retains its tool behavior. The Presentation Frontend runtime still selects the viewer.

### Service profile

The operator's machine-local configuration for a presentation runtime ID. It selects Local, Docker or External execution and supplies the corresponding settings. Local and Docker give Lecturer responsibility for a launch. External gives Lecturer a connection to an independently managed endpoint. A profile is independent of the graph and its output history.

### Service instance

One managed launch or external attachment in a runtime session, identified by that session and the service ID. Several panes can use one instance. A restart can replace its endpoint without changing the authored reference. External attachments can point to the same outside service across sessions without conveying ownership.

### Service check

An observation of prerequisites for a specific selection and profile revision. Available means the checked prerequisites were present at that time. Ready means the bound instance has passed its readiness check. Discovery, authorization and readiness are separate facts.

### Check presentation services

Publishing owns the [check process](specs/presentation-services/spec.md#requirement-check-presentation-services).

### Prepare presentation services

Publishing owns the [preparation process](specs/presentation-services/spec.md#requirement-prepare-presentation-services).

### Run presentation services

Publishing owns the [session process](specs/presentation-services/spec.md#requirement-run-presentation-services). Follow preview retains ownership of delivery selection and freshness.

## Consequences

The [profile and manifest mapping](design.md#profiles-and-runtime-declarations) preserves existing runtime IDs, settings and commands. The [authoring mapping](design.md#edit-lecture-and-plan-output) adds an optional field and choice. No global rename, translated alias, new CLI command or Workspace concept is required. The session copy used by the initial demonstration has no Project step identity.

## Publication mapping

| Basis | Proposed source | Destination at separately authorized integration |
| --- | --- | --- |
| Suite model and Browser Pane overlay | Authoring and Publishing sections above | Add the scoped terms to `openspec/specs/suite-foundation/domain-model.md`. Link each process to the integrated requirement. |
| Handbook model include and current glossary | The concepts and processes above | In `openspec/system-architecture/glossary.md`, add Service reference under Authoring. Under Publishing index Presentation service, Service check, Service instance and Service profile and all three named processes alphabetically by kind. Verify anchors through `openspec/system-architecture/domain-model.md`. |
