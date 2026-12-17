# Implementation map revision for App Component placements

| Process | Owning boundary | Binding |
| --- | --- | --- |
| Install schema and Edit publication | Authoring | `config/schema.js` supplies the type and two string fields to the existing Setup installer and typed outline editor. The matching additive runtime revision is `apps/publisher/app/contracts/app-component-authoring-extension.json`. |
| Plan output | Publishing planning | `app.authoring.planner.TargetPlanner.plan` carries exact local IDs on visible Presentation nodes and carries authored child content into Document planning. `build_publication` enforces Slide context. |
| Publish generation | Publishing composition | `NativeProcessor` resolves the existing target composition and captures it. `staged_composition` binds planned placements to captured app-owned modules before rendering. `BlockRenderer` emits the host and fallback using the planned occurrence. Existing output lifecycle owns commit. |
| Start an app and mount its occurrences | Reveal browser runtime | `native-runtime.js` loads each represented app once at deck startup and awaits its optional initialization before mounting its first visible host. It updates placements from the deck's slide and fragment state. The LLM adapter creates shared deck state at startup. The LLM and ANN adapters consume individual hosts through `mountComponent`. |

The authoring and planning modules consume serialized data. Publication
composition binds adapters. The runtime calls app modules in the browser.
There are no imports from Authoring to the Publisher Python package, from
the Publishing planning core to renderer or catalog adapters, or from
Publisher to Logseq plugin source. The existing Python and JavaScript
dependency graphs and their negative controls cover these bindings.

The fixture export tests exercise acquisition, composition, asset ownership,
atomic output and fallback. The Chromium production test serves the committed
closure and uses the actual components. The pinned native Logseq harness
exercises Setup and real editing independently of that captured-row fixture.

During Edit publication, the two Logseq editor adapters share
`artifactListControl` and submit its ordered data through `saveOutlineField`.
The pure `artifact-list.js` reader reuses the Authoring validator. App ID
suggestions use `appIdSuggestions` with injected native graph reads. The
compiled editor fixture exercises retention, inheritance, guarded writes and
the readable App Component name. Publishing uses the existing stored values.

The two editors share `documentFallbackHint`. The outline attaches the cue
next to the owned native child area and removes it with the editor. The
inspector places it with the selected App Component's controls. Publishing
continues to use the existing child Visibility values during Plan output.

The two editors also share `appComponentTitle`. It derives the primary
title from the exact Component ID and uses the existing plug glyph and
secondary App Component label. The exact ID field uses its existing editor.

For Capture snapshot, `NativeProcessor` acquires the generation job lease
and binds `TargetSnapshotBuilder` to `TemplateMaterializer` and its configured
`ImmutableResourceCache`. Native renderers request only the captured inputs
they interpret. `GenerationPublisher` validates committed resource bytes and
resolves paths for `NativePreviewService`. `TemplateMonitor` reuses file-version
checks to avoid rehashing large inputs on every poll. The native App Component
export, materialization, Preview, and watcher tests exercise these bindings.
