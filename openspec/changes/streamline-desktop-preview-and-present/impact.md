# Impact of streamlining desktop Preview and Present

## Reviewed baseline

Reviewed checkout `c95f6da`, the [contract inventory](../../../contracts/README.md), [implementation map](../../specs/suite-foundation/architecture/implementation-map.md), [decisions](architectural-decisions.md) and [desktop requirements](../../specs/suite-distribution/spec.md). In `apps/lecturer-app/app/`, `ui/live_server_ui.py` calls `webbrowser.open` for Preview. `presentation/frontend_runtime.py` launches Chromium with app and new-window arguments by default. Its launch result describes the command and supplies no reusable window handle. `gui.py` currently routes Ctrl+Shift+P to existing output. No window activation guarantee has been demonstrated.

## Owners and consumers

| Capability under openspec/specs/ or active delta | Disposition and reason |
| --- | --- |
| [suite-distribution/spec.md](../../specs/suite-distribution/spec.md) | This is the only contract delta. Change desktop action availability, keyboard operation, tooltips and both Present paths. Add the footer and Preview destination rules. Keep generation progress, reporting, output folder commitment, tray and visual style obligations. |
| [suite-foundation/spec.md](../../specs/suite-foundation/spec.md#requirement-follow-preview) | Reuse Follow preview and Follow direct output in Preview for eligibility, generation, position, integrity and live replacement. Keep the [automatic update overlay](../fix-auto-generate-template-and-selection-updates/specs/suite-foundation/spec.md) and automatic job coordination. |
| [presentation-selection/spec.md](../../specs/presentation-selection/spec.md) | Existing selection and graph-scoped identities remain authoritative. Checking a row does not drive window navigation. |
| [command-line-automation/spec.md](../../specs/command-line-automation/spec.md) | CLI preview has no desktop window preference. Its processes and output contract remain unchanged. |
| [Presentation services](../manage-presentation-services/specs/presentation-services/spec.md) and [Browser Pane design](../add-interactive-browser-panes/design.md) | Reuse service authorization, session lifetimes and pane replacement. Check focus, target changes and explicit reopen after service failure. |
| [Project steps proposal](../add-project-steps/proposal.md) | Keep its proposed explicit actions separate. Opening or focusing Preview must never trigger a project instruction. There is no dependency on its delivery. |

## Boundary assessment

| Publishing use case | Driving side and application | Outbound effects and consumers |
| --- | --- | --- |
| Follow preview | Publish and keyboard input drive the existing Preview worker with a new destination policy. | Reuse the in-process server, verified opening and Browser adapter. Add control of one owned window and persist the choice with desktop state. |
| Generate and present one Presentation | Publish, menus and both shortcuts converge on the existing incremental workflow. | Keep generation, cancellation and detached launch. Remove the dependency on a separate button's enabled state. |
| Present existing slides | The Publish choice and artifact row activation call the shared opening path. | Reuse completed output lookup, stale reporting and the configured detached frontend. A recovery action must address the displayed Lecture even if a different item is checked in Publish. |

## Model, architecture and documentation effects

The [language assessment](domain-model-changes.md) covers the shortcut migration, labels and glossary. The [design](design.md) identifies source symbols, tests, state persistence and publication targets. The internal GET route `/preview-window` serves an empty app page without a launch ticket. No public API, Authoring projection, artifact lifecycle draft, CLI argument, presentation runtime setting or public translation key changes.

### arc42 impact

The opening sequence in [Following an edit in Preview](../../system-architecture/runtime.md#following-an-edit-in-preview) needs the window lifecycle. The [handbook map](../../system-architecture/implementation-map.md) includes the protected map. The sections on browser panes and services still describe delivery after opening. Existing context, deployment and decision navigation remain accurate because window ownership stays inside the desktop.

### User documentation impact

Authors encounter the old browser wording in the first exercise and the old shortcuts in the action table. Presenters need to know about incremental generation before using the projector and how to recover from failed generation. Artifact users need the revised label. The [user documentation plan](design.md#user-documentation-plan) covers these units, troubleshooting, screenshots and navigation. The existing service guide distinguishes a Preview pane from desktop Preview. No service setup procedure changes.

## Slide reference impact

- `.github/workflows/ci.yml` no-impact — The workflow adds a virtual display and window manager to exercise desktop controls and Chromium. Presentation eligibility, Slide reference resolution and the existing shared vector checks remain unchanged.
