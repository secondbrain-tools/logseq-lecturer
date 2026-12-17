# Proposal for faster Preview startup and output validation

## Why and outcome

Authors should reach the requested Slide quickly when reopening Preview and should see a text edit without waiting for unchanged output to be read again. On working tree revision `f127ade`, a local diagnostic run measured a warm median of 836 ms from browser navigation to the first usable Slide in the small fixture. The shell committed after 44 ms. The large fixture included a 624 MiB model. A server-side open call took 0.50–0.91 s in median across two sample sets. A corrected text edit took 1.83 s in direct mode and replaced only the Presentation HTML in the Current build. These small fixture runs under I/O load prioritize investigation. They do not establish installed-host or desktop click-to-Slide latency.

## Scope and acceptance

1. Open a completed Presentation using its authorized metadata and HTML entrypoint. Validate requested resource bytes when serving them. A later Slide's unused model must not be read before the requested Slide can be used.
2. Reuse valid evidence about unchanged output file versions during Publish direct output and, where the same adapter is involved, Publish generation. A missing or modified owned file must still trigger repair or an integrity failure. Preserve atomic publication, cancellation, retained target handling and rollback.
3. Profile browser startup and reduce work before the requested Slide is usable. Qualify links to later Slides and fragments, standalone HTML and the App Component lifecycle.

Direct mode is the default benchmark path. Generation History is a compatibility and timing comparison. The active [Faster generation and preview qualification](../../accelerate-generation-and-preview/tasks.md) retains the full latency budgets, watcher and installed-host acceptance. This follow-up supplies the implementation slices and measurements for that task. Watcher scheduling, native acquisition redesign, output layout and publication/deployment are outside this scope.

## Owning contexts and architecture

Publishing owns Follow preview, Publish direct output and Publish generation. Reuse the filesystem and delivery boundaries in the [suite implementation map](../../../specs/suite-foundation/architecture/implementation-map.md). The arc42 runtime explanation and the reproduction commands may require targeted updates. The Preview procedure remains the reader's entry point.

## Capabilities

### New capabilities

The existing suite foundation owns these outcomes.

### Modified capabilities

- `suite-foundation` refines Follow direct output in Preview and Publish direct output. The outstanding qualification remains linked to its existing owner.

## Decisions and risks

Direct output is mutable on disk. A warm proof or a resource URL must not authorize bytes from a different revision or hide a same-size edit with restored modification time. Browser tracing must distinguish fetch completion, execution, layout and display before deciding what can move out of startup. A resource needed by the requested Slide, including a noninitial Slide opened by link, remains eligible for immediate loading.
