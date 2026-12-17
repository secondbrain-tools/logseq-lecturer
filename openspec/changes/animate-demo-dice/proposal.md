# Show how a histogram grows

## Why and outcome
On the short tour's third Slide the controls currently show a sample count. A viewer should see each actual roll join the stack for its sum before moving to the histogram.

## Scope and acceptance
Support one to three dice, single rolls, batches and Automatic in the built-in experiment. Keep the existing outputs, component IDs and shared results. No general animation framework or new authoring fields are needed.

## Owning contexts and architecture
Publishing owns lecturer-demo under the existing App Component contract. The suite implementation map and the add-demo-graph overlay establish the runtime binding.

## Capabilities
### Modified Capabilities
The interactive-app-components capability gains bounded animated sampling in the demonstration App.

## Decisions and risks
Use 300 as a teaching limit to match the prepared example and keep the display bounded. Account for narrow columns, immediate navigation, motion sensitivity and interrupted animations.
