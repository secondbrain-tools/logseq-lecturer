# Make your first slides and handout

Ask a question on screen and give readers the answer in a PDF. You will write the question once. A setting on the answer controls who sees it.

Start in the [connected practice graph](install.md). The example uses the standard `ll.` prefix. If your graph uses a different prefix, use it for all four tags.

## Turn a Logseq page into a Lecture

1. In Logseq, open Search, type `Two dice` and choose the option to create a page with that name.
2. Click the **page title**. At the end, type a space and `#ll.Lec`. Select the existing **ll.Lecture** suggestion. Do this on the title itself, above the first bullet.

<!-- Capture: tag-search. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 770x265+29+78. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The title of a practice page with ll.Lecture highlighted above New tag ll.Lec.](images/lecture-tag.png)

<figcaption>

*The example shows the tag menu on a practice page. On Two dice, choose the same existing tag. Skip New tag.*

</figcaption>
</figure>

If the suggestion is missing, [check the graph and its setup](troubleshooting.md#my-lecture-is-missing). Click outside the title. Look for **LECTURE** above **Two dice**.

3. Choose the pencil **Edit properties** beside the Lecture. The strip of settings that opens is the **ribbon**. It changes depending on what you select.
4. On the **Lecture** tab, check that **Outputs** shows **Both** and **Structure** shows **Chapters and slides**. Select the missing output if necessary. These choices save as you make them. Use the check mark to finish.

<!-- Capture: lecture-outputs. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Full view. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The Lecture ribbon above Two dice shows Both and Chapters and slides.](images/lecture-outputs.png)

<figcaption>

*The Lecture offers both outputs. Later you will choose which files to generate.*

</figcaption>
</figure>

## Put a question inside a Slide

In Logseq, each bullet is a block. Press **Enter** at the end of a block to start the next one. Press **Tab** at the start of the new block to move it inside the preceding block. **Shift+Tab** moves it back out. To add a tag, type a space and `#` followed by the name, then select the existing suggestion.

1. In the first bullet, write **Predictions** and add `#ll.Chapter`.
2. Press **Enter**, then **Tab**. Write **Which sum is most likely?** and add `#ll.Slide`.
3. Open the Slide's pencil. Check **Slide type**. If it says **Title**, choose **Standard**. Check **Visibility** is **Always**. A Title Slide normally appears only on screen. Finish editing the ribbon.
4. At the end of the Slide text, press **Enter**, then **Tab**. Write **Roll two dice. Would you choose 6, 7 or 8?** Leave this as ordinary text.
5. Press **Enter** once. At the same level as the question, write **Seven has six possible pairs. Six and eight each have five.** Give this line the `#ll.Block` tag.

## Keep the answer in the handout

Open **Edit properties** beside the **answer**. In the Block ribbon, under **Visibility**, choose **Document only**. Wait for the choice to save and finish editing.

<!-- Capture: answer-visibility. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 645x68+0+0. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Visibility for the answer block is set to Document only.](images/answer-visibility.png)

<figcaption>

*Only the answer needs a special visibility setting. The question stays in both versions.*

</figcaption>
</figure>

Check the indentation before switching programs. **Predictions** contains one Slide. The Slide contains two blocks at the same level.

<!-- Capture: outline. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 945x307+8+262. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Predictions contains the Standard Slide, with the question and the Document only answer indented under it.](images/question-outline.png)

<figcaption>

*If the question also disappears from the slides, check the Visibility on the Slide and Chapter.*

</figcaption>
</figure>

## Generate both files

1. Switch to **Logseq Lecturer**. On **Publish**, choose **Presentation** under **Lecture type**. Check the box beside **Two dice**. If it is missing, choose **Refresh**.
2. Under **Outputs**, choose **Slides + PDF**.
3. Beside **Output folder**, choose **Change…** and select a folder for the lesson, or keep the suggested folder.

<!-- Capture: generate. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Full view. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Publish shows Two dice checked, Slides + PDF selected and Generate at the bottom.](images/generate.png)

<figcaption>

*Check the lesson and destination before creating the files.*

</figcaption>
</figure>

4. Choose **Generate** or press **Ctrl+Enter**. Wait for the status line to report the result. If it reports a problem, [open the details](troubleshooting.md#read-and-resolve-export-problems).

## Compare the two versions

With **Two dice** still checked, choose **Preview**. Find **Which sum is most likely?** in the browser.

<!-- Capture: deck. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Full view. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The generated slide asks whether to choose 6, 7 or 8. The answer is absent.](images/question-slide.png)

<figcaption>

*Give the audience time to make a prediction.*

</figcaption>
</figure>

Return to **Publish** in the desktop app and choose **Open PDF**. Find the same question under **Predictions**.

<!-- Capture: pdf. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 800x198+83+354. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The PDF shows the question followed by the counts of six pairs for seven and five pairs each for six and eight.](images/answer-handout.png)

<figcaption>

*The handout explains why seven is the most likely sum.*

</figcaption>
</figure>

If the question is missing, check the Slide type and the [visibility of the Slide and Chapter](ribbons.md#choose-where-content-appears). If you cannot open a file, [check the output and selection](troubleshooting.md).

## Try one edit

In Logseq, change “Roll two dice” to “Roll two fair dice”. Generate **Slides + PDF** again. Reopen the PDF and check the slide. Both should say “fair dice”. The answer should still appear only in the handout.

Next, [give a question a frame and a symbol](ribbons.md#try-a-change-and-undo-it), [find your saved files](files.md) or [try the interactive dice](demo.md#try-the-short-tour).
