# Architectural decisions for removing the app-internal template catalog

## Assessment

Reuse existing. [ADR-suite-003](../../specs/suite-distribution/architecture/ADR-suite-003.md) keeps built-ins release-owned and generated from the reviewed public inventory. It states that previously bundled designs excluded by review require an external catalog and keep their existing IDs. Removing the app-internal catalog completes that decision for the repository.

The removed-prefix entry in `docs/migration/destination-changes.json` uses the mechanism proposed by ADR-suite-012 (active change `treat-proof-logs-as-development-output`), which `scripts/migration_check.py` already implements. This change adds no decision of its own.

No ADR required.
