## MODIFIED Requirements

### Requirement: Copy a bundled template from the command line

`templates copy SOURCE_ID NEW_ID --to DIR` SHALL perform Copy template as defined by *Copy a bundled template*, using the occupied IDs of the effective catalog. With `--add-root` it SHALL also add DIR to `templates.root-directories` and turn off `templates.only-custom-directories`, as the desktop action does. It SHALL report the new manifest path.

#### Scenario: Copy Suite Default

- **WHEN** the operator runs `templates copy suite-default course-look --to ~/lecture-catalog --add-root`
- **THEN** `~/lecture-catalog/templates/course-look/` contains a valid copy, `templates list` shows `course-look`, and the settings contain the new root
