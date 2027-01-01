# Supported content

Lecturer reads the blocks and files saved in Logseq. It does not copy the Logseq preview. A diagram can work in the generated files even if its preview is missing in Logseq.

| Content | What to put in a Slide | What to expect |
| --- | --- | --- |
| Bermaid | A `{{renderer :bermaid, 445}}` block with Mermaid code underneath | [A static diagram in both outputs](#mermaid-and-bermaid). |
| Mermaid | A code block with language `mermaid`, or a Mermaid renderer with a code child | The same conversion as Bermaid. No renderer block is needed for a standalone code block. |
| Draw.io | A single-page `.drawio` file or a Logseq Draw.io renderer that points to the saved file | [Set up Draw.io Desktop 32.6.1](troubleshooting.md#set-up-drawio-ffmpeg-and-chromium) separately. The PDF shows the complete diagram and also needs Chrome or Chromium. |
| SVG | An SVG file with self-contained artwork | Scripts and external resources are not supported. HTML labels need Chromium for the PDF. |
| Pictures | PNG, JPEG, GIF or WebP files | The PDF uses a still image. |
| Video | MP4, WebM or MOV files | [FFmpeg](troubleshooting.md#set-up-drawio-ffmpeg-and-chromium) prepares a video for the presentation and a still image for the PDF. |
| Text and links | Markdown text, lists, headings and web links | Use ordinary blocks for content. A native block reference is a reference, not an embedded copy. |
| Tables | A Markdown table with a header and separator row | [Format the table](media.md) in its own block. |
| Code | Inline code, a native code block or a fenced block | Use `text` instead of `mermaid` to show the source as an example. |
| Math | A Logseq math block or a formula between `$` or `$$` delimiters | Use single delimiters for inline math and double delimiters for a separate formula. |
| Web pages | A [Browser Pane](browser-panes.md) or a Browser with several panes | Live tabs and splits in the slides. The PDF retains explanatory text and authored links. |
| Interactive components | A configured [app component](app-components.md) | Interaction is available in the presentation, not in the PDF. |

## Mermaid and Bermaid

Lecturer draws both formats locally with Pele 1.6.0, the engine used by Bermaid 0.6.0. Slides and PDFs use the same fixed colours, even if your Logseq theme changes. Generating these diagrams needs neither Node.js nor a browser. Viewers need no extra tools.

The **Linux AppImage** includes everything needed for these diagrams. The **Python wheel** includes Pele but needs [QuickJS-NG 0.19.0](https://github.com/quickjs-ng/quickjs/releases/tag/v0.19.0) on the computer that generates the files. Install the executable for your platform as `qjs` on `PATH`. Check that `qjs --version` prints `0.19.0` in the environment that starts Lecturer, then restart Lecturer.

For **Bermaid**, put the renderer on its own block inside a Slide. Indent a code block **one level** below it. This example shows the outline. The two dashes at the start of the blocks are Logseq bullets, not part of the code.

````text
- {{renderer :bermaid, 445}}
  - ```mermaid
    graph LR
    Start --> Finish
    ```
````

Generate the presentation and PDF. Both should show an arrow from **Start** to **Finish** without a separate code listing. The `445` sets the width in Logseq only. You can also use `{{renderer :bermaid}}`. Select the renderer block and use [Diagram size](media.md#size-images-and-other-media) to size the two outputs independently.

For **Mermaid**, keep just the code block, or keep the parent created by the Mermaid plugin, including its identifier and scale. Lecturer reads the visible, direct children of either renderer in order. Plain source lines also work. Keep notes, captions and other content out of the source blocks.

If conversion fails, check that the source is visible in the affected output. Try the example above to distinguish a setup problem from unsupported syntax. Pele may not support every feature of your Logseq plugin. Diagram links are inactive and external images are disabled. To preserve an exact preview, export it as a PNG and insert that instead.
