# Delta: interactive-app-components

## ADDED Requirements

### Requirement: Declare keyboard handling per Component

Publishing SHALL accept an optional `components.keyboard` mapping in a version 1 App manifest. Each key SHALL match one of that App's exact declared IDs and each value SHALL be a boolean. Publishing SHALL reject other shapes, unknown IDs and non-boolean values as invalid declarations. True opts every occurrence of that ID in that App into keyboard handling while focused. False or omission selects Presentation navigation.

#### Scenario: Validate a mixed App

- **WHEN** an App declares editor and chart with keyboard enabled only for editor
- **THEN** both editor placements use the opt-in and chart uses Presentation navigation

#### Scenario: Reject a misspelled ID

- **WHEN** the declaration lists editor but enables Editor
- **THEN** catalog loading reports an invalid keyboard declaration for that manifest

### Requirement: Route presentation keys inside focused Components

Within an in-page host, plain Left SHALL go back one Reveal step and plain Right or Space SHALL advance one step without activating the Component. Editing and selection controls and keyboard-enabled Components SHALL keep those keys. Plain Escape SHALL return focus from an opted-in host without opening overview and retain Reveal handling in default hosts. Other keys, modified shortcuts and text composition SHALL stay with the Component. Iframe events are outside this rule.

#### Scenario: Advance after rolling dice

- **WHEN** the presenter clicks Roll once and presses Space
- **THEN** the next Slide shows one sample
- **AND** pressing Left returns to the controls

#### Scenario: Change a choice without leaving the Slide

- **WHEN** the viewer focuses the one-die radio button and presses Right
- **THEN** the two-dice option becomes selected on the same Slide

#### Scenario: Leave an opted-in editor

- **WHEN** a focused opted-in editor receives Right and Space
- **THEN** the Slide stays visible and the editor receives both keys
- **AND WHEN** the presenter presses Escape and then Right
- **THEN** the next step appears without opening overview

## MODIFIED Requirements

### Requirement: Mount independent component occurrences in the native Reveal deck

After Reveal is ready, the Presentation SHALL initialize each placed App once if it has a hook and mount each occurrence in its own host on first visibility. It SHALL show each successful view, preserve independent instances and local state on return, allow shared deck state, expose visibility and disposal, and apply the focused key routing requirement. On failure it SHALL show authored fallback or accessible status and keep other Slides and Components usable.

#### Scenario: Initialize the shared LLM app before opening a demo

- **GIVEN** the opening Slide has no placement and later Slides contain LLM Explainer placements
- **WHEN** a viewer opens the committed Presentation on the opening Slide
- **THEN** the shared LLM app starts while the later component hosts remain empty
- **AND WHEN** a shared model metric changes and the viewer opens the Architecture and Model Parameters views
- **THEN** both views display the updated metric from the same app instance

#### Scenario: Revisit one of two ANN placements

- **GIVEN** two slides each contain a `PhysicsPhase` App Component from ANN Demonstrator
- **WHEN** a viewer expands the model architecture in the first component, navigates to the second slide, and returns
- **THEN** the second component starts with the default collapsed UI and the first remains expanded on return
- **AND** the deck can navigate normally after focus leaves the component controls

#### Scenario: Recover from a component startup error

- **GIVEN** a slide contains a component with an authored fallback and the next slide contains ordinary content
- **WHEN** the component's browser startup rejects
- **THEN** the fallback and a component-specific status are visible and the next slide remains reachable
