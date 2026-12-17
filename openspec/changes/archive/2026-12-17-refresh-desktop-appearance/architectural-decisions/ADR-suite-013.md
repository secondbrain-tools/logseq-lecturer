# ADR-suite-013: Keep the desktop UI on Tk with an Xft-capable embedded Tk

Status: Accepted
Date: 2026-12-10
Scope: Suite distribution and the desktop application
Provenance: User decision on 2026-12-10 to keep Tk/ttk, avoid building Tcl/Tk from source, and have the AppImage support the improved rendering. The user accepted this record on 2026-12-10. Amends the interpreter pin of ADR-suite-002.

## Context

The desktop application is a Tk/ttk application. ADR-suite-002 embeds relocatable CPython 3.13.7 from python-build-standalone release `20250918` in the AppImage. That build's Tk has no Xft support, so on Linux it draws X11 core bitmap fonts: the packaged DejaVu fonts are never used and text is not anti-aliased. The project's development environment uses the same interpreter build and shows the same defect. python-build-standalone release `20261208` (pull request 1485) builds Tk with FreeType, fontconfig, Xrender and Xft linked statically. Its CPython 3.13.18 ships Tcl/Tk 9.0.5; the `20250918` build of 3.13.7 shipped Tcl/Tk 8.6.14.

## Decision

Keep Tk/ttk as the desktop GUI framework. Embed CPython 3.13.18 from python-build-standalone release `20261208` in the AppImage, hash-pinned like the other tool inputs, and use the same interpreter build for the development environment and CI. This replaces the interpreter version stated in ADR-suite-002; all other parts of ADR-suite-002 remain in force. Do not build or patch Tcl/Tk in this project.

## Alternatives considered

- **Change the GUI framework**, for example to Qt through PyQt6, which is already an optional presentation dependency: rejected by the user for now; it would rewrite every window and enlarge the AppImage.
- **Build Tcl/Tk with `--enable-xft` in this project:** rejected by the user; it adds a native build and its maintenance to the release toolchain.
- **Replace the embedded Tk with a distribution's prebuilt `libtk8.6`:** works with the 3.13.7 interpreter on the development host, but raises the AppImage's glibc baseline, mixes Tk patch versions with the interpreter's script library and depends on host packages. The upstream maintainers advise against linking the system Tcl/Tk for the same reasons.

## Consequences

Text renders anti-aliased in the packaged typefaces on Linux without a local native build. The interpreter moves from 3.13.7 to 3.13.18, so every Python check and the installed and native qualification run again, and earlier receipts do not cover the new AppImage. Tk now reads the host's fontconfig configuration; the application must provide its packaged fonts to fontconfig itself. Tk moves from 8.6 to 9.0, a major version; the application's Tk tests passed on 9.0.5 before adoption. CI and development environments install the build through a project download list for uv until a uv release lists it.

Amended on 2026-12-10, after acceptance, with the findings of Apply task 1.2: the Tk 9.0.5 version and the uv download list. The decision itself is unchanged.
