## ADDED Requirements

### Requirement: Split a shared Caption
Authoring SHALL apply the linked setting rules of "Present one value for both outputs until they differ" to Caption. Both split controls SHALL initially show their effective text. Saving an edit SHALL preserve the other output and remove the shared fallback. Reference fields SHALL be available for either Caption. Across document columns SHALL require a Document Caption.

#### Scenario: Keep a handout caption
- **WHEN** an author splits the shared Caption "Six pairs" and clears the Presentation field
- **THEN** reopening shows a blank Presentation field and "Six pairs" for Document, and Join announces that both will have no caption.

#### Scenario: Keep a short title when joining
- **WHEN** an author joins the Presentation Caption "Pairs" and Document Caption "All possible pairs"
- **THEN** the shared Caption reads "Pairs" and both output fields are absent.
