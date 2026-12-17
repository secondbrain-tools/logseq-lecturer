# Lifecycle contract companion

Draft for `apps/lecturer-app/contracts/drafts/artifact-lifecycle-contract.json`. It is published only by separately authorized integration, followed by `npm run contracts:check`.

## New clause `currentBuild.explicitPlacement`

```json
"explicitPlacement": {
  "requirementsOwner": "openspec/specs/suite-foundation/spec.md#requirement-place-a-current-build-in-an-explicit-build-location",
  "mode": "Direct mode only. Requesting it with generation history is rejected with EXPLICIT_LOCATION_WITH_HISTORY before any write.",
  "layout": "Flat: the presentation closure with index.html at the top of the directory; the document entrypoint, named from the Publication title, beside it. Private state is kept under .lecturer in the directory.",
  "ownership": "The directory must be empty or owned by the same Publication identity. A foreign owner, an unowned non-empty directory or a non-directory is refused with BUILD_DESTINATION_CONFLICT and left unchanged.",
  "update": "Only files recorded as installed by Lecturer are replaced or removed; other files stay. A failed render keeps the previous bytes; an interrupted install is restored by the journal.",
  "registry": "Not registered in an output directory's location registry and not suffixed."
}
```

## Restate `currentBuild.cliReport`

> Reported per Publication in `result.publications[]` of the `logseq-lecturer/cli-v1` envelope of `generate --format json`: `build.directory` (absolute stable publication directory), `build.generationId` (committed Generation UUID in history mode and JSON null in direct mode), `build.entrypoints` (map of available targets to absolute paths in the assigned build directory, or in the Explicit build location).

## Restate `currentBuild.incompletePublication`

> `generate` reports the Publication with status `incomplete` and code `BUILD_UPDATE_INCOMPLETE` and exits with code 1. Direct recovery restores the last completed state. History mode reconciles a committed Generation into the Current build.

## Restate `publicationMode.cliReport`

> Replace "CLI report" by "per-Publication entry of `generate --format json`"; the members `outputMode`, `generationId`, `revision`, `directory` and `targets` keep their meaning.
