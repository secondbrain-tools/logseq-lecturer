# Inventory provenance

The first technical inspection used the Linux x86_64 build of 0.10.0. The
inventory reflects the working catalog including Tabler Icons, the Three.js
subset and Source Sans 3. It does not certify other platforms.

## Project source classification on 2027-01-01

The comparison with `07b076c` retained all external inputs, scopes, terms
and notice references. The 61 paths in [the source list](project-sources.json)
cover original renderer and catalog files, host launch settings and the
generated catalog index. The three Browser scripts use browser APIs. The
example uses inline styles and system fonts. The catalog supplies launch
settings for code-server and Vite. Neither executable nor a container image
ships with the catalog.

The suite build refreshed the bundled notices. Inspection of the wheel and
source distribution matched the local resources, and the plugin ZIP matched
the expected license and bundle. An export generated with the installed wheel
contained the same three scripts, the renderer MIT notice and the Reveal,
Marked and highlight.js notices. The two runtime manifests and the example
matched the modules in the checkout. The existing native evidence below
remains applicable to the unchanged external inputs. AppImage qualification
for a new release remains a separate check.

## Linux diagram converters: distribution scope on 2026-12-31

The reviewed distribution keeps Pele and the AppImage's QuickJS-NG runtime
with its linked libraries. Draw.io Desktop is an external prerequisite for
drawings, like FFmpeg for videos. Neither the development launcher nor the
build downloads or repacks Draw.io. The editor, Electron, Chromium, their
codec and the associated source archives are outside the distribution.
The two unresolved redistribution checks below apply only to the discarded
preview. They are not approvals to include those files in a future product.

The rebuilt 0.11.0 preview AppImage (SHA-256
`4848552ea8168427d21adbeac5dcf39ab396a2a22e8efe5daae17e7fd7b94fa2`)
contained only the reviewed `qjs` under `converters/`. The Pele bundle and
application notices matched across the wheel, source distribution and
AppImage. All five retained converter records appeared in the SBOM with
their texts in the installed and HTML notices. Product inspection and the
source archive check found no Draw.io distribution. A relocated installation
exported a drawing to SVG and PDF using a separately supplied editor.

### Earlier preview with Draw.io (not approved)

Codex inspected the 0.11.0 preview, not a release. The AppImage SHA-256 was
`91e0b85adbc3208ddc51c33432b20fc0eeabe8a75952505058e1775057cd18dd`
and the corresponding-source archive SHA-256 was
`2a9aee3aec92dd4a1cbfb15819c6b0c380c724f1f7c0df3b6da98f22b8d5321f`.
The wheel, source distribution and extracted AppImage had identical application
notices. The application and runtime notices in the AppImage and the standalone
HTML notices contained all the texts listed for the eight converter records.

### Pele and QuickJS-NG

- The wheel, source distribution and AppImage carry `dist/pele.global.js`
  unchanged from [Pele 1.6.0](https://registry.npmjs.org/pele/-/pele-1.6.0.tgz)
  (archive SHA-256 `0945cbff58d4c9c4959a15e18b1e6743c76ab40525de856fc478fdc4ed989a63`).
  The three copies of `app/media/pele.global.js` matched the npm bundle byte
  for byte. The npm `package/LICENSE` matched `texts/Pele`.
  Keep the MIT and Lucide ISC notices. The package declares no runtime
  dependencies. No JavaScript engine accompanies the standalone wheel.
- The [QuickJS-NG release](https://github.com/quickjs-ng/quickjs/releases/tag/v0.19.0)
  supplies `qjs-linux-x86_64`. The original matched the digest in
  `scripts/diagram-converters.json`. GNU `strip --strip-all` reproduced the
  installed executable byte for byte. `texts/QuickJS-NG` preserves the tagged MIT
  license, additional source copyrights and the Unicode License v3 from
  `libunicode-table.h`.
- The [Linux release workflow](https://github.com/quickjs-ng/quickjs/blob/v0.19.0/.github/workflows/release.yml)
  builds a static CLI on Alpine edge with mimalloc v3. In the original binary,
  `objdump --disassemble=mi_version` shows `0x7789` (30601), matching
  [mimalloc 3.6.1](https://github.com/microsoft/mimalloc/tree/v3.6.1).
  Source paths in the unstripped executable identify
  [musl 1.2.6](https://musl.libc.org/releases/musl-1.2.6.tar.gz) and
  [GCC 15.2.0](https://github.com/gcc-mirror/gcc/tree/releases/gcc-15.2.0/libgcc)
  unwind routines. `texts/qjs-mimalloc` is the tagged license. `texts/qjs-musl`
  includes COPYRIGHT and notices from `src/math`. `texts/qjs-libgcc` accompanies
  the GPLv3 text with the GCC Runtime Library Exception. These texts matched
  the upstream license files. The linked libraries are distinct from the launcher's.
- The [GCC unwind source](https://github.com/gcc-mirror/gcc/blob/releases/gcc-15.2.0/libgcc/unwind-dw2.c)
  grants exception 3.1. The published workflow and
  [CMake configuration](https://github.com/quickjs-ng/quickjs/blob/v0.19.0/CMakeLists.txt)
  compile independent modules with the Alpine GCC toolchain and link the
  runtime into `qjs`. Neither specifies a non-GPL-compatible compiler plugin
  or intermediate-code processor. Lecturer strips symbols after compilation.
  On that evidence the linked executable qualifies under section 1 of the
  exception. This assessment does not establish exact Alpine package revisions
  or reproduce the upstream compilation.

### Draw.io Desktop in the discarded preview

The extracted `converters/drawio` tree had the same 74 file paths as the
Debian package's `opt/drawio`. Six native files differed only by stripping.
The only other difference was `resources/app.asar`. Comparing both unpacked
archives isolated the change to `drawio/src/main/webapp/js/extensions.min.js`.

- The [Draw.io Desktop release](https://github.com/jgraph/drawio-desktop/releases/tag/v32.6.1)
  provides the Debian package. Its GPL text matches `apps/lecturer-app/LICENSE`.
  The [release workflow](https://github.com/jgraph/drawio-desktop/blob/v32.6.1/.github/workflows/electron-builder.yml)
  overlays a private editor build. The shipped `extensions.min.js` is replaced
  with the [public editor's file](https://github.com/jgraph/drawio/blob/84487b4891cbc0f32d7e30f34cf878c87cb1f414/src/main/webapp/js/extensions.min.js).
  The remaining four top-level minified JavaScript files match that revision.
  The editor's separate stencil restriction concerns Atlassian products, not
  diagrams exported by end users. Lecturer is not distributed for Atlassian
  products. The templates carry separate CC BY 4.0 terms.
- `texts/drawio-desktop` includes license files from the packaged Node modules.
  The `lazy-val` package declares MIT and names its author but omits a license
  file. Its entry uses the standard MIT grant. `texts/drawio-editor` includes
  the editor, artwork, template and libavoid notices. The Electron MIT notice
  and `LICENSES.chromium.html` remain next to the executable. The locked
  Electron release is 44.9.3. `libffmpeg.so` is part of that runtime, not a
  bundled FFmpeg CLI.
- The Debian codec and both runtime license files matched the full
  [Electron Linux x64 archive](https://github.com/electron/electron/releases/tag/v44.9.3),
  not the separate FFmpeg download for that release. Stripping the default
  codec reproduced the installed `libffmpeg.so` (SHA-256
  `1e557bd5c979bdbd64c09ddd92a97cc4217211e91191fe3fbd717afa07b96f99`).

### Why the Draw.io preview was rejected

The source companion includes the public desktop and editor snapshots and
repack instructions. It does not close either of these checks:

- The shipped `extensions.min.js` contains `libavoid.min.js` verbatim.
  The [editor's build notes](https://github.com/jgraph/drawio/blob/84487b4891cbc0f32d7e30f34cf878c87cb1f414/src/main/webapp/js/libavoid-js/README.md)
  describe a patched VPSC implementation and an embind interface. The archive
  contains the generated JavaScript and routing wrapper, not the modified C++
  sources, binding and build scripts. [JGraph identifies the build repository as private](https://github.com/jgraph/drawio/blob/201a90053406cd9773275b785e05cdcc626bdf1c/docs/claude/native-bundles.md).
  The LGPL 2.1 text alone does not let recipients rebuild and replace this library.
- [Electron's dependency file](https://github.com/electron/electron/blob/v44.9.3/DEPS)
  pins Chromium 152.0.7977.167, whose [dependency file](https://chromium.googlesource.com/chromium/src/+/152.0.7977.167/DEPS)
  pins FFmpeg `2b68d2babae73714846961fb0ee47e3b3d2e39a9`.
  Those references and the Chromium notices identify upstream inputs, not
  the complete build configuration, source delivery or replacement procedure
  for the covered libraries in this runtime.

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
