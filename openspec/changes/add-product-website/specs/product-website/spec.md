# Product website

## Purpose

Help prospective authors experience both outputs of one Logseq Lecturer lesson and find a working installation path. Suite foundation owns this public example and its preparation.

## ADDED Requirements

### Requirement: Explore both outputs before installing

The English landing page SHALL explain how the Lecturer plugin and Logseq Lecturer desktop app turn a shared Logseq outline into an interactive Presentation and a separately typeset PDF. It SHALL show an actual example, link directly to the hosted introductory dice Presentation in a new tab and offer its downloadable handout independently. Visitors SHALL be able to use both outputs without Logseq, an account or a connection to a local app.

#### Scenario: Try the experiment from the landing page
- **WHEN** a visitor follows “View example presentation” from / and presses Roll 100 on Slide three
- **THEN** the browser shows 100 samples on Slide four at /examples/dice/presentation/ and the original tab keeps the landing page open

#### Scenario: Take away the handout
- **WHEN** a reader chooses “Download handout (PDF)” without starting the Presentation
- **THEN** the browser downloads /examples/dice/handout.pdf and the reader can inspect the prepared example offline

### Requirement: Find the installation path

The website SHALL provide keyboard-accessible navigation on narrow and wide screens to English installation guidance covering the supported graph, plugin setup, desktop installation, local API connection and a visible check for success. It SHALL distinguish available installation methods from unqualified packages and direct existing users to the maintained upgrade guidance.

#### Scenario: Set up before release
- **WHEN** a new author follows Installation at a viewport width of 375 pixels while no qualified downloads are available
- **THEN** /installation/ presents a source-build route, identifies the native DB graph prerequisite and explains how to verify the app connection without offering a candidate as a release

### Requirement: Refresh the example

On explicit maintainer request the website tooling SHALL replace the stored example only with a complete verified pair from the same successful introductory Lecture build. It SHALL reject ambiguous, missing, mismatched, unsafe or altered inputs with an actionable diagnostic and retain the prior pair on failure. Repeating a successful refresh with identical inputs SHALL produce identical public files.

#### Scenario: Resolve multiple build folders
- **WHEN** a successful report identifies the short tour in a suffixed folder and an older unsuffixed folder still exists
- **THEN** the refreshed example matches the reported Presentation and PDF even if the older folder has a newer modification time

#### Scenario: Reject mixed outputs
- **WHEN** the handout comes from a different Snapshot or its bytes differ from the recorded digest
- **THEN** refresh exits unsuccessfully, identifies the document mismatch and preserves both previously stored outputs

#### Scenario: Reject an escaping resource
- **WHEN** a listed browser resource resolves outside the selected Presentation through a symbolic link
- **THEN** refresh reports the unsafe path and copies no external content

### Requirement: Build the product website

On request the website build SHALL produce a self-contained static site from maintained content and the checked-in example without generating Lectures or requiring a graphical environment. It SHALL include reviewed browser resources and required notices, exclude private and development files and reject incomplete or inconsistent inputs before reporting success.

#### Scenario: Build from a clean checkout
- **WHEN** a maintainer builds with only the website dependencies installed and serves the result over static HTTP
- **THEN** both pages and the dice App load under their public paths, the PDF matches the stored handout, notices are accessible and neither the generation report nor settings files are present

#### Scenario: Catch a damaged example
- **WHEN** a required dice module has been deleted from the stored example
- **THEN** the build exits unsuccessfully and identifies the missing module

### Requirement: Explore the dice App outside the Presentation

The website SHALL explain optional external component development and mounting and let visitors switch between the three reviewed dice Components in a standalone HTML page, inspect the mounting code and keep the sample across switches.

#### Scenario: Compare one batch across views
- **WHEN** a visitor opens the standalone example from How it works, rolls 100 times and switches to Histogram and then Summary
- **THEN** each view reports 100 samples and the visitor can inspect the code that mounted the selected Component without starting a Presentation
