# Create your own presentation and handout

Think of a question you’d like to ask your audience. You’ll put it on a slide, then add an explanation that readers can see in the PDF handout. Both come from the same Logseq page.

Use your own topic throughout or follow **Two dice**, the example in the screenshots. You can decide what to write as you go.

| What you’ll write | Two dice example |
| --- | --- |
| A title for the presentation | Two dice |
| A chapter heading for the first part of your talk | Predictions |
| A title for your first slide | Which sum is most likely? |
| A prompt for your audience | Roll two dice. Would you choose 6, 7 or 8? |
| An explanation for the handout | Seven has six possible pairs. Six and eight each have five. |

## Turn a Logseq page into a Lecture

Start in the [graph you connected to the desktop app](install.md#connect-the-desktop-app). In Lecturer, a **Lecture** holds your slides and the settings for both files. You’ll use tags to tell Lecturer which parts of your outline are chapters, slides and individual blocks.

The tags below use the standard `ll.` prefix. If your graph uses a different prefix, use it for all four tags.

1. In Logseq, open Search and type **your presentation title**. Choose the option to create a page with that name.
2. In the Logseq toolbar, open **Lecturer** and choose **Set page as Lecture**. This adds the installed Lecture tag to the page.

You can also tag the page by hand. Click the **page title** above the first bullet. At the end of the title, type a space and `#ll.Lec`. Select the existing **ll.Lecture** suggestion.

<!-- Capture: tag-search. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 770x265+29+78. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The title of a practice page with ll.Lecture highlighted above New tag ll.Lec.](images/lecture-tag.png)

<figcaption>

*Choose ll.Lecture from the list. “New tag” would create a separate tag.*

</figcaption>
</figure>

If you typed the tag, click outside the title. You should see **LECTURE** above your page title. If the tag was missing from the list, [check the graph and its setup](troubleshooting.md#my-lecture-is-missing).

3. The strip of settings above the Lecture is the **ribbon**. If it is closed, choose the pencil **Edit properties** beside the Lecture. The ribbon changes depending on what you select.
4. On the **Lecture** tab, check that **Outputs** shows **Both** and **Structure** shows **Chapters and slides**. Select the missing output if necessary. These choices save as you make them. Use the check mark to finish.

<!-- Capture: lecture-outputs. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Full view. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The Lecture ribbon above Two dice shows Both and Chapters and slides.](images/lecture-outputs.png)

<figcaption>

*The Lecture offers both outputs. Later you will choose which files to generate.*

</figcaption>
</figure>

## Put a question inside a Slide

Each bullet in Logseq is a block. Indentation tells Lecturer what belongs together. A Slide sits inside a Chapter, and the text you want to show sits inside the Slide.

1. **Name your first chapter.** In the first bullet, write a heading for this part of your talk. Move the pointer over the row and choose the tag symbol labelled **Chapter** on the right.
2. **Add a slide.** At the end of the chapter heading, press **Enter**, then **Tab**. Write your slide title. On that row, choose the tag symbol labelled **Slide**.
3. **Include the slide in both files.** Open the Slide’s pencil. If **Slide type** says **Title**, choose **Standard**. A Title Slide normally appears only on screen. Check that **Visibility** says **Always**, then use the check mark to finish.
4. **Ask your question.** At the end of the slide title, press **Enter**, then **Tab**. Write the prompt your audience should see. Leave it as ordinary text.
5. **Add your explanation.** Press **Enter** once so the new bullet lines up with the prompt. Write your answer or a short explanation. Hover over the answer and choose **Block** to give it its own ribbon. Leave the arrow beside **Block** for when you want [another type](ribbons.md#which-ribbon-do-i-need).

A small ring replaces the tag symbol while Logseq saves your **Chapter**, **Slide** or chosen Block type. If it changes to three dots after 30 seconds, the request is still pending. You can keep working on other blocks.

If a bullet is too far to the right, press **Shift+Tab** at the start of the line to move it back one level.

With **Flat slides**, choose **Slide** directly on a top-level bullet. Changing **Structure** leaves existing tags and indentation in place. If you have turned off inline controls, you can still type `#ll.Chapter`, `#ll.Slide` or `#ll.Block` and select the existing tag.

## Keep the answer in the handout

Open **Edit properties** beside the **answer**. In the Block ribbon, under **Visibility**, choose **Document only**. Wait for the choice to save and finish editing.

<!-- Capture: answer-visibility. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 645x68+0+0. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Visibility for the answer block is set to Document only.](images/answer-visibility.png)

<figcaption>

*Only the answer needs a special visibility setting. The question stays in both versions.*

</figcaption>
</figure>

Before switching programs, check your outline. The slide title should sit one level below the chapter heading. The prompt and answer should line up one level below the slide title.

<!-- Capture: outline. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 945x307+8+262. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Predictions contains the Standard Slide, with the question and the Document only answer indented under it.](images/question-outline.png)

<figcaption>

*In Two dice, the slide sits under Predictions. Only the answer is marked Document only.*

</figcaption>
</figure>

## Generate both files

1. Switch to **Logseq Lecturer**. On **Publish**, choose **Presentation** under **Lecture type**. If your title is missing, choose **Refresh**.
2. Check the box beside **your presentation title**. For this exercise, leave the other boxes unchecked so you can preview your slides.
3. Under **Outputs**, choose **Slides + PDF**.
4. Beside **Output folder**, choose **Change…** and select a folder for your files, or keep the suggested folder.

<!-- Capture: generate. Desktop fixture with the Practice example, c95f6da with streamline-desktop-preview-and-present, Lecturer 0.11.0, Linux, English, light, 96 DPI. Full view. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Publish shows Two dice checked, Slides + PDF selected and Generate at the bottom.](images/generate.png)

<figcaption>

*Two dice is checked. Choose Generate at the bottom right to create both files.*

</figcaption>
</figure>

5. Choose **Generate** or press **Ctrl+Enter**. Wait for the status line to report the result. If it reports a problem, [open the details](troubleshooting.md#read-and-resolve-export-problems).

## Compare the two versions

With your presentation still checked, choose **Preview**. Find your slide title in the [Preview window or browser](present.md#choose-where-preview-opens). You should see your prompt. The answer should stay hidden so your audience can think about the question.

<!-- Capture: deck. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Full view. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The generated slide asks whether to choose 6, 7 or 8. The answer is absent.](images/question-slide.png)

<figcaption>

*In the example, the audience sees the three choices and can make a prediction.*

</figcaption>
</figure>

Return to **Publish** in the desktop app and choose **Open PDF**. Find your chapter heading. Under the same slide title, you should now see both the prompt and your explanation.

<!-- Capture: pdf. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 800x198+83+354. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The PDF shows the question followed by the counts of six pairs for seven and five pairs each for six and eight.](images/answer-handout.png)

<figcaption>

*The handout explains why seven is the most likely sum.*

</figcaption>
</figure>

If your answer appears on screen, check that **Document only** is set on the answer block. If the question is missing, check the Slide type and the [visibility of the Slide and Chapter](ribbons.md#choose-where-content-appears). If you cannot open a file, [check the output and selection](troubleshooting.md).

## Try one edit

In Logseq, change a few words in your prompt. For example, change “Roll two dice” to “Roll two fair dice”. Generate **Slides + PDF** again. Check the slide and reopen the handout. Both should show your new wording. Only the handout should include the answer.

## Add your next slide

1. At the end of your answer, press **Enter**, then **Shift+Tab** once. Check that the new bullet lines up with your first slide title.
2. Write the next slide title and add `#ll.Slide`. In **Two dice**, you might ask “What happens if we roll 100 times?”
3. Press **Enter**, then **Tab** to add content inside the new Slide. Generate again and check that you can advance from the first slide to the second in **Preview**.

Next, [give a question a frame and a symbol](ribbons.md#try-a-change-and-undo-it) or [find your saved files](files.md).
