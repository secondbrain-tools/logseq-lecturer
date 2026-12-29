# interactive-app-components Specification

## Purpose

Place a component from a selected app in a native presentation and preserve
authored static content where the component cannot run.

## Requirements

### Requirement: Author an App Component placement

During Install schema, Authoring SHALL preview and add the native App Component
type and its local app ID and component ID properties. During Edit lecture,
authors SHALL be able to add the type within a Slide, save those exact IDs, and
attach ordinary child blocks as static fallback. The existing typed editor and
native read-back SHALL confirm completion. Replacing a legacy slot is an
explicit author action. A placement SHALL identify a component using data
values. The type SHALL accept neither author-supplied markup for the host nor
an executable module path.

#### Scenario: Save and reopen a migrated Architecture placement

- **GIVEN** the additive schema is installed in a native DB graph
- **WHEN** an author creates an App Component inside a Slide, saves `llm-explainer` and `slide-architecture`, and adds a fallback paragraph
- **THEN** reopening the block displays the two saved IDs and the graph retains the fallback paragraph as its child
- **AND** other legacy blocks in the graph retain their existing content

### Requirement: Resolve component placements for Presentation

Publishing SHALL resolve each Presentation-visible App Component during Plan
output against the effective Presentation composition. It SHALL require a
supported app-owned declaration for the requested exact pair and a captured
browser module entry with the declared ownership. It SHALL reject missing
IDs, missing selected apps, unknown components, and absent or invalid declared
client resources with a Presentation diagnostic that identifies the failing
placement when applicable. Failed requested output SHALL follow the existing
atomic generation rule. A block outside a Slide or in a presenter note is an
invalid placement. Document-only planning SHALL require no app component
resolution.

#### Scenario: Change the selected app without changing the block

- **GIVEN** a Lecture has a committed Reveal generation with a visible `llm-explainer / slide-architecture` placement
- **WHEN** a user requests Reveal export with only the Standard ANN App Preset effective
- **THEN** the diagnostic identifies the Architecture block and the missing `llm-explainer` app
- **AND** the existing committed generation remains current

#### Scenario: Reject a declaration whose entry belongs to another artifact

- **WHEN** a selected app declares a browser entry whose staged path is owned by a different artifact
- **THEN** Logseq Lecturer reports a client resource ownership error and commits no new requested output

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

### Requirement: Preserve authored fallback in Document output

During Plan output, Publishing SHALL represent an App Component in Document
output using its visible fallback content. A placement without visible fallback
SHALL contribute no interactive placeholder. Publishing SHALL apply ordinary
child visibility, layout and occurrence rules. Document output SHALL exclude
app component code and SHALL NOT require component assets.

#### Scenario: Compile a PDF without the LLM model or App Preset

- **GIVEN** a valid in-slide placement has a fallback paragraph and another placement has no fallback
- **WHEN** the user requests only Document output with no LLM app selected
- **THEN** the compiled PDF contains the fallback paragraph and omits the empty component

### Requirement: Edit composition artifact lists as ordered entries

During Edit lecture, Authoring SHALL present the Apps, Plugins and
Runtimes properties and the existing additional and excluded lists as
individual entries in both Lecturer editors. It SHALL allow adding and
removing IDs and distinguish an inherited value from a locally empty list.
Saving SHALL use the existing artifact ID validation and native storage
contract, preserving the order of retained entries.

#### Scenario: Remove the last local app and then restore inheritance

- **GIVEN** a Lecture contains one locally selected app
- **WHEN** an author removes the entry and saves
- **THEN** the stored Apps value is an explicitly empty list and the editor shows that it uses an empty list
- **AND WHEN** the author chooses Inherit and saves
- **THEN** the Lecture has no local Apps value

### Requirement: Suggest graph-authored App IDs

During Edit lecture, the App Component App ID field SHALL suggest the
IDs in the enclosing Lecture's local Apps value, or the referenced Design
Profile's Apps value when the Lecture inherits. An explicitly empty local
value SHALL suppress the inherited suggestions. The field SHALL remain
editable for other exact IDs. A suggestion SHALL affect the graph only
through the ordinary guarded save.

#### Scenario: Follow the Lecture and Design Profile selection

- **GIVEN** a Design Profile lists `llm-explainer` and an enclosing Lecture inherits Apps from that profile
- **WHEN** the author opens App ID on an App Component
- **THEN** the suggestions include `llm-explainer`
- **AND WHEN** the Lecture saves an explicitly empty Apps list
- **THEN** the next refreshed editor offers no inherited App ID and still accepts a typed value

### Requirement: Recognize App Components in Logseq

Authoring SHALL identify App Component blocks visually and present a readable
component name derived from the Component ID in both Lecturer editors.
When the name is available, Authoring SHALL show it as the primary title
beside the plug glyph, with App Component as the secondary label. The
title SHALL wrap in a narrow editor. The editable Component ID SHALL retain
the exact app-defined value.

#### Scenario: Recognize a migrated Architecture block

- **WHEN** an author opens an App Component with Component ID `slide-architecture`
- **THEN** the editor shows Slide architecture as the primary title beside the plug glyph, with App Component below
- **AND** the stored Component ID remains `slide-architecture`

### Requirement: Identify static document fallback in Logseq

During Edit lecture, Authoring SHALL identify the App Component child
area as **Document fallback** in the outline and explain its purpose in the
inspector. The guidance SHALL use the existing visibility choices to
distinguish Document-only content from content also available to Reveal as
fallback. Showing guidance SHALL leave authored content and values intact.

#### Scenario: Use a diagram only in the PDF

- **GIVEN** a Slide contains an App Component visible in both outputs and a diagram child set to Document only
- **WHEN** the author opens the App Component and requests both outputs
- **THEN** the Logseq editor identifies the child area as Document fallback
- **AND** the PDF contains the diagram and the Reveal output retains the interactive host without the diagram

### Requirement: Publish selected large app resources

During Capture snapshot and Publish generation, Publishing SHALL preserve
the SHA-256 identity and exact captured bytes of selected app resources,
including resources larger than the in-memory snapshot budget. An app's
explicit resource path selection SHALL apply regardless of file size.
Publishing SHALL reject an input detected changing during capture before
committing the requested output.

#### Scenario: Publish a local inference model

- **GIVEN** a selected App declares a local 624 MiB model among its included files and leaves a development archive out of the selection
- **WHEN** the author exports the Presentation
- **THEN** the committed Presentation includes the model with its captured size and SHA-256, omits the archive, and serves the model at its published resource path

#### Scenario: Capture a replaced model with its original modification time

- **GIVEN** a Presentation was exported with a selected model
- **WHEN** the model is replaced with different same-size content, its modification time is restored, and the author exports changed outputs
- **THEN** the new Presentation has a new input fingerprint and references the new bytes, while the previous Generation retains the original model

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

### Requirement: Supply the built-in demonstration App

The reviewed public catalog SHALL supply the App `lecturer-demo` with a Component declaration for `experiment-controls`, `experiment-histogram` and `experiment-summary`. No Template default and no App Preset of the public catalog SHALL select the App; a Lecture or a Design profile selects it through its Apps list. The App SHALL keep one experiment per deck: the number of dice, the recorded sums and whether automatic rolling is on. Every occurrence of its Components SHALL show that experiment. Each `experiment-histogram` occurrence SHALL keep its own display option, counts or shares. Changing the number of dice SHALL clear the recorded sums. Automatic rolling SHALL add samples only while at least one occurrence of the App is visible. The App SHALL run from its captured files alone: it SHALL request no network resource and SHALL import no module outside its own artifact.

#### Scenario: Roll on one Slide and read the result on two others

- **GIVEN** a Presentation with `experiment-controls` on one Slide, `experiment-histogram` on the next and `experiment-summary` on the third
- **WHEN** the viewer selects two dice and activates **Roll** three times on the first Slide, then opens the second and the third Slide
- **THEN** the histogram shows three samples distributed over the sums 2 to 12
- **AND** the summary reports three samples and an expected mean of 7

#### Scenario: Keep the display option of each histogram

- **GIVEN** one Slide contains two `experiment-histogram` occurrences and the experiment holds ten samples
- **WHEN** the viewer switches the first histogram to shares and then activates **Roll** in a controls occurrence
- **THEN** the first histogram shows shares and the second shows counts, and both show eleven samples

#### Scenario: Clear the samples when the number of dice changes

- **GIVEN** the experiment holds samples of two dice
- **WHEN** the viewer selects three dice
- **THEN** every visible occurrence shows no sample, and the summary reports an expected mean of 10.5

#### Scenario: Pause automatic rolling while no occurrence is visible

- **GIVEN** automatic rolling is on and the summary reports 40 samples when the viewer leaves the Slide
- **WHEN** the viewer stays for two seconds on a Slide without an occurrence of the App and returns
- **THEN** the summary reports 40 samples on return and continues to count from there

#### Scenario: Leave Presentations without the App unchanged

- **GIVEN** a Lecture whose effective Apps list does not contain `lecturer-demo`
- **WHEN** its Presentation is generated with the built-in catalog
- **THEN** the build contains no file below `apps/lecturer-demo/`

### Requirement: Show the rolls that form the demonstration distribution
The built-in experiment SHALL record at most 300 rolls per run and stop automatic sampling at that limit. The controls SHALL show the recorded rolls stacked by sum, scaling them to fit while keeping sum labels fixed. Visible additions SHALL fall into place unless reduced motion is requested. Reset or a dice change SHALL clear the display with the sample. Navigation SHALL preserve all recorded rolls independently of animation progress.

#### Scenario: Watch two equal sums
- **WHEN** two rolls show three plus four and five plus two
- **THEN** two rows occupy the column marked seven and the histogram counts two sevens

#### Scenario: End a run during a batch
- **GIVEN** the experiment has 275 samples
- **WHEN** the viewer requests the next batch
- **THEN** the experiment records 25 more rolls, shows 300 samples and accepts no more rolls until reset or a dice change

#### Scenario: Skip the motion
- **WHEN** a viewer with reduced motion requests 100 rolls
- **THEN** the controls show the completed distribution immediately and the summary reports 100 rolls

### Requirement: Inspect shared rolls in generated Presentations
The built-in controls SHALL show the dice count graphically and land the tray on the last recorded faces, including for a batch. Each histogram SHALL initially hide the expected curve and the per-sum 95% prediction range. It SHALL allow independent selection of a sum, units, overlays and replay position. Replay SHALL show prefixes of the recorded sequence without modifying the experiment. Hidden or disposed occurrences SHALL stop replay.

#### Scenario: Compare two portions of one run
- **GIVEN** a viewer has rolled 100 times and two histograms show that experiment
- **WHEN** the viewer selects Expected on the left and moves its slider to the tenth roll
- **THEN** the left chart compares the first ten observations with the model, the right shows all 100 observations without the model and the summary still reports 100

#### Scenario: Reveal a range for one sum
- **WHEN** a viewer selects seven and the 95% range after 100 two-dice rolls
- **THEN** the interval for that count is 10 to 24 and the expected curve remains off until selected
