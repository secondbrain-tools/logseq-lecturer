# Publish stable build artifacts

## Why and outcome

Publisher's Generate command commits each export to a new generation directory. Publish generation should expose the current HTML, PDF and associated files at stable paths and make repeat builds cheaper by reusing unchanged template resources and assets already at those paths. A content edit should write only the new or changed files needed by the current build.

## Scope and acceptance

- Desktop Generate, group generation, automatic regeneration and CLI export publish the same current build artifacts through the shared export pipeline.
- Build directories use readable names from the Logseq graph and publication title. Subsequent exports write to the readable layout, including publications with earlier ID-based output. The older directories stay on disk. Once a readable path is assigned, it survives later renames.
- The PDF in the current build uses the Logseq publication title as its filename, with a safe filesystem representation. Generate refreshes the filename when the title changes.
- Rebuilding one publication replaces changed files at the same paths and leaves matching files in place. Obsolete generated files are cleaned up after successful generation and installation of replacements. Other publications and unrelated files survive.
- A failed render or compile leaves the previous build usable. A late filesystem error during installation can leave an incomplete build and requires a retry. Partial export and withdrawal follow the existing target lifecycle, and interactive preview continues to use committed generations.
- Verify repeat-build improvement by counting asset bytes rewritten and measuring elapsed time in the actual export pipeline. Include temporary compiler inputs so reduced output writes can be distinguished from overall speedup.
- The current build is generated output. Existing generation history and CLI report consumers remain supported.

## Owning contexts and architecture

Publishing owns the Publish generation process through the existing NativeProcessor, OutputLifecycle and filesystem adapter. The Authoring context continues to supply native inputs and output policy.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-foundation` adds stable build publication to the existing Publish generation requirement.

## Decisions and risks

Bind the readable build path to the graph and publication identity in private metadata so renaming a publication and exporting matching titles remain safe. Keep the atomic generation commit for previews. Apply the validated changes to the stable build after that commit, and use owned build metadata to recover from an interrupted filesystem update.
