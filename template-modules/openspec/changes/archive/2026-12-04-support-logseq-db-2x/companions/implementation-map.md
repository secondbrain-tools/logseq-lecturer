# Capture snapshot connection binding

Replace the Capture snapshot binding cell in the Boundaries and composition table of `openspec/specs/suite-foundation/architecture/implementation-map.md` with the following text.

> Desktop `app.ui.ui_calls.UiCalls` and CLI `app.cli.main` compose `app.logseq.gateway.NativeGateway` with an authenticated `Endpoint` and `http_transport`. `NativeGateway.connect` checks the reported host version, DB capability, graph identity and required native reads before establishing the session used by the repository and snapshot acquisition.

Keep the separately pinned native release pipeline entry in the same map. The suite foundation requirement owns the runtime version range.
