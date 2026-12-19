# Verification of release preparation

## Current conclusion

Release 0.10.0 completed the prepared-version path, including GitHub draft creation. The owner separately authorized publication. The release CI requirements now cover both local preparation and the post-verification draft job.

## Integration on 2026-12-19

The first release had no pending fragments or previous version tag. The approved changelog was committed on main. `npm run release -- --current` pushed main and v0.10.0 together at `71a4df3e885c828fece692ffc1c57fa41bab5ee2`. The [suite checks](https://github.com/secondbrain-tools/logseq-lecturer/actions/runs/50474246205) and [tag workflow](https://github.com/secondbrain-tools/logseq-lecturer/actions/runs/50474246461) passed. The [draft job](https://github.com/secondbrain-tools/logseq-lecturer/actions/runs/50474246461/job/155746297093) used the verified bundle. Its notes matched the first changelog section. All ten downloads matched the CI files byte for byte. The [published release](https://github.com/secondbrain-tools/logseq-lecturer/releases/tag/v0.10.0) retained these digests. The public plugin, source archive and checksum downloads were verified again after publication.

The baseline snapshot matched before integration. The license qualification delta was merged first. Review of the workflow confirmed that the final checker reads the existing bundle, only a tag push can start the draft job and only that job has write permission. Manual dispatch was checked through its guard. The mixed bump path was exercised locally as recorded below. Neither path publishes automatically.

The release policy in openspec/README.md and the suite-foundation implementation map now agree with the deployment view and contributor and maintainer guides. The catalog links the existing owner and map. No API, model, ADR, glossary or translation was added. The command names, adapter functions and Markdown targets were checked against the repository. `npm run check`, 103 architecture and script tests, strict change validation, both book builds and source and rendered link checks passed. The rendered pages show the version command, draft boundary and manual publication step.

## Earlier local assessment on 2026-12-18

Local preparation, tag selection, draft command construction and installed qualification passed for the reviewed changes. The product checkout remains at 0.10.0. No release commit, tag, remote update or GitHub draft was made for this repository. The mounted Ubuntu matrix, native Logseq qualification and actual GitHub permissions and upload remain unverified for this change. The release workflow enforces these qualification jobs before the draft. Integration and publication remain pending.

## Checks on 2026-12-18

### Versions and Git

- In the disposable checkout, `npm run changeset` prompted directly for the kind of change to logseq-plugin-lecturer. Confirming a patch and summary wrote a Markdown fragment. `npm run release:status` then listed the fragment and proposed 0.10.3 from 0.10.2. The product checkout reported no pending bumps.
- A disposable repository installed the locked dependencies with npm ci in offline mode with lifecycle scripts disabled. The real Changesets CLI combined patch and minor entries into 0.11.0. Both notes appeared in the root changelog. The compiler regenerated the plugin and npm run check accepted the synchronized npm, Python, startup and lockfile versions.
- A separate disposable checkout used a local bare origin with Git restricted to the file protocol. Running `npm run release -- --current` placed v0.10.0 at the prepared commit. Two patch releases through `npm run release` advanced main to v0.10.1 and v0.10.2. The remote received only these three release tags even with automatic tag following enabled for the final push. No unexpected working files remained. Duplicate tags, a branch other than main, a missing bump and pending fragments in current mode were rejected. A failed local project check stopped before committing or pushing.
- `npm run test:architecture` passed 103 tests and the Python, JavaScript and website dependency checks. The release tests include dirty files, empty or unrelated plans, the mixed bump with both locks and the compiled plugin, and injection of a forbidden subprocess dependency into release policy.
- `npm test` passed all 636 plugin and 72 demo tests. The desktop suite passed 1,352 tests and 145 subtests. Its one failure occurred before PDF rendering because the Codex override for pdftoppm required GLIBC_2.38. From apps/lecturer-app, `PATH=/usr/bin:$PATH .venv/bin/python -m pytest -q tests/native/test_typesetting.py` passed all seven tests with system Poppler 22.02.0, including the failed formula measurement. The script tests ran separately through the architecture command. The full command was not rerun with the adjusted path.

### Qualification and draft

- The dependency review found 73 additional development-only npm lock entries for @changesets/cli 2.30.0. No existing dependency resolution changed. The owner authorized approval after verification. The inspected products and the base comparison in scripts/license_inputs.py passed. The approved inventory SHA-256 is `b14013dbea6f2d286e289c1a85dd1e39fca363cede8bc63c5fc3f8ed1509915b`.
- `npm run release:candidate` and `SUITE_PLATFORM=local UV_OFFLINE=1 npm run release:qualify` passed. The four product hashes were unchanged. The local receipt matches candidate SHA-256 `60758de3b96695e253f7a440f1af466d6356378b79b535f50832436da2a9d7d6`. All three companion hashes matched. The local host lacks /dev/fuse.
- The draft test reads the workflow, checks the tag push guard, dependency, permissions and artifact selection, and runs its shell steps with fixture files and a recording GitHub CLI substitute. The command required an existing tag and draft mode and selected ten files and only the current notes. A mismatched tag and corrupted file each stopped before the CLI call. This exercises the local command and inspects the workflow, without testing the GitHub service.

### Documentation

`npm run check`, `./scripts/book.sh build` and the configured docs-check.py passed. The local HTML link and anchor checks passed with a Mermaid preprocessor version warning. Inspection of the rendered release and deployment pages confirmed the prepared tag path, retry command, manual publication and write boundary. The earlier baseline statement in openspec/README.md awaits authorized reconciliation.
