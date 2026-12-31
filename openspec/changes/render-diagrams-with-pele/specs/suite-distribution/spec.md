# Delta: suite-distribution

## MODIFIED Requirements

### Requirement: Provide the Linux diagram converters offline

Distribution SHALL include pinned Pele and QuickJS-NG in the Linux x86-64 AppImage and verify their payloads and redistribution materials. Publishing SHALL use that renderer without PATH lookup or runtime downloads after relocation. The standalone wheel SHALL include Pele and support external QuickJS-NG. Both Mermaid and Bermaid SHALL use the same local renderer without a browser or Node installation for generation, with static colours that remain readable in both outputs. Draw.io Desktop and the video FFmpeg command SHALL remain external, including in development. Installed qualification SHALL exercise Mermaid rendering and missing Draw.io configuration without host diagram commands.

#### Scenario: Generate after moving the installation

- **WHEN** a lecturer opens a relocated AppImage installation with empty PATH and generates a Presentation with a Bermaid flowchart
- **THEN** the Presentation contains the flowchart without a request to configure a converter

#### Scenario: Export a Draw.io file

- **WHEN** a lecturer generates a Presentation with a single-page Draw.io drawing without configuring Draw.io Desktop
- **THEN** Lecturer reports `DRAWIO_TOOL_UNQUALIFIED` with the executable and version settings
- **WHEN** the lecturer configures the executable of a complete external Draw.io Desktop 32.6.1 installation and its matching version and generates again
- **THEN** the Presentation contains the drawing as a vector image

#### Scenario: Start from a development checkout

- **WHEN** a developer starts the Linux x86-64 app with npm run dev:app after setup and repeats the start offline with the prepared cache
- **THEN** a {{renderer :bermaid, 445}} flowchart renders without a system diagram converter on both starts

#### Scenario: Publish a grouped flowchart

- **WHEN** the lecturer publishes a top-down flowchart with two API providers referencing a subsequently labelled service in a subgraph and an external database reached from the service
- **THEN** both outputs show distinct labelled providers and database, the full service name instead of its identifier, and visible arrowheads on the connections

#### Scenario: Keep video conversion separate

- **WHEN** the user's configured FFmpeg command is missing and a video requires conversion
- **THEN** the existing missing-tool error is reported
