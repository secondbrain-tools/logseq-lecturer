# Suite domain model

## Authoring

### App Component

In Authoring, an App Component is a native block that places a particular
component supplied by an app inside a Slide. The block UUID identifies the
authored placement. The pair of exact app ID and component ID identifies the
requested definition. Multiple blocks may request the same definition. Each
placement may carry ordinary authored content that represents the demo in
static output or while the interactive view is unavailable. The effective Presentation composition determines which app definitions are available to the Lecture.

### Lecture

A native Logseq Page or Block carrying the Lecture type. Its UUID identifies it independently of its title. Native schema fields, types, choices and serialization semantics are owned by the plugin producer projections and packaged consumer contracts, indexed in contracts/README.md.

### Lecture group

A Lecture group identifies a collection of Lectures by reference. In the Logseq schema, the default names are `ll.Lecture` and `ll.LectureGroup`. Authoring retains the type keys `publication` and `publication-group`. Publishing retains the CLI namespace `publications`, the result field `result.publications` and the identity field `publicationUuid`. These spellings keep existing graphs and automation compatible.

### Install schema

The Authoring process that previews and installs the plugin-owned native definitions. Plugin reload alone does not migrate content. Behavior is specified in the foundation specification.

### Setup status

The extension's local assessment, in Authoring, of whether Install schema has been completed for the current graph with the current plugin schema. It is derived from the plugin-local installation checkpoint of that graph and the Installed schema fingerprint. It is not a reading of the graph and is identified by the graph token. It has exactly one of these values:

- **Not checked on this device**: no checkpoint exists, or the last checkpoint records a completed removal. The graph may still contain Lecturer definitions installed elsewhere.
- **Update available**: the last checkpoint records a completed installation whose fingerprint differs from the current plugin schema fingerprint.
- **Up to date**: the last checkpoint records a completed installation or a successful verification with the current fingerprint.
- **Installation stopped**: the last checkpoint records an installation that started or failed and did not complete.
- **Check needed**: the last checkpoint records a completed installation without a fingerprint.

Deriving the status performs no graph query and no write, and the status never claims more than the checkpoint records. "Up to date" means verified on this device at the recorded time, not a guarantee about later edits by other devices. Install / update moves the status to Installation stopped when it begins writing; the status becomes Up to date only together with the installed checkpoint. A successful Verify stored schema records the current fingerprint. A failed verification leaves the stored status unchanged. Uninstall schema moves the status to Not checked on this device. Presentation is specified in the authoring-setup specification.

### Installed schema fingerprint

A deterministic digest of the plugin's schema definitions (tag and property keys, UUIDs, types, cardinalities and choices) as installed or verified. It is a storage value in the plugin-local checkpoint, not a graph property, and serves only to compare a past installation with the current plugin schema. Tag prefix and display labels are excluded, because they do not decide whether an update is required.

### Migrate from Publisher

The Authoring process that transfers an author's graph content from the Publisher native definitions to the Lecturer native definitions, so that the Lecturer plugin and the Lecturer app can work with it. The author starts it from Setup after Install schema has completed for the Lecturer definitions in the current graph and Publisher definitions were detected. Detection is read-only.

It covers tag assignments of Publisher tags and values of Publisher properties on Pages and Blocks. It also transfers the author's tag titles and tag prefix: titles with the default Publisher prefix receive the default Lecturer prefix, and other titles are kept. These are derived from the Publisher tags in the graph; the Publisher plugin's own plugin-local settings are not read. Publisher definitions outside the schema are not transferred.

The process is complete when every node that carries a Publisher tag or value carries the corresponding Lecturer tag or value, and a verification over the native identity mapping reports no differences. Publisher definitions and values still exist afterwards. Removing them is a separate, later maintenance step.

Outcomes are *Completed*, *Stopped* (interrupted or failed; it can be repeated and converges) and *Blocked* (a conflict found in review; nothing is written). Behavior, review contents and confirmations are specified in the `authoring-setup` specification, requirement "Migrate from Publisher". The process is a temporary transition feature; the change `remove-publisher-transition` removes it.

### Edit lecture

The Authoring process that changes native typed fields and structure through explicit controls. Plugin-local settings remain separate from graph data. Behavior is specified in the foundation specification.

## Publishing

### Component declaration

In Publishing, a component declaration is the selected app's versioned
description of the components it supplies and its browser entry point. A
component ID is scoped to its declaring app. A placement resolves to a
declaration in the effective Presentation composition. The declaration and
its captured resource closure are part of the Generation input. A mounted
instance is a browser realization of one output occurrence. Its transient
state is independent of the stored graph properties.

### Generation

An immutable committed resource closure for a graph and Lecture identity. A Generation may carry an earlier target with explicit freshness and provenance. The history pointer selects the current Generation in its store. Generation identity is independent of directory labels and of the active live Preview source.

### Current build

The generated file set exposed for filesystem use for a graph and Lecture identity in a selected output directory. In direct mode a completed Current build is the published result. In history mode it represents the available target closures of a committed Generation. The assigned readable location persists across ordinary rebuilds, label changes and moves. A retained target may carry earlier provenance. An empty set can represent a Lecture with no available targets. An interrupted update can leave the destination pending reconciliation. Earlier output folders may remain as separate copies. A Current build can alternatively be placed in an Explicit build location; it then has the same completion, ownership and recovery meaning but is not found through the output directory.

### Explicit build location

An operator-chosen directory that holds the Current build of exactly one Lecture in a flat layout: the Presentation closure with `index.html` at the top of the directory and, when requested, the PDF beside it, named from the Lecture title. The directory belongs to the Lecture identity recorded in its ownership metadata; it is not allocated, not suffixed and not registered in an output directory's location registry. It exists only in direct mode. Placement rules are owned by the suite foundation requirement *Place a Current build in an Explicit build location*.

### Snapshot

Captured native entities, ordered children, schema and owned asset bytes used as input to planning. Native numeric entity IDs stop at normalization; durable UUID identity continues through the canonical model.

### Template

A Template owns the output structure and the supported Theme integration points.

### Theme

A Theme supplies appearance for a compatible Template. Its identity is independent of the Template. A derived Theme refers to one parent by exact ID. The Theme composition requirements own resolution and failure behavior.

### Base theme

A Base theme is a Theme with no parent.

### Theme token

A Theme token is a named appearance value that a Template declares and that a Theme can set.

- **Identity.** A token is identified by its name within one Template. The same name in two Templates denotes two tokens; a Theme that serves both sets one value for the name.
- **Declaration.** The Template states the name, the type of the value and the outputs to which the token applies. It can state a default. A token without a default is optional: the Template then uses its own fallback.
- **Value and unknowns.** A token is either set or unset. A set value has passed the check of its type. An unset token has no value; it is not an empty value.

### Copy template

The Publishing process that starts when the maintainer confirms a bundled source, destination catalog and new template ID. It completes when the independent artifact is ready to configure. The copy operation requirements own its behavior.

### Capture snapshot

The read process that acquires native inputs under a host-session epoch. Graph changes start a new session and invalidate prior connection state.

### Lecture reference

An operator-supplied text that identifies exactly one Lecture of the connected graph. It is one of: the Lecture key `graphUuid/publicationUuid`; a Lecture UUID of the connected graph; or a title that matches exactly one eligible Lecture case-insensitively after whitespace normalisation, optionally qualified by its parent-page path (`Courses/Software Design/Intro`). A reference that matches no Lecture or more than one is unresolved; it never selects by prefix or similarity. A reference is evaluated against one session; a later session may resolve it differently after renames. Identity of the result remains the Lecture UUID. Resolution rules and outcomes are owned by the command-line-automation requirement *Resolve Lecture references*.

### Chapter contents

Chapter contents is a generated list of Slide titles belonging to one Chapter in a presentation. It uses the Slide occurrence to identify a destination and respects author selection of which slide titles belong in the list. It names the existing chapter-local concept more precisely. Earlier chapter-local output remains a valid historical form.

### Presentation roadmap

A Presentation roadmap is a generated list of Chapters that orient the audience within a presentation. Relative position is measured against the Chapter containing the roadmap's placement, when there is one. A generated roadmap is specific to its Lecture, target plan and placement. Chapter identity comes from the plan, independent of the displayed title.

### Plan output

The process that normalizes native values and applies target-specific visibility, layout, source/reference and output semantics. Missing, inherit, false, zero and explicit empty values remain distinct where defined by the owned field contracts.

### Check lecture

The Publishing process for one Lecture and the requested outputs that begins when an operator requests a check. It performs Capture snapshot and Plan output with the same settings and selections as an export. It completes when the Diagnostics of that run are reported; no Generation, Current build or artifact store entry is created or changed. Behaviour is owned by the command-line-automation requirement *Check a Lecture without publishing*.

### Follow preview

The Publishing process that opens the available Presentation and follows new completed results at the Lecture's live address. It begins when a reader opens Preview. Live Preview selects the completed direct build or the current Generation for the output scope. A pinned Preview refers to a retained Generation. Suite foundation requirements own availability, revision and position behavior.

### Fit slide content

The Publishing process by which the Presentation runtime makes the content of the displayed Slide fit inside its content area. It starts whenever the displayed Slide's layout can change and completes when no bounded box overflows beyond the tolerance or the pass limit is reached. Media whose Presentation Media size is Fit to slide or Fill free space are adjusted first; one uniform content scale follows only for the remaining overflow. Slides with Expand content height do not take part. The outcome is the Slide's applied content scale. The slide-content-fitting specification owns the behavior.

### Media size

An author's choice, for one media content node and one output, of how large the medium renders. Presentation: Fit to slide, Fill free space, Fixed size or Original size; a missing value means Fit to slide. Document: Text width, Original size or Fixed size; a missing value means Text width. The two outputs never share a value. Fixed size uses only the width and height of the same output. Only Fit to slide and Fill free space take part in Fit slide content.

### Preferred media height

The height at which a Presentation medium with Fit to slide or Fill free space starts before Fit slide content: the author's value, or the declared default of 500 px, which a template can override. It is limited by the column width at the picture's proportions.

### Media cropping

An author's choice, shared by both outputs, of how a picture fills a Fixed size frame with both width and height whose proportions differ from the picture's: Show whole image or Fill frame and crop edges. It has no effect for other Media size choices. Its storage key remains `media_fit`.

### Publish direct output

The Publishing process that stages and validates the requested output closures, then installs their available files at the assigned Current build location. The export request starts the process. Lecture of a completed build is its success boundary. The suite foundation requirement defines retention of unrequested targets, recovery and Preview visibility.

### Publish generation

The process that stages requested enabled output closures, commits a Generation and exposes its available closures as the Current build when Keep generation history is enabled. Partial requests retain enabled unrequested target closures with explicit freshness. The foundation specification owns its completion and failure behavior.

### Diagnostic

A Diagnostic is a statement by Plan output, Publish direct output or Publish generation about one problem or notice concerning a Lecture. It has a stable code, a severity (error, warning or info), the affected output target when one applies, an optional Source location and optional message parameters. An error prevents the generation of its target. A warning means the output was produced with a fallback. An info entry is informative only. The code identifies the kind of problem across versions. The English text shown to authors is derived from the code and its parameters and is not part of the Diagnostic's identity.

### Source location

A Source location identifies where in the captured Lecture outline a Diagnostic applies. It has the node's durable UUID and a readable path. The path consists of the Lecture title, the enclosing Chapter title when present, the enclosing Slide's Slide reference and title when present, and a content excerpt of the node. When the node lies outside every Slide in a presentation context, the path names the nearest preceding authored Slide instead. When a field is involved, the location names the field by its native display title. A Source location is derived from the Snapshot of the export that produced it. It describes that Snapshot and can become outdated after later edits. The suite foundation requirements *Report actionable diagnostics* and *Navigate from a diagnostic to its source* own how Diagnostics and locations are presented.

## Shared

### Slide reference

A Slide reference identifies a position in the reference sequence of a Lecture, written as `S` followed by a positive integer. The sequence follows native outline order and includes authored Slides and established automatic Chapter-start slide positions. The Chapter UUID anchors its automatic position. Authored Slide UUIDs remain the identifiers for diagnostic navigation. The sequence is derived from the graph revision that supplied the outline.

An unresolved Chapter-start slide may have a Chapter annotation without a number. The same Chapter can acquire a reference once its relevant graph inputs become determinate. A Slide's displayed reference may change when an earlier Chapter gains or loses its position.

A presentation footer number identifies a position in a rendered deck. The suite foundation requirement *Number Slides by outline position* owns the reference calculation. Authoring displays references and Publishing uses them in Source locations.

These are adopted existing meanings. Full wire shapes and feature semantics remain owned by the referenced runtime contracts; this overview does not duplicate those rules.
