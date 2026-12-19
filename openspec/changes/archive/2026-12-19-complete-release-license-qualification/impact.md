# Impact of release qualification

## Reviewed baseline

The predecessor's verification records successful extraction with a modified libfuse and a denied host mount. The inventory includes material inferred from upstream sources. The original licenses/approval.json required a maintainer name. The new record replaces that field with an explicit approval flag. Per-component reviewer records and manual publication remain unchanged.

## Owners and consumers

Distribution maintainers use licenses/runtime-build.md and licenses/relink.sh. Release CI consumes the reviewed files through scripts/license_inputs.py and scripts/release.py. Downloaders need sources matching the shipped code. The launcher moves into appimage-runtime/ in the shared archive. This changes the embedded libfuse notice, inventory digest, AppImage and candidate. Earlier release files and receipts remain historical.

## Boundary assessment

The full CPython build manifest links the optional _dbm extension to Berkeley DB. Omit this extension only from the AppImage. The system interpreter, wheel, sdist and existing user data stay unchanged. Publishing captures scoped notices with exported resources. Suite distribution records the MIT component separately from the GPL products and third-party assets. The new files change catalog and generation fingerprints. Treat the four upstream packages as the review units for their internal dependencies. Preserve separately installed or vendored components, launcher provenance, notices and source obligations. Retain the pure review comparison. Keep native inspection, Docker, mount operations and workflow receipts in suite tooling. No desktop, plugin or producer API changes are expected.

## Model, architecture, and documentation effects

Reconcile upstream notes, the release procedure and launcher instructions with the verified procedure. Recheck the maintained implementation map if bindings change.

## arc42 impact

The deployment view already distinguishes qualified bundles from publication. Review it for any change of runner or source delivery responsibilities.

## User documentation impact

Maintainers need tested prerequisites for mounted qualification. Recipients need reproducible replacement instructions. Check user-doc/releases.md and the delivered BUILD.md against actual execution.
