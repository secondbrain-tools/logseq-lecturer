# Slim the AppImage

## Why and outcome

The Lecturer AppImage built from branch `refine-content-ribbons` on 2026-12-11 measured 101.6 MB, and its unpacked AppDir 343 MB. Most of that size does not serve the application:

- **Unused library:** the embedded CPython runtime ships `libpython3.13.so.1.0` (92 MB with debug information). Its interpreter has the runtime linked in statically, and no file in the AppDir loads that library.
- **Debug information:** the interpreter, the standard extension modules and third-party native libraries such as Typst carry debug information and symbol tables.
- **Unused tools:** pip, ensurepip, IDLE, the C headers, the build configuration and the CPython test extension modules are never used by the installed application.

The pull-request CI uploads every built package. Each upload of about 144 MB has filled the organization's 500 MB artifact storage and failed the pull-request build.

The outcome is a smaller AppImage with unchanged behavior. A slimmed AppDir built in the scratchpad on 2026-12-11 packed to 62.5 MB (−39 %) and passed `scripts/installed_smoke.py`.

## Scope and acceptance

`npm run build:appimage` removes the unused runtime parts and strips the native files after installing the locked dependencies and before packaging. The embedded Tk library keeps its symbols, so the build's existing Xft check (ADR-suite-013) still inspects real bytes. Before packaging, the build verifies the result and stops with the offending paths when an unused part remains, a stripped file still has a symbol table, or a file needs the removed library. Stripping never changes files outside the AppDir, in particular hard-linked files in the uv cache.

Acceptance:

- The produced AppImage is at most 70 MB on the measured inputs.
- The automated build checks and their negative controls pass.
- The existing release qualification passes unchanged on the resulting AppDir: installed smoke, relocated AppRun, Tk GUI and Xft desktop fonts.

Non-goals:

- Typst is not downloaded at first start; it stays in the AppImage.
- The wheel, the source archive and the plugin ZIP are unchanged.
- The CI upload policy and the compression settings are unchanged.

## Owning contexts and architecture

Suite distribution owns the AppImage composition (ADR-suite-002). The change stays in the release build script and its tests and leaves application code unchanged.

## Capabilities

### Modified Capabilities

- `suite-distribution` gains the obligation that the AppImage ships no unused runtime parts or debug information.

## Decisions and risks

ADR-suite-002 already accepts an embedded CPython runtime. This change applies it with less dead weight and needs no new ADR.

The removal list is exact. A future runtime update that renames or adds parts is not slimmed silently, but the release qualification still checks behavior.

Stripping is a binary rewrite. Native libraries could in principle depend on their symbol tables. The release qualification's real installed and GUI checks guard this risk.
