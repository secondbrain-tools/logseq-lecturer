# Verification: Slim the AppImage

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `suite-distribution` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `openspec/catalog.json`
- `user-doc/releases.md`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-11 on base `61667f2` (branch `refine-content-ribbons`) and was committed as `c4d6b5f`. On 2026-12-12 the CI package upload was removed (task 3.3).

The build now removes the unused runtime parts, strips native files except the Tk libraries, and verifies the result before packaging. On the measured inputs the AppImage shrank from 101.6 MB to 58.9 MB (−42 %), and the unpacked AppDir from 343 MB to 155 MB. The packaged AppDir passes the installed smoke test, `app --help`, the relocated `AppRun` and the mounted AppImage start. The automated tests and their negative controls pass.

Not verified here:

- **GUI smoke:** the GUI leg of `installed_smoke.py` did not finish on this desktop for either the slim or an unstripped runtime; see Limitations.
- **Release qualification:** `scripts/release.py installed` and `native` were not run.

Requirement integration awaits separate authorization (`integration.json`).

## Checked basis

- **Protected paths (task 1.1, 3.2):** 53 files under `openspec/specs/`, `openspec/system-architecture/` and `openspec/catalog.json` are recorded in `evidence/protected-snapshot-before.sha256`; a fresh snapshot after Apply is identical. The existing dirty work was preserved: the deleted `apps/lecturer-app/template-modules/` and the untracked `add-command-line-automation` change.
- **Build functions (task 2.1):** `scripts/appimage.py` adds `UNUSED`, `slim_appdir`, `strip_file` and `require_slim`. `main` calls `slim_appdir`, `require_slim` and `require_xft_tk` after `uv pip install`. Two decisions changed during Apply:
  - **Strip mode:** `--strip-unneeded` left a `.symtab` in 62 CPython extension modules. `require_slim` stopped the first real build and named all 62, so the build uses `--strip-all`.
  - **Locale:** `readelf` translates its labels (German: "Gemeinsame Bibliothek"), so the `libpython` dependency check missed its target. `readelf` now runs with `LC_ALL=C`. The negative control below found this.
- **Tests (task 2.2):** `scripts/tests/test_appimage.py` has six new tests in `SlimAppDirTests`, which compile real shared objects with `cc -g` and use the real `strip` and `readelf`:
  - exact removal of every `UNUSED` pattern while kept files remain;
  - stripping that keeps file modes, with the Tk fixture byte-identical and `require_xft_tk` passing;
  - a hard-linked file outside the AppDir keeps its digest and symbols while the AppDir copy is stripped;
  - `require_slim` rejects a leftover `libpython3.13.so.1.0`, an unstripped Typst extension, and an extension whose `NEEDED` names `libpython3.13.so.1.0` (built against a stub with that soname).

  All 9 tests of the file pass under the German host locale and under `LC_ALL=C`. `python3 -m unittest discover -s scripts/tests` reports 71 tests OK.
- **Real build (task 2.3):**
  - **Run:** `scripts/appimage.py` `main` ran unchanged except for the build, wheel and output directories, which were redirected to the session scratchpad. The repository `dist/` holds two wheels (a stale 0.9.0 Publisher wheel and the current Lecturer wheel), so `npm run build:appimage` would stop at its single-wheel check; the local `dist/` was left untouched.
  - **Inputs:** a fresh wheel built from the working tree, CPython 3.13.18+20261208, appimagetool 1.9.1, runtime 20251108.
  - **Result:** `Logseq-Lecturer-0.10.0-x86_64.AppImage` is 58,923,512 bytes. The uv cache copy of `_typst.abi3.so` kept its 80,346,480 bytes after the build.
  - **On the extracted and relocated AppDir:**
    - `installed_smoke.py 0.10.0`: passed, including a Typst PDF compile.
    - `python3.13 -I -m app --help`: exit 0.
    - relocated `AppRun --help`: exit 0.
    - mounted `AppImage --help`: exit 0.
- **Documentation (task 3.1):**
  - **Release guide:** `user-doc/releases.md`, "Scope of qualification", now names the removed parts, the Tk exception, the pre-packaging check and the binutils prerequisite. The sections "Build once, verify the same bytes" and "Scope of qualification" were read as a whole; there is no overlap.
- **CI build (task 3.3):** CI run 48953758533 on `190babe` passed every step through `npm run build:appimage`, including `require_slim`, on the production path. Its only failure was the package upload, which GitHub rejected because the organization's artifact storage quota was hit. `.github/workflows/ci.yml` now ends with the AppImage build; the upload step is removed and no other step changes.
- **Repository gates (task 3.2):**
  - `npm run check`, `npm run test:architecture`, `npx --no-install openspec validate --all --strict` (30 passed), `sh scripts/book.sh build`, `docs-check.py --source-only` and the full `docs-check.py`: all exit 0.
  - `npm test`: plugin 581 passed, 0 failed. The app suite had 51 failures and 18 errors.

## Limitations

- **App test failures:** all 69 app test failures and errors in `npm test` stem from the user's uncommitted deletion of `apps/lecturer-app/template-modules/`, which the app tests use as their fixture catalog (`NATIVE_ARTIFACT_MANIFEST_REQUIRED` or `FileNotFoundError` for that path). In a clean worktree of `HEAD`, `test_neutral_theme.py` and `test_presentation_templates.py` pass 32 of 32. This change touches no app code. After `npm test` stopped at the app suite, the scripts tests ran separately. The change `remove-internal-template-catalog` (2026-12-12) moves those tests off the deleted folder; its `verification.md` records the passing suite.
- **GUI smoke:** the `--gui` leg of `installed_smoke.py` stays in the first `PresentationApp.mainloop` (`installed_smoke.py:45`) on this desktop session (`DISPLAY=:0`, no `xvfb-run` installed). It behaves the same with an unstripped runtime built from the same CPython archive and wheel, so stripping does not cause it. The release workflow runs this leg under `xvfb-run`; that run is the GUI evidence for the new bytes.
- **Release qualification:** new AppImage bytes require fresh release qualification under the existing procedure. This change does not produce receipts.
