# Arrange the outline

## Why and outcome

An author has written two explanations as trees. They want to put those trees side by side on a Slide and keep a readable outline in the handout. Today they have to reason about which block owns the layout. Adding a parent just to hold a tag leaves an empty bullet in Logseq because the tag appears at the right.

**Arrange** starts with the information the author has already organized. It offers ways to arrange those branches, shows what each choice will do and lets the author compose the result with another arrangement. Tone still expresses communicative intent. A question remains a question whether it appears in a column or a table.

## Scope and acceptance

### Compose from the bottom up

```text
Programming paradigms                         Slide · Columns
  Object-oriented                             Tree
    Encapsulation
      Data hiding
    Inheritance
      Reuse
  Functional                                  Tree
    Pure functions
      Deterministic results
    Immutability
      Predictability
```

The annotations on the right describe choices in the editor. They add no outline text. Choose Tree on each branch, then Columns directly on the Slide. The result has two trees and one Slide title. The same choices in the opposite order give the same result. A depth limit turns deeper branches into ordinary content inside a node. It never discards them.

### Give one cell an entire outline

```text
Programming languages                         Slide · Table
  Language
    Runtime
    Typing
    Memory management
  Rust
    Native
    Static
    [Memory management]                       Group · editor hint
      Ownership
      Borrowing
      Lifetimes
  Java
    JVM
    Static
    Garbage collection
      Serial GC
      Parallel GC
      G1
```

Here the first branch supplies column headings and the remaining branch titles label the rows. Select the three Rust bullets and choose **Group as one cell**. Lecturer creates one Group. The bracketed hint comes from the heading. The published cell starts with Ownership. The Java cell retains its own text and outline. Both cells stay in the same column.

| Language | Runtime | Typing | Memory management |
| --- | --- | --- | --- |
| Rust | Native | Static | • Ownership<br>• Borrowing<br>• Lifetimes |
| Java | JVM | Static | Garbage collection<br>• Serial GC<br>• Parallel GC<br>• G1 |

Alternatively, authors who keep independent notes can repeat categories under each language. Match **Runtime** to **Runtime** even if Rust lists it last. Show the same information as a table in the handout and as swimlanes on the Slide. Transposing exchanges the axes without rewriting the notes.

### What the author chooses

| Choose in Arrange | Lecturer interprets | Content that stays together |
| --- | --- | --- |
| A direct-child layout such as Columns | The children of the selected owner | Each branch occupies one place, including a previously arranged Tree. |
| Tree | Parent-child relationships down to the chosen level | The remaining outline stays with its last visible node. |
| Table or Swimlanes | Two axes, matched by position or by category name | Each intersection can contain its own outline. |

The preview shows the inferred roles. The author can change the interpretation without classifying every block as a heading or body. An editor-only name can identify a Group without putting that name on the Slide or in the handout.

### Bound the first delivery

Cover the seven existing direct-child layouts, Tree, and two ways to show a matrix, Table and Swimlanes. Include the structure preview, per-output choices, editor-only Group names and generated hints. Wrapping a contiguous selection is the only proposed structural edit. Opening Arrange or changing the representation of an existing owner leaves the hierarchy intact.

Defer sibling tags and end markers ([issue #1](https://github.com/secondbrain-tools/logseq-lecturer/issues/1)), automatic redistribution, property-derived axes, new content Views, arbitrary Template extensions and additional diagram families. Existing tagged Tables and Markdown tables keep their editors and semantics.

## Owning contexts and architecture

Authoring owns Arrange within Edit lecture, including selection and verified native edits. Publishing owns the meaning of the selected arrangement for each output during Plan output. The [implementation map](../../specs/suite-foundation/architecture/implementation-map.md) and [proposed decision](architectural-decisions/ADR-suite-021.md) locate the boundary. The plugin and the app exchange the author's choices through the versioned projection.

## Capabilities

### New Capabilities

- [arrange-outline/spec.md](specs/arrange-outline/spec.md) covers selection, interpretation, composition, matrix mapping, output and native edit guarantees.

### Modified Capabilities

- [authoring-ribbons/spec.md](specs/authoring-ribbons/spec.md) adds the Arrange interaction to the existing editing surfaces.

## Decisions and risks

This is a proposal. Review the initial set of arrangements, the two matrix conventions and the [failure cases](specs/arrange-outline/spec.md#requirement-report-an-unusable-arrangement-without-losing-content). The largest implementation uncertainty is preserving identities and reporting partial progress when Logseq moves several blocks. The [design](design.md) makes that an early real-host check. See the [Apply checklist](tasks.md) for delivery order.
