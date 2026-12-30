# Architectural decision assessment

No new ADR is required. Scoped invalidation, sharing in-flight reads, spacing repeated export attempts and measuring the editor are reversible implementation choices within the existing contexts. Reuse the accepted [suite ownership decision](../../../specs/suite-foundation/architecture/ADR-suite-001.md) and [Direct Output and Generation History decision](../../../specs/suite-foundation/architecture/ADR-suite-010.md). Reuse the accepted [Preview delivery decision](../../../specs/suite-foundation/architecture/ADR-suite-008.md). The [ordered publication decision](../../../specs/suite-foundation/architecture/ADR-suite-023.md) governs continuation after the Presentation becomes available.

The design retains the existing host, trust and publication boundaries. A protocol change or intervention in native text entry would require a separate assessment. No record or status change is prepared.
