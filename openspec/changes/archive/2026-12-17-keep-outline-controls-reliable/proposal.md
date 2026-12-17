# Proposal: keep-outline-controls-reliable

## Why and outcome

Building the Demo graph found two defects in the Lecturer controls that the plugin adds to blocks in Logseq (`todo.md`, entries P2 and P7, observed on 2026-12-12 and 2026-12-13):

- **P2.** Opening a block with a Lecturer type as its own view (a click on its bullet) freezes the Logseq window as soon as the plugin adds its controls. For that block Logseq shows the chip **Show hidden properties**. `hideDuplicates` removed a class from the chip that the chip did not have. Chromium still records a class change for such a removal. The plugin's observer answered that record by calling `hideDuplicates` again, without end.
- **P7.** While Logseq loads a long page, its database answers no other query, and a read of the plugin runs into its time limit of 8 seconds. The plugin then kept "no controls" as the answer for the block and did not read it again. A block could stay without controls until the graph or a plugin setting changed.

Outcome: a block opened as its own view shows its controls, and Logseq stays responsive. A read that ran into its time limit is not kept as the answer for a block. The plugin repeats it a bounded number of times, with a growing delay.

Entries P6 and P8 were examined but are not changed by this change:
- **P6** (controls of a long page appear many seconds late) is partly explained by P7. No measurement after this change exists, so it remains open in `todo.md`.
- **P8** (blocks far outside the window have no controls) is not caused by a rule of the plugin. `OutlineControls.validHost` and `refresh` take every block host in the document, and the plugin has no window or viewport limit. The cause lies in how Logseq renders blocks far from the window; this was not examined further.

## Scope and acceptance

In scope:
- the class changes of `hideDuplicates` on native toggles (`apps/lecturer-plugin/src/outline-controls.js`);
- the handling of a failed read when the plugin builds the controls of a block (`src/outline-controls.js`, `src/outline-fields.js`, `src/formatting-context.js`);
- `todo.md` P2, P6, P7 and P8.

Acceptance examples are the scenarios in `specs/authoring-ribbons/spec.md` of this change.

Not in scope:
- the time limit of a read and the reads of Setup;
- the amount of data that `src/style-engine.js` and `src/structure-context.js` read (`pull [*]` of every tagged block, `todo.md` P7). Reducing it changes what the styles can see and needs its own change;
- the waits in `demo/tools/capture-plugin.mjs`, which stay as protection for a slow machine.

## Owning contexts and architecture

Authoring owns the outline controls in the plugin. The adapter `LogseqGateway` (`src/api.js`) and its time limit are unchanged. The repetition lives in `OutlineControls`, which already schedules refreshes. No port, contract file, stored value or app code changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `authoring-ribbons`: adds "Keep the controls of a block available".

## Decisions and risks

- **Repeat in the controls, not in the gateway.** A repetition inside `LogseqGateway.read` would repeat every read of the plugin, including those of the inspector, and could hold an author's action for several time limits. The controls repeat their own refresh instead, after 2, 5, 10 and 20 seconds, and only for a timeout. Any other error is reported once, as before.
- **A failed parent read is an error.** `resolveFormattingContext` keeps the reason `parent-read-failed` and now carries the error. `outlineModel` raises that error instead of returning "no controls", so no caller keeps it as an answer. A missing or structural parent is still a settled answer.
- **Risk:** while Logseq stays busy for longer than about 37 seconds, a block stays without controls until the next change, as before. The message "Inline controls paused" tells the author.
- **Unresolved:** none. ADR assessment: no ADR required (see `architectural-decisions.md`).
