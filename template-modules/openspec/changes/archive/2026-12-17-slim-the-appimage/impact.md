# Impact of slimming the AppImage

## Reviewed baseline

- **Composition decision:** [ADR-suite-002](../../specs/suite-distribution/architecture/ADR-suite-002.md) defines the AppImage as an AppDir with relocatable CPython and the locked dependencies of the released wheel. Its consequences accept a larger standalone artifact.
- **Build:** `scripts/appimage.py` builds the AppDir. It excludes terminfo and checks the embedded Tk for Xft (ADR-suite-013, proposed in `refresh-desktop-appearance`).
- **Qualification:** `scripts/release.py installed` qualifies the extracted, mounted and relocated AppDir with `scripts/installed_smoke.py`, including the GUI and desktop fonts.
- **Measurement:** recorded in the [proposal](proposal.md).

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-distribution` | Owns AppImage composition and qualification of the exact component pair. | Contract delta. | A new release obligation bounds the AppImage contents. |
| `suite-release-ci` | Builds and uploads verified artifacts. | Unchanged. | Same artifacts, same names and qualification steps; only the bytes of the AppImage change. |
| `suite-foundation` | Owns development orchestration and the implementation map. | Implementation only. | The map does not list the AppImage build internals; no companion is needed. |

## Boundary assessment

The build is a release script outside the application's hexagonal structure. The npm script `build:appimage` drives `scripts/suite.py appimage`, which runs `scripts/appimage.py`.

The new parts are functions in `scripts/appimage.py`. They use the binutils tools `strip` and `readelf` as external processes. No application module, port or adapter changes. No installed runtime dependency is added. The consumers of the AppImage are release qualification and users; its behavior is unchanged.

## Model, architecture, and documentation effects

No domain concept or process name changes.

- **ADR-suite-002:** reused unchanged.
- **CI workflow:** `.github/workflows/ci.yml` no longer uploads the built packages. Pull-request and main runs still build and check the AppImage; only the release workflow (`release.yml`) stores packages. The upload served only manual downloads, and it used the organization's artifact storage that release runs need.

## arc42 impact

`openspec/system-architecture/deployment.md` describes the AppImage as embedding the same wheel; that stays true, so no handbook change is needed. `risks-and-technical-debt.md` already requires fresh native acceptance for new AppImage bytes.

## User documentation impact

| Audience / task | Existing unit | Action |
| --- | --- | --- |
| Maintainers building and qualifying a release | `user-doc/releases.md`, "Platform scope" paragraph on AppImage contents | Update: say which runtime parts the build removes, that native files are stripped except Tk, and that `strip`/`readelf` (binutils) are build prerequisites. |
| Users installing the AppImage | `user-doc/README.md` | Unchanged: installation and use do not change. |

## Slide reference impact

- `.github/workflows/ci.yml` no-impact — Only the package upload step after the AppImage build is removed. The Slide reference impact check, the vector tests and all other verification steps stay unchanged, and presentation eligibility and Slide references are not affected.
