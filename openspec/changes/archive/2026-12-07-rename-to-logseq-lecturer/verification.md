# Verification: rename-to-logseq-lecturer

## Current conclusion

The Apply work is committed on branch `rename-to-logseq-lecturer` as `44495b4` (base
`382d1c1`). The user authorized integration on 2026-12-06; it is committed as
`a2fd6fb`, and the branch is merged into `main` as `ca60732`.

Apply refinements 13 and 14 (design) followed on 2026-12-06 after the user ran the
migration on a copy of a real graph. The user committed them as `a2e4887` and pushed
them to `main`. They change plugin code, tests, the change-local design, tasks, impact
and evidence, and the declared hashes in `docs/migration/destination-changes.json`.
They change no protected specification, model, decision record or catalog entry, and
no user documentation. Their results are in "Results of the removal check and
coexistence fixes" below.

The release workflow ran for the first time on 2026-12-07 and needed six fixes, which
the user merged into `main` as `4e274c1` (pull request #2). Its run on `main` passed, and
`release:check` passed on its receipts ("Release check on main" below). All tasks are
done.

The user authorized closure on 2026-12-07 ("Yes, close it"). The closure review is in
"Closure record" below. `npm run openspec:close -- rename-to-logseq-lecturer` runs the
closure check on the final receipt and then archives the change without syncing the
specs again.

After the archive, the user reported on 2026-12-07 that the three points this
conclusion had left unverified work ("User confirmation after closure" below): the
verified AppImage on the user's machine, the corrected removal on the user's own graph,
and Logseq versions other than 2.0.2. These are the user's reports; the user did not
name the other Logseq versions, and no automated run covers them.

Follow-ups named by the handoff: renaming the GitHub repository is a maintainer
action, and the change `remove-publisher-transition` removes the transition features
before the first public release.

## User confirmation after closure (2026-12-07)

After pull request #3 archived the change, the user checked the points that the
closure conclusion had listed as not verified and reported, in the session: "ja,
Appimage funktioniert. removal hat funktioniert. andere versionen funktionieren."

- **AppImage:** the user ran `Logseq-Lecturer-0.10.0-x86_64.AppImage`, built from
  `main` at `4e274c1` and qualified by release run 47846445125, on the user's own
  machine.
- **Removal:** the corrected "Remove Publisher definitions" ran on the user's own
  graph in Logseq; it previously had only a replay of the check.
- **Logseq versions:** the plugin works in Logseq versions other than 2.0.2. The user
  did not name them; the live Logseq tests still pin 2.0.2.

This record is evidence by user report. It adds no automated check, and it changes no
task, requirement, decision or receipt other than the fingerprint of this file.

## Closure record (2026-12-07)

**Baseline review.** Every fingerprint that `integration.json` recorded at integration
still matches its target: the three merged main specs, the published domain-model
section and glossary, the catalog, the implementation map, `openspec/README.md` and the
six specs with reconciled product-name wording. No commit after `a2fd6fb` changed
these files. Only `docs/migration/destination-changes.json` differed. Since `a2fd6fb`
it re-hashes eight reviewed files and adds or removes none: the template monitor and
its test (`136d115`, "Template monitor fix from the first CI run"), the plugin build,
`src/api.js`, `src/outline-controls.js` and the E2E runtime (`a2e4887`, refinements 13 and
14), and the materializer test (`613c326`, "Release qualification interpreter fix").
`removedAfterImport` and `renamedPrefixes` are unchanged. Its fingerprint is recorded
anew.

**Archive path.** The archive move puts the `suite-foundation` delta under
`openspec/changes/archive/2026-12-07-rename-to-logseq-lecturer/`, a covered path of the
Slide reference impact check. `impact.md` assesses it as no-impact.

**Slide reference impact check.** On the closure commit, `scripts/check-slide-reference-impact.py`
rejected the archived `impact.md`: it accepted an entry only if its path changed in the
same pull request or is a registered rule. Earlier changes were archived together with
their implementation. This change was implemented in pull request #1 and archived
later, so its 82 historical no-impact entries named files that the closure does not
change. With the user's decision ("Change the check"), the check now also accepts a
line that the same `impact.md` held unchanged at the merge base, at its own path or, for
an archive move, at the active change path. New and edited lines are checked as
before. The test `test_archive_move_keeps_only_entries_reviewed_before` covers the
archive move and two negative controls: a new entry naming an unchanged path, and an
edited earlier entry, still fail. Without the new rule, the archive case fails with
the error of the closure commit. `impact.md` assesses the script as no-impact.

**Checks on the closure branch, with this record, the impact lines and the changed check.** `npm run check` passes,
including `docs-check.py --source-only`. `./scripts/book.sh build` passes, and
`docs-check.py` reports "Freshly built local HTML links and anchors verified".
`openspec validate --all --strict` passes (18 of 18). `check_names.py` reports 0
findings. `npm run migration:check` passes (380 reviewed changes). The receipt's
`inputs` list every file of the change except the receipt itself.

## Release check on main (2026-12-07)

The user merged pull request #2 into `main` as `4e274c1`. Release run 47846445125 on
that commit passed all five jobs: `build`, `installed` on Ubuntu 22.04 and 24.04,
`native` and `verified-bundle`. In a detached worktree at `4e274c1`, with the
`verified-release` artifact in `dist/` and the receipts arranged as the workflow's
download steps arrange them, `npm run release:check` reported "Release artifacts and
exact-byte qualifications verified". The candidate records commit `4e274c1` and plugin
build `2038b226335baa1b`; both installed receipts record a mounted AppImage, and all
three receipts name the same candidate digest. The record, including `SHA256SUMS`, is
`evidence/release-check-0.10.0.json`. This completes task 3.3.

The receipts show that the release artifacts install and run on the hosted Ubuntu
runners. They do not show a manual check of the AppImage on the user's machine.

## Release qualification interpreter fix (2026-12-07)

The user ran the workflow "Release candidate qualification" on `main` (`a2e4887`).
Both `installed` jobs (Ubuntu 22.04 and 24.04) failed in `npm run release:qualify`:
`uv venv --python 3.13.7` reported "No interpreter found for Python 3.13.7 in managed
installations or search path". `scripts/release.py` creates that environment to
qualify the wheel on the interpreter version of the AppImage
(`scripts/appimage-toolchain.json`); the `native` job creates the same environment.
The workflow pinned uv 0.8.4, whose download list ends at Python 3.13.5. The pin and
the interpreter version date from the initial commit `add468d`, so the defect predates
this change; this was the first run of the release workflow.

Evidence: with an empty managed-interpreter directory and only managed interpreters
allowed, uv 0.8.4 reproduces the error, and uv 0.8.17 creates a Python 3.13.7
environment. The download lists of uv 0.8.11 and 0.8.13 end at 3.13.6 and 3.13.7. With
uv 0.8.17, `uv lock --check` on `apps/lecturer-app` passes, and the `uv export --frozen`
call of `release.py` succeeds.

Fix: all three jobs of `.github/workflows/release.yml` pin uv 0.8.17, with a comment
that names the reason. `ci.yml` keeps uv 0.8.4, because no step there needs Python
3.13.7, and it is a covered path of the Slide reference impact check.
`release.yml` is not a covered path. `npm run migration:check` passes. Not verified:
the release workflow itself has not run with the fix.

Release run on the pull-request branch (`416a676`, run 47818968342): `build` and both
`installed` jobs passed and uploaded their qualification receipts, so the interpreter
fix works. The `native` job failed in `specs/ribbon.spec.mjs` ("Ribbon header and
detail edits persist through the native guarded editor"); the other three native
specs passed. After the test sets the Slide type to Title, it expected the unset
Visibility to read "Always", and the ribbon showed "Presentation only (default)". The
product behavior is intended: the ribbon model shows Presentation only as the normal
default of a Title Slide (active change `default-title-slides-to-presentation`). The
next line of the test also used the button name "Reset visibility to Always default",
which the ribbon no longer uses since `60b61ed`; the smoke gate fix above changed the
same name. Like the smoke assertions, this spec predates the rename and had not run in
CI before.

Fix: the spec expects "Presentation only (default)" for the Title Slide and clicks
"Reset visibility to default" (exact name). `npm run migration:check` passes. Not
verified locally: in this session's environment the isolated Logseq 2.0.2 started but
did not open its debugging endpoint within Playwright's 45-second launch limit, twice,
so the spec could not run here. The next release run verifies it. The active change
`streamline-content-ribbons` rewrites the same lines in its uncommitted work and will
need to keep its own version when it merges this commit.

Second release run on the branch (`a4e740d`, run 47821540277): the `build` job failed
in the app tests, and the later jobs were skipped. One test failed:
`tests/native/test_materialization.py::test_changed_streamed_app_input_does_not_publish_a_cache_object`
("DID NOT RAISE NativeDataError"). The same test passed in the first run with the
same uv and Python versions. The test rewrites the source with the same number of
bytes while the materializer streams it, and expects `COMPOSITION_RESOURCES_CHANGED`.
`_stable_source` in `app/template_architecture/materializer.py` detects a change
through size, modification time and change time. When the runner's coarse kernel
clock does not advance between the two writes, all three stay equal. This is the
effect described in "Template monitor fix from the first CI run". Unlike the monitor,
the materializer keeps no cached state. Rejecting recently written files would
break generated inputs, so a same-size rewrite within one clock tick stays outside
what the stat check can detect. The product code is unchanged.

Fix: after the rewrite, the test sets the modification time one second later, so the
simulated change is visible to the check, and a comment names the limit. The declared
hash in `docs/migration/destination-changes.json` is updated, and `npm run
migration:check` passes. Negative controls with a scratch runner: with the identity
reduced to size and modification time and the original modification time restored
after the write (a coarse clock), the old test failed with the CI error. With the
identity check disabled, the new test fails. With the real check, it passes. The app
suite passes (611 passed, 7 skipped).

Third release run on the branch (`613c326`, run 47822582997): `build` and both
`installed` jobs passed. In the `native` job, the four native plugin specs passed,
including the corrected ribbon spec. The step `python3 scripts/release.py native`
then failed: the first production spec, `content-fit.spec.mjs`, builds its fixture
with `scripts/proof_content_fit.py`, which calls `ffmpeg` to create a WebM clip, and
the job did not install FFmpeg ("No such file or directory: 'ffmpeg'"). The other
three production specs passed. `apps/lecturer-app/tests/e2e/README.md` names FFmpeg as a
prerequisite of the native tests. Fix: the `native` job installs the `ffmpeg` package,
with a comment that names the reason. Locally, `proof_content_fit.py` creates the
fixture with a system FFmpeg that has the libvpx encoder. Not verified: the content-fit
specs have not run in CI yet.

Fourth release run on the branch (`e789b1a`, run 47825217880): `build` and both
`installed` jobs passed again. In `release.py native`, `proof_content_fit.py` now found
FFmpeg and then failed with `ARTIFACT_UNKNOWN: template suite-default`; the other three
production specs passed. The script depended on the checkout layout in three ways,
which the release workspace (a copy of `apps/lecturer-app` in a temporary directory,
with `.venv` linked to the installed wheel) does not provide:

1. The catalog finds `suite-default` only through the repository's top-level
   `template-modules`, which the catalog adds two levels above the app.
2. The script put the copied source in front of the installed wheel. `app` is a
   namespace package, so it spanned two folders, and resource paths such as the font
   folder no longer resolved (`RESOURCE_SOURCE_MISSING`).
3. The spec started the script through `.venv/bin/python`. Every installed resource
   path then passed through the `.venv` link, which the materializer refuses
   (`RESOURCE_SOURCE_SYMLINK`).

Fix: the script adds the copied source only when the interpreter has no `app` of its
own, and it reads `suite-default` from the `builtin_artifacts` folder of the imported
package (the shipped catalog). The spec uses `LECTURER_ACCEPTANCE_PYTHON`, which
`release.py native` sets to the real path of the installed interpreter, and falls back
to `.venv/bin/python`, as `pipeline-native.spec.mjs` already does.

Evidence: a local replica of the release workspace (a wheel built from this commit,
installed with the exported requirements into a Python 3.13.7 environment, and a copy
of the app with `.venv` linked to it) reproduced errors 1 to 3 in turn. With the fix, it
generates the same fixture as the checkout did before the change (all files except the
FFmpeg clip, whose bytes differ between FFmpeg runs). `content-fit.spec.mjs` passes
there with `LECTURER_ACCEPTANCE_PYTHON` set (7 passed) and in the checkout layout
(7 passed). Both local runs used Playwright's Chromium 1243 through
`LECTURER_TEST_CHROMIUM`, because the pinned 1208 is not installed here.
`migration:check` and the Slide reference impact check (no covered path) pass.

Fifth release run on the branch (`f577a9c`, run 47829008952): `build`, both
`installed` jobs and `native` passed, including the seven content-fit specs. The last
job, `verified-bundle`, failed in `release.py assemble`: `build/qualification/ubuntu-22.04.json`
did not exist. That job downloaded all `qualification-*` artifacts with a two-line
`path`, but `actions/download-artifact` takes one path, and the artifacts have two
layouts: the installed receipts are single files at the artifact root, while the
native artifact keeps repository-relative paths (`build/qualification/native.json` and
the evidence folders). Fix: one download of `qualification-ubuntu-*` into
`build/qualification/` and one download of `qualification-native` into the checkout
root, with comments that name the layouts.

Evidence: the artifacts of run 47829008952, arranged as the two new steps arrange them
in a detached worktree at `f577a9c`, pass `python3 scripts/release.py assemble` and
`python3 scripts/release.py check` ("Release artifacts and exact-byte qualifications
verified"). With the receipts moved away, `check` fails with the CI error. The
candidate records the commit, so receipts of a branch run do not qualify the merge
commit on `main`.

## Results of the removal check and coexistence fixes (2026-12-06)

- **Observation on a real graph (evidence for refinement 13):** on a migrated copy of
  a graph with 1,639 Publisher nodes, "Check what blocks removal" reported 195 uses. An
  offline replay of the same check on a copy of that graph reproduced the 195 rows:
  176 plain numbers that equal a definition's entity ID (image widths and heights and
  two number values), 18 rows from six value blocks of number fields, and one table
  view of the `lp.Publication` tag page. None is content of the author. With the
  corrected check the replay reports 0 blockers on the same copy. The copy held
  personal content and was deleted after the replay; the counts are the record.
- **Host probe:** `transition-publisher-removal-probe.spec.mjs` passed twice on Logseq
  2.0.2 (`evidence/removal-probe-2.0.2.json`). It shows the scalar matches of the use
  query, the pulled shapes of references and scalars, and that the host deletes value
  blocks and table views itself.
- **Freeze with both plugins (evidence for refinement 14):** the first live run with
  the extended fixture (profile `migration-13`) completed the migration with zero
  differences and then froze the window; the export returned `NATIVE_TIMEOUT`. A
  browser trace of the reopened graph shows the two plugins moving their headers in
  turn inside one microtask run (`evidence/coexistence-freeze-2.0.2.json`). With the
  rebuilt plugin the same graph stayed responsive with both plugins loaded on both
  authored pages.
- **Second live run (profile `migration-14`):** failed before the migration, because
  the Lecturer schema installation did not finish within the 40 minutes of the test.
  The installation was still writing choices without an error. The fixture had left
  the Publication page open, and the outline controls on it refresh with every schema
  write. The test now keeps the home page open during the installations and opens the
  Publication page only for the coexistence check. The slower installation with an
  authored page open is an observation about the product that this change does not
  address.
- **Migration E2E, passing run:** `transition-publisher-migration.spec.mjs` passed on
  Logseq 2.0.2 with plugin build `2038b226335baa1b` (profile `migration-15`, 27.5 min).
  The evidence is `evidence/publisher-migration-2.0.2-run-2.json`, and the removal
  section of the operation report is `evidence/publisher-removal-report-2.0.2-run-2.txt`.
  In addition to the results of the earlier run, it shows:
  - The migration copies 5 nodes, 5 tag assignments and 7 values, including the slide
    outside the Publication with its number value.
  - With both plugins loaded and the migrated Publication page open, the window
    answers, and the migrated slide carries the Publisher header, the Lecturer header
    and then the native block parts.
  - Before the removal, the graph holds two number rows that equal the entity ID of
    the Publisher slide tag, one table view of that tag's page and one value block on
    the page of the Publisher number field. The removal check reports "No blocking
    uses found. 699 Publisher definitions can be removed."
  - The removal deletes 24 tags, 240 fields and 435 choices and removes the Publisher
    tags and values from 5 migrated nodes. Afterwards the slide outside the
    Publication carries the Lecturer slide tag and the same number in the Lecturer
    field, and the table view and the value block no longer exist.
- **Unit tests with negative controls:** `transition-publisher-migration-plan.test.js`
  (host-managed entities; authored content, foreign views and unmigrated nodes still
  block), `transition-publisher-migration-port.test.js` (scalar rows are dropped,
  unreadable rows are kept) and `outline-placement.test.js` (placement rules; two
  strict extensions never come to rest).
- **Checks on the final working tree:** plugin tests 576/0, app tests 618 passed, both
  architecture checks and their 34 tests, `npm run check`, `check_names.py` (0
  findings), `npm run migration:check` (the changed plugin files are recorded as
  reviewed changes) and `openspec validate --all --strict` (18 passed) pass. The
  pull-request check of the Slide reference impact compares commits and has not run
  on these uncommitted changes; `impact.md` carries the updated assessments for the
  two covered paths, `src/api.js` and `src/outline-controls.js`.
- **Not verified:** the corrected removal has not run on the user's own graph in
  Logseq; the replay covered the check, not the deletion. The live tests ran on
  Logseq 2.0.2 only.

## Slide reference impact review (2026-12-06)

The pull-request check `scripts/check-slide-reference-impact.py` failed on the first
CI run, because `impact.md` had no "Slide reference impact" section for the 82 covered
paths and removed registry patterns. The section now assesses each of them as
no-impact. Basis: a normalized diff of every covered file against `origin/main`
(`382d1c1`), with product names, namespace, API-key and CSS prefixes replaced on both
sides. The remaining differences are the identity derivation through
`app.logseq.native_identity`, the transition call sites in `src/main.js` and
`src/api.js`, the `PUBLISHER_GRAPH_NOT_MIGRATED` diagnostic in `snapshot.py`, which
applies only where a node would otherwise fail the publication check, and comment and
help-text wording. None changes presentation eligibility, Visibility precedence,
Chapter-start rules or Slide reference numbering.

At closure, the archive move adds the delta under
`openspec/changes/archive/<date>-rename-to-logseq-lecturer/specs/suite-foundation/spec.md`,
which needs its own no-impact line in `impact.md` before that commit is pushed.

## Template monitor fix from the first CI run (2026-12-06)

Suite CI on the pull request failed at
`tests/native/test_watcher.py::test_template_signature_detects_same_mtime_replacement_without_artifact_mutation`,
which passes locally. `app/watcher/template_monitor.py` is unchanged from `main` and
reused a cached digest whenever device, inode, size, mtime and ctime matched. The
runner kernel updates ctime on a coarse clock tick, so a same-size rewrite in the same
tick with a restored mtime left the version unchanged, and the change went undetected.
This is a code defect that predates the rename: a real edit within the tick of a scan
would be missed in the same way.

Fix: the monitor reuses a cached digest only when the file's mtime and ctime are more
than 2 seconds older than the time it was hashed (`_RACY_MARGIN_NS`, clock `_now`); it
re-hashes recently changed files. New test
`test_template_signature_detects_a_replacement_within_one_coarse_clock_tick` simulates
the coarse clock by fixing ctime. The existing reuse test now hashes with a clock 10 s
after the write. Negative control: with the old reuse condition, the new test failed;
with the fix, `test_watcher.py` passes (7) and the app suite passes (618).
`migration:check` records the reviewed hashes of both files.

## Ribbon smoke gate fixes from the CI run (2026-12-06)

The CI step `npm run test:ribbon` failed in two smoke tests; both reproduced locally.

- `tests/ribbon-layout-ui-smoke.mjs` expected the unset Visibility to read "Always"
  and the reset button to be named "Reset visibility to Always default". Since
  commit `60b61ed` (2026-12-02) the ribbon shows "Always (default)" for an unset
  value and names the button "Reset visibility to default". The archived change
  `unify-media-sizing` already recorded this failure on a clean HEAD. The UI is
  intended (the active change `default-title-slides-to-presentation` uses the same
  "(default)" style), so the two assertions were updated.
- `tests/setup-ui-smoke.mjs` still matched the conflict message with the regex
  `"lp\.Slide"`. The rename replaced `lp.` but not its escaped form, so this was a
  defect of this change. The regex now reads `"ll\.Slide"`. `scripts/rename/check_names.py`
  now also catches the escaped form; with the old regex restored, it reported the
  line, and on the fixed tree it reports 0 findings.

Result: all seven smoke tests of the gate pass locally with Chromium 1243 (30 passing
checks).

## Integration record (2026-12-06)

Authorized by the user on 2026-12-06 ("ok, authorized. 1"), after the plan to integrate
on the branch, push, run the release workflow on the branch, close and merge.

**Requirements.** The three deltas were merged into the main specs in OpenSpec order
(renamed, removed, modified, added): `authoring-setup` (8 + 5 = 13 requirements;
"Organize the Publisher panel by author task" renamed to "Organize the Lecturer panel
by author task"), `suite-distribution` (6 − 1 + 5 = 10; "Distinguish component display
names" removed) and `suite-foundation` (14 + 1 = 15). A review of the diff showed that
only the changed requirements differ.

**Product-name wording.** 82 replacements in current specs changed the product name
Publisher to "Logseq Lecturer" (desktop application) or "Lecturer" (plugin, its tags,
panel, editors and deck), each from an explicit, reviewed phrase list:
`suite-foundation` (spec and domain model), `suite-distribution`, `authoring-setup`
(purpose), `authoring-ribbons`, `interactive-app-components`, `neutral-default-theme`,
`presentation-contents`, `presentation-selection` and `slide-context-formatting`.
Deviation from the design's list: `suite-foundation` was not named there, but it used
Publisher for the desktop application 38 times (39 mentions before integration, one of them the person role), and the merged requirement "Name the
Logseq Lecturer components" reserves Publisher for the earlier product. The scenarios
that used `lp.` as the prefix of the product's own tags now use `ll.` (10 lines in
`authoring-ribbons`, `slide-context-formatting` and `authoring-setup`). The error
text "remove its Lecturer tag" now matches `app/authoring/diagnostic_text.py`.

Kept on purpose, reviewed line by line: the earlier product in Migrate from Publisher,
detection, review, removal and the unmigrated-graph diagnostic; the Publisher
namespace `logseq-publisher` and its prefix `lp.` in those requirements; the settings
directory `~/.config/logseq-publisher`, `.publisher-owner.json`, the
`logseq-publisher-plugin.zip` example and the `PublisherDeck` aliases; the person role
"a publisher deletes"; and the ADR records, which keep their dated paths and wording
(ADR-suite-011 stays, as decided).

**Companions.** The section "Migrate from Publisher" from
`drafts/domain-model-migrate-from-publisher.md` is published unchanged in
`openspec/specs/suite-foundation/domain-model.md`, after "Installed schema
fingerprint". The domain model's Publication and Setup status entries now say
"Lecturer publication type" and "Lecturer definitions". The glossary row from
`drafts/integration-reconciliation.md` is in `openspec/system-architecture/glossary.md`
(Authoring), and its anchor `domain-model.md#migrate-from-publisher` resolves in the
built handbook.

**Reconciliation.**
- `openspec/catalog.json`: the seven `apps/publisher/` paths now name `apps/lecturer-app/`.
- `openspec/specs/suite-foundation/architecture/implementation-map.md`: five old paths
  replaced; the three drafted rows added to "Boundaries and composition"; product
  wording updated; the runtime names now match the code (`lecturer-content-fit`,
  `LecturerDeck` in `app/presentation/native_preview.py`). Every module named by the
  new rows exists.
- `openspec/README.md`: title "OpenSpec: Logseq Lecturer"; the runtime projection files
  are packaged in the Lecturer app.
- `docs/migration/destination-changes.json`: the reviewed hashes of
  `openspec/README.md`, `openspec/catalog.json` and the glossary.

**Checks after integration:** `npm run check` passes (including
`docs-check.py --source-only`); `./scripts/book.sh build` passes; `docs-check.py`
passes ("Freshly built local HTML links and anchors verified"); `openspec validate
--all --strict` passes (18 of 18); `check_names.py` reports 0 findings;
`migration:check` passes (380 reviewed changes).

**Closure check (trial).** `integration.json` now records the three sections as
`complete` with fingerprints of the final targets; `inputs` stays empty until closure,
because this file still changes with task 3.3. Without inputs, `closure.py check`
reports only the missing input inventory. A trial with the inputs filled in passed the
receipt and stopped only at the unchecked task 3.3; the receipt was then restored to
empty inputs.

## Final check record (task 6.4, 2026-12-06)

Revision: branch `rename-to-logseq-lecturer` on base `382d1c1`, uncommitted working
tree. Local Python 3.14.5 (app `.venv`), Chromium 1243 for the browser test.

| Command | Result |
| --- | --- |
| `npm run check` | Fails at `docs-check.py --source-only`: "Missing file: apps/publisher/contracts/drafts/artifact-lifecycle-contract.json" (protected catalog). The earlier steps pass: version, built-in inventory, plugin `check` and `check:build`, contracts, `scripts/architecture.py`, `scripts/architecture-js.mjs` (77 JS modules). |
| `npm run migration:check` | Passes: 3,872 files verified, 380 reviewed changes, 2 renamed prefixes. |
| `npm test` | Plugin: 570 tests, 570 pass. App pytest: first 616 passed and 1 failed; after the test correction below, 617 passed, 70 subtests passed. Script unit tests (`python3 -m unittest discover -s scripts/tests`): 34 pass. |
| `npx --no-install openspec validate --all --strict` | Passes: 18 of 18. |
| `python3 scripts/rename/check_names.py` | 0 findings. With `--no-transition`: 864 names in 42 files; this is the starting point of `remove-publisher-transition`. |

The failing app test, `test_two_distinct_stores_cannot_publish_one_build`, starts two
exports from different artifact stores into one output directory and expects one
`BUILD_DESTINATION_CONFLICT`. Here both exports commit. The failure is deterministic
(10 of 10 runs). It also fails on base `382d1c1`: in a temporary worktree,
`apps/publisher` loaded its own `app.artifacts.locations` and `current_build`, and the
assertion failed in the same way. `current_build.py` is unchanged by this change; the
transition changes in `locations.py` (`read_owner`, `adopt_owner`) are therefore not
its cause.

A separate session found the cause in the test, not in the build writer. Each worker
used the module-level `IDENTITY`. Under the forkserver start method, the Linux
default since Python 3.14, each worker imports the test module again and gets a
different random identity. The two stores then publish two unrelated Publications, and
no conflict is expected. The corrected test passes one shared `PublicationIdentity` to
both workers. It was carried over to `apps/lecturer-app/tests/native/test_current_build.py`;
the app code is unchanged. Results: the test passes 3 of 3 runs, and the app suite
passes (617). As a negative control, `_conflict` in `current_build.py` was made a no-op.
The test then failed, because the export continued past the guard into a `TypeError`.
This shows that the corrected test reaches the destination guard. The file was
restored and is identical to `382d1c1`. `migration:check` still passes.

During a first `npm test` run, the `/tmp` file system (32 GB tmpfs) filled up and the
run was stopped. The repeated run, watched in 3-second samples, stayed at about
1 GB in `/tmp`. The cause of the first overflow is unknown and was not reproduced.

`integration.json` is prepared: requirements, companions and reconciliation are
`pending` with their reasons; `inputs` are snapshotted at closure.

## Results of the browser runtime alias test (2026-12-06)

- **Alias test (task 5.3):** `apps/lecturer-app/tests/e2e/production-specs/transition-publisher-aliases.spec.mjs`
  passed in Chromium 1243 (headless, 2.2 s). It renders the Suite Default fixture deck
  with `scripts/presentation_template_fixture.py` and rewrites every `data-lecturer-*`
  attribute to `data-publisher-*`. It also adds a template script that listens only to
  `publisher-*` events. The test shows:
  - `PublisherDeck` and `PublisherContentFit` are the Lecturer objects, and all three
    `Publisher*` names are alias getters. `PublisherSession` reads the absent
    `LecturerSession`; a static deck has no session context.
  - The runtime uses the template's deck through the mirrored `data-lecturer-deck`
    attribute: one `.reveal`, six slides inside it, and the chrome attribute mirrored.
  - The Publisher listeners receive `ready`, `slide-change` and `step-change` with the
    same deck. Navigation through `PublisherDeck.slide(2)` and the arrow key reaches
    page 4 / 6. There are no page errors and no failed requests.
- **Negative control:** with `publisher-aliases.js` emptied, the test failed after its
  2-minute timeout, waiting for `PublisherDeck`. The file was restored and the test
  passed again.
- **CI:** the app E2E package has the script `test:transition`, and `ci.yml` runs it
  after the ribbon test. The changed `package.json` hash is recorded in
  `docs/migration/destination-changes.json`. The CI run itself has not happened yet,
  because nothing is committed.
- **Checks after the change:** `migration:check` passes (380 reviewed changes),
  `check_names.py` reports 0 findings, and `npm run test:architecture` passes (34 tests).

## Results of the live migration test (2026-12-06)

- **Migration E2E (task 4.4):** `transition-publisher-migration.spec.mjs` passed on
  Logseq 2.0.2 with plugin build `a64853591d5771c6` (profile `migration-12`, 21.9 min).
  The evidence is `evidence/publisher-migration-2.0.2.json`, and the removal section of
  the operation report is `evidence/publisher-removal-report-2.0.2.txt`. The run shows:
  - The Publisher 0.9 plugin from `382d1c1` installs its schema and authors a
    Publication with a chapter, two slides, a Layout choice and a subtitle. The
    Publisher 0.9 app exports it, and its presentation contains the slide content.
  - Before the migration, the Lecturer app refuses the export with
    `PUBLISHER_GRAPH_NOT_MIGRATED`.
  - After Install schema, Setup shows "Publisher data found in 4 nodes." The review
    lists 4 nodes, 4 tag assignments and 6 values with the `ll.` prefix, and the
    migration reports "Completed with zero differences".
  - DataScript shows the Lecturer tags on the Publication, the chapter and the slide,
    and the Lecturer Layout value *Columns* on the slide.
  - The Lecturer app exports to the same directory as the Publisher app and adds its
    owner file. The document contains the subtitle and the second slide; the
    presentation contains the first slide, its token and the columns layout.
  - After the Publisher plugin is removed, the removal check finds no blocking uses.
    The removal deletes 24 tags, 240 fields and 435 choices. The Publisher publication
    tag is gone, the Lecturer tags remain, and a final export goes to the same directory.
- **Defects found and fixed on the way:** design, Apply refinement 12. Each fix in the
  plugin has a unit test with a negative control: bare attribute names in the removal
  blocker check, native defaults that keep a node value, and the "Stopped at" result.
- **Procedure walk (task 6.1):** the test uses the controls and the order of
  `user-doc/migrate-from-publisher.md`: Install schema first, then **Migrate from
  Publisher**, **Check for Publisher data**, **Review migration** and **Migrate now**,
  then the export, then removal of the Publisher plugin, **Check what blocks removal**,
  `REMOVE PUBLISHER` and **Remove Publisher definitions**. Two statements in the guide
  are covered elsewhere: the message for an unmigrated graph is the
  `PUBLISHER_GRAPH_NOT_MIGRATED` text in `app/authoring/diagnostic_text.py`, and the
  one-time settings adoption is covered by `tests/native/test_publisher_transition.py`.
  The E2E runs with an isolated, empty settings folder, so it does not show the
  adoption line.
- **Checks after the fixes:** plugin tests 570/0, both architecture checks,
  `check_names.py` (0 findings) and `npm run migration:check` (the plugin `dist` hashes
  are recorded as reviewed changes) pass.

## Results of the re-freeze and checks (2026-12-05)

All results below are on the working tree at base `382d1c1` with version 0.10.0.

- **Re-freeze (task 2.5):** `baseline.py --capture-current` was run with the scope
  `contracts/drafts` added and produced input `fb51446e04f99de6…`. Its snapshot is
  `docs/migration/evidence/M0-01/fb51446e04f99de6/` (738 files), and the gate is
  `docs/migration/evidence/LR-01/result.json`. `sync_contracts.py --sync` and
  `check_runtime_contracts.py` pass: 11 files, 24 shared vectors, build
  `617362630af6bb08`.
  - Before the capture, `design-authoring-inputs.current.json` was restored from HEAD,
    because the identity rename had touched one path in that historical manifest.
- **Suite contracts check:** `scripts/suite.py contracts-check` passes. It now maps
  renamed import targets through `renamedPrefixes`.
- **Requalification (task 2.6):** `proof_templates.py --template suite-default`
  passed with 12 cases (`docs/migration/evidence/LR-01/template-qualification/suite-default/`).
  The report was sealed with `vendor_qualifications.py --name lecturer-rename --report …`
  as `lecturer-rename-793661ccdc807065.json`, placed first.
  - The first live run of `production-specs/input-qualification.spec.mjs` exposed two
    harness defects, both fixed: the hidden host window and the `lp.` tag prefix.
    The run then stopped on the missing tools (`DRAWIO_TOOL_UNQUALIFIED`, and no
    Playwright Chromium 1208).
  - With the maintainer's approval, draw.io 32.6.1 was downloaded and checked against
    the pinned SHA-256 (`docs/migration/evidence/M0-04/drawio-release.json`). Playwright's
    headless shell 1208 (Chrome for Testing 145.0.7632.6) was installed from the
    Playwright CDN; its installer stalled, so the same zip was fetched with curl and
    unpacked in place.
  - The next run exposed the pre-existing draw.io document-export defect (design,
    Apply refinement 11). After the fix, `input-qualification.spec.mjs` passed both
    cases on Logseq 2.0.2 (profile `lr01-qualification-5`). The reports are in
    `docs/migration/evidence/LR-01/qualification/`. They were sealed with
    `vendor_qualifications.py --name generated|behavior --report …` as
    `generated-50c4b24c266b86c7.json` (2 cases) and `behavior-d0999ee24eda2ed8.json`
    (3 cases).
- **Live fixture comparison (task 2.4):** a fresh Logseq 2.0.2 capture with the Lecturer
  plugin is compared with the derived fixture in
  `docs/migration/evidence/LR-01/live-capture-comparison.json`.
  - All 48 derived idents occur in the live capture, and so do all 21 tag UUIDs and
    8 choice UUIDs. The live capture adds 3 later classes.
  - The derived capture stays the primary fixture, because 6 fixture-host tests fail on
    the live capture with `NATIVE_PROPERTY_VALUE_MISSING`. The capture harness omits one
    referenced entity; this is independent of the rename.
  - `cli.mjs fixtures` rewrites `M0-03/result.json`. That historical evidence was
    restored from HEAD.
- **App tests:** `pytest tests` gives 616 passed and 1 failed. The failure,
  `test_two_distinct_stores_cannot_publish_one_build`, is the baseline failure.
- **Other checks:** these pass:
  - plugin tests (567/0)
  - `python3 -m unittest discover -s scripts/tests`, including the former-asset-name
    test
  - `npx --no-install openspec validate --all --strict` (18 items)
  - `npm run migration:check` (3,872 files, 380 reviewed changes, 2 renamed prefixes)
  - `scripts/rename/check_names.py` (0 findings)
  - `builtin_inventory.py` (68 files)
  - both architecture checks
  - `verify_fixtures.py` (109 captures)
  - `./scripts/book.sh build`
- **Docs check:** `npm run check` passes every step except `docs-check.py --source-only`.
  That step fails only on the protected `openspec/catalog.json`, which still names
  `apps/publisher/` paths. In a temporary copy with those paths mapped, the source check
  and the rendered-link check both pass.
- **Protected paths:** `openspec/specs/**` and `openspec/catalog.json` match
  `evidence/protected-snapshot-before.txt` and have no working-tree changes.

## Results so far (2026-12-05)

- **Protected snapshot:** `evidence/protected-snapshot-before.txt` (git index entries of
  `openspec/specs/**` and `openspec/catalog.json`).
- **Baseline before any change (base `382d1c1`):** red, for reasons that predate this change.
  - `npm run check` failed because `node_modules` was missing (`typescript` not found).
  - `npm run migration:check` reported undeclared destination changes after the last
    commits. The new declarations are `tables.css`, `async.js` and `defaults-ui.js`, plus 10 changed hashes.
  - `npm test` had one failure: `tests/native/test_current_build.py::test_two_distinct_stores_cannot_publish_one_build`
    (`['committed','committed']`).
- **Host probe (task 1.2):** `evidence/namespace-probe-2.0.2.json`. Logseq 2.0.2 was run
  through the isolated plugin harness, with the current build loaded as `logseq-publisher`
  and a copy loaded as `logseq-lecturer`.
  - A plugin with ID `logseq-lecturer` reads foreign property values (choice and text) and tag assignments through DataScript.
  - It creates its own `:plugin.property.logseq-lecturer/*` and `:plugin.class.logseq-lecturer/ll*` definitions.
  - It adds its tag to Publisher-tagged blocks.
  - It removes foreign block values and tags, foreign property definitions (`removeProperty` with the full ident) and foreign tags (`deletePage`).
  - Own value writes took about 100 ms each in a small graph (20 writes, 2.06 s). In an earlier run with 200 writes in the same graph they took about 420 ms each.
  - The removal fallback is not needed.
  - Not run: Logseq 2.1.x, which is not available locally.
- **Harness fix:** `apps/lecturer-plugin/tests/e2e/host.mjs` now sizes and shows the Electron
  window before it creates the test graph in a fresh profile. Before the fix, the graph menu
  was outside the viewport and `inline-save.spec.mjs` failed in the same way.
- **Plugin unit tests after the identity refactor:** 539 passed, 0 failed.
  `tests/transition-publisher-identity.test.js` proves that the Publisher identity reproduces
  all released tag, field and choice identities.
