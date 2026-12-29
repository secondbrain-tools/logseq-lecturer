# Impact of a separate short tour

## Reviewed baseline
At 1bf0c86 the add-demo-graph deltas, demo/graph, demo/tools, user-doc/demo.md and the generated reference output establish three Publications and a working experiment. The additional output needs generation and review.

## Owners and consumers
| Capability | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| demo-graph | Suite foundation owns the example. | Contract delta | A fourth Publication joins the group. |
| interactive-app-components | Publishing supplies lecturer-demo. | Reuse | The same controls, histogram and summary share state within a deck. |
| presentation-contents | Publishing plans Chapter openings. | Reuse | Off preserves the authored order. |
| command-line-automation | Generation uses the existing CLI. | Reuse | generate.mjs selects every Publication returned by the build. |

## Boundary assessment
Build the Demo graph uses demo/tools/build-graph.mjs, the existing isolated host and Authoring's Install schema and Edit publication paths. Source validation reads apps/lecturer-plugin/docs/authoring-contract.json. Generate Publications from the command line uses demo/tools/generate.mjs and Publishing's NativeProcessor with the existing Logseq gateway, renderers and compiler. The suite implementation map covers the bindings. The notes plugin ships with the existing version of Reveal and includes Marked. No new application port is needed.

## Model, architecture, and documentation effects
The example also exercises Publishing’s existing multi-step code display. Correct the overlapping code highlights and the Image lightbox in the Presentation runtime. Rectdraw and the optional laser pointer must remain usable over the modal. Changes affect future exports and the website copy of the short tour. The resource inventory and third-party notices need a fresh release review. No field, translation, glossary target, model, contract projection, decision or catalog entry changes. The previous group's exact membership needs review at integration.

## arc42 impact
The same development tools drive both applications. Existing system views and navigation still apply.

## User documentation impact
| Audience | Existing unit | Action |
| --- | --- | --- |
| Contributors exploring the examples | demo/lessons.md | Keep both tours and the handout walkthrough with the Demo graph. |
| Presenters | user-doc/present.md and user-doc/present-live.md | Separate desktop actions from slide controls, plugins and speaker notes. |
| Maintainers | demo/README.md | Update the inventory and review procedure. The root README already links both pages. |
