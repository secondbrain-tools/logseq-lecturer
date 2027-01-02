# Find your way around the ribbons

A **ribbon** is the strip of settings above the item you are editing in Logseq. Its tabs change with the item. To change the whole lesson, open the Lecture. To move pictures on one Slide, open that Slide. To style a single paragraph, open its Block.

## Open the settings

In Logseq, find a Slide in [your presentation](first-lecture.md). In the **Two dice** example, this is **Which sum is most likely?** Choose the pencil **Edit properties** beside your Slide. If the ribbon is already open, start with the heading.

<!-- Capture: slide-ribbon. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Full view. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Slide settings showing the Standard type, Visibility and the Slide, Design, Animation and More tabs.](images/slide-ribbon.png)

<figcaption>

*The first line identifies the Slide. The selected tab shows how its content is arranged.*

</figcaption>
</figure>

1. **Check the heading.** Beside **Slide type** you can choose **Standard** or **Title**. **Visibility** controls where the Slide can appear.
2. **Choose a tab.** The **Slide** tab controls the arrangement of the Slide. **Design** changes its appearance. **Animation** controls movement. **More** includes less frequently used settings.
3. **Find a group.** In **Slide**, use **Layout** to arrange the blocks, **Show** to switch elements such as the footer on or off, and **Align** to place the content.
4. **Open details when needed.** For example, choose **Columns** and open **Layout options** to set the gap. Press **Escape** to close the details. This keeps any unfinished edits.

The check mark **Finish editing** returns to the compact view. If it says **Save changes and close**, check your edits before you choose it.

### Find a setting by name

Choose the plus button **Find a field…** and type `footer`. Select **Hide footer** to reach the **Footer** switch in **Show**. The switch tells you whether the footer is visible. Search can also show inactive fields and explain when they become available. Searching leaves your settings unchanged.

<!-- Capture: search. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 852x252+38+341. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The field search with footer entered and the matching control listed.](images/find-field.png)

<figcaption>

*Select a search result to reach a control even when its tab is out of view.*

</figcaption>
</figure>

On a narrow window, **…** opens **More tabs**. This menu lists the tabs that do not fit. The **More** tab itself contains settings, including page breaks.

Rest the pointer on an icon for its name and help. On a touch screen, press and hold. Use the arrow keys to move through a group of choices, **Home** or **End** to reach the ends, and **Tab** to move on.

## Which ribbon do I need?

| What you want to change | Select | Where to look |
| --- | --- | --- |
| Slides, handout or both | Lecture | **Lecture › Outputs** and [the desktop export choice](first-lecture.md#generate-both-files) |
| The date, author or subtitle | Lecture | **Lecture › Date** or [Title page](edit.md#add-a-date-author-and-subtitle) |
| A design for several lessons | Lecture | **Design › Design profile** and [reusable defaults](defaults.md) |
| PDF columns and numbered headings | Lecture | [Document](handout.md) |
| A list of Chapters or Slides | Lecture or Chapter | [Contents](presentation-contents.md) |
| References or an interactive activity | Lecture | [Sources](edit.md#cite-a-source) or [Composition](app-components.md) |
| The layout of a Slide or a Group | Slide or Group | **Slide** for the Slide, **Layout** for the Group. See [columns and alignment](edit.md#arrange-two-items-side-by-side). |
| The background of one Slide | Slide | [Design › Background and frame](edit.md#set-the-background-of-a-slide) |
| A paragraph's appearance | Text Block | **Design › View and tone**, **Text** or **Spacing** |
| When a hint appears | Hint Block | [Animation › Reveal effect](edit.md#reveal-a-hint) |
| Captions, sizing or line numbers | The block containing the item | [Image, Video, Diagram, Table or Code](media.md) |
| A break in the handout | Slide or eligible Block | [More › Page flow](handout.md#set-text-columns-and-wide-elements-in-a-pdf) |

Plain text needs no tag. To give a paragraph its own ribbon, hover over its row or move keyboard focus to it. Directly under a Slide or inside a Group on that Slide, you have two ways to tag a row.

- Choose **Block** for ordinary text. The ribbon calls this type **Text**.
- Open the arrow beside **Block** to choose a type such as **Quote** or **Table** directly. **More types…** holds the remaining choices, including **Bibliography**. Use the arrow keys to move, **Enter** to choose and **Escape** to go back or close the menu.

For [live web pages](browser-panes.md), choose **Browser Pane** for one page or **Browser** for several tabs. Inside a Browser, even within a Group, the main action becomes **Browser Pane**. The arrow also offers **Group**.

The menu shows types installed in your graph. If the usual action is missing, **Choose type** opens the available choices. A single available default needs no arrow. After tagging, use **Block type** in the ribbon to change your choice.

A picture or code block inside a Slide can use [content formatting](media.md) without a tag. Under ordinary paragraphs or with inline controls turned off, you can still type `#ll.Block` and select the tag. Use your graph's prefix if it differs from `ll.`.

## Try a change and undo it

1. Create a bullet called **What do you predict?** directly under a practice Slide. Choose **Block** on its row.
2. Open the block's pencil and choose **Design**.
3. Under **View**, choose **Card** to give the question a frame.
4. Under **Tone**, choose **Question**. Look for the circled question mark or move between symbols with the arrow keys and press **Space**. Check the name beside the symbol.

<!-- Capture: block-question. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 646x192+0+0. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Text Block with Card selected under View and Question selected under Tone.](images/block-question.png)

<figcaption>

*View sets the frame. Tone gives the text a meaning that the Theme can show with a symbol.*

</figcaption>
</figure>

Generate both versions. With Suite Default, look for the question symbol beside the text. To remove your choice in the outline, select the stored **Question** again. The Block now follows its applicable default. Do the same for **Card** to remove the frame you set.

The first row of Tone symbols includes Neutral, Info, Success, Warning, Danger, Important and Tip. The second includes Question, Exercise, Solution, Definition, Example and Summary. Choose **Neutral** to keep a particular Block unmarked even when its Chapter specifies a tone.

## Read and reset a switch

In a Slide ribbon, look at **Show › Footer**. A switch can follow a default or have a choice saved directly on this Slide. That saved choice is called a *local value*.

<!-- Capture: footer-default. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 42x34+149+122. -->
<!-- Capture: footer-on. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 42x34+149+122. -->
<!-- Capture: footer-off. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 42x34+149+122. -->
| Footer control | What happens on this Slide |
| --- | --- |
| ![Footer with a dashed outline](images/footer-default.png) | **Follow the default.** No local choice is stored. |
| ![Footer with a solid outline](images/footer-on.png) | **Show.** The footer stays on even if the default changes. |
| ![Footer with a line through it](images/footer-off.png) | **Hide.** This Slide hides its footer. |

Click a switch to change its current state. To store an explicit choice, right-click the switch or focus it and press **Shift+F10**. The menu also offers **Reset to default**. Reset removes the local choice. It leaves the [Design profile](defaults.md#where-a-value-comes-from) unchanged.

## Choose where content appears

The Lecture's **Outputs** determine which files you can make. A Chapter, Slide or Block uses **Visibility** to choose where that item belongs.

| Choice | Example |
| --- | --- |
| **Always** | Include a question in both enabled outputs. |
| **Presentation only** | Show a prompt on screen and leave it out of the PDF. |
| **Document only** | Print the worked solution in the handout. |
| **Hidden** | Keep a draft in Logseq and leave it out of both outputs. |

When you set **Slide type** to **Title**, the usual **Visibility** is **Presentation only**. The PDF uses the Lecture title and leaves out the entire Title Slide, including its subtitle and images. Other Slides normally use **Always**.

To include the Title Slide in both outputs, select **Always** in its outline ribbon. Select the saved **Always** again to remove the override. Changing **Slide type** leaves any saved Visibility in place.

Check both files after generating. [Configured defaults](defaults.md#where-a-value-comes-from) can affect an unset choice. A hidden Chapter excludes its Slides even if a Slide says **Always**.

If an older Lecture shows a visibility restriction, choose **Inspect native fields** in the outline and review the existing value in Logseq before resetting it. Opening the fields leaves the value unchanged.

### Give the two outputs different settings

**Layout**, **View**, **Tone**, **Caption** and **Bullets** can share a setting. A screen or document symbol marks an output-specific control.

1. Choose **Set per output** beside the setting. Opening the two controls leaves the saved values unchanged.
2. Change the value for one output. For example, give an answer the **Solution** tone in the PDF.
3. Generate both outputs and compare them.

**Before choosing Join**, check which value it will keep. **Join** uses the presentation value for both outputs. Copy any document text you need first. An empty presentation caption will clear the document caption too. See [separate captions](media.md#number-a-picture-only-in-the-handout).

## Save your edits

In the outline, selecting a choice starts a save. Wait for it to finish before changing the next field. For a text field, press **Tab** or click another control. In the outline you can also press **Enter** for a single line or **Ctrl+Enter** (**Command+Enter** on Mac keyboards) for several lines.

To open the **inspector**, right-click a block's bullet and choose **Lecturer: type and properties**. This also works when inline controls are off. In **Selected node**, check the block text before editing.

<!-- Capture: inspector-choice. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 836x381+68+117. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The Selected node inspector with a Visibility choice and its Save button.](images/inspector-save.png)

<figcaption>

*For a choice in the inspector, use Save beside the field or Save changes for the pending edits.*

</figcaption>
</figure>

- In the inspector, ordinary text can also save when you press **Tab** or click another field. Wait for the save to finish.
- **Apply type** changes the Block's actual tag. Check the selected type first.
- Save the **Apps**, **Plugins** and **Runtimes** lists explicitly. A preset preview needs confirmation too.
- If a save fails, keep the draft. Check the property in Logseq. If someone changed it, copy any text you want to keep, discard the stale draft, refresh and re-enter your change.

Next, [arrange content and edit individual slides](edit.md) or [generate the lesson](present.md).
