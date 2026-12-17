# Design: Extend installer property read-back

## Approach

Bind a separate LogseqGateway with the extended DataScript policy for Install / update, Preview changes and Verify stored schema. Use the same SDK, settings, installer and graph-session checks. Shared inventory reads use the ordinary gateway unless explicitly called from Setup. Retain the property-specific read-back message and native tag identity, compatibility and membership checks. The installer still decides whether the observed identity is acceptable and verifies stored schema relationships before marking the installation complete.

## Hexagonal realization

### Install schema / Authoring

- Driving adapter and composition. `apps/logseq-plugin/src/main.js` binds Setup to `SchemaInstaller.install` and composes ordinary and Setup-configured `LogseqGateway` instances with the operation report callback.
- Application boundary. `apps/logseq-plugin/src/installer.js` selects the Setup gateway for preflight, field attachment, property creation and stored verification. It uses its existing graph-session and failure checkpoint logic.
- Driven adapter. `apps/logseq-plugin/src/api.js` keeps the existing SDK write and property read. It uses the scoped default for DataScript queries and retains per-call options for the property-specific message. Slow messages flow through the existing diagnostic callback. A read-back rejection adds recovery context. The adapter's read wrapper clears the slow timer on settlement and uses `async.js` for the deadline.
- Dependencies. The existing injected gateway still supplies host I/O. The installer adds no import of a concrete SDK adapter. The query helper is module-local so ordinary queries still work from the outline snapshot's delegated gateway. The production build bundles the same module graph.
- Consistency. The original query may outlive its deadline. Late resolution has no continuation into the installation process. Preview derives the next attempt from the stored graph.

## Publication and reconciliation mapping

| Source | Action | Maintained target | Required check |
| --- | --- | --- | --- |
| Suite foundation delta | Merge under separate integration | `openspec/specs/suite-foundation/spec.md`, Install schema | Preserve the baseline rule and review the new scenarios against Apply evidence. |
| User guide Updates | Explain wait and Preview changes recovery during Apply | `user-doc/README.md#updates` | Review wording against the real controls and report. Check source and configured book rendering. |
| Imported paths changed by Apply | Refresh the entries for the installer, gateway, composition, regressions, bundle and guide | `docs/migration/destination-changes.json`, `changedAfterImport` | Run `npm run migration:check`. |

## Verification strategy

| Behavior or boundary | Check | Evidence scope |
| --- | --- | --- |
| Slow success, permanent stall, prompt settlement and ordinary deadlines | Deterministic Node tests exercising LogseqGateway with controlled SDK promise settlement | Calls, reporter output and timing policy at the adapter boundary, including a delayed tag definition check before a field write. |
| Installer failure checkpoint and continuation | Exercise SchemaInstaller with a controlled read-back and confirm final graph verification or safe re-entry through Preview. Check that explicit Setup uses its own query budget and shared inventory keeps ordinary reads. | Application behavior with controlled host boundary. |
| Production composition and native API compatibility | Rebuild and verify the shipped plugin entry. Delay the tag identity query in the compiled Setup fixture. Use the isolated native Logseq harness if the local environment supports it. | The browser fixture checks the deadline and progress wiring. A native run checks the official host adapter. |
| Existing boundary guards | Run the architecture check and its negative controls | Confirm the real source graph is scanned. |
| Guide | Run the configured source and rendering checks | Review procedure against Setup and the controlled failure result. |

## arc42 views

The existing runtime view and implementation map cover the affected relationships. The deadline is local to the adapter and requires no new view.
