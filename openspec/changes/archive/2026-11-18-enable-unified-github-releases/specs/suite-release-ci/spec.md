## ADDED Requirements

### Requirement: Deliver verified artifacts without publication
Release CI SHALL build once, qualify downloaded artifacts and provide a verified bundle without creating or publishing a GitHub Release.

#### Scenario: Guard an invalid transition
- **WHEN** A required qualification job fails
- **THEN** the verified bundle job does not run
