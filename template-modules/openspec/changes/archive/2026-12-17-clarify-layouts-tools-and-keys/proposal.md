# Proposal: clarify-layouts-tools-and-keys

## Why and outcome

Building the Demo graph found two ribbon defects and two gaps in the user guide (`todo.md`, entries P4, P5, A3 and A5, observed on 2026-12-12 and 2026-12-13):

- **P4, layout names.** A Slide names two layouts **Side by side** and **Top and bottom**; a Block, the document layout and the layout defaults name them **Split-x** and **Split-y**. Every type writes **Centered-stack** with a hyphen, the user guide writes **Split-y** and **Centered stack**.
- **P5, Image tab.** The ribbon panel aligns its groups at the bottom. On the Image, Video and Diagram tabs the **Size** group therefore stands level with **Caption**, and the upper left of the tab stays empty.
- **A3, Draw.io and FFmpeg.** A Draw.io diagram converts only with the settings `tools.drawio.executable` and `tools.drawio.version` set to Draw.io Desktop 32.6.1. The guide says only that Draw.io "requires its qualified executable".
- **A5, presenting keys.** The default Plugins of a Presentation react to `q`, `r`, `c` and `^`. The guide does not mention them.

Outcome: one name per layout; media tabs start at the top; the guide explains the tool settings and the presenting keys.

## Scope and acceptance

In scope: the choice labels of the five layout fields, through a contract revision; the alignment of the media tabs; `user-doc/README.md`; the Demo graph's text about layout names. Acceptance examples are the scenarios in `specs/authoring-ribbons/spec.md`. A3 and A5 are guide content; the design maps them and their checks.

Not in scope: stored layout keys, glyphs and help texts beyond the names; a Settings dialog entry for the tools; changing the qualified Draw.io version.

## Owning contexts and architecture

Authoring owns the field labels (`apps/lecturer-plugin/config/design-schema.js`, `config/schema.js`) and the ribbon view (`src/ribbon-view.js`). The labels are part of the authoring contract, so a new extension revises the five fields under ADR-suite-011 (schema version 21). The user guide is descriptive documentation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `authoring-ribbons`: two added requirements, "Name each layout once" and "Start the groups of a media tab at the top".

## Decisions and risks

- **The Slide's names win.** **Side by side** and **Top and bottom** say what the layout does; **Centered stack** follows English spelling. The keys `split-x`, `split-y` and `centered-stack` stay.
- **Risk:** a graph installed with schema version 20 shows the old choice titles in Logseq's own property editor until Setup updates the schema, as after every contract change.
- **Unresolved:** none. ADR assessment: ADR-suite-011 applies; no new ADR.
