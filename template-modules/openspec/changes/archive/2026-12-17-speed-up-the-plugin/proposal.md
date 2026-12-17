# Proposal: speed-up-the-plugin

## Why and outcome

Building the Demo graph found three costs of the plugin (`todo.md`, entries P1, P6 and P7, observed on 2026-12-12 and 2026-12-13):

- **P1, installation.** Install / update into an empty graph took 722 seconds. A count against the SDK fixture shows 14,831 calls into Logseq for 2,127 writes: 6,305 ask for the current graph, and most others read back one entity at a time what was just written or already read.
- **P7, styles.** Every refresh of the tag styles reads every attribute of every tagged block, including titles and contents (`pull [*]`, about 300 kB in the Demo graph). While Logseq loads a long page such a read runs into its time limit. The part of P7 that kept "no controls" as an answer was fixed in `keep-outline-controls-reliable`.
- **P6, long page.** The controls of the tour page appeared 8 to more than 60 seconds after the page; whether the earlier fix is enough was not measured.

Outcome: Install / update makes about a third of its calls into Logseq and links the fields of a Tag with one write; the styles read only what they decode; a measurement in the real Logseq states how soon the controls of a long page appear.

## Scope and acceptance

In scope: the plugin's installer and its helpers (`src/installer.js`, `src/choices.js`, `src/tag-properties.js`, `src/property-display.js`, `src/api.js`), the styles' read (`src/style-engine.js`), and a real-host test of a long page. Acceptance examples are the scenarios in `specs/authoring-setup/spec.md` and `specs/authoring-ribbons/spec.md`.

Not in scope: writing many entities of different kinds in one call (the SDK has no checked batch write for them), fewer writes other than the field links, the reads of the structure context and the start values, and the time of the Demo graph's other phases.

## Owning contexts and architecture

Authoring owns Setup and the outline. The changes stay in the plugin's gateway and its callers; the authoring contract and the Lecturer app are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `authoring-setup`: added requirement "Install the schema with few reads".
- `authoring-ribbons`: added requirement "Decorate a long page without reading its text".

## Decisions and risks

- **A graph check without a call in between is not repeated.** The gateway counts its calls into Logseq; two checks with no call between them cover the same moment, so the second is answered from the first. The check before and after each write stays.
- **The fields of a Tag are one write (added on 2026-12-14).** Logseq 2.0.2 rejects `Editor.addTagProperty` for a Tag that `Editor.createTag` made, with "Not a valid tag"; Setup then appends each field with `Editor.upsertBlockProperty`, the existing compatibility path, so every field link is one write. The Tag's field relation (`logseq.property.class/properties`) is an ordinary many-reference property; Setup now writes the fields already linked plus the missing ones in one `upsertBlockProperty` and reads the Tag back. A test in the real Logseq 2.0.2 found the stored result identical to the writes per field.
- **Risk:** a field linked by someone else between Setup's read of the Tag and its write would be lost, because the write sets the whole relation. Setup runs exclusively and checks the graph right before the write; the read-back reports a link it read before and no longer finds.
- **Risk:** a batched read validates the choices of a field together; an error names the field and the first choice that fails, as before.
- **Unresolved:** none. ADR assessment: no new ADR.
