# Domain model assessment

Reuse [Publication, Current build, Generation, Follow preview, Publish direct output and Publish generation](../../specs/suite-foundation/domain-model.md#publishing). Each phase uses the established completion and failure boundary for its own request. Auto Generate schedules two ordered requests when both targets are enabled and selected, so Presentation and Document can reflect different revisions while a Document is pending. The existing per-target freshness describes that state.

The requirement delta owns the new scheduling outcome. The project keeps the existing meaning of a Generation, its retention rules and the existing names and glossary entries. The change needs no model companion.
