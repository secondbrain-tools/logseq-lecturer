# Distribution qualification

## ADDED Requirements

### Requirement: Enable replacement of libfuse in the launcher

For the statically linked LGPL 2.1 libfuse launcher, distribution SHALL provide the license, prominent attribution, exact library sources including changes and sufficient launcher inputs and instructions to relink with a compatible modified library.

#### Scenario: Exercise replacement of the linked library
- **WHEN** a maintainer follows the delivered instructions with a compatible test modification to libfuse
- **THEN** the rebuilt launcher demonstrates the modification and can open the test AppImage payload

## MODIFIED Requirements

### Requirement: Name the Lecturer release assets

The four product assets SHALL be named `logseq-lecturer-plugin.zip`, `Logseq-Lecturer-<version>-x86_64.AppImage`, `logseq_lecturer-<version>-py3-none-any.whl` and `logseq_lecturer-<version>.tar.gz`. Distribution SHALL also supply `sbom.cdx.json`, `THIRD-PARTY-NOTICES.html` and `corresponding-source.tar.xz`. The release checker SHALL reject missing, extra or renamed assets. Existing candidate, manifest and checksum metadata remain separate.

#### Scenario: Reject a release with an old asset name

- **WHEN** a release candidate contains `logseq-publisher-plugin.zip`
- **THEN** the release checker rejects the candidate before qualification

#### Scenario: Keep one plugin ZIP
- **WHEN** a release includes a separate launcher ZIP alongside logseq-lecturer-plugin.zip
- **THEN** the checker rejects the second ZIP before qualification

#### Scenario: Reject the retired standalone archive
- **WHEN** a candidate also contains appimage-runtime-source.tar.xz
- **THEN** the checker rejects the unexpected archive before qualification

### Requirement: Ship the AppImage without unused runtime parts

The AppImage build SHALL remove these parts of the embedded runtime, none of which the installed Logseq Lecturer uses:

- the CPython shared runtime library;
- pip and ensurepip;
- IDLE;
- the C headers and build configuration;
- the CPython test extension modules;
- the optional CPython _dbm extension linked to Berkeley DB.

The build SHALL remove symbol tables and debug information from every native file in the AppDir except the embedded Tk libraries, whose symbols the Xft check inspects. Before packaging, the build SHALL verify the result. It SHALL stop and name the offending paths when a removed part is present, when a native file outside the exception keeps a symbol table, or when any native file requires the CPython shared runtime library. Removing and stripping SHALL NOT change any file outside the AppDir.

#### Scenario: Build a slim AppImage
- **WHEN** a maintainer runs `npm run build:appimage` with the pinned toolchain
- **THEN** the AppDir contains no `libpython3.13.so.1.0`, no `pip`, `ensurepip` or `idlelib` directory and no `include` directory, `readelf -S` lists no `.symtab` section for `python/bin/python3.13` or the Typst extension, the embedded Tk passes the Xft check, and the installed smoke test passes on the packaged AppDir

#### Scenario: Reject a native file that keeps its symbols
- **WHEN** a native extension module in the AppDir still has a `.symtab` section at verification time
- **THEN** the build stops before packaging and names that module's path

#### Scenario: Leave the uv cache untouched
- **WHEN** an installed native file is hard-linked to a file in the uv cache and the build strips it
- **THEN** the AppDir file is stripped and the uv cache file keeps its original bytes

#### Scenario: Write a temporary database without Berkeley DB
- **WHEN** the embedded interpreter opens a new temporary database using Python's dbm module
- **THEN** _dbm is unavailable and the SQLite backend returns the stored value after reopening the database

### Requirement: Deliver matching source and redistribution materials

Distribution SHALL supply the corresponding source of the GPL-covered work, build and installation scripts, and required third-party materials with the candidate. The desktop application and Logseq plugin SHALL use GPL-3.0-only. Project-owned template and export resources, including the laserpointer, rectdraw and scalemenu presentation plugins, SHALL use MIT and carry a scoped notice when copied. This grant excludes user content and third-party resources. Preserve upstream licenses and provide the matching source archive alongside both downloads. The archive SHALL place the launcher replacement materials in appimage-runtime/ beside the application build inputs.

#### Scenario: Retrieve the launcher sources
- **WHEN** a recipient unpacks corresponding-source.tar.xz
- **THEN** the root BUILD.md points to appimage-runtime/BUILD.md and the launcher directory contains relink.sh, the LGPL text, type2-runtime with the mount patch and the libfuse and squashfuse sources

#### Scenario: Retrieve the application sources
- **WHEN** a recipient unpacks the corresponding source archive beside the Python sdist
- **THEN** the recipient can locate the matching app revision, packaging scripts and pinned inputs needed to build the covered work

#### Scenario: Reuse the template and presentation plugins
- **WHEN** an author copies Suite Default and shares a presentation using laserpointer, rectdraw and scalemenu
- **THEN** the copied template includes the MIT grant and the Tabler and Reveal notices, and each plugin directory and the renderer resources carry the MIT terms without assigning a license to the author's slides
