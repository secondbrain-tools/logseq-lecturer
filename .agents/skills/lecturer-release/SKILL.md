---
name: lecturer-release
description: Prepare or run a Logseq Lecturer release. Use for release readiness, commit and tag checks, version and changelog proposals, assessing which included OpenSpec changes can be synchronized, and taking an authorized release through CI to a GitHub draft.
---

# Logseq Lecturer release

Respond in the user's language. Write repository files and release notes in English.
For a review or proposal, stop before mutations. For a release, present the proposed
scope, version and actual notes before executing. Carry forward any authorization
the user has already given for that scope.

## Establish the release scope

Work from the repository root. Read AGENTS.md, .changeset/README.md,
user-doc/releases.md, LICENSES.md and the current release workflow. Compare them
with scripts/prepare_release.py and the applicable OpenSpec baseline and active
deltas. Flag discrepancies that affect the release.

1. Check `git ls-remote --refs origin refs/heads/main 'refs/tags/v*'` and the
   repository's releases and drafts. Identify the last published version reachable
   from the proposed commit. Check local and remote tag targets. A tag alone may
   represent an interrupted run. If remote data is unavailable, state the gap
   and continue local analysis. Resolve uncertainty before pushing.
2. Run `python3 -B .agents/skills/lecturer-release/scripts/inspect_release.py --base TAG`
   with that release tag or commit. For a verified first release use
   `--first-release`. Review staged and unstaged diffs separately, new files,
   unpushed commits and divergence from the live main SHA. Compare HEAD, index
   and working copies of release inputs when they differ. Report what would
   actually ship and what still needs committing. Preserve unrelated edits and
   partial staging. Never use blanket staging or reset the user's checkout.
3. Run `npm run release:status`. Compare fragments, the version and first changelog
   section with delivered behavior, tests and the diff since the base. On a
   first release describe current capabilities and avoid treating imported
   history as a list of new features. Identify missing or misleading fragments.

## Assess OpenSpec synchronization

Distinguish npm Changesets fragments from OpenSpec changes. Use the helper's
path hints as leads. Match commits, fragments and affected product paths to
implementation and tests, including changes whose own directory did not change.
Exclude reverted or deferred behavior. Flag uncertain inclusion explicitly.

Follow openspec/README.md, openspec/config.yaml and the selected schema's
policies and helpers/README.md. For each included active change read its
tasks, current verification, integration receipt, design and deltas. Compare
the intended requirements with the latest baseline. Check prerequisites,
overlapping requirements, missing evidence and required companion publication.
Use these read-only checks with the actual change name.

```sh
npx --no-install openspec status --change CHANGE --json
npx --no-install openspec validate CHANGE --strict
python3 -B openspec/schemas/ddd+arc42+user-doc/helpers/closure.py --root . check --change CHANGE
```

Report each change with inclusion evidence, requirement sync recommendation,
remaining companion or closure work, and the next step in dependency order.
Distinguish already synchronized, ready for authorized sync, blocked and
uncertain. Pending receipt hashes are expected before integration. Completed
tasks alone do not prove semantic compatibility. A pending archive is not
automatically a release blocker. Identify release gates separately, especially
when evidence can only come from the release CI.

Release approval does not grant OpenSpec integration, companion publication
or archival authority. Only perform the expressly authorized stages following
the repository lifecycle. `npm run openspec:close -- CHANGE` moves files and
is never a readiness check.

## Propose the version and notes

Prefer the Changesets plan for the shared product workspace
`logseq-plugin-lecturer`. Explain the highest required bump for the actual
scope. Propose a patch for fixes, a minor for features or a major for breaking
changes according to the project guide. If a reviewed version is already
prepared, untagged and has no pending fragments, propose that version without
another bump. If already tagged, investigate its run before proposing a retry.
Flag missing fragments and propose their contents before changing the plan.

Show the exact English Markdown for the first section of CHANGELOG.md.
Lead with **one or two sentences** about the most important user-visible
changes and their effect. Follow with concrete details grouped under relevant
third-level headings. Call out breaking changes and upgrade actions prominently.
Preserve useful fragment details, credits and links. Omit empty categories,
duplicate bullets, internal task lists and unsupported claims.

```md
## X.Y.Z

You can now share exported slides as a folder and open them offline.

### Fixed

- Links to individual slides keep working after you rename the export folder.
- Embedded fonts load from the export even without a network connection.
```

Use the example only for structure. Only the version uses a second-level
heading because the release reader stops at the next one.

## Execute the authorized release

Confirm any unresolved decisions together, including the exact files to
commit, version, notes and push to origin. A proposal request alone does not
authorize a push. If scope or target changes materially, report the difference
before proceeding. Keep license approval bound to the reviewed inventory.

1. Check the target is main, aligned with or intentionally ahead of the live
   remote, with no conflicting tag or draft. Commit only agreed changes and
   necessary fragments. Check the clean tree, inventory and explicit approval.
   Run the applicable checks in user-doc/releases.md. Resolve failures before
   pushing and report which checks remain for CI.
2. For a bump, use `npm run release:version` on clean main. It consumes fragments
   locally. Edit the new first section to include the agreed summary and details.
   For an already prepared version, skip the bump and reconcile only its notes.
   Preserve older sections. Inspect version files, both locks, tracked plugin
   output and fragment deletions. Verify the exact text with
   `python3 scripts/prepare_release.py notes vX.Y.Z`. Review and commit only
   the intended changes. Skip an empty commit.
3. Recheck HEAD, clean status, remote refs, approval and absence of pending
   fragments. Run `npm run release -- --current` to push main and the tag
   atomically. The one-step `npm run release` would push before editorial
   review. Never bump a prepared version twice.
4. Verify the remote tag points to the reviewed commit. Follow the tag-triggered
   release workflow for that SHA through qualification and draft creation.
   Compare the draft notes and attachments with the verified bundle and its
   checksums. Report the commit, tag, run, draft link and any pending evidence.
   Leave publication to the maintainer. Manual workflow dispatch verifies
   artifacts only.
5. On a failed or uncertain push, inspect local and remote refs before retrying.
   Follow the recovery instructions in user-doc/releases.md. For a failed job
   identify the failing step and inspect any existing draft or partial upload.
   Never move a released tag or create a duplicate draft. Reassess OpenSpec
   blockers when qualification evidence arrives.
