## ADDED Requirements

### Requirement: Resolve unavailable legacy template default
Publisher SHALL use its packaged artifacts when the saved relative template-modules default is unavailable, without modifying user settings or hiding errors for explicit custom roots.

#### Scenario: Launch an installed app from an unrelated directory
- **WHEN** saved settings contain the unavailable legacy default
- **THEN** GUI runtime discovery uses packaged artifacts and startup succeeds

### Requirement: Recover GUI startup from configuration errors
The desktop GUI SHALL open with visible diagnostics and session defaults when saved YAML, endpoint settings or template catalogs are invalid. It SHALL preserve the original settings file until an explicit save.

#### Scenario: Broken saved YAML
- **WHEN** the desktop application starts with malformed YAML
- **THEN** a usable main window appears with an issue notice and details in Log
