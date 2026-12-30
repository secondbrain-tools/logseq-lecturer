# Proposal for faster generation and preview

## Why and outcome

Authors should be able to open an existing Presentation immediately and see ordinary text edits quickly in an already-open preview. The November 26 local measurements reproduced waits in Follow preview and Publish generation. Three existing decks took 3.6–7.1 seconds to reach Reveal readiness and paint through live preview, compared with about 1.6 seconds over static loopback HTTP. Desktop artifact preflight added 1.1–1.6 seconds. A small fixture reached an open preview 3.6–4.1 seconds after an edit. The LLM-preset fixture took 5.9–7.0 seconds to publish a text-only change despite replacing one stable-build file. The configured Logseq API was unavailable for the export timing exercise.

## Scope and acceptance

- Open the selected committed Presentation directly. Give new live previews a compact Publication address with a slide number and preserve existing live and pinned links.
- Let the desktop Preview button generate the selected Presentation on first use and open it after a successful export.
- Reuse validated generation metadata and unchanged Presentation resources. Keep the first slide independent of unused heavy assets while preserving the published closure.
- Accelerate unchanged and text-only Generate requests and automatic updates. Preserve explicit watcher settings, requested HTML/PDF atomicity, retained targets, build repair, and prior output on failure.
- Apply eligible plugin text, insertion, Slide tag and block property updates from a single observed outline. Preserve independent detection and full acquisition for ambiguous changes.
- Recover empty media derivative cache entries during Publish generation.
- Measure Preview, Generate and ordinary text edits. Report phase costs, observed improvements, unsuccessful experiments and measurement limits. On 2026-12-20 the user retired the provisional timing targets as acceptance criteria. The [verification report](verification.md) preserves the targets and outcomes. No latency guarantee or additional qualification task follows from these measurements.
- Keep native schema, static output layout, installed runtime requirements, and optional app and tool behavior compatible. Deployment and acceptance of other active changes remain separate.

## Owning contexts and architecture

Publishing owns Capture snapshot, Publish generation and Follow preview. Reuse the [suite implementation map](../../../specs/suite-foundation/architecture/implementation-map.md), the existing Logseq gateway, generation publisher and loopback delivery adapter. Authoring continues to write through its existing native interface.

## Capabilities

### New capabilities

No new capability is required.

### Modified capabilities

- `suite-foundation` adds fast unchanged and text-only publishing, automatic update scheduling and live preview behavior.

The existing `interactive-app-components` entry points qualify reuse against their exact-byte capture and complete closure requirements.

## Decisions and risks

A browser cache must preserve generation consistency and private runtime sessions. File-version reuse must detect replacements and edits that preserve modification times. An isolated real Logseq run is required for supported-host correctness. Timings for existing custom decks remain observational because local assets and host performance vary.
