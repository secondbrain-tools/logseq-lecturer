# Delta: suite-distribution

## ADDED Requirements

### Requirement: Provide the Linux diagram converters offline

Distribution SHALL include pinned mmdr and Draw.io Desktop converters in the Linux x86-64 AppImage and verify their payloads and redistribution materials. Publishing SHALL use the packaged defaults without PATH lookup or runtime downloads after relocation, while respecting explicit Draw.io configuration. The standalone wheel SHALL retain external converter support. The video FFmpeg command SHALL remain external. Installed qualification SHALL exercise both diagram conversions without installed diagram commands.

#### Scenario: Generate after moving the installation

- **WHEN** a lecturer opens a relocated AppImage installation without mmdr or Draw.io on PATH and generates a Presentation with a Bermaid flowchart and a single-page Draw.io drawing
- **THEN** the Presentation contains both drawings without a request to configure a converter

#### Scenario: Start from a development checkout

- **WHEN** a developer starts the Linux x86-64 app with `npm run dev:app` after setup and repeats the start offline with the prepared cache
- **THEN** a `{{renderer :bermaid, 445}}` flowchart renders without a system mmdr installation on both starts

#### Scenario: Keep video conversion separate

- **WHEN** the user's configured FFmpeg command is missing and a video requires conversion
- **THEN** the existing missing-tool error is reported rather than using Electron's private codec library
