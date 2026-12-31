# Manage presentation services

## Why and outcome

A presenter should know before class whether the editor and demonstration will work. Today the desktop can enable a runtime globally, yet a different Lecture can fail its runtime session because it does not include that runtime. An enabled code-server is checked during startup. The author still needs a port for a separately started preview in the Live Coding preset.

Give the presenter one place to configure, check, prepare and operate services. Deliver this change before project steps. Start with a useful local code-server check and correct selection across Lectures. Exercise the same design with Vite, Docker and an existing external service.

## Scope and acceptance

A trainer selects code-server and Vite in the composition, chooses local execution for both and tests the pair. Opening Preview creates one editable session copy of a trusted demonstration. Saving a change in the editor updates the running preview. No host port is needed in Logseq. Opening a second Lecture without services starts nothing. A presenter can prepare an approved Docker image before travel or connect to a service already running. A test start leaves no managed service running.

Keep existing Website, Local preview, Code server and explicit port workflows. Support additional trusted modules through the runtime catalog. Preserve the existing separation between authoring, export and authorized execution. Exclude general project import, Workspaces, progressive disclosure, checkpoints, package installation, arbitrary commands in graph fields, remote Docker engines and multi-host orchestration.

## Owning contexts and architecture

Authoring owns the optional service reference and guarded edits. Publishing owns Check presentation services, Prepare presentation services and Run presentation services. Build on the [implementation map](../../specs/suite-foundation/architecture/implementation-map.md), [architecture policy](../../schemas/ddd+arc42+user-doc/templates/architecture-policy.md) and [Browser Pane overlay](../add-interactive-browser-panes/design.md). A Presentation service uses a presentation-scoped runtime. An in-page App Component and the browser chosen to display a deck retain their own lifecycles.

## Capabilities

### New Capabilities

- `presentation-services/spec.md` owns the selection, configuration, checks, lifecycle and endpoint guarantees for presentation services.

### Modified Capabilities

No published baseline obligation changes. Keep the existing Preview availability and session authorization rules. A new named service reference opts into the additional behavior. The older Live Coding port selection stays available.

## Decisions and risks

The [decision assessment](architectural-decisions.md) addresses service ownership. Real qualification must cover startup failure, authorization across delivery changes, container cleanup after interruption, a Vite update and the external service surviving shutdown. An unavailable Docker environment leaves that provider unqualified. It does not prevent local use.
