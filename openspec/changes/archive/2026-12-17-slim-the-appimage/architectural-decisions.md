# Architectural decisions for slimming the AppImage

## Assessment

Reuse existing: [ADR-suite-002](../../specs/suite-distribution/architecture/ADR-suite-002.md) keeps the embedded relocatable CPython AppDir with the locked runtime dependencies. Slimming removes unused parts of that runtime and debug information and keeps its runtime and subprocess behavior, so the decision holds.

The Xft check of ADR-suite-013 (proposed in `refresh-desktop-appearance`) is preserved, because the embedded Tk libraries stay unstripped.

No ADR required. Downloading Typst at first start was considered and rejected in the discussion of 2026-12-11. It would break offline use and the verification of shipped bytes, and Typst is only about 23 to 29 MB of the slim image. This change does not adopt that choice, so it needs no record.
