# Reuse settings with a Design profile

A Design profile lets several Lectures share settings. Try it on a practice page first. You will make two blocks look different, then remove one choice so they match.

## Create and assign a DesignProfile

1. In Logseq, make a separate page called **Reusable card profile**. Give the page the `ll.DesignProfile` tag. A block outside the exported content also works.
2. Open its pencil and choose **Design › Default block view › Card**. In the inspector, save the choice explicitly. This changes the frame around text and leaves the template selection alone.
3. Open your practice Lecture. On **Design**, find **Design profile** and select **Choose**. In the inspector, select **Reusable card profile**, choose **Save** and wait for the inspector to refresh. You can also use Logseq's native reference field. The referenced item must carry the `ll.DesignProfile` tag.

<!-- Capture: design-profile. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 910x116+0+0. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The Lecture's Design tab shows Reusable card profile in Design profile.](images/design-profile.png)

<figcaption>

*The profile is now assigned. Generate the files to see which blocks use its settings.*

</figcaption>
</figure>

4. On a Slide without a closer Chapter or Lecture default, add two text blocks tagged `ll.Block`. Leave **View** and both output-specific choices unset on the first. On the second, select **Plain** for the shared View.
5. Generate both outputs. The first block should have a Card frame. The second keeps its local Plain choice.
6. On the second block, select the saved **Plain** choice again or use **Clear local value** in the inspector. Clear any output-specific choices too. Generate again. Both blocks should now have a frame.

To write the date the same way in all lectures, set **Date format** in the profile's **Design** tab, for example to the form `December 2026`. A Lecture that sets its own **Date format** keeps it.

You can select the same profile from several Lectures. Changes to that profile affect their eligible content on subsequent exports, unless a higher-priority setting wins. Existing generated outputs remain unchanged until regeneration.

### Put a logo on the Slides

A logo belongs to a DesignProfile, so every Lecture that uses the profile shows it. If your Lecture has no profile yet, create one first, as described above.

1. Paste the logo into a new block **directly under** the DesignProfile. The block holds this one image and nothing else.
2. Tag the block **`ll.DesignProfile.Logo`**, or choose **Logo** as its type in the Lecturer panel.
3. Generate the Lecture. The Title Slide shows the logo before its title, every other Slide shows it at the top right beside the Slide title, and the PDF shows it above its title.

Use the block's **Logo** tab to choose where it appears.

- Under **Use for**, choose **Title Slide** (also the PDF) or **Corner** (every other Slide). Without a value it is used for **All**.
- Under **Slides**, choose **Light** or **Dark**. A dark Slide is one whose text is lighter than its background, such as an inverse Slide.

For example, a profile holds the dark blue mark of the university without any setting, and below it a block with the white mark and **Slides** set to **Dark**. Inverse Slides then show the white mark and all others the blue one. If several logos fit, one for light or dark Slides comes before one for all Slides, then one for that place before one for all places, then the first in the outline.

A logo of the profile replaces the logo of the Theme. If no logo appears, check these three things.

- The Lecture refers to this profile.
- The block is directly under the profile. A Logo block inside a Lecture causes a problem.
- The Slide shows its **Decoration**.

A Logo block with two images, with other text or with content below it stops generation with a message that leads to the block.

To stop using the profile, clear the Lecture's **Design profile** reference and save. Other Lectures can still use the profile. Generate again to see which defaults now apply.

If the expected view does not appear, check local output-specific values first, then Shared values and closer Chapter/Lecture type defaults. Verify that the Lecture references the intended tagged profile, and regenerate. Do not remove profile data to troubleshoot a local override.

## Where a value comes from

For each property and output, Lecturer checks the applicable sources in this order. The first explicit applicable value wins.

| Priority | Source | Example |
| --- | --- | --- |
| 1 | Output-specific value on the element | Presentation View overrides its Shared View for presentations. |
| 2 | Shared value on the element | A local View applies where there is no local output-specific override. |
| 3 | Nearest declared Chapter default | Default block view supplies a style for eligible descendants. |
| 4 | Lecture default | Default slide layout, or a property explicitly allowed to use Lecture defaults. |
| 5 | The Lecture's referenced DesignProfile | Reusable type defaults and supported scoped settings. |
| 6 | Template settings, including contributions from its selected preset | Defaults provided by the selected output composition. |
| 7 | Lecturer settings and built-in fallback | Standard slide type, or opacity 1 if no higher source supplies a value. |

Only the sources declared for that property participate. A normal parent block's local View, Tone or Layout does not become a child default. Setting a parent to Card does not make every child a Card. Use an explicit **Default block view** on a Chapter, Lecture or DesignProfile for that purpose.

For example, set **Default block tone** to Question on a Chapter. Choose **Neutral** on a text Block to suppress the question mark there. Select the local Neutral again to remove the override. To show a key only in the PDF, choose **Set per output** for Tone and set the Document Tone to Solution. The Slide keeps the Chapter default.

**Default block view** and **Default block tone** apply to text blocks. A block in a table, such as the text of a cell or a row label, and a block that holds only a picture, video, diagram, code block or display formula keep Plain and Neutral unless they set their own **View** and **Tone**. Tables take **Default table view** instead.

**View** and **Tone** have defaults for each type of content. **Transition** and **Font scale** can use a Lecture or Design profile setting where supported. The Slide type does not come from a parent.

For [Visibility](ribbons.md#choose-where-content-appears), a saved choice takes priority over Template and Lecturer defaults. When none of these supplies a value, a Slide set to **Title** uses **Presentation only**, regardless of its position or style. Resetting Visibility restores this order of precedence. If you request only a document and the Title Slide has children, look for a warning. To include it in the document, select **Always** or **Document only** and check that the enclosing Chapter allows document output.

The field help describes supported values and input constraints.

## Start values are saved local values

In the plugin's **Start values** tab, choose what Lecturer should save when you apply a tag or request initialization. Changing a Start value leaves existing content alone.

For example, the first Slide may start as **Title**. The saved type stays on that Slide even after you change the Start value. Edit or reset the type on the Slide itself. With no saved type, the usual export default is **Standard**.

Logseq can also save a value when you add a tag. **Structure** works this way. Once stored, it counts as a local value. A Design profile supplies defaults each time you generate.

## Read the ribbon's default states

| Display | Meaning |
| --- | --- |
| **Standard** for Slide Type, without a local marker | Opening the ribbon shows the usual default without saving it. Template or Lecturer app configuration can still supply an unset value. |
| A concrete choice with a local marker | A stored override, including explicit Standard, No, zero or a stored Inherit. |
| **Design default** or **Use defaults** | Follow applicable defaults. This does not identify a particular profile or calculate the effective exported result. |
| **As Shared** | An output-specific View/Tone control currently has a local Shared value available to follow. |
| **Not set** | No local boolean value or optional reference. A missing boolean does not necessarily mean No. |
| **Choose…** | No local classification is selected. Export still checks the value. |
| **Standard** for Sources list style | The concrete source-list style. It differs from removing the local override to follow configured defaults. |
| A toggle, segment or pictogram with a dashed outline | The control shows the default. Opening it saves nothing. |
| A pressed toggle with a solid accent border | A stored local value that turns the setting on. For Title, Header, Footer and Decoration, on means shown. |
| A toggle with a solid accent border and a struck-through state | A stored local value that turns the setting off. For Title, Header, Footer and Decoration, off means hidden. |
| A toggle in a mixed state | No local value, and the fallback comes from a configured scope that the ribbon does not resolve. Its accessible description names the unset caption. |

If **Inherit** and an empty value have the same effect, the menu offers a single choice for following defaults. An older saved **Inherit** still counts as a local value. Select the saved choice again, choose **Reset**, or use **Clear local value** in the inspector to remove it. **None** and **Auto** are choices in their own right.

A text switch shows a check when on, an empty box when off and a dashed box when the default is unknown. Clicking a switch that follows a known default stores the opposite value. To keep the current value even if the default changes later, [use the switch menu](ribbons.md#read-and-reset-a-switch).

Rest the pointer on a field label or a control for two seconds to see its help. A symbol or alignment position shows its name first. On touch devices, press and hold. Help describes the usual default and allowed values. Generate both outputs to see the effect of your choices.
