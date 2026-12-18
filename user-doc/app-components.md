# Add interactive components

An **App Component** is a block that lets the audience try something on a Slide. In the PDF, readers see the explanation or picture you put inside that block. To try the finished example first, [open the short tour](demo.md#try-the-short-tour).

## Try the built-in demonstration App

Logseq Lecturer includes the App `lecturer-demo`. It needs no separate catalog
and no App Preset. Its three Components show one sampling experiment with dice
and share its state across Slides.

1. In the Lecture, open **Composition** in the Lecturer ribbon. Under
   **Apps**, choose **Add ID**, enter `lecturer-demo` and save.
   [Manage artifact selections in Logseq](#manage-artifact-selections-in-logseq)
   describes this list.
2. On each of three Slides, add a block and choose **App Component** as its **Block type**. Enter `lecturer-demo` as the
   **App ID** and one of the Component IDs from the table below.
3. Add a child block with a sentence or an image to each App Component. The
   PDF shows these children in place of the interactive view.
4. Generate the slides and PDF. Open **Preview**. Roll the dice on the first Slide, then
   open the other two. The histogram and the summary show the same samples.

| Component ID | Shows |
| --- | --- |
| `experiment-controls` | The number of dice from 1 to 3, **Roll**, **Roll 100**, **Automatic** and **Reset** |
| `experiment-histogram` | Select a bar to inspect a sum. Use **Counts** or **Shares** to change the scale. **Expected** adds the fair-dice curve and the difference from the observed result. |
| `experiment-summary` | The observed and the expected mean and standard deviation |

Each roll lands above its sum. As the tallest stack grows, the dice shrink
and eventually form coloured bands. The tray shows the latest roll, including the last roll of a batch. With reduced motion enabled, rolls appear in place.

The histogram starts with both overlays off. The **95% range** shows where
the count for each individual sum falls in at least 95% of fair runs of that
length. A single bar outside its range does not establish that the dice are unfair.
Use **Replay** or drag the slider to inspect the first part of the run. Each
histogram keeps its own selection and timeline. **Roll 100** in either view
adds new rolls to the shared experiment.

Each run holds up to 300 samples. The batch button shows the number of rolls
left when fewer than 100 remain. At 300, rolling stops. Select **Reset** to
start again. Changing the number of dice also clears the samples. **Automatic** adds samples
while the experiment is visible. Opening a histogram stops Automatic for replay. The experiment belongs
to one browser window. It starts empty when you open or reload the
Presentation, and a second window has its own experiment.

## Navigate after using a Component

After you click a button such as **Roll**, press **Right** or **Space** to
advance one step, or **Left** to go back. Press **Enter** to activate the
focused button again.

Text fields and selection controls keep their usual keys. For example, the
arrow keys change the number of dice while that choice has focus. Press
**Tab** to move to a button or click an empty part of the Slide to resume
navigation.

An App can reserve these keys for a particular Component, such as a code
editor. Press **Escape** to return to the Presentation. If the editor runs
in an embedded frame, click outside the frame instead.

## Choose what to print

Put the explanation or image directly inside the App Component. The outline and inspector identify these children as **Document fallback**.
Leave the App Component itself set to **Always** when both outputs should
include it. On each static child, use **Visibility → Document only** to show it
only in the PDF. Use **Always** to also make that child available as a Reveal
fallback when the interactive demo is unavailable.
For a plain child without Lecturer controls, apply the Lecturer Block type
to expose its Visibility setting.

## Use a local catalog

[Check Setup](updates.md#read-the-setup-status) if App Component is missing. To use the LLM or ANN examples, enable the local catalog in the desktop app. The App ID and Component ID must match the catalog exactly.

1. Select the App Preset in the Design profile or the Lecturer app.
2. Inside the Slide, add a block and select **App Component** as its **Block
   type**. Enter the **App ID** and **Component ID** exactly as listed by the app.
3. Add child blocks with a short explanation or an image if the demo needs a
   static equivalent. Generate and open the Reveal presentation to test the
   demo. Document output uses these child blocks as the static content.

| App Preset | App ID | Example Component ID |
| --- | --- | --- |
| `hs-esslingen-llm` | `llm-explainer` | `slide-architecture` |
| `standard-ann` | `ann-demonstrator` | `PhysicsPhase` |
| None. Add the App ID to **Apps**. | `lecturer-demo` | `experiment-histogram` |

The first two rows need the separate catalog. `lecturer-demo` is built in. See
[Try the built-in demonstration App](#try-the-built-in-demonstration-app).

To migrate an LLM slide, move the legacy `slot:` value into **Component ID**
and use `llm-explainer` for **App ID**. Replace the old slot markup with the
typed block in the same slide position. The Architecture demo uses checked-in
resources. Model-dependent demos need the local model and tokenizer named by
the app's model index and show their unavailable state when those files are
missing.

## Manage artifact selections in Logseq

In a Lecture or Design Profile, open **Composition** in the Lecturer
ribbon or inspector. Use **Add ID** and **Remove** to edit **Apps**,
**Plugins**, **Runtimes**, and their additional or excluded lists. Save to
apply your edits. **Inherit** clears the local value. **Use an empty list**
saves an explicit empty selection. Removing the last entry also saves an
empty list when you confirm the edit.

The **App ID** field suggests entries from the enclosing Lecture's
**Apps** list. When that list inherits, the suggestions come from the
referenced Design Profile. You can type IDs supplied through a preset.
The block shows a readable title such as **Slide architecture**, with
**App Component** below it.
Use the exact **Component ID** shown in the editor when checking the app's
manifest.

If the Lecturer app reports a missing app or unknown component, open the referenced
Logseq block and compare its IDs with the effective App Preset. Desktop
overrides can change which app is selected for the export.
