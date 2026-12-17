# Verification

Apply is complete for document heading numbering and the bundled Suite Default
receipt refresh. The installed Publisher passed strict verification for both
outputs on the local wheel candidate.

## Integration review on 2026-11-24

The independent Authoring choice and PDF heading numbering are integrated. The
map covers the optional producer field, packaged Publisher projection, target
planning and shared heading and contents labels. The field and operator choices
in the Themes guide match the producer projection and packaged consumer
manifest. The existing installed-wheel smoke established the acceptance
outcomes and inspected PDF link destinations. A current focused rerun passed 34
tests, including strict Suite Default capability receipt verification for both
targets.

Strict OpenSpec validation passed. Both configured books were rebuilt with
cached mdBook tools and passed source and rendered link and anchor checks.
Architecture, producer contract and migration checks passed.

## Bundled qualification and installed verification on 2026-11-23

The candidate was built from the local checkout at HEAD
`aa65953e92d3085ffb5afd4039036740db674ff6` with working-tree changes. The
installed smoke result records the Publisher 0.9.0 wheel SHA-256 and output
digests. The build used CPython 3.13.7 and Typst 0.15.0.

- Ran `apps/publisher/scripts/migration/proof_templates.py --template suite-default`
  with isolated output and evidence directories. The [template proof](qualification/templates.json)
  records 12 passing Suite Default cases for document and presentation. The
  proof compiled the document and extracted its expected text. Poppler
  reported a document-metadata warning during that proof. Compilation and
  text checks completed successfully.
- Sealed the passed cases as
  `document-heading-numbering-7b6683d39742e2f8.json` and registered the new
  digest before the historical Suite Default entries. Verified that the
  bundled receipt, wheel implementation bytes and captured template and
  resource hashes agree. The installed strict capability checker selected
  the refreshed receipt for all 12 cases. Prior receipt files retain their
  original bytes.
- Built the wheel with `uv build --offline --wheel` and installed it with
  dependencies in a fresh temporary environment. Ran the
  [installed export smoke](qualification/installed_smoke.py) with Python's
  isolated mode and captured Logseq rows through the fixture transport.
  The installed NativeProcessor exported numbered PDF headings and
  contents, Roman chapter numbering in Reveal, and an unnumbered document
  from a publication without the new field. Inspected four internal PDF
  link destinations in each document. Each landed on the matching
  heading. See [installed output evidence](qualification/installed-smoke.json).
  The general installed product smoke also passed. No live graph or
  distribution channel was used.
- The 53 focused Publisher tests, suite check, architecture checks and
  negative controls passed. The full suite passed 483 extension tests,
  468 Publisher tests and 17 repository checks with loopback access.
  Pytest reported warnings while cleaning temporary directories from
  earlier runs. Strict OpenSpec validation passed. The protected source
  snapshot matched. The imported-file registry entry for the refreshed
  manifest matches its current digest. The full migration check reports
  unrelated working-tree changes in Publisher's publication discovery
  and selection code and tests.

## Earlier local verification on 2026-11-23


- The extension build and compiled Chromium ribbon suite passed. The layout
  smoke saved and read back independent presentation and document choices. It
  checked the Document ribbon at 340, 500 and 980 pixels and the inspector at a
  360-pixel viewport. Manual inspection of the narrow and wide outline captures
  confirmed that the complete option label remains visible. The browser fixture
  did not write to a live Logseq graph.
- All 38 focused document, generated-content and presentation renderer tests
  passed. Typst compilation confirmed all three modes, independent contents
  depth, hidden section handling and preservation of the presentation setting.
  NativeProcessor exported the extended native fixture through repository,
  decoder, settings, planning, compilation and generation commit. The resulting
  two-column PDF contained matching heading and placed contents numbers.
- The suite check, producer and packaged contract checks, migration hash check,
  strict OpenSpec validation and architecture checks with negative controls
  passed. The protected source snapshot matched. Both configured books built
  using the existing cached mdBook tools. Source and fresh HTML link and anchor
  checks passed. The built Themes page exposes the new procedure.
- The packaged strict neutral template qualification tests continue to report
  implementation hash mismatches, also recorded before this change in the local
  template migration verification. A fresh local suite-default template proof
  passed rendering for both targets. Both view.general checks accepted the
  exact current hashes when supplied that proof. This check did not replace
  bundled release receipts.
- The full suite ran with loopback access. The plugin suite passed. Publisher
  reported 463 passing tests, the two bundled-receipt failures above, and an
  assertion that assumed numbered text always began the line in a two-column
  PDF. The assertion was corrected to count matches in either column. The
  focused 38-test rerun passed, including that production export case.
