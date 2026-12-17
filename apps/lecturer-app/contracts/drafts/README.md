# Migration contract drafts

These files are inputs to the M0 proofs. They are not frozen contracts and are
not imported by production Lecturer startup. The extension is the authoring
source of truth. `authoring-contract.json` is copied from its generated export;
M1-01 evidence records the preserved source/bundle inputs and real-host checks.

Verify with `python3 scripts/migration/check_authoring_draft.py` from the
Lecturer root. Runtime vendoring, synchronization and cross-language contract
freeze remain the explicit M1-07 gate.

Additional drafts and executable checks:

- M1-03: `reference-occurrence-contract.json`; `python3 scripts/migration/check_reference_draft.py`.
- M1-04: `artifact-manifest.schema.json`, `generation-job.schema.json`, `current-pointer.schema.json`, `artifact-lifecycle-contract.json` and `artifact-lifecycle-vectors.json`; `python3 scripts/migration/check_artifact_draft.py`.

These checkers use the native M0-03 fixture provenance and explicitly synthetic
contract vectors. Source mapping, capability/materialization and scope drafts are now complete.
All three M0 export/Typst/live proofs and M1-07 freeze remain open.

- M1-02: `source-record-contract.json`. Its draft check replayed the closed M1-02 task report and was removed with the proof logs (ADR-suite-012); `npm run check` verifies the frozen contract.
- M1-05: `capability-materialization-contract.json`; `python3 scripts/migration/check_capability_draft.py`.
- M1-06: `integration-matrix.json`; `python3 scripts/migration/generate_integration_matrix.py --check`.

Schema 9 contains 214 fields and 393 choices. The 1,214 target entries are
classified obligations, with no pending renderer behavior promoted to support.
Native `[]` text through a value-node title is a durable explicit empty
composition list; native multi-value outputs still require the exclusive none
choice. All original native definitions/identities are retained.
