# Production qualification design

## Approach and decisions

Start from licenses/provenance.md and the archived verification. Reconcile the actual Typst, Jogs, Pillow, CPython and launcher inputs against upstream build manifests, patches, transitive licenses and resulting binary fingerprints. Check exported scripts and templates. Resolve discrepancies before seeking the maintainer's decision.

## Hexagonal realization

Keep scripts/license_review.py independent of the file and process adapters. Use license_inputs.records, inspect_products and require_review for observation and approval. The release.py entry points capture, qualify, native and check compose these adapters with license_materials.materials and the platform jobs in .github/workflows/release.yml. Preserve the digest binding in check_receipts.

## Delivery slices and risks

Review the current inventory, rebuild the marked launcher from the delivered runtime archive and run the complete workflow on the same candidate. Use isolated copies for mutations. Rebuild and requalify after any change. Never turn a failed mount into an extraction-only success.

## Publication and reconciliation mapping

Merge the two deltas into their matching suite-distribution and suite-release-ci Requirements sections during integration. Check the suite-foundation implementation map under Contract and qualification ownership and Required checks. Prepare a local companion only if the bindings change.

## Verification strategy

Run the inventory checks against all four packages and representative exports. Test stale approval and changed native bytes. Run npm run test:architecture with the forbidden import controls. Run release:candidate, both mounted release:qualify jobs and the native job. Check the replacement marker and mounted CLI output. Run release:assemble and release:check. Compare hashes before and after read-only verification and reject a changed companion and stale receipts on separate copies.

## arc42 views

Check openspec/system-architecture/deployment.md for consistency with the executed jobs. The existing independent delivery boundary remains appropriate.

## User documentation plan

Verify licenses/runtime-build.md from a fresh extraction. Review licenses/provenance.md and user-doc/releases.md against the maintainer procedure. Correct deviations, check navigation and build both configured books. Keep procedure execution distinct from link checks.
