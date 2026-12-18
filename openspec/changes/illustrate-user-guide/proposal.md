# An illustrated guide to Logseq Lecturer

[Read the page plan, sample text and screenshot list](design.md) · [Review the findings](impact.md) · [Follow the implementation checklist](tasks.md)

## Why and outcome

Someone preparing a lesson needs to know where to write, which program to use next and what the audience will see. The original guide asked the reader to create a Lecture before showing how to arrange a single Slide. The revised guide follows a teacher from an empty practice graph to a question on screen and a worked answer in a PDF.

## Scope and acceptance

Give installation and the Logseq editing ribbons their own illustrated walkthroughs. Reorganize the English user book, illustrate decisions in the actual interface, simplify instructions and preserve the technical reference. Include one related correction to the desktop README's conflicting connection advice. Keep source installation, upgrades, everyday work, automation and release responsibilities distinguishable.

A first-time author can follow the guide without the Demo graph, make both outputs, find the PDF and confirm the answer is absent from the slides. A returning author can go straight to updates before changing a graph. A presenter can recover when Preview is unavailable. The same tasks work with images hidden. The [verification strategy](design.md#verification-strategy) describes how to check these outcomes.

Apply covers the user book, its screenshots and the two supporting references listed in the design. It excludes changes to product behavior, the website, release artifacts and the Demo graph. See the [verification record](verification.md) for the implemented scope.

## Owning contexts and architecture

Authoring owns Install schema and Edit lecture. Publishing owns Capture snapshot, Plan output, Publish direct output, Publish generation and Follow preview. The [boundary assessment](impact.md#boundary-assessment) identifies the existing bindings.

## Capabilities

No new or modified requirement is proposed. Existing documentation obligations remain in force. The installed OpenSpec CLI supports skipping requirement deltas for this descriptive change.

## Decisions and risks

Use a short, text-only dice question as the running example. Real screenshots show each handoff. Some current Demo images have obsolete labels despite matching the product version. Verify the actual build and the exact action before including any picture. Keep unverified installation or release claims out of the reader path.
