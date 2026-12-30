# Keep Auto Generate current after template edits and deselection

## Why and outcome

Two review reproductions on PR #3 affected authors using Auto Generate. A detected edit left the old HTML in the next capture, and clearing the selection kept a second desktop from watching the released Lecture. Authors should see the edited template and be able to hand off a Lecture without restarting the watcher.

## Scope and acceptance

Exercise an equal-size rewrite within one filesystem clock tick and a transition from one selected Lecture or group to none. Keep stable resource reuse, active export ownership and the existing validation messages. Media conversion and Logseq schema refresh are separate work.

## Owning context and modified capability

Publishing owns both paths in `suite-foundation/spec.md`. The [delta](specs/suite-foundation/spec.md) refines the monitored template and automatic scheduling requirements. The [design](design.md) reuses the established time margin and lock protocol. No data migration is needed.
