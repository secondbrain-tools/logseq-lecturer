## Proof logs and tracked check inputs (pending integration)

This companion is a draft for reconciliation with the implementation and verification evidence; it is not a published implementation map.

Edit to `openspec/specs/suite-foundation/architecture/implementation-map.md`, section "Contract and qualification ownership": append this paragraph after the existing one.

> Proof logs are development output (ADR-suite-012). Proof, qualification and live-test tools write them below `output/proof-logs/` through `apps/lecturer-app/scripts/migration/proof_logs.py` and `apps/lecturer-app/tests/e2e/proof-logs.mjs`, and the repository does not track them; `scripts/release.py native` uploads the logs of the native run as `build/qualification/native-evidence/`. The repository keeps the qualification receipts in `apps/lecturer-app/app/qualifications/`, sealed by `vendor_qualifications.py` without a reference to a log, and the tracked check inputs listed with their readers in `apps/lecturer-app/docs/migration/evidence/README.md`. `scripts/migration_check.py` accepts the removed imported logs through the `removedPrefixes` of `docs/migration/destination-changes.json`.

The sentence "Frozen historical contracts and archive fingerprints remain unchanged." stays: the frozen contracts and their fingerprints are not changed. No other section names the deleted folders.
