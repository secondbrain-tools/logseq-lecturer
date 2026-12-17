# Inventory provenance

The first technical inspection used the Linux x86_64 build of 0.10.0. The
inventory reflects the working catalog including Tabler Icons, the Three.js
subset and Source Sans 3. It does not certify other platforms.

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
  scripts/license_sources.py. Check the precise Alpine base library versions
  against the original launcher build. The supplied mimalloc, musl, zstd and
  ncurses notices were collected from upstream projects. Their presence does
  not establish which patches were used.
- `texts/rust.json` records 177 versioned crate paths observed in the Typst
  extension. Check each release at
  `https://static.crates.io/crates/NAME/NAME-VERSION.crate` against its SHA-256
  and Cargo.toml. The text table deduplicates license files by their UTF-8
  digest. Some archives refer to workspace licenses. Review those upstream
  roots and all additional attribution requirements, including bundled font
  data. Binary paths can omit compiled dependencies. Reconcile this list
  with build records before approving it.
- `texts/Jogs` is a plain-text copy of the bundled Jogs attribution report.
  Review the QuickJS revision against the WebAssembly build. MathJax and
  mhchemparser are identified in the m-jaxon NOTICE. Recheck both the
  packaged files and their generated use.
- The vendored [CycloneDX 1.6 schemas](https://github.com/CycloneDX/specification/tree/1.6/schema)
  use the upstream Apache license in schema/LICENSE. The validator resolves
  the SPDX enumeration locally.

## Review decisions

A technical inspection records observed files and a proposed compatibility
assessment. A maintainer resolves the outstanding evidence in approval.json
before a release. Retain the review basis in version control. The preview
uses an incomplete composition while that review is open.
