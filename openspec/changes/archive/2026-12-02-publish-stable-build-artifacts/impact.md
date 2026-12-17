# Impact of publishing stable build artifacts

## Reviewed baseline

The suite foundation defines Publish generation and the immutable Generation. Its implementation map binds NativeProcessor, OutputLifecycle and GenerationPublisher. ADR-suite-001 establishes the separate Publishing deployment. The owned artifact lifecycle contract documents identity, closure, commit and retention. The current CLI reports the generation directory and target entrypoints. Desktop configuration derives the artifact root from the output directory unless overridden. The active presentation appearance and catalog changes affect rendered resources and selection. The build must consume the resulting committed dependency closure independently of those choices.

`NativeProcessor._render` compiles the document in a temporary workspace using `TemplateMaterializer.materialize` with `AssetMode.COPY`. Template source paths supply captured inputs. `TemplateMaterializer` already supports immutable cache reuse for some committed generation resources, but the compiler workspace still writes each captured file. The plan measures this existing work alongside the stable build's incremental writes.

`HostSession.graph_path` supplies the graph's folder label and `displayTitle` supplies the publication label. The filesystem adapter also uses the current display title for the public PDF filename, subject to the existing `output-filename-max-length` setting. The first successful export of a publication with ID-based output reports the new readable build path. Existing filesystem links still open the old files. Consumers use `build.directory` and `build.entrypoints.document` for subsequent outputs. Generation report fields retain their existing meaning.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-foundation` | Publishing owns Publish generation | Contract delta | Successful export exposes a replaceable build at a stable path. |
| `suite-distribution` | Installed desktop and CLI consumers | Implementation and documentation only | Exercise the installed entry points with the new filesystem result and additive CLI option. |
| `suite-release-ci` | Qualification and package consumers | Existing obligations apply | Extend existing export smoke coverage without changing release policy. |

## Boundary assessment

Desktop manual, group and automatic generation enter through `apps/publisher/app/ui/ui_calls.py` and the existing watcher wiring. Headless callers enter through `apps/publisher/app/cli.py:main`. Both are composed at `NativeProcessor.export`. The existing `OutputLifecycle.publish` application boundary owns filesystem publication as an outbound capability. Extend its consumed publication API to reconcile the current build from a validated generation. The driven adapter uses the existing `GenerationPublisher` publication lock, current revision and declared path, size and digest metadata. The Artifacts browser and preview service continue to resolve committed manifests. The new build path is the location for file-based use. Authoring inputs and producer contracts need no changes.

## Model, architecture, and documentation effects

The proposed Current build concept adds a file-facing representation to Publish generation. Generation, graph/publication identity, target freshness and profile rules retain their meanings. The model and glossary destinations are mapped in the model assessment. The implementation map, lifecycle contract, native configuration example, CLI help/report and outputs guide require reconciliation. The generation/pointer/job schemas and historical contract hashes retain their existing shapes. The `collect` command owns generation-store retention. The build adapter owns cleanup of its replaced build contents.

## arc42 impact

The runtime view needs the build publication step and its relationship to preview. The existing architecture navigation can lead readers to the glossary and implementation map. The new proposed ADR requires an index entry at integration.

## User documentation impact

| Audience and task | Existing unit and gap | Action |
| --- | --- | --- |
| Desktop users who generate, find and copy outputs | `user-doc/README.md` explains Generate under First export and recovery under Preview and troubleshooting. Neither tells users where to find stable files. | Update the Generate procedure and its recovery guidance in place. |
| CLI users and operators with existing output settings | The Publisher README's CLI example and Outputs and preview section describe generation paths, partial builds and collection. `apps/publisher/docs/native-config.example.yaml` lists the existing keys. | Update these units together so the build path, compatible report fields and retention instructions agree. |

## Slide reference impact

- `openspec/changes/publish-stable-build-artifacts/specs/suite-foundation/spec.md` no-impact — The existing Publish generation delta concerns stable filesystem output and preserves the presentation reference calculation.
- `openspec/changes/archive/2026-12-02-publish-stable-build-artifacts/specs/suite-foundation/spec.md` no-impact — The archived delta preserves presentation eligibility and the reference sequence.
