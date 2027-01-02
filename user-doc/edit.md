# Edit slides and blocks

Open the pencil beside the item you want to change. If the controls look unfamiliar, [start with the ribbons](ribbons.md). Make one change at a time and generate again to check the result.

For a website, a coding demonstration or a set of tabs, [prepare Browser Panes](browser-panes.md).

For a coding exercise, [set up a Project across four Slides](project-steps.md#set-up-four-slides).

## Arrange two items side by side

**After moving a block with Tab or Shift+Tab, let it settle before you continue typing.** Check that the first characters stay visible. In Logseq DB 2.0.2 and 2.0.4, characters typed immediately after a move sometimes disappeared even with no plugins installed. If text is missing, [check the block in Logseq](troubleshooting.md#my-changes-are-missing) first.

1. Put two blocks directly inside a Slide. Keep them at the same indentation level.
2. Open the Slide's **Slide** tab and choose **Columns** under **Layout**. For a Group, use its **Layout** tab instead.
3. Open **Layout options**. Choose a **Gap** and a **Track ratio**, such as **1 : 2** for a wider second column.
4. To print the items one below the other, turn on **Linear in document**.

<!-- Capture: layout-fixed. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Full view. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Columns selected for the Slide with Linear in document switched on.](images/layout-by-output.png)

<figcaption>

*The audience sees two columns. The handout keeps the reading order of the outline.*

</figcaption>
</figure>

**Rows**, **Top and bottom** and **Centered stack** always print in a single flow. Their icons have a corner mark. **Linear in document** stays on and appears dimmed. Choosing a layout that both outputs support can change both.

Use **Align** to set horizontal and vertical placement in one click. The adjacent buttons stretch the width or height. To adjust the space outside a block, use **Design › Spacing › Margin**. **Padding** changes space inside it. Open **Margin sides** or **Padding sides** for individual edges.

## Reveal a hint

Give the hint block the `ll.Block` tag. In its **Animation** tab, choose **Fade in** under **Reveal effect**. Generate the slides, open **Preview** and advance one step. The hint appears. **Immediate** shows it from the start. In the PDF, eligible text appears without animation.

To change how one Slide replaces the previous one, use the Slide's **Animation › Transition**. Set a common transition for the lesson under **Design** on the Lecture. The Slide's **Sequence** settings control a series of steps within that Slide.

## Add a date, author and subtitle

On the Lecture, open **Lecture**. Fill in **Author** and **Subtitle** under **Title page**. Choose how to show a date.

| Date option | Result |
| --- | --- |
| **Auto** | Use the date when you generate the files. |
| **Date** | Use the date you enter beside the control. |
| **Text** | Print your wording as entered, such as “Spring term”. |
| **None** | Omit the date. |

**Date format** shows six examples using today's date. It applies to automatic and entered dates in the slides and PDF. Without a local choice, the Lecture follows the Design profile, then the template. Suite Default uses day, month and year, for example `14.12.2026`.

## Fill the footer of the Slides

In the Lecture's **Design › Footer** group, enter text in **Left**, **Center** or **Right**. Combine words with the placeholders below. For example, type `{slide} of {slides}` on the right to show “3 of 12”.

| Placeholder | Shows |
| --- | --- |
| `{title}` | The title of the Lecture |
| `{subtitle}` | The subtitle |
| `{author}` | The author |
| `{date}` | The date, written in the **Date format** |
| `{chapter}` | The number and title of the Chapter that holds the Slide. Nothing on a Slide before the first Chapter |
| `{slide}` | The number of the Slide in the generated deck |
| `{slides}` | The number of Slides in the generated deck |

Leave a field empty to follow the Design profile, then the template. Suite Default normally shows the date, title and Slide count. Type `{none}` on its own to leave that part blank. A misspelling such as `{autor}` appears as typed and the app reports it. Only the presentation uses these footers.

To hide the footer on a single Slide, turn off **Footer** under **Slide › Show** on that Slide. [Reset the switch](ribbons.md#read-and-reset-a-switch) to follow the default again.

## Set the background of a Slide

Choose one background. A Slide with both a colour and a background block cannot be generated.

- For a colour, open **Design › Background and frame** on the Slide. Enter a **Background color** such as `#e9c46a`. Adjust **Opacity** to lighten the colour.
- For an image or video, clear the background colour first. Add the media inside the Slide, give its block the **Slide background** type (`ll.Slide.Background`) and set its fit, position and opacity there.

Older Slides may store a picture address directly in the colour field. The picture no longer appears. Look for the retired value notice and add a background block before removing the old address in Logseq's property editor. The [command line check](command-line.md#check-without-writing) also reports affected Slides.

## Show a Slide in inverse colours

For light text on a dark photo, choose **Design › Background and frame › Variant › Inverse** on the Slide. Text and background colours swap. Titles, links, tables, formulas, callouts and the footer follow. Images, diagrams and code keep their colours. Give a dark line drawing a light **Block surface** if needed.

- For the whole presentation, set **Variant** on the Lecture or Design profile under **Design**. Choose **Standard** on individual exceptions.
- For [Chapter openings](presentation-contents.md), set **Variant** under **Contents › Presentation chapter-start slide** on the Lecture, profile or Chapter. An unset opening follows the Lecture.

The PDF keeps its colours. Slide type, Title slide style, View and Tone remain separate choices. If a template lacks an inverse version, the app reports it and uses standard colours.

## Cite a source

Create a page or block for the work you want to cite and give it the **Source** type. Enter the bibliographic details in its ribbon. In the text of your Slide, link to that page or block.

Use the Lecture's **Sources** tab to choose the citation and bibliography settings. To place a reference list yourself, add a **Bibliography** block and choose the Slide, Chapter or whole Lecture as its scope. Generate again and check that the cited work appears in the list.

## Match a problem to a Slide

Look for **S1**, **S2** and so on beside the Slide type. These **Slide references** follow the outline and include Slides hidden from an output. A Chapter with an automatic opening can take a number too. If the opening follows S5, it receives S6 and the next authored Slide is S7.

Moving a Slide or changing a Chapter opening can change later references. Generate again to update [problem locations](troubleshooting.md#read-and-resolve-export-problems). The footer counts the slides actually generated, so its numbers can differ. Turn off **Show slide references** in the plugin settings to hide the labels in Logseq.

## Check older settings

Expand a notice such as **1 retired value stored** to see a setting that the editor no longer offers. It stays in the graph and is ignored during export. Review [the update guidance](updates.md) before removing a stored value in Logseq's property editor.
