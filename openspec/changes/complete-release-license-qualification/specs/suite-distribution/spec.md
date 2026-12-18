# Distribution qualification

## ADDED Requirements

### Requirement: Enable replacement of libfuse in the launcher

For the statically linked LGPL 2.1 libfuse launcher, distribution SHALL provide the license, prominent attribution, exact library sources including changes and sufficient launcher inputs and instructions to relink with a compatible modified library.

#### Scenario: Exercise replacement of the linked library
- **WHEN** a maintainer follows the delivered instructions with a compatible test modification to libfuse
- **THEN** the rebuilt launcher demonstrates the modification and can open the test AppImage payload

## MODIFIED Requirements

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

Distribution SHALL supply the corresponding source of the GPL-covered work, build and installation scripts, and required third-party materials with the candidate. The desktop application and Logseq plugin SHALL use GPL-3.0-only. Project-owned template and export resources, including the laserpointer, rectdraw and scalemenu presentation plugins, SHALL use MIT and carry a scoped notice when copied. This grant excludes user content and third-party resources. Preserve upstream licenses and provide the matching source archive alongside both downloads.

#### Scenario: Retrieve the application sources
- **WHEN** a recipient unpacks the corresponding source archive beside the Python sdist
- **THEN** the recipient can locate the matching app revision, packaging scripts and pinned inputs needed to build the covered work

#### Scenario: Reuse the template and presentation plugins
- **WHEN** an author copies Suite Default and shares a presentation using laserpointer, rectdraw and scalemenu
- **THEN** the copied template includes the MIT grant and the Tabler and Reveal notices, and each plugin directory and the renderer resources carry the MIT terms without assigning a license to the author's slides
