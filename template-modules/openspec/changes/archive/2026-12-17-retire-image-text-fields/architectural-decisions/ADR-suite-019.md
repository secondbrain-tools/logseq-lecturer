# ADR-suite-019: Take an image from the block that holds it, not from a text field

Status: Accepted
Date: 2026-12-14
Scope: Authoring contract; Publishing (Capture snapshot, Plan output)
Provenance: Discussion of `todo.md`, entry A16, on 2026-12-14. The lecturer stated that text references to images are not user-friendly and should go, and that without an image picker such input fields are omitted and only block images with a role are used. The lecturer confirmed the block type Logo on the Design profile page on the same day. The lecturer accepted this record on 2026-12-14, after reading the planning artifacts of `retire-image-text-fields`, and with it the immediate end of rendering for stored image addresses.

## Context

Logseq stores an asset as a node of the graph and its file under the identity of that node. An author sees the image in a block, not a path. A field that takes "an image asset path or URL" therefore asks for something the author cannot read off anywhere and has to find in the assets folder.

The authoring contract has had such fields: the Chapter overview image (retired by `refine-content-ribbons`), the image of a placed Contents block, and the Slide background, which takes a colour or an image address. Publishing resolves these texts during Capture snapshot and downloads a web address during generation.

The contract also has the opposite form. A block of the type Slide background or Block background holds one image or video, and its type says what the media is used for. The author drops the file into the block and never sees an address.

## Decision

An image or a video that a setting needs is supplied by a block that holds it. The block's type states the use. No field of the authoring contract takes a path, a file name, an asset reference or a web address of an image or a video.

Existing fields of that kind are retired by revisions under ADR-suite-011. Where a field also takes other values, as the Slide background takes a colour, the image form of its value is retired in the way a choice is retired: the field stays, such a stored value is kept, ignored and reported. Stored values are not converted.

A new image setting is introduced as a block type, placed where the setting belongs: under the Slide, the block, or the Design profile.

The decision covers fields that authors edit in Logseq. Files that a Template or a Theme names in its manifest are not affected. Image addresses inside the text of a block are content and are not affected.

## Alternatives considered

- **Keep the text fields and explain them better.** No change to graphs. The author still has to find a file name that Logseq hides, and Publishing keeps resolving and downloading addresses.
- **A property that uses Logseq's own node picker for assets.** It would keep one field per setting. Whether the picker can be limited to assets and shows the image was not tried, because the Logseq connection was down on 2026-12-14. It can be decided anew if it proves usable; this record then gets a successor.
- **Convert stored values into blocks during Install schema.** It would keep existing decks intact. Install schema would create content in the author's outline, which it has never done, and a failed conversion would leave a graph half changed.
- **Keep rendering stored values while no longer offering the fields.** Existing decks stay intact without a conversion. Two behaviours remain for one field, with the code for lookup and download, and no point at which they end.

## Consequences

- An author sets an image by putting it where it is used; no setting asks for an address.
- Each image use needs a block type. The list of block types grows with every such setting; the type selector has to keep suggesting each type only where it applies.
- Decks that use a retired image address lose that image until the author moves it into a block. Each case is reported with a link to its element.
- Publishing no longer downloads an image because a field names a web address.
- The custom bibliography style still names a file by text. It is not an image and has no block form; it stays outside this decision. The icon of a browser pane is to be reviewed against it.

## References

`openspec/specs/suite-foundation/architecture/ADR-suite-011.md`; the requirements "Retire the image inputs of a placed Contents block", "Read the Slide background field as a colour only" and "Offer the Slide background as a colour" of the change `retire-image-text-fields`; the requirement "Take a logo from the Design profile" of the change `place-logos-in-template-slots`; the requirement "Retire the chapter overview inputs" of the change `refine-content-ribbons`.
