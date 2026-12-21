# A short tour for first-time authors

## Why and outcome
The existing Logseq Lecturer tour reaches the first dice control on Slide 106 of 123. A lecturer opening the Demo graph should be able to try a short lesson, inspect how it was authored and take away a readable PDF in one sitting.

## Scope and acceptance
Add an English Publication called “Logseq Lecturer in 18 slides” to the existing group. A viewer can roll by Slide three and see those results again. A reader can solve the same question on paper. Keep the three existing Publications and their content. Splitting the reference tour, changing authoring or generation contracts and distributing a graph are outside this change.

## Owning contexts and architecture
Suite foundation owns Build the Demo graph as proposed in add-demo-graph. Existing Authoring and Publishing boundaries in the suite implementation map remain sufficient. No arc42 view changes.

## Capabilities
### Modified Capabilities
The pending `demo-graph` capability gains a separate worked example. Its earlier three-member group scenario needs reconciliation at integration.

## Decisions and risks
Reuse the built-in experiment. Live samples vary, so the PDF will identify a prepared sample. Review generated counts, readability and page breaks in both outputs.
