# Verification of distributed dependency review

## Current conclusion

The maintainer accepted the implemented review controls, first-party license
alignment and preview materials for archival on 2026-12-17. Production release
qualification remains blocked. Original tasks 1.3, 2.4 and 3.2 moved to
`complete-release-license-qualification` as open tasks 1.1, 2.1 and 3.1.
The observations below are the starting evidence for that change. The rights holder selected GPL-3.0-only for both first-party products before publication. Third-party terms are unchanged. Release approval remains pending.

This assessment covers the 2026-12-17 working tree over
`1bf0c8677f2b6487638d92cbff336c4097810b3f`, version 0.10.0, Linux x86_64.
The tree already contained uncommitted changes including the current catalog,
demo resources and icon work. Review input SHA-256 is
`4f02f362bc4f25cfdfa66947f7aced920747ba7c3736bd1603a01bb4128a0661`.
The release approval record is pending. Recheck fingerprints after compiler,
platform, upstream package or linkage changes. A locally stripped MarkupSafe
extension differed from a previous build of the same version.

## License alignment on 2026-12-17

The new preview passed `npm run build`, `npm run build:appimage`,
`python3 scripts/release.py license-preview` and
`python3 scripts/license_inputs.py --products` in an isolated copy.
Both Python distributions and the embedded installation contain the GPLv3
text and the GPL-3.0-only expression. The plugin ZIP carries that expression,
the GPLv3 text, the Tabler Icons MIT notice and source retrieval instructions.
A fresh extraction of corresponding-source.tar.xz with
`npm ci --offline --ignore-scripts` and
`npm run build --workspace logseq-plugin-lecturer` reproduced index.js
and BUILD.json byte for byte. All four SBOM product roots identify
GPL-3.0-only. The updated preview SBOM SHA-256 is
`a6fe75acb8e3dd98052014f76f7e5926191ad44f42a75a8b874365dc08de50d4`.

The plugin build verifier, 33 focused tests and `npm run test:architecture`
with 91 tests passed. The full desktop run below predates this metadata change.
The migration check already failed before this revision. Of 52 pre-existing
file hash differences, 51 remain outside the license edits. The plugin README
now includes both the earlier terminology edits and the new license section.
The staged index and the 60 protected paths in
`evidence/protected-snapshot-before-gpl.sha256` were unchanged.

## Earlier verification on 2026-12-17 before license alignment

- `npm test` passed 632 plugin and 70 demo tests. The desktop run passed
  1,342 tests and 145 subtests. Its one failure was the PDF formula test.
  The first pdftoppm on PATH required unavailable GLIBC_2.38. Rerunning
  `tests/native/test_typesetting.py::test_a_formula_in_the_pdf_has_the_size_of_its_text`
  with /usr/bin first on PATH passed using Poppler 22.02.0. The suite tests
  after that stage ran separately via the architecture command below.
- `npm run check`, `python3 scripts/migration_check.py` and
  `npm run test:architecture` passed. The graphs resolved 163 Python modules
  and 78 JavaScript modules. All 90 suite tests passed, including forbidden
  import controls, changed scopes, unknown licenses, removed dependencies,
  new packages, hidden wheel code, missing font notices and modified sources.
  Ruff checks passed on the new license modules and their dedicated tests.
- A separate build tree preserved the existing distribution directory.
  `npm run build`, `npm run build:appimage` and
  `python3 scripts/license_inputs.py --products` checked the wheel, sdist,
  plugin ZIP and AppImage against 57 records. Appending a transitive package
  to uv.lock and changing the vendored Three.js file independently failed
  the build preparation step with the package or file name. Restoring each
  input cleared the error. The review covers the configured paths and build
  inputs. A new packaging mechanism requires collector and test updates.
- The installed wheel and relocated extracted AppImage passed
  `scripts/installed_smoke.py` with GUI and Xft checks. The desktop tests
  exercised offline filtering, explicit link opening and missing resources.
  Generated presentation checks found the script notices and font licenses
  in exported resources. The launcher mount remains a separate check.
- `python3 scripts/release.py license-preview` generated standalone HTML,
  CycloneDX 1.6 and two source archives. Repeating the material checks against
  the copied product bytes returned the same four companion digests.
  The local schema and reference checks passed for four product roots and
  231 third-party entries. The AppImage reaches certifi through Requests.
  The wheel omits externally installed Requests. The SBOM marks its composition
  incomplete. Its SHA-256 is
  `ffe8766c64e5a7701344d4f71f574eaffca34c63b2b8157e261dfcd49572ad30`.
  The Rust entries describe inspected upstream dependencies. Their inclusion
  in the exact compiled extension still needs upstream confirmation.
- A changed copy of the real HTML failed read-only inspection and retained
  the changed bytes. A test with fixture receipts exercised assembly and
  read-only verification, including the checksum list and a one-byte change
  in each companion. Both modes rejected every change without rewriting
  files. `python3 scripts/release.py candidate` stopped at the pending review.
- The source build used a fresh extraction, `npm ci --offline --ignore-scripts`,
  the two build commands and the product check. It used the local toolchain
  cache and access to upstream build dependencies. The delivered certifi
  package matched the embedded files byte for byte. Source comparison also
  checks the normalized type2-runtime tree, build instructions and archives.
- `sh scripts/book.sh build` built both selected books.
  `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py`
  passed with and without `--source-only`. The installation, release and
  deployment pages retain their navigation. Contributor guidance links to
  the intake procedure. The Help route appears in rendered user documentation.
  These checks cover local links and anchors. External sites were not
  exhaustively tested. The mdBook Mermaid version advisory did not prevent
  rendering.
- `npx --no-install openspec validate --all --strict` passed all 56 items
  using the project version 1.13.2. Global OpenSpec 2.3.0 accepted this change
  but rejected 47 other items under stricter validation. The repository
  workflow uses the project version.

## Qualification transferred to the follow-up change

1. Obtain upstream native build records for Typst, Jogs, Pillow, CPython
   and the launcher. Reconcile linked libraries, missing notices and source
   coverage with `licenses/provenance.md`. The maintainer must assess the
   redistribution terms for templates and exported scripts and record the decision
   against the reviewed inventory in `licenses/approval.json`. Technical
   attribution records cannot establish redistribution permission.
2. Docker's default network failed DNS resolution. Building with host
   networking and running the isolated build with networking disabled linked
   the modified libfuse. The replacement launcher printed the marker and
   revision dd6cebe. Its copied payload printed Lecturer CLI help with
   `--appimage-extract-and-run --help`. The host denied the actual FUSE
   mount even outside the sandbox. Repeat the delivered mounted test on a
   permitted host. Extraction does not establish this result.
3. After resolving the above, qualify a fresh candidate on Ubuntu 22.04
   and 24.04 and run native qualification, assembly and read-only checks
   through the release workflow. The local receipt fixtures provide no
   platform or native acceptance. No verified release bundle was produced.

## Integration status

At the first verification, 43 protected paths matched the pre-Apply snapshot in
`evidence/protected-snapshot-before.sha256`. Comparison with the initial dirty
file hashes identified only the planned overlaps in the task list, suite
entry point, user guide and migration hash ledger. Existing edits were
preserved.

On 2026-12-17 the two deltas were merged into suite-distribution and
suite-release-ci. Existing Purpose sections, unaffected requirements and the
old-name rejection scenario were preserved. The mounted replacement requirement
and positive end-to-end qualification scenario belong to the follow-up change.
The baseline covers package inspection, rejection of unapproved previews and
changed materials. The review digest still fails require_review with the
pending native, launcher and redistribution items.

Both mapped sections were published to the suite-foundation implementation map.
The deployment page points to the handbook include. Its rendered page contains
the new ownership text. Checked review, material generation, desktop reader and
release bindings against the named modules and workflow consumers. Both catalog
entries already point to the same map. No new capability, configuration key,
API contract, domain term, translation or ADR status requires reconciliation.
The website's references to the predecessor identify the review procedure,
not a new release. No website delivery is included here.

The project CLI passed all 37 active specs and changes before archival with
`npx --no-install openspec validate --all --strict`. Both configured books built
with `./scripts/book.sh build` and docs-check.py passed source and rendered
link and anchor checks. The mdBook Mermaid version warning remains advisory.
The earlier unrelated migration drift remains outside this scope. No production
approval, publication or deployment was performed.
