# Accepted result — 2026-11-19

Current conclusion: the user reports successful operation and accepts the delivered plan, including repaired startup. Evidence is docs/migration/manual-acceptance.json. The prior automated checks remain as recorded below. No unexecuted platform or CI test has been marked passed.

Integration review: distribution and startup deltas are merged into the owned suite-distribution specification. ADR-suite-002 is published from its staged source; existing model meanings and wire identities are unchanged. Catalog and handbook decision navigation are reconciled. Source/render/strict validation and closure are executed before archive.

The earlier requirement to wait for local two-platform mounted testing before closing implementation is superseded by the user's acceptance of the delivered results. Those checks remain mandatory per-release gates, with no code or policy bypass. This closes accepted implementation work, not GitHub publication or qualification of new untested release bytes.

## Prior executed evidence and limitations

# Current verification — 2026-11-19

Previous conclusion: startup recovery is implemented and the rebuilt AppImage is ready for the user's manual test. Manual mounted acceptance and baseline integration remain pending.

Executed: full npm test passed (511 Python tests, 13 subtests, plugin tests and 14 architecture/release controls). Focused actual Tk/config checks passed (14 including the existing async GUI test). Strict OpenSpec validation passed for the active changes and baseline. Wheel, sdist and AppImage were rebuilt. Installed wheel and extracted AppImage GUI tests passed with blank configuration, legacy relative default, malformed YAML and invalid custom catalog; original YAML remained unchanged through normal window close. Those tests use isolated HOME/XDG paths. Source GUI tests also cover unusable /proc output storage and malformed known setting types. Strict explicit custom-root discovery still raises diagnostics outside GUI recovery.

The notice stays visible in the main window and details appear in Log. Existing settings are not overwritten at startup. Session output fallback is reported with its temporary path. No graph writes or production profile migration were performed.

Earlier narrow behavior: unavailable relative defaults were translated without recovering arbitrary custom configuration errors. The user clarified that any saved configuration error must allow a usable GUI; the implementation and installed smoke were broadened accordingly. The prior clean-only qualification missed this real upgrade path.

The older native/Ubuntu 24.04 receipts apply to previous bytes, not this new candidate. They remain preserved under docs/migration/qualification-before-startup-fix-2026-11-18/. Current Ubuntu 22.04 extracted/startup evidence is under current-qualification/. /dev/fuse is unavailable here; the user offered to test the mounted artifact manually. Acceptance has not been recorded on their behalf.
