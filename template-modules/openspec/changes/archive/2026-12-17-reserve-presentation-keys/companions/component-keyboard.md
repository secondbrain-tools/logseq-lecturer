#### Keep presentation keys in a Component

When a Component needs Left, Right and Space for its own interaction, set
its exact ID to `true` under `components.keyboard` in the App manifest.
For example, this App lets the editor handle those keys while the chart
uses the default Presentation navigation.

```yaml
components:
  version: 1
  entry: app/include.js
  ids: [chart, vscode]
  keyboard:
    vscode: true
```

The optional mapping accepts only IDs from this App's `ids` list and
boolean values. Omitting an ID or setting it to `false` gives the deck
plain Left, Right and Space after a button click. Enter activates the
button. Editing and selection controls keep their usual keys.

The opt-in applies to every occurrence of that Component while it has
focus. Handle keys inside the host. Plain Escape returns focus to the
deck. Keys inside an iframe stay in that frame. Regenerate the Presentation
to pick up a changed declaration or the new default.
