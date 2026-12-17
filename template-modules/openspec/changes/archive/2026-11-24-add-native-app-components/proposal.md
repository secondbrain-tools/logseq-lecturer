# Proposal: Native App Components in presentations

## Why and outcome

During **Edit publication**, an author can place an interactive demo at a chosen
position in a Slide. During **Publish generation**, Publisher resolves that
placement against the selected App Preset and renders it in the native Reveal
deck. The same publication can produce a PDF with authored static content for
the demo. The existing catalog selects LLM Explainer and ANN Demonstrator, but
Reveal preflight rejects their legacy mount declarations.

## Scope and acceptance

- Add the proposed App Component block to native Logseq DB authoring. Support
  in-slide placement, repeated placements, and optional static fallback content.
- Add a versioned app component declaration and a browser mount contract that
  can host existing Preact views and browser custom elements.
- Migrate the LLM Explainer and ANN Demonstrator app packages and verify both
  through their existing local App Presets. Verify an interactive Architecture
  slide first, then the remaining LLM component declarations and an interactive
  ANN slide. Use a disposable native graph and exercise committed Reveal output.
- The publication owner will migrate legacy slots in **LLM Grundlagen**. Release
  evidence uses reproducible fixtures. The owner's publication can be checked
  separately when available. Graph rewriting, legacy markup parsing, arbitrary
  slide scripts, and changes to Template or Theme selection are outside scope.

## Owning contexts and architecture

Authoring owns editing and persisting the native block and its properties.
Publishing owns composition resolution, target planning, captured resources,
the Reveal runtime, and committed output. Apps own their component behavior,
state, and resource dependencies. This follows the existing
[implementation map](../../../specs/suite-foundation/architecture/implementation-map.md).
The runtime handbook needs only the collaboration view. Authors need a procedure
for creating and migrating placements. App maintainers need the manifest and
browser contract reference.

## Capabilities

### New Capabilities

- `interactive-app-components` owns native placement, component resolution,
  Reveal mounting, target fallback, and support for the two local app bundles.

### Modified Capabilities

Existing Theme and App Preset selection rules continue to apply. The pending
[local catalog change](../2026-11-24-migrate-local-template-designs/tasks.md) owns desktop
override acceptance and can consume this change's real-app evidence.

## Decisions and risks

The initial configuration uses exact app and component IDs and authored fallback
content. Availability comes from the effective target composition. The
[LLM catalog app](../../../../apps/publisher/template-modules/apps/llm-explainer/manifest.yaml)
and its preset are available in this checkout. Related legacy publication
material exists in adjacent checkouts. The current native graph publication
was not inspected. The local catalog omits the ONNX model named in the
[model index](../../../../apps/publisher/template-modules/apps/llm-explainer/models/index.json).
This limits inference acceptance until the intended model and tokenizer
resources are provisioned and verified. The Architecture interaction and ANN
acceptance can proceed with checked-in resources.

## Artifact editing refinement

During **Edit publication**, authors can manage Apps, Plugins and Runtimes
and their existing add/exclude fields as lists in the outline and inspector.
The App Component editor suggests App IDs from the Publication or its referenced
Design Profile. Existing native values and Publisher composition behavior apply.

The same refinement makes App Component blocks visually identifiable in Logseq and shows a readable name derived from the Component ID.

## Document fallback guidance

Show where to author static PDF content for an App Component. Explain the
existing visibility choices for PDF-only content and shared fallback.

## App Component title hierarchy

Make the readable component name the primary title in both Logseq editors.
Use the existing plug glyph and a secondary App Component label.

## Large app resources

Allow a selected app to publish a required local model larger than the
in-memory resource budget. Keep existing manifest selection and capture the
exact bytes that will be published.
