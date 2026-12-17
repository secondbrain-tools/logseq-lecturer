# Defaults and DesignProfiles

The Lecturer app distinguishes values stored on an element, export defaults, and Start values written when content is initialized. Clearing a local value lets the applicable export defaults take effect. It does not delete the referenced profile or alter other elements.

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

View/Tone have type-specific defaults; properties such as Transition and Font scale can use supported Lecture or DesignProfile defaults. Slide Type has no ordinary ancestor-type inheritance. A Title Slide with no applicable Visibility value defaults to Presentation only; other content defaults to Always. In a Lecture that generates only a Document, such a Title Slide is printed nowhere, so generation reports a warning for it when it has child blocks. A local choice or applicable configured default takes precedence, and reset removes the local choice. Visibility likewise does not inherit a parent's visibility as its own value, although an excluded ancestor still excludes its branch from export. A disabled Lecture output also remains disabled.

The field help describes supported values and input constraints.

## Create and assign a DesignProfile

Use a disposable lecture to try this procedure before changing a profile already used by other lectures.

1. Create a page or block in Logseq and tag it **`ll.DesignProfile`**. Give it a recognizable name, such as **Reusable card profile**. Keep it outside the Lecture's exported content; a separate page or sibling block is convenient.
2. Open its Lecturer editor. In **Design**, set **Default block view** to **Card**. Save explicitly if using the inspector. Theme and Composition have separate tasks; setting Default block view does not select a new template.
3. Open the target Lecture's editor. In **Design**, at **Design profile**, choose **Choose**. Select the profile in the inspector's reference picker and press **Save**. Wait for the inspector to refresh before continuing. The native Logseq Design profile reference field is also available. The reference must point to an element tagged `ll.DesignProfile`.
4. Add a Slide containing two `ll.Block` elements. Leave View and both output-specific View fields unset on the first. On the second, choose **Plain** for its Shared View.
5. Generate the lecture in the Lecturer app. With no closer Chapter/Lecture type default, the first block uses the profile's Card view. The second uses its local Plain override. Inspect the committed presentation; a property selection alone is not an export preview.
6. Reset the second block's View by choosing **Design default**, or use **Clear local value** in the inspector. Remove any output-specific override too if one was authored. Generate again: both blocks now use the profile's Card view.

To write the date the same way in all lectures, set **Date format** in the profile's **Design** tab, for example to the form `December 2026`. A Lecture that sets its own **Date format** keeps it.

You can select the same profile from several Lectures. Changes to that profile affect their eligible content on subsequent exports, unless a higher-priority setting wins. Existing generated outputs remain unchanged until regeneration.

### Put a logo on the Slides

A logo belongs to a DesignProfile, so every Lecture that uses the profile shows it. If your Lecture has no profile yet, create one first, as described above.

1. Paste the logo into a new block **directly under** the DesignProfile. The block holds this one image and nothing else.
2. Tag the block **`ll.DesignProfile.Logo`**, or choose **Logo** as its type in the Lecturer panel.
3. Generate the Lecture. The Title Slide shows the logo before its title, every other Slide shows it at the top right beside the Slide title, and the PDF shows it above its title.

Two settings in the block's **Logo** tab limit where the logo appears:

- **Use for:** **Title Slide** (also the PDF) or **Corner** (every other Slide). Without a value it is used for **All**.
- **Slides:** **Light** or **Dark**. A dark Slide is one whose text is lighter than its background, such as an inverse Slide.

For example, a profile holds the dark blue mark of the university without any setting, and below it a block with the white mark and **Slides** set to **Dark**. Inverse Slides then show the white mark and all others the blue one. If several logos fit, one for light or dark Slides comes before one for all Slides, then one for that place before one for all places, then the first in the outline.

A logo of the profile replaces the logo of the Theme. If no logo appears, check that:

- the Lecture refers to this profile;
- the block is directly under the profile, not inside another block or a Slide (the Lecturer app reports a Logo block inside a Lecture);
- the Slide shows its **Decoration**.

A Logo block with two images, with other text or with content below it stops generation with a message that leads to the block.

To stop using the profile, clear the Lecture's **Design profile** reference and save. The profile and its configured defaults remain in the graph; other Lectures that reference it keep their reference. Clearing the reference resumes the remaining applicable default sources rather than forcing Plain or another fixed value.

If the expected view does not appear, check local output-specific values first, then Shared values and closer Chapter/Lecture type defaults. Verify that the Lecture references the intended tagged profile, and regenerate. Do not remove profile data to troubleshoot a local override.

## Start values are saved local values

The extension's **Start values** settings configure initialization for this graph and plugin installation. They can supply values when Lecturer tags are added or when initialization is explicitly requested. Existing content is not backfilled when a Start value changes.

For example, a confirmed first Slide can be initialized as **Title**. This writes a local Slide Type. Its Title value remains even though the normal export fallback for an unset Slide Type is **Standard**. Changing the Start value later does not change that Slide; edit or reset its local type deliberately.

Logseq also has native property defaults. Structure currently uses this mechanism; Logseq may materialize its value before the extension handles the tag. Once a value is stored locally, export treats it as local authored data. It is separate from a DesignProfile's live export defaults.

## Read the ribbon's default states

| Display | Meaning |
| --- | --- |
| **Standard** for Slide Type, without a local marker | Normal fallback display; opening writes nothing. Template or Lecturer app configuration can still supply an unset value. |
| A concrete choice with a local marker | A stored override, including explicit Standard, No, zero or a stored Inherit. |
| **Design default** or **Use defaults** | Follow applicable defaults. This does not identify a particular profile or calculate the effective exported result. |
| **As Shared** | An output-specific View/Tone control currently has a local Shared value available to follow. |
| **Not set** | No local boolean value or optional reference. A missing boolean does not necessarily mean No. |
| **Choose…** | No local classification selected; export validation still applies. |
| **Standard** for Sources list style | The concrete source-list style. It differs from removing the local override to follow configured defaults. |
| A toggle, segment or pictogram with a dashed outline | No local value; the control shows the normal fallback. Opening writes nothing. |
| A pressed toggle with a solid accent border | A stored local value that turns the setting on. For Title, Header, Footer and Decoration, on means shown. |
| A toggle with a solid accent border and a struck-through state | A stored local value that turns the setting off. For Title, Header, Footer and Decoration, off means hidden. |
| A toggle in a mixed state | No local value, and the fallback comes from a configured scope that the ribbon does not resolve. Its accessible description names the unset caption. |

Where missing and Inherit have equivalent behavior, the menu offers one follow-defaults entry. Existing stored Inherit values remain local and are not rewritten on opening; a segmented control shows them as a local chip. Clicking the stored choice again, **Reset**, or **Clear local value** in the inspector, deliberately removes that stored value. Concrete None and Auto choices retain their own meanings.

A text toggle shows its state in a small box: filled with a check when on, empty when off, dashed while the applicable default is not known. Clicking a toggle without a local value stores the opposite of its fallback. To store the fallback value itself, for example to keep the footer shown even if a profile later hides it, open the toggle's menu with a right click, the context menu key or Shift+F10 and choose the value. The menu also offers **Reset to default**.

For a list or text field, rest the pointer on its label or icon for two seconds to see its help. For a toggle, segment, pictogram, Tone symbol or alignment position, rest the pointer on the control itself: the help appears after two seconds, and a pictogram, Tone symbol or alignment position shows its name after half a second first. Help never covers the setting's name, its group title or the tabs. On touch devices, long-press the control. Help explains the normal fallback and input constraints; stored-value markers describe authored state. Neither the marker nor the default label is a complete effective-source preview. Generate and inspect the output to confirm the result.
