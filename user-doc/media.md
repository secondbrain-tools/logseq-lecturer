# Format content inside a Slide

See [Supported content](supported-content.md) for accepted formats, required tools and a Bermaid example.

Place an image inside a Slide, then select its block. Choose **Image formatting** above the block or focus the button and press **Enter**. In the **Image** tab, start with **Fit** for slides and **Text width** for the handout. Generate both files and check the result.

Pictures, videos, diagrams, code and Markdown tables inside a Slide can use these controls without an `ll.Block` tag. They also work inside ordinary nested blocks. Formatting covers all matching items in the same Logseq block. Put two pictures in separate blocks if they need different settings.

## Size images and other media

Open **Image**, **Video** or **Diagram**. The first **Size** row controls the presentation. The second controls the document. Each row shows the fields that apply to its selection.

### On the slide

| Size | When to use it |
| --- | --- |
| **Fit** | Start at a preferred height and let the picture shrink to make room for text. This is the default. |
| **Fill** | Let the picture grow into empty space, up to the width of its column. |
| **Fixed** | Set a width, a height or both. With one dimension the other follows the picture's proportions. |
| **Original** | Start with the size in the file. |

For **Fit**, enter a **Preferred height** such as `300px` or `12em`. Suite Default starts at 500 px. **Minimum height** limits how far the picture can shrink. The default is 25% of the available content height in the Slide, row or column.

Pictures stay inside their columns. Use **Align** to place a narrow picture. If the Slide is still too full, the presentation reduces text and media together. [Preview can flag this](troubleshooting.md#the-slide-looks-too-small).

### In the PDF

| Size | What the handout shows |
| --- | --- |
| **Text width** | The image fills the text column up to **Maximum height**. Suite Default limits it to half the page body height. |
| **Original** | The file's original size up to the column width. |
| **Fixed** | The width and height you specify. |

For **Maximum height**, try `80mm` or a percentage of the page body height. A length without a unit uses `em`. For example, `18` becomes `18em`. Zero, `auto`, expressions and values with units stay as entered.

With **Fixed**, enter both width and height to see **Crop to fill**. Turn it on to fill the frame and trim the edges. Turn it off to keep the whole picture visible. The switch's menu can store either choice explicitly.

## Number a picture only in the handout

Keep the image visible in both outputs. A caption makes it a numbered figure in the output where you supply the caption.

1. In the image ribbon, choose **Set Caption per output**. An existing shared caption appears in both fields.
2. Enter a **Document figure caption**. Leave **Presentation figure caption** empty. If it already contains text, clear it and press **Enter** in the outline.
3. Save the caption before opening **References** to set a reference label or reference text.

<!-- Capture: caption-new. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Full view. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Two caption fields with the presentation field empty and text in the document field.](images/caption-by-output.png)

<figcaption>

*The slide keeps the image. Only the handout numbers it and prints the caption.*

</figcaption>
</figure>

**Before choosing Join**, copy any PDF caption you want to keep into the presentation field and save it. Joining uses the presentation text for both files. An empty presentation caption clears the document caption too.

Tables, videos and diagrams have a **Caption** group in their own tabs. The **Table** tab also separates **Structure**, **Dimensions** and **Images**. A tagged `ll.Block.Table` uses its existing editor. Code captions belong in **Code**. Look under **More** for other captions. Each output numbers its figures separately.

## Reuse a picture

Logseq stores a dropped or pasted file as an asset block. To show it again, link to that block from another Slide, for example `[A grid of squares]([[asset block]])`. The link text serves as alternative text. The new block can have its own size, cropping, border and caption.

If the original asset has a caption in either output, the link becomes a reference instead. It uses the figure reference text in outputs with a caption and an ordinary block reference elsewhere.

## Highlight code

1. Focus a code block inside a Slide and choose **Code formatting**.
2. Turn on **Line numbers**. In **Highlighted lines**, enter `1,3-5` for one highlight or `1-3|5-8` for two steps.
3. Press **Tab** to save. Generate and advance in Preview to see the highlight move.

Open **Size and presentation** or **Document options** for additional settings. Where a block contains different kinds of content, switch tabs to edit each kind.

## If the controls are missing

- Focus the block. When it has no local choices its formatting row can disappear as you move away. If inline controls are off, [open the inspector](ribbons.md#save-your-edits).
- Check that the block is inside a Slide. A link to a Slide, or placement under a Chapter alone, does not enable these controls. Ordinary headings, text and lists use Block settings for layout, appearance, visibility and animation.
- If the graph, block contents or position changed while editing, refresh and reopen the editor. Logseq keeps earlier settings. Inspect them in native properties or the existing tagged editor.
- If export fails for videos, Draw.io diagrams or SVGs, [check the conversion tools](troubleshooting.md#set-up-drawio-ffmpeg-and-chromium).
