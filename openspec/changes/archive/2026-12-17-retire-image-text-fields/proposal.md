# Proposal: retire-image-text-fields

## Why and outcome

Two settings ask an author to type where an image is:
- **Contents block image** (`contents_image`) on a placed Contents block, with **Contents block image position**;
- **Slide background** (`slide_background`), which takes a colour or the address of an image.

Logseq does not show an author where an asset is stored, and it stores a file under the identity of its asset node, not under its original name. An author therefore has to search the assets folder by hand. On 2026-12-14 the lecturer stated: these text references are not user-friendly and should go; without an image picker such fields are omitted, and an image is set only through a block that holds it.

Both settings already have such a way. An image next to a contents list is an ordinary image block beside the Contents block in the Slide's layout. An image behind a Slide or behind a block is a Slide background block or a Block background block.

Outcome:
- The Contents block's image and position fields are retired. Stored values stay in the graph, are ignored, and are reported with a warning that says what to use instead.
- **Slide background** takes a colour only. A stored image address is ignored and reported in the same way.
- A Contents block accepts a Block background, so every earlier position has an equivalent.
- The rule is recorded as a decision, so that later image settings follow it.
- The Demo graph shows the block-based ways instead of the retired fields.

## Scope and acceptance

In scope:
- a contract revision that retires `contents_image` and `contents_image_position` and revises the label and help of `slide_background`;
- Publishing: ignoring the retired values, the warnings and their texts, no download of an image named by a field, a Block background on a Contents block;
- the plugin: the retired fields are no longer offered, the Slide background becomes a colour control, a stored image address is disclosed;
- the Demo graph's three uses of `contents_image` and its exclusion list;
- the decision record ADR-suite-019;
- the user guide.

Acceptance examples are the scenarios in `specs/presentation-contents/spec.md`, `specs/suite-foundation/spec.md` and `specs/authoring-ribbons/spec.md` of this change.

Not in scope:
- **Converting stored values.** No value is rewritten or removed, as for every retired field so far. The warning leads to the element; the author moves the image into a block.
- **Images in the text of a block.** A Markdown image address inside content stays content and is read as before.
- **The custom bibliography style** (`bibliography_style_custom`). It names a style file, not an image, and has no block form.
- **The icon of a browser pane** (`icon`). Its help allows "an identifier or asset". Whether it takes images in practice was not established; it is listed for a later look.
- **Theme and Template manifests.** A maintainer names files next to a manifest; that is not an author's field.
- **The Chapter overview image.** It is already retired by `refine-content-ribbons`.

Compatibility:
- A Presentation whose Slides use an image address in **Slide background** loses those backgrounds until the author moves each image into a Slide background block. Each such Slide gets a warning.
- A placed Contents block with an image shows its list without the image, with a warning.
- A colour in **Slide background** works as before.
- An image that such a field named by a web address is no longer downloaded during generation.
- Field identities stay; the plugin's schema version rises and an author runs Install / update once.

## Owning contexts and architecture

Authoring owns the fields and their status in the contract. Publishing owns what is read at Plan output and how a Contents block and a Slide are rendered. The revision crosses the Authoring → Publishing contract under ADR-suite-011, which allows a revision to retire a field. The work follows the implementation map, section "Contract revision", and the existing handling of retired inputs. No port is added.

The change does not depend on the other A16 changes. It uses the notice for retired values that `refine-content-ribbons` adds to the ribbon.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `presentation-contents`: one added requirement, "Retire the image inputs of a placed Contents block".
- `suite-foundation`: one added requirement, "Read the Slide background field as a colour only".
- `authoring-ribbons`: the requirement "Explain constrained input and background setup" is modified, and "Offer the Slide background as a colour" is added.

## Decisions and risks

- **An image comes from the block that holds it (decided, ADR-suite-019).** `architectural-decisions/ADR-suite-019.md` records the rule and its limits. The lecturer accepted the record on 2026-12-14.
- **A hard cut, as for earlier retired fields (decided with ADR-suite-019).** Stored image addresses are not rendered any more. The lecturer chose this on 2026-12-14 over the alternative, which is to keep rendering stored values for a time while no longer offering the fields. It would keep existing decks intact, and it would keep the download and lookup code and two behaviours for one field.
- **No automatic conversion (proposed).** Converting would create blocks in the author's graph during an update. Install schema does not rewrite content today.
- **The image form of a value is retired like a choice (proposed).** `slide_background` stays a field; one kind of its values is retired. ADR-suite-011 names retiring a field and retiring a choice; ADR-suite-019 states this case.
- **Risk: existing decks.** How many Slides in the lecturer's graphs use an image address is unknown. The warnings list every one of them with a link to its Slide; `check` reports them without generating.
- **Risk: the look of a contents Slide changes.** The retired positions used a fixed arrangement; a Slide layout with an image block follows the layout's own proportions. The Demo graph's three Slides show the result.
- **Sequencing.** Apply starts after the work of `refresh-suite-default-slides` is committed, because both edit the Demo graph.
