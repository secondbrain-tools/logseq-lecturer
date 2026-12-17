# Architectural decisions: Add slide media autoscale

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Extend the authoring contract through an additive extension | Reuse existing | This applies the established additive-extension mechanism (`app/contracts/extensions.py`, `contracts/README.md`) already used by six extensions. It needs no new rationale. |
| Fit content in the browser runtime, not at generation time | No ADR required | The existing runtime already fits content in the browser. This change extends that behavior and does not move it. The spec delta records the observable consequence (no fitting without the runtime). |
| Opt-in default (Off) | No ADR required | This is a reversible product default recorded in the proposal and spec. A later default change is a requirement change, not an architectural one. |
| Expose the applied scale to Preview through a DOM attribute | No ADR required | It reuses the existing same-origin access between the Preview shell and `PublisherDeck`. The design records the interface. |
| [ADR-suite-004](../../specs/suite-foundation/architecture/ADR-suite-004.md), [ADR-suite-010](../../specs/suite-foundation/architecture/ADR-suite-010.md) | Reuse existing | Generation, staging and incremental build behavior are unchanged. A failed validation keeps the current build under these decisions. |
| [ADR-interactive-app-components-001](../../specs/interactive-app-components/architecture/ADR-interactive-app-components-001.md) | Reuse existing | App Components mount in the same deck. The fitting module does not change mounting. App placements remain ordinary content and are not media for autoscale. |

## Records and publication mapping

| Existing record / inspected basis | Change-local record | Maintained target / supersession |
| --- | --- | --- |
| The ADRs listed above | None | None. There is no new or superseded record. |

## Consistency and unresolved decisions

The proposal, model assessment, spec delta and design use the same terms and field keys. No decision blocks Apply. Integration must recheck the extension `schemaVersion` (17) and the manifest ordering against other active changes, and must review whether the proposed model terms are adopted as written.
