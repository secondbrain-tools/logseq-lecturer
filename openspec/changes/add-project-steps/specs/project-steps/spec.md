# Project steps

## Purpose

Let a presenter introduce prepared material during a workshop or Lecture while preserving the group's live work between Slides. The [model proposal](../../domain-model-changes.md) defines the terms.

## ADDED Requirements

### Requirement: Prepare project instructions during Edit lecture

Authoring SHALL let the author select an ordinary runtime directory or a Project reference on a Code server Browser Pane. A Project reference SHALL accept a portable key without requiring a step or an action. An optional Project instruction selects prepared material. Replace and Add require a Project key and a step key. Continue requires only a Project key. The editor SHALL distinguish these choices from the existing relative project directory, explain the effect of replacing files and allow a return to the ordinary pane. Existing panes SHALL retain their destination without migration.

#### Scenario: Refer to a local example

- **WHEN** an author selects Project, enters chargesim and leaves Project action unset
- **THEN** the saved pane requests chargesim without a step or local path. Returning to the ordinary directory restores the previous directory setting.

#### Scenario: Prepare a training exercise

- **WHEN** an author creates a Code server pane for Project `sampling`, chooses Add and saves step `measurements` in a graph with a custom prefix
- **THEN** reopening the pane shows all three choices and selecting Continue removes the step from the effective instruction.

#### Scenario: Open an existing project

- **WHEN** an author opens an ordinary Code server pane with directory `examples/sampling`
- **THEN** that directory is still selected and no Project instruction is inferred.

### Requirement: Plan instructions independently of local material

During Plan output, Publishing SHALL validate effective Presentation references and instructions after visibility filtering and associate each with its Slide and pane occurrence. It SHALL reject incomplete combinations, incompatible destinations for one shared live page and invalid keys with source locations. Each key SHALL be a single case-sensitive portable name. Paths, URLs and commands are invalid. The choice of action or step SHALL NOT change shared page identity within a Project.

Check lecture and export SHALL work without access to a Workspace. Publishing SHALL store the planned references and instructions only in the private runtime specification. Generated HTML, PDF and their served resources SHALL exclude prepared files, private paths, step metadata and control credentials. Authored explanations and ordinary Document fallbacks retain their existing visibility and order.

#### Scenario: Prepare one editor across Slides

- **WHEN** two visible occurrences share an editor key for `sampling` with Replace on Slide 1 and Add on Slide 3, and a third occurrence is hidden from the Presentation
- **THEN** planning produces two independently addressable instructions for the same Project and no action for the hidden occurrence.

#### Scenario: Fail before publication

- **WHEN** the step on the measurements pane is changed to `../solution`
- **THEN** Check lecture and Presentation generation identify the step field on that pane and the last completed presentation remains available.

#### Scenario: Export from another machine

- **WHEN** the presenter exports both targets without a selected Workspace
- **THEN** the PDF contains the authored explanation and inspection of the public output finds neither the prepared solution nor an instruction to copy it.

### Requirement: Bind a local Workspace for a presentation

For an authorized Preview or Present opening, Publishing SHALL bind the [resolved Project](../workspaces/spec.md#requirement-resolve-projects-in-the-selected-context) to that opening and delivery using the [reviewed mode](../workspaces/spec.md#requirement-control-local-project-access). Only a selected, enabled and healthy code-server runtime may expose an editor. An instruction SHALL require Prepared steps. A plain reference SHALL use the assigned local original or temporary copy. For Prepared steps a plain reference SHALL show an existing initialized copy or explain that a Replace instruction is required. The presenter SHALL receive an actionable explanation for an absent binding or missing material. A missing Workspace SHALL NOT prevent use of unrelated panes. Opening a Workspace SHALL NOT import, execute or publish its contents.

#### Scenario: Reject an incompatible action

- **WHEN** a trainer opens a Slide requesting Replace for a Project assigned to Local folder
- **THEN** the pane explains that Prepared steps is required and the local original remains untouched.

#### Scenario: Reuse the same Lecture

- **WHEN** the same Lecture is presented with a training Workspace and then in another session with a semester Workspace and each has a different `sampling` starter
- **THEN** the presenter can load the respective starter without editing Logseq and neither session receives the other's live changes.

#### Scenario: Start without local materials

- **WHEN** a reader opens the presentation with no Workspace
- **THEN** the project pane explains that a Workspace is needed, Docs remains usable and no local directory is inferred from the Lecture title.

### Requirement: Apply a project step

Apply a project step starts when the presenter requests a declared instruction for an active presentation in the desktop app. Publishing SHALL identify the target session, Slide, action and Project before a write. Replace and Add SHALL require explicit approval of the reviewed operation. Continue SHALL reuse the current Working copy without writing, reloading or restarting anything. An uninitialized Project requires Replace first. Completion SHALL report the resulting active state or an actionable reason why the requested operation did not complete.

Moving between Slides, refreshing Preview, returning to a tab and opening a second window SHALL NOT execute an instruction. Cancellation leaves the active files unchanged. Neither the presentation nor an embedded page may authorize writes.

#### Scenario: Decline a prepared solution

- **WHEN** the trainer visits the solution Slide, cancels Replace, goes back and revisits that Slide
- **THEN** the editor still contains the group's implementation and no solution files have appeared.

#### Scenario: Continue before starting

- **WHEN** the first requested action for `sampling` is Continue
- **THEN** the app explains that the presenter must first load a prepared step with Replace and creates no empty project.

### Requirement: Replace the working example deliberately

Replace SHALL prepare a fresh editable copy of just the selected step and switch the Project's editor binding to that copy upon success. When replacing existing work the review SHALL warn that live edits and unsaved buffers may be lost and offer cancellation. A failed preparation SHALL leave the previous copy selected. The operation SHALL leave prepared files, other Projects and published outputs unchanged.

#### Scenario: Switch from starter to solution

- **WHEN** the presenter loads starter, creates `attempt.js` and later approves Replace with solution
- **THEN** the editor targets the solution, `attempt.js` is absent from the newly active tree and the original starter still has its original contents.

#### Scenario: Preparation fails

- **WHEN** copying the solution fails for lack of disk space after the first file
- **THEN** the editor still targets the previous exercise, the presenter sees the failure and the partial solution is unavailable as a Project.

### Requirement: Add files without overwriting live work

Add SHALL merge new files and directories into the initialized Working copy. Before any addition, Publishing SHALL identify conflicting relative paths including incompatible file types. A conflict SHALL offer cancellation or explicit omission of the conflicting entries. It SHALL never silently replace a file or directory. The operation SHALL retain the existing editor binding. A failed addition SHALL report any remaining changes and preserve concurrent edits.

#### Scenario: Introduce data midway

- **WHEN** the trainer edits `main.js`, approves Add of `data/samples.csv` and continues to the next Slide
- **THEN** the same editor shows the edited function and can open the CSV, while `solution.js` from a later step remains absent.

#### Scenario: Review an overlap

- **WHEN** the incoming folder contains `main.js` and `plot.js` and a student has already changed `main.js`
- **THEN** the review identifies `main.js` before `plot.js` appears. Cancelling leaves both paths unchanged. Approving omission adds only `plot.js`.

### Requirement: Constrain and reconcile local file operations

The Publishing file adapter SHALL accept only a bound Project, a validated step and an owned session destination. It SHALL reject traversal, links, special files, ambiguous names and overlapping source, session or published roots. It SHALL recheck the reviewed material and destination before writing, serialize changes per Project and prevent replay of a completed request. Invalidated reviews require fresh approval. Recovery SHALL never overwrite a concurrent edit or execute an interrupted action automatically.

Session expiry, stop or delivery replacement SHALL revoke the old operation authority. No operation SHALL restore live changes into another session or copy them back to the source.

#### Scenario: The exercise changes during review

- **WHEN** a new file appears at a destination proposed for Add while the confirmation is open
- **THEN** the new file survives, the obsolete review cannot add other files and a fresh review shows the collision.

#### Scenario: Retry after a lost response

- **WHEN** the same approved Replace request arrives twice and the presenter edits the Working copy after the first success
- **THEN** the second request reports the prior outcome without resetting the edit.

#### Scenario: Revoke a stale action

- **WHEN** a live delivery changes while a review is open or a prepared directory is replaced by a link to another folder
- **THEN** confirmation fails, the linked target remains untouched and the presenter must select a valid step for the current session.
