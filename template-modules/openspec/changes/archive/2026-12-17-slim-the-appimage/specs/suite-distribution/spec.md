# Delta for suite-distribution

## ADDED Requirements

### Requirement: Ship the AppImage without unused runtime parts

The AppImage build SHALL remove these parts of the embedded runtime, none of which the installed Logseq Lecturer uses:

- the CPython shared runtime library;
- pip and ensurepip;
- IDLE;
- the C headers and build configuration;
- the CPython test extension modules.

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
