# Delta: suite-foundation

## MODIFIED Requirements

### Requirement: Preserve a traceable monorepo snapshot
A fresh source snapshot SHALL retain source provenance and stable application identities. Imported files SHALL keep their recorded hashes unless a change, removal or removed prefix is declared in `docs/migration/destination-changes.json`.

#### Scenario: Guard an invalid transition
- **WHEN** A destination change is undeclared
- **THEN** the migration checker reports a failure

#### Scenario: Remove imported proof logs under a declared prefix
- **WHEN** `destination-changes.json` declares `apps/publisher/docs/migration/evidence/` as a removed prefix and the imported proof logs below it are deleted
- **THEN** `npm run migration:check` passes, and it still fails when a kept file below that prefix, such as `M0-01/fb51446e04f99de6/baseline.json`, differs from its recorded hash

## ADDED Requirements

### Requirement: Keep proof logs out of the repository
A proof log is the report that a proof, qualification or live-test run writes, such as case results, capability tables, host versions, screenshots and command output. Proof logs SHALL be development output: tools SHALL write them below the ignored folder `output/proof-logs/`, and the repository SHALL NOT track them. Release CI SHALL keep the proof logs of its runs as workflow artifacts.

The repository SHALL keep the inputs that current checks and proof tools read: the qualification receipts in `apps/lecturer-app/app/qualifications/`, which record the passed cases and implementation hashes of a qualification; the frozen contract baseline, which the contract check compares with the frozen contracts; and the pinned proof inputs, which proof tools use to set up their pinned toolchain. Each tracked input SHALL be listed with its reader in `apps/lecturer-app/docs/migration/evidence/README.md`. A qualification receipt SHALL NOT reference a proof log. Superseded receipts SHALL be deleted, not archived.

#### Scenario: Requalify a template
- **WHEN** the maintainer runs `proof_templates.py --template suite-default` and then seals the report with `vendor_qualifications.py`
- **THEN** `templates.json` and `suite-default-capabilities.json` are written below `output/proof-logs/`, `git status` lists only the new receipt, `manifest.json` and the deleted superseded receipt, and the new receipt contains no `sourceEvidence`

#### Scenario: Run the checks without proof logs
- **WHEN** a fresh checkout contains no proof log
- **THEN** `npm run check`, `npm run migration:check` and `npm test` pass, `CapabilityChecker` accepts the current receipts, and `git ls-files apps/lecturer-app/docs/migration/evidence` lists only the inputs named in its README and the README itself

#### Scenario: Keep release qualification logs
- **WHEN** release CI runs `python3 scripts/release.py native`
- **THEN** the proof logs of that run are uploaded in the workflow artifact `qualification-native` under `native-evidence/`, and the run commits nothing to the repository
