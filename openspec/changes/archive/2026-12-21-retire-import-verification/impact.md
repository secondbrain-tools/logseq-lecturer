# Impact

Maintainers lose automatic detection of undeclared edits relative to the historical import. Git records subsequent edits. CI, release verification and clean copies use the same current checks. External callers of the retired npm command should run `npm run check` for current compatibility. No graph, configuration or wire data changes. The suite-foundation requirement, implementation map and ADR-suite-001 need reconciliation.
