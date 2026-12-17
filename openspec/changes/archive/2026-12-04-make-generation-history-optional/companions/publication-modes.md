# Publication mode additions to the lifecycle and report contracts

## Publication policy and report

The configuration key is `export.keep-generations`. Its values are YAML booleans. An absent key selects direct publication. The existing job fence covers both modes for a Publication in the artifact store. A successful export selects the live output in the configured build scope.

| CLI field | Direct | History |
| --- | --- | --- |
| `outputMode` | `direct` | `history` |
| `generationId` and `build.generationId` | JSON null | Committed Generation UUID |
| `revision` | Completed build revision | Current Generation pointer revision |
| `directory` | Absolute Current build path | Absolute immutable Generation directory |
| `build.directory`, `build.entrypoints` | Paths to the installed Current build | Paths to the installed Current build |
| `targets` entrypoints | Paths relative to the build. The report omits the private delivery token. | Existing artifact manifest projection |

## Direct build receipt and recovery

The stable location reservation supplies the destination and the build state path. Current build state records ownership of the installed files and directories, the revision and the direct manifest projection. That projection stores its UUID-shaped delivery token as `deliveryToken`, along with the native identity, target metadata, installed entrypoints, file digests and sizes. Direct files are regular copies or moved staged files. Generations retain their existing manifests and pointer schemas.

A direct update, or a switch from direct mode to history, persists a rollback journal before changing owned files. The journal binds the destination and candidate token, records previous state and touched paths, and retains rollback files. The atomic completed state is the live selection's completion boundary. When installation is pending, the writer or reader restores the preceding state before serving or modifying the same build. If publication finished before journal cleanup, recovery removes the journal and temporary backups.

The existing browser runtime field `generationId` carries a scoped Presentation delivery token for direct builds. A carried Presentation can reuse the token across unrelated PDF changes. When a direct closure is imported into history, the copied files bind to the importing Generation for retention. The imported Presentation preserves the embedded runtime token through its verified composition input. Direct tokens grant no pinned Generation access.

## Maintained publication targets

Reconcile this companion into `apps/publisher/contracts/drafts/artifact-lifecycle-contract.json` with the readable artifact location companion. Update the Publishing implementation map to identify the native composition, direct publisher, Current build writer and completed-output reader. Link the authoritative model terms and handbook Runtime view after approved publication.
