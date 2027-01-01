## ADDED Requirements

### Requirement: Build local packages independently of public catalog verification

The root `npm run build` command SHALL package the current version without running the public catalog checker on the checkout or archives. It SHALL preserve packages of earlier versions in `dist/`.

#### Scenario: Rebuild after a runtime change

- **WHEN** a developer runs the root build for 0.11.0 with valid inputs and the 0.10.0 wheel and source archive still present
- **THEN** the build writes the 0.11.0 wheel, source archive and plugin ZIP and the two 0.10.0 archives retain their original bytes
