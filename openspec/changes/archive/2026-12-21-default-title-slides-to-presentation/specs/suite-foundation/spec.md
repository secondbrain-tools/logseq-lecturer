# Delta: suite-foundation

## ADDED Requirements

### Requirement: Default a Title Slide to the presentation output

During Plan output, Publishing SHALL use `presentation` as the final Visibility fallback for a Slide with the native Title choice when local and otherwise applicable configured Visibility values are absent. The generic Visibility fallback remains `show` for other content. An excluded Slide SHALL exclude its branch according to existing Visibility rules. Existing Publication output restrictions, explicit Visibility values and the document title generated from Publication metadata retain their behavior.

#### Scenario: Export a Publication with a default Title Slide

- **WHEN** a Publication titled Research Notes contains a Title Slide titled Talk Cover with a child subtitle Deck Introduction, a Standard Slide titled Methods, and no Visibility overrides or configured defaults on either Slide, and an author exports both outputs
- **THEN** the presentation contains Talk Cover and Deck Introduction, while the PDF contains Research Notes and Methods and omits both Talk Cover and Deck Introduction

#### Scenario: Explicitly include a Title Slide in both outputs

- **WHEN** an author sets that Title Slide's Visibility to Always and exports both outputs again
- **THEN** the presentation and PDF each contain Talk Cover and Deck Introduction, and the PDF still contains its own Research Notes title

#### Scenario: Retain a configured Visibility default

- **WHEN** a Publication uses a supported Template that provides `show` as its Visibility default and contains a Title Slide with unset local Visibility
- **THEN** both enabled outputs contain the Title Slide and its eligible child content
