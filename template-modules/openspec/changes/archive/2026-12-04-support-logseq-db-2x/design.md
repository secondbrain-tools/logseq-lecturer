# Design: Support Logseq DB 2.x

## Approach and decisions

Replace the single-version allowlist and patch floor in `app.logseq.gateway.NativeGateway.connect` with a numeric major-version check while parsing `logseq.App.getAppInfo`. Preserve the existing stable three-component version shape. Treat a malformed version, including non-string data, as NATIVE_HOST_INCOMPATIBLE. Retain the version and probed methods in the session. Remove the NATIVE_HOST_UNQUALIFIED branch after checking for diagnostic consumers.

## Hexagonal realization

Publishing's desktop `UiCalls` and `app.cli.main` already instantiate the same gateway. Use its existing `Endpoint`, injected transport, `http_transport` adapter and `HostSession`. The gateway keeps checking authentication, DB capability, the open DB graph, UUID/path, tags/properties and session epoch. It makes no writes and invalidates the old session before reconnecting. The repository and snapshot acquisition continue to use that session. The release tooling continues to use the independently pinned qualification record.

## Verification strategy

| Boundary | Check |
| --- | --- |
| Gateway policy | Extend `tests/native/test_gateway.py` with the delta scenarios, malformed version data, missing DB support and a rejected reconnect after a valid session. Verify reported version, graph identity and an actual page read through the gateway fixture. |
| HTTP adapter and composition | Drive the production gateway with a loopback HTTP server replaying captured responses under a 2.x version and an out-of-range version. Verify authenticated POSTs, successful session discovery, and the diagnostic from a production entry point. Run an isolated real Logseq smoke for 2.0.2 and a newer 2.x host with available verified artifacts. Record the exact builds and distinguish any unavailable builds from tested hosts. |
| Architecture and contracts | Run `npm run test:architecture` including its negative controls and `npm run contracts:check`. |
| User guidance | Review Install and connect as a whole, check the procedure against the tested connection flow, and build/check the configured books. |

## Publication and reconciliation mapping

| Basis | Action and target | Check |
| --- | --- | --- |
| Change-local suite foundation delta | Merge the complete modified requirement during integration. | Compare the acceptance scenarios with implementation evidence. |
| Existing Capture snapshot implementation-map row | Stage a change-local companion for `openspec/specs/suite-foundation/architecture/implementation-map.md` describing the shared connection boundary. | Verify real entry points and adapter symbols and retain arc42 links. |
| `user-doc/README.md`, Install and connect | Update during Apply for authors setting up or diagnosing a desktop connection. State DB graph and API prerequisites with the eligible range. | Review source, navigation and rendered output. |
| arc42 Constraints and `user-doc/releases.md` | Retain the description of pinned release qualification. | Check that the release tooling and guidance still identify qualification independently from connection admission. |
| Imported destination ledger | Stage the three hashes for the gateway, its test and the user guide for integration into `docs/migration/destination-changes.json`. | Verify the candidate entries in Apply. Reconcile them against the final file bytes during integration and rerun `npm run migration:check`. |
