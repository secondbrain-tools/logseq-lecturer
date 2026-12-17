These JSON artifacts are generated development inputs. Runtime code loads them
with Python importlib.resources and verifies every content digest. Node and the
extension checkout are never consulted at runtime.

To change them: update extension schema/semantics, export and build there, run
its checks, preserve the new M0-01 input snapshot, and rerun affected native
proofs. Close M0-07 on those exact inputs, then run
`python3 scripts/verification/sync_contracts.py --sync` in the Lecturer checkout.
`python3 scripts/verification/sync_contracts.py` is the development/CI drift check.
The frozen integration matrix records implementation obligations; pending rows
do not claim renderer support. The parts of
`capability-materialization-contract.json` on claims, levels and qualification are
historical: generation does not apply them (ADR-suite-020).

Additive feature revisions are separately hashed in `manifest.json` under
`authoringExtensions`. The loader validates the archived base digest and only
adds new types, fields and type choices/scopes. Existing identities and semantic
fields cannot be replaced. `media-backgrounds-v1.json` is generated from the
exported extension by `scripts/sync_background_contract.py --extension PATH`
(use `--check` for drift verification). Its producer build is recorded separately;
the original migration freeze and its native-host acceptance are not rewritten or
claimed as acceptance of the new feature.
