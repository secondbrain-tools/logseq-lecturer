## ADDED Requirements

### Requirement: Qualify the exact component pair
Distribution SHALL bind the plugin ZIP, Publisher wheel, source archive and AppImage to one candidate before installed/native qualification.

#### Scenario: Guard an invalid transition
- **WHEN** An artifact changes after qualification
- **THEN** the release checker rejects stale receipts
