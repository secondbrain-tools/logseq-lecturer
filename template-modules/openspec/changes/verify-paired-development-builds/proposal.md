# Verify paired development builds

## Why and outcome

The Presentation roadmap was verified with a Publisher candidate whose manifest registered the staged authoring extension. The ordinary development command subsequently started a Publisher at the same reported product version with the checkout manifest, which did not register the extension. Logseq had already installed the producer fields. Export then rejected a saved field that worked in the candidate.

Give developers a supported way to start and verify the exact plugin and Publisher pair they intend to use. Detect incompatible inputs before the harness offers the plugin for schema installation or starts the Publisher.

## Scope and acceptance

A developer may use the integrated checkout or explicitly select active change companions. The harness resolves both components together and reports the selection, plugin build fingerprint and Publisher contract identity. Staged companions remain in an isolated development directory. A missing registration, changed projection, or stale plugin bundle causes an actionable failure at the development entry point. The same positive and negative paths are reproducible through the repository wrappers.

Use the Presentation roadmap incident as the regression. Exercise schema installation and a real presentation export through the supported paired workflow in a disposable graph. Release package acceptance and baseline publication continue under their existing rules. The harness does not install or migrate the developer's current graph automatically.

## Owning contexts and architecture

The suite foundation owns cross-component development orchestration. Authoring remains the producer of schema projections and Publishing remains the consumer of the packaged contract. Use their existing boundaries and dependency directions.

## Capabilities

### Modified Capabilities

- `suite-foundation` gains verification and observable identity for paired development starts.

## Decisions and risks

A checkout may contain several active changes whose projections are incompatible. The harness requires an explicit selection when staged inputs are needed and rejects a selection that does not match the producer actually built. A product version identifies a release line and is insufficient to identify local development inputs.
