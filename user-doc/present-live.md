# Present your slides

Before sharing your screen, choose [Present](present.md#choose-an-action) to check for edits and open the presentation window. To show a previously checked export, use **Present ▾ → Present existing slides**. Share only the presentation window. A separate live Preview can remain open on your own screen. Click an empty part of the slide to give it keyboard focus. Press **?** to see the shortcuts available in this presentation. Press **Escape** to close the list.

For a live demonstration, [check the services](presentation-services.md#control-a-demonstration), then [switch tabs, group pages and resize splits](browser-panes.md#present-and-rearrange).

For a live exercise, [apply Project steps from the desktop](project-steps.md#apply-a-step). Save edits you need to keep before replacing a copy or closing the session.

## Keyboard shortcuts

| Key | What it does |
| --- | --- |
| **Right Arrow** or **Space** | Reveal the next step or advance to the next slide. |
| **Left Arrow** | Go back one step or slide. |
| **F** | Enter full screen. |
| **B** | Blank the screen for a discussion. Press **B** again to resume. |
| **O** | Show an overview. Click a slide to jump to it or press **O** again to return. |
| **S** | [Open speaker view](#open-speaker-view) in a separate window. |
| **Q** | Turn the laser pointer on or off. |
| **R** | Draw one rectangle by dragging across the slide. |
| **C** | Clear the rectangles on the current slide or enlarged image. |
| `^` | Open the scale menu. |

If the arrow keys change a value in an interactive component, click an empty part of the slide. See [Navigate after using a Component](app-components.md#navigate-after-using-a-component) for editors and other controls that take keyboard input.

## Point out a detail

Press **Q** and move the mouse to point at a detail. Press **Q** again to hide the pointer.

To compare two details, press **R** and drag around the first one. Release the mouse, press **R** again and draw around the second. Both outlines stay visible until you press **C** to clear them.

### Enlarge an image

When the cursor turns into a magnifying glass, click the image to fit it to the window. You can point and draw here too. Click the image or the dark background, or press **Escape**, to return to the same step. This removes marks made on the enlarged image and keeps the ones you drew on the slide.

## Set up the presentation plugins

The **Suite Default** template includes the laser pointer (`laserpointer`), rectangle drawing (`rectdraw`) and scale menu (`scalemenu`). If a shortcut is missing from **?**, check **Composition** in the Lecture or Design profile. Review the [plugin selections and exclusions](app-components.md#manage-artifact-selections-in-logseq), save your changes and generate the slides again.

Before the audience arrives, try the slides on the projector. If the projection looks stretched, press `^` and adjust **X** for width or **Y** for height. Choose **Reset** to undo the scaling or **Close** to return to the slides.

## Add speaker notes in Logseq

1. Under a Slide, add a child block with a reminder such as “Take a vote before revealing the answer.”
2. Give the block the **Output Note** type. With the standard tag prefix, select the existing `#ll.Block.OutputNote` tag.
3. In the note’s ribbon, choose **Outputs** using the table below.
4. Generate the slides again. If you changed what readers will see, generate the PDF too.

| Where the note should appear | Select |
| --- | --- |
| Speaker view only | **Presentation** |
| Handout only | **Document** |
| Speaker view and handout | **Presentation** and **Document** |
| Logseq only | **No outputs** on its own |

Speaker notes travel with the exported HTML. Anyone with the presentation files can read them. Keep confidential information out of exported notes.

## Open speaker view

Open the generated presentation in a browser and press **S**. If the browser blocks the new window, allow pop-ups for this site and press **S** again.

![Speaker view with the current slide on the left and the upcoming slide, timer and speaker note on the right.](images/speaker-view.png)

*In the default layout, look below the timer for your reminder. The preview above the timer shows what comes next.*

Move speaker view to your own screen. **Share only the slide window** with the audience. Before you start, advance one slide from the speaker window and go back with **Left Arrow**. Check that the audience sees the slide and you can read your reminder.

If the reminder is missing, check that the note belongs to this Slide and that **Presentation** is selected in its **Outputs**. Regenerate and reopen the slides.
