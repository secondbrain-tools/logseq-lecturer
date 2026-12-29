# Inventory provenance

The first technical inspection used the Linux x86_64 build of 0.10.0. The
inventory reflects the working catalog including Tabler Icons, the Three.js
subset and Source Sans 3. It does not certify other platforms.

## Review of the performance branch on 2026-12-29

Codex completed the delegated technical review of all 58 records in
`e1bcee2ce7354a741c27e5585d9a86f393ac21597c691506b4ff0babc0c04c2c`.
The inventory matches main at `03403c2`. Relative to the published
`v0.10.0`, three records changed. The package locks and native pins are unchanged.

- The Presentation runtime, Rectdraw overlay and built-in catalog use the existing
  browser events and presentation plugins. The two Preview scripts change session
  binding and startup ordering. These project edits add no external code or new
  distribution scope. The catalog check covered 97 files. Inspection compared
  packaged first-party files to the checkout and retained the export notices
  after relocation.
- The [Reveal 5.1.0 archive](https://registry.npmjs.org/reveal.js/-/reveal.js-5.1.0.tgz)
  matches the unmodified Speaker View script and Reveal notice byte for byte.
  The script includes Marked. Reveal declares `^4.3.0`, which alone cannot identify
  the exact bundled patch version. The complete [Marked 4.3.0 notice](https://registry.npmjs.org/marked/-/marked-4.3.0.tgz)
  matches the shipped file. Both npm archive integrity checks passed. The relocated
  export preserved all three files. The offline notices include both texts with
  the Markdown attribution and conditions. The SBOM lists the bundle under
  Reveal with the combined MIT and BSD-3-Clause terms.

The development plugin ZIP, wheel, source distribution and Linux AppImage
passed the product comparison. The launcher and native package evidence below
still apply to the unchanged pins. Approval covers this inventory. Each versioned
build still requires its own source, product, mounted launcher and release checks.

## Released AppImage for 0.10.0

The [published release](https://github.com/secondbrain-tools/logseq-lecturer/releases/tag/v0.10.0)
uses the Linux x86_64 AppImage with SHA-256
`35cde9e8d758105e5bb56982cb52783b65f2d03db06ed167f55aa61ff96c069d`.
The [qualification run](https://github.com/secondbrain-tools/logseq-lecturer/actions/runs/50474246461)
verified the replacement launcher with a modified libfuse on Ubuntu 22.04
and 24.04. Both mounted runs and the native Logseq run refer to the same
candidate in the published `release-manifest.json`.

## Earlier local inspection for 0.10.0

The inspected Linux x86_64 AppImage has SHA-256
`261e4becf5fb038fb64c54d4c450de884edf6f0fd9e2efbe08c8a28a0c690357`.
Its 94 native files match `texts/native.json`. The installed CPython, Typst
and Pillow license files match the recorded texts. The six Jogs files match
the published package. The Typst wheel SBOM digest is recorded in review.json.

The first 944632 bytes match the official 20251108 x86_64 launcher after
restoring the 16 zero bytes at offset `0xe3900` that appimagetool populates.
The normalized launcher SHA-256 is
`2fca8b443c92510f1483a883f60061ad09b46b978b2631c807cd873a47ec260d`.
The matching ELF build ID is `a87aaf5da1bf2ef30becedd1aa58e217818fb503`.
The launcher has no ELF interpreter or shared library requirements.
The marked replacement loaded during extraction. The local host denied both
mounts. This earlier evidence covers package inspection only.

## Recheck the upstream evidence

- Compare the package-specific files under `texts/` with the license files
  in each distribution's dist-info directory. The CPython text comes from
  python/lib/python3.13/LICENSE.txt. The full Apache and MPL texts accompany
  upstream notices. The Pillow text includes the Independent JPEG Group,
  FreeType and codec notices. Match the exact Python package contents against
  `texts/python-files.json` and native libraries against `texts/native.json`.
  Use the output after stripping. A local extension build can differ even with
  the same package version. Verify its sources, compiler and linkage before
  updating any fingerprint.
- The full CPython 3.13.18 build archive for Linux x86_64 (20261208,
  pgo+lto) identifies the static Berkeley DB library in the `_dbm` entry
  of `python/PYTHON.json`. The AppImage removes that optional extension.
  Check that the packed interpreter cannot load `_dbm` and that a fresh
  database created with `dbm` reopens using `dbm.sqlite3`. Recheck the
  upstream manifest for other uses of Berkeley DB on interpreter updates.
- MarkupSafe 2.1.5 can build an optional CPython accelerator with the host
  compiler. The AppImage removes that binary before packing. It keeps the
  upstream Python implementation, C source and license notice. The build
  checks Jinja autoescaping in the isolated embedded interpreter. Verify that
  both inventories omit the accelerator and still pin all remaining files
  in their respective scopes.
- The [Tcl](https://github.com/tcltk/tcl/blob/core-9-0-5/license.terms),
  [Tk](https://github.com/tcltk/tk/blob/core-9-0-5/license.terms),
  [Itcl](https://github.com/tcltk/itcl/blob/itcl-4-3-9/license.terms)
  and [Thread](https://github.com/tcltk/thread/blob/thread-3-0-7/license.terms)
  texts use their package tags. Verify the standalone interpreter build
  against the repository toolchain pin. Confirm ncurses and OpenSSL notices
  against the exact embedded versions.
- The [type2-runtime source](https://github.com/AppImage/type2-runtime/tree/dd6cebe)
  identifies the libfuse and squashfuse archive hashes and the mount patch.
  Its Makefile also links mimalloc. The source URLs and digests are in
  scripts/license_sources.py. For the [20251108 release](https://github.com/AppImage/type2-runtime/releases/tag/20251108),
  compare the x86_64 runtime and debug file build IDs with `readelf -n`.
  The matching debug file has SHA-256
  `1f3c4a8439e344d74b61bfd0610b89e8499453791bbc3c5b4ae38c181fe54942`.
  Its source paths identify musl 1.2.5. The version functions in the runtime
  identify zlib 1.3.1, zstd 1.5.6 and mimalloc 2.1.7. The upstream
  [Dockerfile](https://github.com/AppImage/type2-runtime/blob/dd6cebe/scripts/docker/Dockerfile)
  uses Alpine 3.21. Its original package revisions and distribution patches
  remain unverified. A replacement build can resolve different revisions.
- `texts/rust.json` retains notices for crate paths observed in the Typst
  extension. The release SBOM also records the location and SHA-256 of the
  original CycloneDX report under the wheel's dist-info directory. Compare
  that file directly with the pinned wheel on upgrades. It describes the
  upstream build and may include code absent from the final extension.
- Compare all six Jogs files with the published package. Keep its LICENSE
  and license.html with the WebAssembly module. `texts/Jogs` is the offline
  plain-text copy of the bundled attribution report. MathJax and mhchemparser
  are identified in the m-jaxon NOTICE.
- The vendored [CycloneDX 1.6 schemas](https://github.com/CycloneDX/specification/tree/1.6/schema)
  use the upstream Apache license in schema/LICENSE. The validator resolves
  the SPDX enumeration locally.

## Review decisions

A technical inspection records observed files and a proposed compatibility
assessment. Retain the review basis in version control and follow the
[release review procedure](../LICENSES.md#release-review) to record the
decision. The SBOM reports incomplete coverage independently of the approval decision.
