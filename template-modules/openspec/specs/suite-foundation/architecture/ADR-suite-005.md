# ADR-suite-005: Identify Slides by target-independent outline position

Status: Accepted  
Date: 2026-12-01  
Scope: Suite foundation (Authoring and Publishing)

## Current applicability

ADR-suite-007 supersedes the restriction to authored positions. The independent graph-based calculation, read-only derivation, shared vectors and diagnostic anchors still apply.

## Context

Publisher diagnostics need a short, human-usable reference to a Slide that an author can also find in the Logseq outline. The extension and Publisher are separate deployments (ADR-suite-001). The extension deliberately does not resolve effective settings provenance (authoring-ribbons, *Present meaningful default states without changing resolution*).

The rendered footer number in a presentation depends on several inputs that the extension does not evaluate: target Visibility, DesignProfile and Template defaults, the Title Slide fallback, and generated Contents and Bibliography slides. It also differs between outputs, because a document has no slides at all. Publisher does not write to the graph, and no runtime channel exists from Publisher to the extension.

## Decision

Define a Slide reference as the 1-based position of a Slide among all Slides of the Publication in depth-first outline order, independent of target, Visibility, defaults and generated slides. Publishing (Python) and Authoring (JavaScript) each implement this pure rule. One set of shared vectors at `contracts/slide-reference-vectors.json`, executed by both test suites, keeps the two implementations equal. Publishing computes references during Capture snapshot from the full native outline, because target snapshots omit branches excluded for another output. Diagnostics always show the reference together with the Slide title, and keep the node UUID as the stable technical anchor.

## Alternatives considered

- **Use rendered footer numbers.** The extension would need to reproduce effective setting resolution, or receive a slide map from Publisher. The first contradicts the authoring-ribbons rule. The second needs a new runtime channel. Footer numbers also do not exist for the document target.
- **Publisher-owned slide map read by the extension through the local preview server.** Numbers would be exact for the last generation, but the extension would gain a runtime dependency on a running Publisher. The numbers would also be stale after outline edits until the next export.
- **Chapter-relative numbers such as `2.3`.** These are more stable under insertions in other Chapters, but longer and ambiguous in Publications without Chapters. They also resemble the document heading numbering.
- **Store numbers as graph properties.** This would write to the graph for a derived value, creating edit churn and sync conflicts.

## Consequences

The reference is available before planning and for any target. Both deployments can show it without communicating. It differs from the footer number whenever earlier Slides are hidden or generated slides precede it, and user documentation must explain this. Inserting or moving a Slide changes later references. Diagnostics therefore describe the Snapshot of their export, and the title provides confirmation. Two implementations of one rule require the shared vectors to stay complete when the definition of a Slide changes.

## References

The suite foundation requirement *Number Slides by outline position* owns the rule. The implementation map section *Diagnostics and Slide references* maps the implementations and checks.
