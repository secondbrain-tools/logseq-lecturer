# Add a roadmap or table of contents

- [Open each Chapter with a roadmap](#open-chapters-with-a-roadmap) to link to the first exported Slide of each Chapter.
- [Place a list on a Slide](#place-lists-on-an-authored-slide) to choose exactly where it appears. Chapter contents lists the included Slide titles within one Chapter.
- [Set up the PDF table of contents](#set-up-the-document-table-of-contents) to help readers find a section on paper.

If the controls are missing, [check the installation](updates.md). In the inspector, save your changes before generating.

## Open Chapters with a roadmap

1. Open the Lecture's Lecturer editor. In **Contents → Presentation chapter-start slide**, set **Mode** to **Presentation roadmap** to show only Chapter titles. Choose **Chapter contents** for the Slide titles in the current Chapter.
2. Open the **Contents** tab on a Chapter where you want a different opening. Choose **Off** to skip the generated opening slide. Click the selected choice again to clear the local choice and follow the Lecture or the applicable defaults. See [Defaults](defaults.md).
3. To see both lists, select **Both**. **Side by side** is the default and wraps to a vertical layout when space is limited. Choose **Stacked** to put Chapter contents below the roadmap. **Highlight current chapter** marks the containing Chapter by default.

In the outline, a confirmed automatic opening shows **Chapter-start slide** with a number. For example, when Methods opens after S5, Methods shows S6 and the first authored Slide in Methods shows S7. If a relevant setting is unreadable, such as a referenced Design profile, the annotation can appear without a number. Check the annotation's description and restore access to that setting. An opening that is Off, excluded or has no list left has no annotation.

If no presentation chapter-start mode applies, no automatic opening slide is generated. The earlier **Chapter overview** settings, including its image, are retired: stored values stay in the graph, are listed in the editor's retired-value notice and are ignored on export with a warning. An automatic opening slide shows no image. To show a list with an image at a Chapter start, turn the opening off there and [put a picture with the list](#put-a-picture-with-a-list) on a Slide of your own.

## Name the lists and set the transition

1. In **Presentation chapter-start slide**, enter **Roadmap heading** or **Chapter contents heading** on the Lecture. **Both** shows the two fields together. A Chapter can supply its own headings even when it inherits the mode. Clear a local value to use the applicable default.
2. To name lists on a Contents block, use the same fields under **Placed presentation contents**. A field appears when the chosen mode includes its list. Changing the mode preserves a heading while its field is hidden. Clearing the block's heading restores the Lecture or Design profile heading, or the built-in heading when no default is configured.
3. Generate the presentation and navigate into and out of a generated Contents slide. It uses the same transition as a standard Slide at that location. To change the inherited effect, use **Transition** on the Design profile. A Contents block inside a Slide moves with that Slide.

To open a Chapter on a dark Slide, set **Variant** in the same group to **Inverse**. See [inverse colours](edit.md#show-a-slide-in-inverse-colours).

## Set up the document table of contents

1. In the Lecture's **Contents → Document table of contents**, turn on **Show contents** for an automatic table of contents after the document title. Set **Depth** to `1` for Chapter titles only or `2` to include the next heading level.
2. To add a list at the start of a Chapter in the document as well, add a **Contents** block at the start of that Chapter with **Scope** set to **Current chapter** and **Outputs** set to **Document**. The document no longer generates such lists automatically.
3. To place the document's main table of contents yourself, add a **Contents** block with **Scope** set to **Whole lecture** and **Outputs** set to **Document**. The placed list takes the place of the automatic table of contents in the PDF.

## Place lists on an authored Slide

1. Add a **Contents** block inside the Slide. Open the block's **Contents** tab and set **Mode** in **Placed presentation contents**. Use **Outputs** in **Explicit contents** to choose which exports include the block.
2. Choose **Presentation roadmap**, **Chapter contents**, or **Both**. Chapter contents and Both require a containing Chapter. A standalone Contents block before the first Chapter can show a Presentation roadmap with no current Chapter. If the Lecturer app reports that a placement requires a Chapter, move that block into a Chapter or choose **Presentation roadmap**.
3. Choose **Both** and set **Layout** to **Stacked** to place the roadmap above the Slide titles. A nonempty list on a placed block takes the place of that same automatic list in its Chapter. The other automatic list can still appear.
4. Select **Off** to omit the generated lists and keep the block's authored children and speaker notes. Click the selected mode again to clear it and restore the block's existing contents behavior (**Use saved scope**). The document still uses the block's saved scope and document settings when it exports the block.

### Put a picture with a list

A picture is always a block of its own.

- **Beside the list:** set the Slide's **Layout** to **Columns**. Add the picture as a block before the Contents block to show it on the left, or after it for the right. With the layout **Rows** it stands above or below.
- **Behind the list:** add the picture as a block inside the Contents block and give it the type **Block background**. Lower its **Opacity**, for example to `0.18`, so that the list stays readable.

In the Demo graph, the Slide "A contents block where you want it" has a portrait to the right of the roadmap, and "Contents of one Chapter" has a sheet of paper behind the list.

The earlier settings **Contents block image** and **Contents block image position** are retired. Their stored values stay in the graph, but the list is shown without the picture and the Lecturer app shows a warning for each. Add the picture in one of the two ways above, then remove the old values in Logseq's property editor.

## Curate and verify the export

In the Slide's **More** tab, turn off **Include in contents** to omit the Slide's title from Chapter contents. The Slide remains in the presentation, and the Chapter remains in the roadmap. The Slide can still be the roadmap's destination if it comes first in the Chapter. A list with no entries disappears. An automatic slide disappears if it has no list left.

Generate in the Lecturer app and open the committed presentation at `presentation/index.html`. At a Chapter start, check the Chapter order and the current marker, then activate a roadmap link to confirm that it opens the destination Chapter's first Slide. If you also generate a document, open the PDF and check its separately configured contents.
