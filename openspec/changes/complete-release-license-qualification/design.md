# Production qualification design

## Approach and decisions

Start from licenses/provenance.md and the archived verification. Check the pinned Typst, Jogs, Pillow and CPython packages against their upstream licenses, notices, package contents and native fingerprints. Check the official launcher against the SHA-256 in scripts/appimage-toolchain.json. Normalize only the digest field filled by appimagetool during this comparison. Keep the whole AppImage hash in the candidate. Verify launcher source delivery and replacement separately. Alpine is the upstream build environment. Its precise package revisions remain unverified. Check exported scripts and templates. Resolve discrepancies before recording release approval.

## Hexagonal realization

Keep scripts/license_review.py independent of the file and process adapters. Use license_inputs.records, inspect_products and require_review for observation and approval. The adapter reads licenses/approval.json and computes the inventory digest. The pure approval check in scripts/license_review.py evaluates approved, reviewSha256, nativeEvidence and pending. Keep the decision digest in the candidate and the component reviewer in each distributed component record. The release.py entry points capture, qualify, native and check compose these adapters with license_materials.materials and the platform jobs in .github/workflows/release.yml. Preserve the digest binding in check_receipts.

## Upstream packages and the release inventory

Use the existing Jogs file checks for its LICENSE and license.html. During AppImage inspection compare the three installed license files with the reviewed texts and the Typst wheel SBOM with its reviewed digest. Expose the embedded SBOM path and digest under Typst in the release inventory. Keep recorded transitive components and notices. No individual review is required for every internal library. The composition stays incomplete because package approval cannot establish an exhaustive inventory of native code. Exercise changed and missing metadata against the adapter and validate the generated CycloneDX output.

## CPython packaging

Generate AppRun in scripts/appimage.py using shell parameter expansion to locate the embedded interpreter. Preserve the caller's working directory and arguments. Test a relocated directory with spaces and an empty PATH, then run the existing installed qualification against a fresh candidate. This corrects the entry point within the existing distribution boundary. The upstream type2-runtime and its replacement procedure stay unchanged.

Use the existing unused runtime list and pre-packaging check in scripts/appimage.py to omit the optional _dbm extension. Exercise the isolated interpreter with a temporary database and verify the SQLite backend. Remove the single excluded fingerprint in licenses/texts/native.json and reconcile the records sharing its digest. Compare the rebuilt payload with the previous inventory, inspect all products and run the installed smoke test. Describe this omission in licenses/provenance.md and user-doc/releases.md. The existing AppImage composition and implementation map still apply.

## Template and export licensing

The user selected MIT for project-owned template and export files, including laserpointer, rectdraw and scalemenu. Keep the product grants and third-party terms. Use the existing catalog manifests, renderer core artifact and materializer to capture resource-specific notices. Keep the Suite Default notice inside template/ so that it cannot be mistaken for a license for the whole presentation. Carry the original Tabler and Reveal notices with independently copied templates. Record the MIT grant in the reviewed inventory and SBOM and verify the source, packages, copied templates and relocated outputs. Explain the scope in LICENSES.md and the Suite Default README. Review the launcher directory on a host with Docker and FUSE, recording the distinction between original and replacement inputs.

## Single corresponding source archive

Use scripts/license_sources.py to assemble one archive with the application build inputs at the root and a self-contained appimage-runtime/ directory. Preserve the hash-pinned upstream inputs, launcher patch, license and separate BUILD.md. Use the same path selection for source verification and isolated extraction during mounted qualification. Verify the entire launcher subtree before running its relink.sh. Reject stale extra assets. Update the embedded libfuse notice, review digest and recipient instructions. Rebuild the AppImage and requalify the new candidate. Check both the nested file contents and the rejection of a missing or altered launcher input.

## Delivery slices and risks

Review the current inventory, rebuild the marked launcher from the delivered appimage-runtime/ directory and run the complete workflow on the same candidate. Use isolated copies for mutations. Rebuild and requalify after any change. Never turn a failed mount into an extraction-only success.

## Publication and reconciliation mapping

Merge the two deltas into their matching suite-distribution and suite-release-ci Requirements sections during integration. During integration, update the suite-foundation implementation map under Contract and qualification ownership and Required checks to describe the approval flag and pure check in place of the maintainer record. The release adapter and deployment boundaries stay in place.

## Verification strategy

Run the inventory checks against all four packages and representative exports. Test stale approval and changed native bytes. Run npm run test:architecture with the forbidden import controls. Run release:candidate, both mounted release:qualify jobs and the native job. Check the replacement marker and mounted CLI output. Run release:assemble and release:check. Compare hashes before and after read-only verification and reject a changed companion and stale receipts on separate copies.

## arc42 views

Check openspec/system-architecture/deployment.md for consistency with the executed jobs. The existing independent delivery boundary remains appropriate.

## User documentation plan

Verify licenses/source-build.md and licenses/runtime-build.md from a fresh extraction. Check the recipient path in user-doc/updates.md and the asset list in user-doc/releases.md against the candidate. Update LICENSES.md for reviewers who record approval. Align licenses/provenance.md and user-doc/releases.md with the record and test the documented conditions against temporary decisions and the unapproved checkout. Correct deviations, check navigation and build both configured books. Keep procedure execution distinct from link checks.
