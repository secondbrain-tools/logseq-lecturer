# Delta: suite-foundation

## ADDED Requirements

### Requirement: Publish Mermaid diagrams from Logseq

During Edit lecture, Authoring SHALL recognize Bermaid and Mermaid renderer blocks and Mermaid code blocks as diagrams. During Plan output, Publishing SHALL treat a standalone Bermaid or Mermaid renderer with optional display arguments as a single diagram sourced from its visible direct child blocks in outline order. A Mermaid renderer may have the Logseq plugin's UUID suffix. Publishing SHALL accept plain source, a native code child or a wrapping Mermaid or unlabelled fence. It SHALL also accept native and fenced Mermaid code blocks directly. Literal examples inside other code SHALL remain code.

During publication, Publishing SHALL render supported source locally into a static diagram for the Presentation and Document using the existing Media size settings, independently of Logseq preview width. Missing source, unavailable conversion and conversion failure SHALL identify the affected block and a corrective action without replacing a completed build.

#### Scenario: Resize a Bermaid flowchart in Logseq

- **WHEN** a Slide with `{{renderer :bermaid, 445}}` above a Mermaid code child containing `graph LR; Start-->Finish` is generated for both outputs with the converter installed
- **THEN** each output shows one arrow from Start to Finish, without the macro, a separate code listing or a forced width of 445 pixels

#### Scenario: Generate after clearing a diagram

- **WHEN** the only child of `{{renderer :bermaid}}` is an empty code block and the lecturer generates again
- **THEN** the problem points to the renderer and asks for Mermaid source underneath it, and the previous Presentation stays available
