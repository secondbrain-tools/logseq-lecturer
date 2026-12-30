## ADDED Requirements

### Requirement: Publish the Presentation before the Document in Auto Generate

When Auto Generate accepts a relevant change for a selected Lecture with both targets enabled and requested, Publishing SHALL resolve the Presentation before starting Document compilation unless the existing repair rules require a combined rebuild. A changed Presentation SHALL become available to Follow preview after its own successful publication. A reusable Presentation SHALL allow the Document phase to proceed without publishing a duplicate Presentation. Each phase SHALL use the selected publication mode and preserve the success and recovery guarantees of that mode.

Until a succeeding Document is published, an available previous Document SHALL retain its verified files and recorded freshness. A failed Document phase SHALL report the affected target and keep the latest successfully published Presentation available. A Document-only publication that carries the same Presentation SHALL preserve the displayed Slide and fragment without reloading the Presentation. If the previous Document cannot be verified or recovered for retention, Publishing SHALL retry both targets together under the existing verification and repair rules.

A superseded or cancelled automatic phase SHALL be prevented from publishing. Publishing SHALL start a Document continuation only if the Document still needs an update and the Presentation job remains current in the same host session, including when that job reused the Presentation. Single-target Auto Generate, manual Generate and CLI export SHALL retain their existing requested-target behavior.

#### Scenario: Follow an edit while PDF compilation is still running

- **GIVEN** Auto Generate is active for a Lecture with both targets and the live Preview is open on slide 2
- **WHEN** an edit changes both targets and Document compilation pauses
- **THEN** the browser shows the edited Presentation on slide 2 while the existing PDF still has its previous bytes
- **AND** releasing the compiler publishes the new PDF without reloading the displayed Presentation

#### Scenario: Keep the updated Preview after a Document failure

- **GIVEN** Auto Generate has published the edited Presentation and carried forward an available previous PDF
- **WHEN** the subsequent Document compilation fails
- **THEN** Logseq Lecturer reports a Document failure, the browser still shows the edit, and the previous PDF remains readable with its recorded freshness

#### Scenario: Supersede an automatic Document

- **GIVEN** Auto Generate has shown an edit in Preview and started compiling the Document for that edit
- **WHEN** a newer accepted edit supersedes that work before the PDF can publish
- **THEN** the obsolete PDF never becomes current and the final Presentation and Document reflect the newer edit
