# Architectural decision assessment

Reuse accepted [ADR-suite-008](../../specs/suite-foundation/architecture/ADR-suite-008.md) for Preview resource identity, [ADR-suite-010](../../specs/suite-foundation/architecture/ADR-suite-010.md) for completed output selection and [ADR-suite-014](../../specs/suite-foundation/architecture/ADR-suite-014.md) for the Tk-free application boundary and private desktop state.

No new ADR is proposed. The controls and per-instance Chromium integration are replaceable desktop adapter choices. The [design](design.md) keeps browser control private to the owning process and introduces no shared control endpoint, new runtime dependency or published protocol. Reassess the choice before adopting any such expansion if the real window check fails. No record, status or index publication is required.
