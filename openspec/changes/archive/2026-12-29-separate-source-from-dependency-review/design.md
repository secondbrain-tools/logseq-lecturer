# Design

The [suite implementation map](../../../specs/suite-foundation/architecture/implementation-map.md) places dependency comparison in `scripts/license_review.py`. Identify eligible files by the exact project resource record, license, source path and extension. Keep the approved path list as the classification boundary. Source digests in that record describe the review snapshot. The current checkout provides the expected product bytes.

The PR workflow and `scripts/suite.py` already invoke `scripts/license_inputs.py`. Its Git adapter compares the actual inventory against the base. Its filesystem adapter checks observed input coverage and local notices. Its product reader compares packaged files with the appropriate source or dependency digest. The unchanged approval check still binds the entire inventory. A different inventory requires an explicit decision. No code writes an approval.

## Documentation and checks

Maintainers use `LICENSES.md` and `user-doc/releases.md` to decide when to update evidence and rebuild. Check their links, render the configured books and run the actual PR comparison. Preserve the deployment view and implementation map because adapter ownership and distribution stay unchanged. Exercise the pure policy, the existing architecture negative control, the two Preview scripts, a template, a changed vendor file, changed notices, missing inputs and stale package bytes.

## Development startup

The suite launcher forwards development arguments directly to the desktop entry point. Build preparation still generates reviewed notices. Explain this distinction in DEVELOPMENT.md and exercise both startup and the PR check. The input scanner and corresponding source collector exclude the local directory identifier at apps/lecturer-app/app/fonts/.uuid. Other hidden files remain subject to the existing checks.
