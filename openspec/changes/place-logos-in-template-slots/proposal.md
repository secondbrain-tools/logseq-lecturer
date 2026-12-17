# Proposal: place-logos-in-template-slots

## Why and outcome

A Theme can ship one logo for each output. The Presentation shows it on the Title Slide, before the title; the PDF shows it in its title block. A logo on the other Slides, a second logo for a dark background, and a logo that an author sets from the graph do not exist. An author who wants any of these copies a Template.

`todo.md`, entry A16 (2026-12-13), lists "the position of a logo". On 2026-12-14 the lecturer decided:
- logos become Template slots that the Theme fills;
- no field takes a path or a reference to an image, because Logseq does not show asset paths to authors;
- the way to set a logo from the graph is a block of the type Logo on the Design profile page, which holds the image like a Slide background block does.

Outcome:
- A Template declares its logo slots. Suite Default has two: the Title Slide and a corner of every other Slide.
- A Theme fills a slot with a file it ships, and can give each slot a second file for dark Slides.
- An author drops a logo image into the Design profile page and gives the block the type Logo. It then replaces the Theme's logo for the Publications that use the profile, in the Presentation and in the PDF's title block.
- A Theme that ships a logo today keeps showing it on the Title Slide.

## Scope and acceptance

In scope:
- the Theme token type `image`, whose value is a file the Theme ships;
- four logo tokens and one size token in Suite Default, and the placement of a corner logo;
- the fallback from today's Theme resource `presentation-logo`;
- the block type Logo with two fields, as a new revision of the authoring contract;
- reading the Logo blocks of a Design profile when a snapshot is captured, including regeneration when one changes;
- the precedence Design profile, Theme, none;
- the block type and its fields in the plugin;
- the user guide, the Template's README and `apps/lecturer-app/MODULAR_TEMPLATES.md`.

Acceptance examples are the scenarios in `specs/neutral-default-theme/spec.md` and `specs/authoring-ribbons/spec.md` of this change.

Not in scope:
- **A logo for one Publication without a Design profile.** The children of a Publication are its content. An author who wants a logo for one Publication gives it a Design profile.
- **A choice of corner.** Suite Default places the corner logo at the top right. A Theme's own stylesheet can move it.
- **A corner logo or a second logo in the PDF.** The Document keeps one logo in its title block.
- **Retiring the image text fields** `contents_image`, `contents_image_position` and the asset form of `slide_background`. That is the remaining change of A16.
- **A Chapter image as a block with a role.** It can follow the same pattern later.
- **Local Template copies and the demo graph.** Neither is changed.

Compatibility:
- A Publication with a Theme that sets `presentation-logo` or `document-logo` renders as before.
- A Publication without any logo renders as before; no slot takes space.
- The plugin's schema gets one block type and two fields; an author runs Install / update once. A graph without them publishes as before.
- A Template that declares no logo token shows a Design profile's logo where it shows a Theme's logo today: on the Title Slide and in the PDF's title block.

## Owning contexts and architecture

Authoring owns the block type, its fields and their projection. Publishing owns the capture of the Logo blocks, the precedence and the rendering. The type and the fields cross the Authoring → Publishing contract as an additive revision (ADR-suite-011). The logo slots are Theme tokens (ADR-suite-018). The work follows the implementation map, sections "Template composition and neutral design", "Contract revision" and the bindings of Capture snapshot. No port is added.

The change builds on `declare-theme-tokens` (tokens) and on `add-inverse-slide-variant` (the mark that tells whether a Slide is dark).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `neutral-default-theme`: three added requirements, "Fill a Template's image tokens from files of the Theme", "Show a title logo and a corner logo in Suite Default" and "Take a logo from the Design profile".
- `authoring-ribbons`: one added requirement, "Mark an image of a Design profile as a logo".

## Decisions and risks

- **Slots are Theme tokens of a new type (accepted by the lecturer in the review of 2026-12-14).** A slot is a named value that the Template declares and the Theme sets, which is what ADR-suite-018 describes. One mechanism then covers colours, lengths, fonts and images: a misspelled slot is rejected, and `catalog show` lists the slots without further work.
- **An image token cannot be set through Theme extensions (accepted by the lecturer in the review of 2026-12-14).** That field is text, and a text that points to an image is what the lecturer ruled out. The Design profile's way is the Logo block.
- **The Logo block lives on the Design profile (decided by the lecturer).** One image per block; the block is not content of any Publication.
- **Two fields on the Logo block (accepted by the lecturer in the review of 2026-12-14).** "Use for" (All, Title Slide, Corner) and "Slides" (All, Light, Dark). Without them a profile logo would appear on every Slide, which today's Theme logo does not, and a profile could not hold a second logo for dark Slides.
- **The more specific block wins (accepted by the lecturer in the review of 2026-12-14).** A block that names Dark beats one for All Slides; then a block that names the slot beats one for All; then the first in the outline.
- **Top right for the corner logo, 40 px high (accepted by the lecturer in the review of 2026-12-14).** Level with the Slide title, which does not run under it.
- **Risk: reading more of the graph.** Capture snapshot reads the children of one more node. The Logo blocks become dependencies of the snapshot, so a changed logo starts a regeneration; anything else on the profile page is ignored.
- **Risk: size of the change.** The Theme side and the graph side are separate delivery slices. If the graph side proves larger than read, the change is split at that boundary before Apply continues.
- **Risk: the block type in the plugin.** Block types are suggested by the surrounding Slide, Chapter or Publication today. Whether the type selector and the ribbon work for a block under a Design profile was not tried; the Logseq connection was down.
- **Sequencing.** Apply starts after `declare-theme-tokens` and `add-inverse-slide-variant` are applied.
