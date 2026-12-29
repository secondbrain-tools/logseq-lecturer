# Impact of faster generation and preview

## Reviewed baseline

The suite foundation defines Publish generation and the Generation model. The adopted app-component specification requires exact capture of large selected files. The [lifecycle contract](../../../../apps/lecturer-app/contracts/drafts/artifact-lifecycle-contract.json) owns generation identity, pointer integrity, closure, retention and events. The [maintained Publish generation requirement](../../../specs/suite-foundation/spec.md#requirement-publish-generation) owns current-build behavior. This change adds separate requirements for verified input reuse, preview delivery and automatic updates while preserving those publication guarantees.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-foundation` | Owns Publishing acquisition, lifecycle and delivery. | Contract delta | Establish Follow preview and update behavior, input reuse and performance evidence. |
| `interactive-app-components` | Owns selected app closure and browser mounting semantics. | Requirements reused and implementation qualified | Large-file reuse must preserve the adopted exact-byte rule, app-relative imports, mount lifecycle and fallback. |
| `presentation-selection` | Supplies the selected publication key. | Requirements reused | Preview resolves that identity directly, including duplicate titles. |
| `authoring-ribbons` | Saves the source text and settings to Logseq. | Unchanged | The plugin offers paired delivery of scoped text and native rows. Legacy hints continue to use desktop confirmation. Authoring avoids a redundant refresh after text edits while retaining tag and type handling. No schema field changes. The editor batches refreshes during bursts and narrows style reads without changing stored values. |
| `suite-distribution` | Owns installed Publisher and supported deployment boundaries. | Production qualification | Desktop and detached preview run through the same packaged Python path. |

## Boundary assessment

Generation preparation reuses a target's outline and field applicability inside the existing Authoring and Publishing boundaries. The catalog adapter reuses decoded YAML by content. The media adapter shares verified executable digests through the processor's bounded cache. Runtime process cleanup retains ownership checks for surviving groups. The automatic first Document can use the existing successor job when the Presentation has no prior PDF to carry. These changes preserve the public configuration, artifact format and plugin protocol.

Desktop Auto Generate now reserves each selected Publication at its artifact root before monitoring. The guard avoids a second desktop poller and duplicate automatic job reservations for an overlapping selection. Different roots and disjoint selections remain independent. Mixed versions can still compete because earlier apps do not take these locks.

- **Capture snapshot** stays in Publishing. The desktop, CLI and watcher continue through `NativeProcessor.export`, `TargetSnapshotBuilder.prepare` and the existing repository/gateway interface. The desktop listener and plugin SDK adapter exchange authenticated observations for one selected Publication. File capture is an adapter concern. Change `TemplateMaterializer` and its immutable cache, reuse the graph session and native projections, and keep source versions out of the domain model.
- **Publish generation** stays in Publishing. `UiCalls._generate` and the CLI drive the export. `NativeProcessor` composes `OutputLifecycle`, `GenerationPublisher` and `CurrentBuildWriter`. Optimize verified resource and stable-file reuse and artifact indexing. Recover empty derivative entries in the existing media adapter. Preserve the existing staged-write, session, pointer and build-repair obligations.
- **Follow preview** stays in the Publishing delivery adapter. Tk Preview and Artifacts plus `open_detached_presentation` drive the existing manifest service. It depends on committed pointer/manifest resolution, dependency serving and preview leases. The desktop Preview action can invoke Publish generation before opening the browser. Reuse the existing export boundary and output policy. Reuse the existing adapter interfaces and the same packaged runtime-session boundary. Short links and resource URLs are delivery representations.

## Model, architecture and documentation effects

Reuse the maintained Follow preview process and glossary link. Preserve Generation, Snapshot and Publish generation meanings. The implementation map records direct lookup, file-version reuse, notification and browser delivery. The lifecycle draft describes wakeups and retained pins in `commit.events` and `actions.history`. Preserve the frozen schemas, vectors and project configuration keys.

The desktop and detached callers, copied preview links, older tabs, pinned sessions, generated Reveal runtime, standalone HTML, app modules and HTTP range consumers all share parts of the delivery contract. Preserve existing `/p`, `/pin`, `/g`, session and control routes. Add a new live URL and an internal resource route. Live and pinned preview links now follow a deck position. Existing named preview links still resolve matching slide anchors on open, and the standalone deck retains its generated anchors. The existing watcher keys retain their meaning and explicit values. Align defaults in code, the desktop settings form and supported YAML examples.

## arc42 impact

The Runtime and Quality requirements views describe both output modes, measured latency and limits. The decision index and handbook include ADR-suite-008. The building-block and deployment boundaries are unchanged.

## User documentation impact

| Audience and task | Existing unit | Action |
| --- | --- | --- |
| Author opening a deck or following automatic changes | `user-doc/first-lecture.md`, `user-doc/present.md` and `user-doc/troubleshooting.md` | Explain live versus fixed output, copying the stable link and the latest successful revision. Keep existing troubleshooting and navigation together. |
| CLI operator and template author | `apps/lecturer-app/README.md`, Outputs and preview and benchmarks | Explain preview links and measured workflow. Align examples once effective defaults and input compatibility have been exercised. |

## Slide reference impact

- `apps/lecturer-app/app/authoring/resolver.py` no-impact — Field resolution reuses results only for matching node, ancestor, content and path inputs. Presentation eligibility still uses the same candidate precedence and defaults.
- `apps/lecturer-app/app/logseq/repository.py` no-impact — The prefetch plan supplies lookup keys for the current graph session. The repository reads current rows and resolves missing ancestors. The plan does not select or order Slides for a Presentation.
- `apps/lecturer-app/app/logseq/snapshot.py` no-impact — The plain text path rejects placement, property and reference changes. Outline edits rebuild the target snapshot from current rows or fall back to full acquisition, preserving Presentation inputs.
- `apps/lecturer-app/app/native_processor.py` no-impact — Preview binds the delivery identity after rendering the Presentation plan. Publishing slides before the PDF preserves Slide selection, reference numbering and source locations.
- `apps/lecturer-app/app/logseq/target_snapshot.py` no-impact — Consolidating host checks leaves Presentation eligibility and the ordered Slide inputs unchanged. Standalone read passes retain host validation. Export workers use the manual or automatic verification policy in the design.
- `openspec/changes/accelerate-generation-and-preview/specs/suite-foundation/spec.md` no-impact — Preview links address positions in the rendered Presentation. They do not assign Slide reference numbers or change which Slides are eligible.
- `openspec/specs/suite-foundation/spec.md` no-impact — The six requirements preserve Presentation eligibility and Slide reference numbering. Preview navigation counts rendered positions, including generated slides.
- `openspec/changes/archive/2026-12-29-accelerate-generation-and-preview/specs/suite-foundation/spec.md` no-impact — Archiving the reviewed Preview requirements preserves Presentation selection and Slide reference numbering.

## Session runtime distribution

The existing export resource inventory covers the updated session client. The [earlier dependency review](../../separate-source-from-dependency-review/verification.md) covered the inventory at 0.10.0. The combined branch inherits a [pending review](../../../../licenses/approval.json) from main for the updated runtime, catalog, Rectdraw and Speaker View resources. Package inspection compares the updated scripts with the current source. The Preview session changes introduce no additional third-party inputs, configuration or authoring contracts.
