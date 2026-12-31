# Architectural decisions: Bundle diagram converters

## Assessment

A scoped amendment to ADR-suite-002 is proposed for suite-distribution. It changes which converters an AppImage user must supply. The existing decision remains accepted until integration.

## Decision proposed for publication: Package offline diagram conversion in the Linux AppImage

The AppImage includes pinned native mmdr and Draw.io Desktop under its own private converter directory. Use these by default, not executables found through the desktop launcher's environment. Keep explicit Draw.io configuration, the wheel's external tools, the external FFmpeg command and Chromium for PDF conversion. A first-run download would break offline use and defeat candidate identity. System-only installation would keep release size smaller but require a matching Draw.io bundle on every machine. Accept the larger Electron payload, corresponding source and notice obligations, and installed conversion checks in exchange for predictable output.

## Records and publication mapping

At authorized integration allocate a suite-distribution record, link ADR-suite-002 as amended in this respect, retain its remaining decisions, and update the handbook index. Approval of redistribution is a separate release decision.
