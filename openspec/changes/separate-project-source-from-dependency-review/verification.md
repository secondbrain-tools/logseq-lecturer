# Verification of dependency approval

## Apply conclusion

On 2027-01-01 the maintainer authorized approval after separating original source from dependency review. The inventory in [the approval record](../../../licenses/approval.json) matches the [review](../../../licenses/review.json). Its external inputs, scopes, terms and notices match `07b076c`. Both pending source checks were resolved in the [provenance record](../../../licenses/provenance.md#project-source-classification-on-2027-01-01). No release, deployment or baseline reconciliation took place.

## Comparison and tests

The checkout started at `62b41c2` with unrelated project step planning. The [pre-edit inventory](evidence/protected-snapshot-before.sha256) covers 70 protected files. Its comparison passed. The two existing change reports retain their initial results and link to this verification.

- The new tests initially exposed the absent source path list and rejected host settings. After migration, `python3 -m unittest scripts.tests.test_license_review scripts.tests.test_license_materials` passed 28 tests. They exercise source changes under a fixed decision, missing and conflicting entries, changed library bytes in the same edit, notice references and stale approval of an updated library.
- `python3 scripts/license_inputs.py --base "$(git rev-parse origin/main)"` rejected the pending migration and passed after the explicit decision. The standalone check passed all 63 records. Comparing the records to the base after removing only classified source paths and the two updated evidence descriptions showed no other differences.
- `npm run check` passed. `npm run test:architecture` checked the source dependency graphs and negative controls and passed all 118 wrapper tests. The OpenSpec CLI validated all 39 local items with `validate --all --strict`. This included the local project step plan outside the PR.

## Products and documentation

An earlier isolated wheel contained outdated notices missing Pele. Rebuilding with `scripts.suite.build` and a temporary distribution directory regenerated them. The 99-file catalog passed verification. The wheel and source archive passed `license_inputs.check_entries`. The plugin passed `check_plugin_license` and the bundle hash comparison. An isolated installation ran `apps/lecturer-app/scripts/proof_browser_panes.py`. The export and runtime comparison is documented in the provenance record. All four `tests/native/test_licenses.py` cases passed. The AppImage and complete release qualification remain separate.

The source-only documentation check, `./scripts/book.sh build` and rendered link checks passed. The licensing and release procedures agree on where to classify original files and on when to renew approval. The existing Mermaid preprocessor version warning remains.
