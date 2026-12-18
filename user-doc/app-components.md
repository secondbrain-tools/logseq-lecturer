# Add interactive components

Use an **App Component** block to put a live chart, a simulation or a quiz on a Slide. The web component comes from an App developed outside Logseq. You can use an existing App without writing code, or [build your own](#build-your-own-app).

In Logseq you choose the App and the component by ID. The desktop app bundles the selected files when you generate the Presentation. The first time the block becomes visible, the Presentation asks the App to mount the component in the space reserved for it. You decide what readers see in the PDF.

## Place a component on a Slide

1. **Find the two IDs.** Use the App’s instructions or its `manifest.yaml`. The top-level `id` identifies the App. Each entry under `components.ids` identifies a view it can display. For an example that comes with Lecturer, [try the dice App](#try-the-built-in-demonstration-app).
2. **Make the App available.** For an external App, add its [catalog folder](#use-a-local-catalog) in the desktop app. Skip this step for built-in Apps.
3. **Select the App for the Lecture.** In the Lecturer ribbon for the Lecture or its Design profile, open **Composition → Apps → Add ID**, enter the App ID and save. If an App Preset already selects it, you can use that preset instead.
4. **Place the view.** Inside a Slide, add a block and choose **App Component** as its **Block type**. Enter the exact **App ID** and **Component ID**. Save the block. You can place another view from the same App on a later Slide.
5. **Add a print version.** Under the block, add a picture, an explanation or an exercise. [Choose what to print](#choose-what-to-print) to control where these children appear.
6. **Check both outputs.** Generate **Slides + PDF**. In [Preview](present.md), interact with the component, advance and return. Open the PDF and check that the printed version makes sense on its own. Regenerate after changing the App files.

If **App Component** is missing, [check Setup](updates.md#read-the-setup-status). If generation reports a missing App or an unknown component, check the selected catalog, [App selection](#manage-artifact-selections-in-logseq) and both IDs, including capital letters. Enter IDs in the block. Keep JavaScript, HTML and file paths in the App.

## Choose what to print

Put the explanation or image directly inside the App Component. The outline and inspector identify these children as **Document fallback**.
Leave the App Component itself set to **Always** when both outputs should
include it. On each static child, use **Visibility → Document only** to show it
only in the PDF. Use **Always** to also make that child available as a Reveal
fallback when the interactive demo is unavailable.
For a plain child without Lecturer controls, apply the Lecturer Block type
to expose its Visibility setting.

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

## Use a local catalog

Only add Apps you trust. Their JavaScript runs in the Presentation. In **Settings › Templates**, add the folder that contains `apps/`. For example, if the manifest is `my-catalog/apps/quick-check/manifest.yaml`, select `my-catalog`. Leave **Use only custom directories** off to keep the built-in catalog available.

The separate catalog in `apps/lecturer-app/template-modules/` supplies these examples. Choose the App Preset in the Design profile or the desktop app, then use the two IDs on your Slide.

| App Preset | App ID | Example Component ID |
| --- | --- | --- |
| `hs-esslingen-llm` | `llm-explainer` | `slide-architecture` |
| `standard-ann` | `ann-demonstrator` | `PhysicsPhase` |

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
manifest. Desktop overrides can change which App the export uses.

## Build your own App

If you write JavaScript, try a button that reveals an answer. Create a catalog folder with an `apps/quick-check/` subfolder. Save the following two files there.

**`manifest.yaml`** declares one view and lists the file to include in the Presentation.

```yaml
id: quick-check
type: app
name: Quick check
template-mode: augment
output-root: apps/quick-check
outputs: [presentation]
components:
  version: 1
  entry: include.js
  ids: [answer]
include-paths: [include.js]
```

**`include.js`** receives a host element for each placement. The button and its state belong to that placement.

```js
export function mountComponent({ host }) {
  const button = document.createElement('button');
  button.textContent = 'What is 6 × 7?';
  button.onclick = () => { button.textContent = '42'; };
  host.replaceChildren(button);
  return { dispose() { button.remove(); } };
}
```

[Place the component](#place-a-component-on-a-slide) using App ID `quick-check` and Component ID `answer`. Add “6 × 7 = 42” as a child. In Preview, click the question to reveal **42**. The handout shows the answer directly.

For multiple views, use `componentId` to choose which one to mount. An App can share data between placements and pause work when a view is hidden. See the [browser interface](https://github.com/secondbrain-tools/logseq-lecturer/blob/main/apps/lecturer-app/MODULAR_TEMPLATES.md#declare-a-native-app-component) and the [dice App source](https://github.com/secondbrain-tools/logseq-lecturer/tree/main/template-modules/apps/lecturer-demo).

## Try the built-in demonstration App

[Open the standalone dice App](https://logseq-lecturer.pages.dev/examples/dice/) and press **Roll 100**. Switch to **Histogram**, then **Summary**. Each view shows the same 100 rolls. Expand **How the components mount** to see how the page switches views in one host. The [short tour](demo.md#try-the-short-tour) places them on separate Slides.

To use these views in your own Lecture, follow [Place a component on a Slide](#place-a-component-on-a-slide) with App ID `lecturer-demo`. The built-in catalog supplies this App. It needs no App Preset.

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
