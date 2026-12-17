# Impact: Support Logseq DB 2.x

## Reviewed baseline

The suite foundation owns Capture snapshot, its Publishing model and its implementation map. The native gateway admits only 2.0.2 and has a fixture test that rejects 2.0.3. The packaged qualification record separately identifies the pinned 2.0.2 release artifact. Current evidence does not establish how every 2.x release implements the API.

## Owners and consumers

| Capability or consumer | Disposition | Reason |
| --- | --- | --- |
| `suite-foundation` | Requirement delta | Capture snapshot defines which native hosts can establish a session. |
| Desktop connection and CLI export | Reuse existing entry points | Both construct the Publishing gateway and consume its session or diagnostic. |
| Authoring SDK and packaged field contracts | Reuse | The change concerns admission at the Publishing HTTP boundary. |
| Native release workflow | Reuse | It qualifies a specific artifact and host build. Runtime connection admission supplies no release evidence. |

## Boundary assessment

Publishing's `app.ui.ui_calls.UiCalls` and `app.cli.main` compose `NativeGateway` with the configured `Endpoint`. The gateway's read/session API is the acquisition boundary used by repository and snapshot code. The stdlib HTTP transport dispatches authenticated, allowlisted Logseq reads. Change the connection admission policy there and retain session invalidation, graph identity, graph path and capability checks.

## Model, architecture, and documentation effects

No stored state or API configuration requires migration. Check consumers of NATIVE_HOST_UNQUALIFIED before removing the gateway emission. The owned implementation map should identify the common admission check.

## arc42 impact

The Constraints page describes initial release qualification. Keep its description of the pinned host and the existing runtime views. The implementation map carries the gateway detail.

## User documentation impact

Authors configuring or troubleshooting a connection use Install and connect in `user-doc/README.md`. Describe the version range and DB graph/API prerequisites there. Retain the separate maintainer release procedure and its pinned qualification scope.
