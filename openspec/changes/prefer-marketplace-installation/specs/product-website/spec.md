# Delta: Product website

## MODIFIED Requirements

### Requirement: Find the installation path

The website SHALL provide keyboard-accessible navigation on narrow and wide screens to English installation guidance covering the supported graph, plugin setup, desktop installation, local API connection and a visible check for success. It SHALL distinguish available installation methods from unqualified packages and direct existing users to the maintained upgrade guidance.

For new authors the website and its linked installation guide SHALL present the Logseq Marketplace first, identify **Lecturer** as the search term, explain how to check the enabled plugin and direct readers to the separate Logseq Lecturer desktop app release matching the plugin version. They SHALL distinguish manual ZIP installation and building from source as alternatives. The Marketplace path SHALL lead to graph setup and connection without requiring Developer mode, loading an unpacked plugin or building either component.

#### Scenario: Install from the Marketplace

- **WHEN** a visitor opens Installation with the keyboard on a wide screen and follows the first installation method
- **THEN** the page directs them to search for Lecturer in Logseq, check it under Installed and select the matching Linux x86-64 AppImage from the releases list
- **AND** they can reach Setup and the API instructions without performing the manual steps and can check the graph name and “Logseq: connected” after Refresh

#### Scenario: Use a release when the plugin is missing from search

- **WHEN** a new author cannot find Lecturer in Logseq and opens the manual alternative
- **THEN** the instructions pair `logseq-lecturer-plugin.zip` with the AppImage from the same published release and explain how to load the extracted plugin before continuing to graph setup

#### Scenario: Set up before release
- **WHEN** a new author follows Installation at a viewport width of 375 pixels while no qualified downloads are available
- **THEN** /installation/ presents a source-build route, identifies the native DB graph prerequisite and explains how to verify the app connection without offering a candidate as a release

#### Scenario: Update a Marketplace installation

- **WHEN** an existing Marketplace user follows the upgrade link from Installation
- **THEN** the guide directs them to back up the graph, update Lecturer through Logseq and match the desktop version before reviewing graph changes
- **AND** only users of an unpacked plugin are instructed to replace files in a folder
