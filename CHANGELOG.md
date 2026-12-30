# Logseq Lecturer

## 0.11.0

Auto Generate can now show updated slides in Preview while the PDF is still being built. Lecturer also does less work when you type or move ordinary paragraphs in Logseq.

### Editing and Preview

- Lecturer skips repeated checks for unrelated blocks and groups updates while you scroll.
- Fixed a desktop freeze when opening Preview after Auto Generate had already created the same slides.
- Compatible text edits update the current slide in place. Changes to slide structure still reload the deck.
- When repeated edits interrupt generation, the app spaces out automatic retries. The final update can take a little longer.
- Auto Generate picks up rapid template edits, including edits that leave the file size unchanged.
- Only one app window watches the same Lecture in the same output location at a time. Clearing the last selection releases the Lecture once the current export finishes.

### Presenting

- Press **S** in the browser to see the upcoming slide, timer and speaker notes in a separate window. Share only the slide window. Anyone with the exported HTML can read the notes.
- Click a zoomable image to enlarge it. Use the laser pointer or draw rectangles on the enlarged image, then press **Escape** to return to the same step.

### Known editing issue

- Logseq can lose text typed immediately after Tab or Shift+Tab, even with Lecturer disabled. Wait for the block to settle and check the text in Logseq before relying on Preview or an export.

## 0.10.0

Turn one Logseq outline into interactive HTML slides and printable PDF handouts. Choose what appears on screen and what goes into the handout.

### Licenses and source code

- Browse third-party licenses offline in the desktop app.
- Reuse project-owned templates and export resources under MIT. The app and plugin remain under GPL-3.0-only.
- Find the app, plugin and AppImage launcher sources in `corresponding-source.tar.xz`.
