# Design for slimming the AppImage

## Approach

Extend `scripts/appimage.py::main` with two steps after `uv pip install` and before `builtin_inventory.py` and packaging:

1. `slim_appdir(app)` removes the unused runtime parts and strips the native files.
2. `require_slim(app)` verifies the result.

Run `require_xft_tk` after slimming, so the Xft check inspects the bytes that are actually packaged.

### Unused runtime parts

The constant `UNUSED` lists AppDir-relative glob patterns:

- **Shared runtime library:** `python/lib/libpython3*.so*`.
- **C headers and build configuration:** `python/include`, `python/lib/pkgconfig`, `python/lib/python3.13/config-*`, `python/bin/python3*-config`.
- **Installers:** `python/lib/python3.13/ensurepip`, `python/lib/python3.13/site-packages/pip`, `python/lib/python3.13/site-packages/pip-*.dist-info`, `python/bin/pip*`.
- **IDLE and pydoc launchers:** `python/lib/python3.13/idlelib`, `python/bin/idle*`, `python/bin/pydoc*`. The `pydoc` module stays.
- **Test and example modules:** `python/lib/python3.13/lib-dynload/_test*.so`, `_xxtestfuzz*.so` and `xx*.so`.

The interpreter `python/bin/python3.13` links CPython statically, and `readelf -d` showed no `NEEDED` entry for `libpython` in any AppDir file on 2026-12-11. The installer `uv pip install` runs from the host and does not need pip inside the AppDir. Release qualification installs the wheel into its own fresh runtime, not into the AppDir.

### Stripping

A file is native when it is a regular file, not a symlink, and starts with the ELF magic. Every native file except the Tk libraries is stripped:

- **Tk exception:** the excluded files are the `lib*tk*.so*` files directly in `python/lib`, the same set that `require_xft_tk` reads.
- **Command:** `strip --strip-all -o <tmp> <file>` writes to a temporary file in the same directory. The original permission bits are copied, and `os.replace` puts the temporary file in place.
- **Why not in place:** files installed by uv can be hard links into the uv cache (`_typst.abi3.so` has 4 links). GNU strip 2.38 writes through hard links when it strips in place; a scratch experiment on 2026-12-11 confirmed that. Replacing the directory entry breaks the link and leaves the cache file unchanged.

### Verification

`require_slim(app)` raises `ValueError` and names the paths in these cases:

- any `UNUSED` pattern still matches;
- a native file outside the Tk exception has a `.symtab` or `.debug_*` section in `readelf -S -W`;
- a native file has a `NEEDED` entry beginning with `libpython` in `readelf -d`.

A failed `readelf` call stops the build.

### Dependencies and composition

Source dependencies are unchanged. `appimage.py` uses only the standard library and the binutils processes `strip` and `readelf`, which the Ubuntu runner images and the documented build host provide. No application code, port, adapter or composition changes. The architecture checks (`npm run test:architecture`) keep covering the application graph; they do not scan release scripts.

### Failure handling and rollback

Any failure stops the build before `appimagetool` writes the AppImage, so no partial artifact is produced. To roll back, revert the two calls in `main`; the functions have no other consumers.

## Delivery slice and risks

The change is one slice: functions, tests, wiring, measurement, documentation.

Stripping could break a native library that resolves its own symbols through `.symtab`. That is unusual, because the dynamic loader and extension modules use `.dynsym`, which `--strip-all` keeps. Release qualification exercises the real AppDir: imports, a Typst compile, the Tk GUI and Xft fonts.

## Verification strategy

| Behavior | Check | Scope |
| --- | --- | --- |
| Unused parts are removed and others kept | `scripts/tests/test_appimage.py`: build a fixture AppDir with each pattern plus kept files (`tkinter`, `pydoc.py`, `site-packages/typst`), run `slim_appdir`, assert the exact remaining tree. | Unit, real filesystem. |
| Native files are stripped and Tk is kept | Compile a small shared object with `cc -g`. Assert that `.symtab` disappears from stripped copies, that a `libtcl9tk9.0.so` fixture keeps its bytes, and that `require_xft_tk` passes after slimming. | Real `strip`/`readelf`. |
| The uv cache stays untouched | A fixture ELF hard-linked from a directory outside the AppDir keeps its digest after `slim_appdir`; the AppDir copy loses `.symtab`. | Negative control for in-place stripping. |
| Verification rejects bad results | `require_slim` rejects a leftover `libpython3.13.so.1.0`, an unstripped extension module and a library whose `NEEDED` names `libpython3.13.so.1.0` (built against a stub with that soname), and names each path. | Negative controls. |
| Real AppImage | Run `npm run build:appimage` (production wiring, including `require_slim`) and record the size. Run `scripts/release.py installed` with `xvfb-run` where possible; otherwise run `installed_smoke.py` on the extracted AppDir and record the limitation. | Real build and installed smoke. |
| Repository gates | `npm run check`, `npm test` (runs `scripts/tests`), `npm run test:architecture`, `npx openspec validate --all --strict`, the books, and comparison of the protected snapshot. | Existing gates. |

The scripts tests run in CI through `npm test` and `npm run test:architecture` (both call `unittest discover -s scripts/tests`). The CI `verify` job runs `npm run build:appimage`, so `require_slim` gates every pull-request build.

## Publication and reconciliation mapping

| Basis | Action | Maintained target | Check |
| --- | --- | --- | --- |
| suite-distribution delta | Merge the requirement during authorized integration. | `openspec/specs/suite-distribution/spec.md` | Preserve the existing requirements; validate strictly. |
| ADR assessment | Reuse ADR-suite-002; no record. | — | — |
| Build documentation | Apply updates the AppImage contents paragraph. | `user-doc/releases.md` | Review the whole release guide section; run the books and `docs-check.py`. |
| CI packages | Remove the package upload; CI keeps building and checking the AppImage, and only `release.yml` uploads packages. | `.github/workflows/ci.yml` | Diff removes only the upload step; the next CI run passes without an artifact. |

## arc42 views

No view changes; see [impact](impact.md).

## User documentation plan

| Audience / need | Basis | Action | Checks |
| --- | --- | --- | --- |
| Maintainers building the AppImage | `user-doc/releases.md` "Platform scope" and `scripts/appimage.py` | Update the AppImage contents paragraph: removed runtime parts, stripping except Tk, binutils prerequisite. | Read the whole "Build and qualify" and "Platform scope" sections for overlap; build the books; run `docs-check.py`. |
