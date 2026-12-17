# Proposed additions to the suite implementation map

During integration, merge these paragraphs under the matching headings in
`openspec/specs/suite-foundation/architecture/implementation-map.md`.
The requirement owners are suite-release-ci and suite-distribution.

## Contract and qualification ownership

The suite owns dependency review. `scripts/suite.py:main` and the pull request
workflow call `scripts/license_inputs.py:records`. The adapter reads the review,
base revision and current fingerprints from `collect_inputs`. It passes values
to `scripts/license_review.py:review_dependencies`. The pure comparison returns
diagnostics and has no access to Git, files, product code or the network.
`require_review` checks the maintainer record against the review digest.

`scripts/suite.py:build` calls `prepare` before Python packaging and uses
`plugin_license` for the ZIP. `scripts/appimage.py` adds the embedded runtime's
notice data. In desktop composition, `app.gui.PresentationApp.create_menu`
binds `show_licenses` to `app.ui.licenses.show_licenses`. The latter calls
`load_notices` and opens `LicenseWindow`. Filtering and selection are local.
Only `open_project` invokes the browser. Packaged resources form the boundary
between build tools and desktop code.

`scripts/release.py:capture` composes `distribution` with
`scripts/license_materials.py:materials`. It uses
`license_inputs.inspect_products`, `write_sbom`, `render_notices` and
`license_sources.build_sources` before recording the candidate.
`verified_candidate` repeats inspection without a fetcher. The installed and
native jobs bind receipts to the candidate digest. `qualify` runs the
replacement launcher on mounted runners. `check` uses `check_receipts`
for assembly and read-only verification. Publication remains manual.

## Required checks

`npm run check` runs input checks and the source graphs. The Python graph
includes the pure comparison and desktop composition. See
`scripts/tests/test_architecture.py` for forbidden edges and
`scripts/tests/test_license_review.py` for changed inputs.
`.github/workflows/ci.yml` compares the pull request base and inspects
the four built packages with `scripts/license_inputs.py --products`.
`scripts/tests/test_license_materials.py` checks notices, sources and graph
consistency. `scripts/tests/test_release.py` checks receipt and assembly
failures. Desktop tests in `apps/lecturer-app/tests/native/test_licenses.py`
and `scripts/installed_smoke.py` cover recipient access.
`.github/workflows/release.yml` transfers the candidate to both Ubuntu jobs,
native qualification and final bundle verification. Unit tests alone cannot
establish mounted behavior, upstream provenance or maintainer approval.
