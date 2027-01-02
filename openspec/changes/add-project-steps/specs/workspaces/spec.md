# Workspaces

## Purpose

Let a presenter organize local materials around reusable Lectures, choose the context for a run and inspect another context independently. The [model](../../domain-model-changes.md) describes the proposed terms.

## ADDED Requirements

### Requirement: Manage Workspaces

Manage Workspaces begins when the operator opens Workspaces or requests a management command. Publishing SHALL show all registered Workspaces, identify the active one in text and let the operator inspect and edit any of them independently of activation. The tree SHALL place Projects beneath their assigned source and show Shared projects under each Workspace. The detail pane SHALL follow the selected item. The Workspaces tab and global switcher SHALL offer one **Add workspace…** command for new and existing folders. The tab SHALL also offer creation from the current Lecture selection.

Publishing SHALL inspect the chosen folder before offering initialization. A valid Workspace SHALL open for inspection without reinitialization, duplicate registration or automatic activation. For a new or ordinary unregistered folder, Publishing SHALL suggest its name and require confirmation before writing. Missing settings at a registered root, incomplete metadata, invalid settings and unsupported versions SHALL produce an error without replacement.

Publishing SHALL support creating, opening, renaming, editing the description and root and output directories, duplicating and removing a registration. A successful edit SHALL persist the reviewed configuration and refresh all views. Cancellation, stale edits and failed saves SHALL preserve the previous configuration. Removing a registration SHALL leave directories, generated files and Logseq content intact. Opening a directory SHALL grant no service or original file access.

#### Scenario: Add a course folder

- **GIVEN** the unregistered folder SS 2027 contains lesson notes and no Workspace metadata
- **WHEN** the presenter chooses Add workspace and accepts the suggested name SS 2027
- **THEN** the new Workspace appears selected with no Projects, the notes are intact and the active workshop stays active.

#### Scenario: Return to a registered course

- **WHEN** the presenter adds the same SS 2027 folder again from the global switcher
- **THEN** the existing SS 2027 row is selected once, with its saved assignments and no name prompt.

#### Scenario: Protect an incomplete Workspace

- **WHEN** the chosen folder contains a .lecturer directory with a missing workspace.json
- **THEN** the presenter sees which file is missing and no settings are created.

#### Scenario: Inspect a future semester

- **WHEN** SS 2027 is active and the operator selects Software Engineering under WS 2027 in Workspaces
- **THEN** the details show the winter assignment and its Projects while Publish, the header and the current Preview still use SS 2027.

#### Scenario: Remove a registration

- **WHEN** the operator removes an inactive workshop from the list and later opens its folder again
- **THEN** its saved assignments are available again and its source files and previous PDFs are unchanged.

### Requirement: Activate a Workspace

Activate a Workspace starts when the operator selects a Workspace or No workspace in the global header or explicitly activates it in Workspaces. Publishing SHALL make the same switch available from every tab, persist the choice and restore the corresponding Lecture selection, output folder and local preferences. A successful switch SHALL update the active label and future Publish requests together. A failed switch SHALL keep the previous active state and explain the failure. No workspace SHALL preserve the independent existing desktop workflow.

A switch SHALL keep live and pinned presentations bound to their original materials. For Single Window, a later Preview request with a different Workspace, Lecture source or effective Project assignment SHALL require a fresh authorized opening even if the Lecture and output folder are unchanged. Auto-generate SHALL stop accepting old work before watching the new selection and resume only when the new graph, selection and destination are ready. Earlier jobs and callbacks SHALL never write to the newly selected destination or replace its status. A switch SHALL NOT generate files, start services or create missing Projects by itself.

#### Scenario: Switch during a class

- **WHEN** a trainer switches from Workshop to SS 2027 during an active Workshop demonstration
- **THEN** the open editor retains its Workshop files, the next Publish request uses the SS 2027 selection and a late Workshop completion cannot mark the SS 2027 slides current.

#### Scenario: Preview one Lecture through a second source

- **GIVEN** Architecture is open in Single Window for Engineering and Workshop assigns another folder to the same Project key
- **WHEN** the presenter selects Workshop and requests Preview for Architecture in the same output folder
- **THEN** selection alone leaves the Engineering editor intact. The Preview request prepares a fresh Workshop session before reusing the window. Failed preparation leaves the previous valid target displayed.

#### Scenario: Present without a Workspace

- **WHEN** the presenter selects No workspace after configuring a course
- **THEN** the previous independent Lecture selection and output folder return and an ordinary Lecture can still be presented.

### Requirement: Assign Lecture sources

Publishing SHALL offer the same assignment, removal, Project configuration and folder opening operations in Workspaces and through relevant Publish context menus. Operators SHALL be able to create a Workspace from a selection, assign a parent page, Lecture group or individual Lecture, inspect its origin, members and count, and override its project and output directories locally. A Workspace view in Publish SHALL show only assigned Lectures under their sources with separate generation and Project readiness text. Project details SHALL be optional there.

A parent page SHALL follow the eligible descendant and contained Lectures of the existing page hierarchy on refresh. A Lecture group SHALL use the existing ordered references. Each association SHALL use graph and native object identity, survive renames and report missing or foreign sources without matching by title. Membership changes SHALL leave saved project files intact. Local assignments SHALL NOT edit Logseq or require new Lecture groups.

#### Scenario: Reuse an existing page

- **WHEN** the operator assigns the Software Engineering parent page from Publish and later adds Testing below it in Logseq
- **THEN** refreshing shows Testing under that source in both views without changing a curated Workshop group that references only Architecture.

#### Scenario: Recover a missing source

- **WHEN** the linked Lecture group is removed and a different group has the same title
- **THEN** the assignment shows that the original is missing and offers an explicit reassignment. The other group inherits no Projects.

### Requirement: Configure Projects

Configure Projects begins when an operator inspects an assignment or requests a Project change. Publishing SHALL derive needed Project keys from effective Presentation references, list each under its source with the Lectures that use it, and show missing, incompatible and ready states. Missing keys SHALL appear as unconfigured requirements without creating files. Refresh SHALL preserve explicit assignments and distinguish an unreadable Lecture from a Lecture with no requirements.

Publishing SHALL offer assignment to a Project, creation from a reviewed folder or empty directory, copying, linking and deferral. It SHALL show the key, display name, source, directory, working mode, detected steps, requested services and usage. Save SHALL revalidate the assignment and report the resulting state. Open folder SHALL delegate content browsing to the system file manager. Test project SHALL require an explicit request and reuse reviewed presentation service checks and cleanup. No test SHALL change a live session or apply a prepared step to it.

#### Scenario: Prepare a missing demonstration

- **WHEN** two Lectures request sampling under Engineering and one requests webshop under Web
- **THEN** Engineering shows sampling once with two uses and Web shows webshop as unconfigured. Linking a folder to sampling leaves webshop unresolved and creates no webshop directory.

### Requirement: Resolve Projects in the selected context

Publishing SHALL resolve a key first from an explicit individual Lecture override in the selected source, then from that source and finally from Shared projects in the Workspace. An invalid higher priority assignment SHALL report its error without silently substituting another. A Lecture reached through two sources SHALL retain both contexts. A request missing a necessary choice SHALL ask for the source before opening or writing. An ordinary export SHALL keep graph and Lecture identity and coalesce identical generation requests to the same output directory.

#### Scenario: Reuse a Lecture in two events

- **WHEN** Architecture uses demo through Engineering and Workshop with different folders
- **THEN** opening the Workshop row selects its own demo. Opening without a source prompts for a choice instead of taking the first match.

#### Scenario: Resolve an override

- **WHEN** a Lecture override for sampling is missing on disk and the group and Workspace both have valid copies
- **THEN** the missing path is reported. Removing that override selects the group copy. Removing the group assignment makes the shared copy effective.

### Requirement: Control local Project access

Publishing SHALL distinguish Local folder (persistent edits to an original), Working copy (a private temporary copy of a selected source) and Prepared steps (the [approved step workflow](../project-steps/spec.md#requirement-apply-a-project-step)). Original access SHALL require explicit local review of the resolved folder, service and persistent edit consequences before use. Imported settings, paths authored in Logseq and previously approved launch programs SHALL NOT grant that authority. A changed target or unsupported provider SHALL block access until resolved. Ending a session SHALL remove only owned temporary material.

Project service preferences SHALL remain subject to the selected delivery, local permission, reviewed profile and opening selection. A supported editor and preview pair SHALL use the same authorized directory. Unavailable bindings SHALL explain the remedy without substituting a runtime directory or affecting independent panes.

#### Scenario: Choose whether edits persist

- **WHEN** the operator edits a file in Working copy mode and closes the session
- **THEN** the source remains unchanged. After explicitly approving Local folder for the same example, a saved edit persists in the original after closing.

#### Scenario: Refuse implicit access

- **WHEN** a newly opened Workspace points to a local repository and code-server is permitted globally
- **THEN** opening the editor explains the required folder review and exposes no repository until approval.

### Requirement: Duplicate a Workspace deliberately

Publishing SHALL offer a new name and destination and a review of source assignments, Project definitions, prepared files, template preferences and service selections. It SHALL distinguish independent material copies from shared original references, warn before retaining links and allow unresolved assignments. New copies SHALL never overwrite existing files. By default the target SHALL start with a fresh output directory and no generated history or live edits. Duplication SHALL exclude active sessions, credentials and execution and folder approvals. Failures SHALL preserve the original and report any incomplete target without registering it as ready.

#### Scenario: Start SS 2027

- **WHEN** the operator duplicates WS 2026 into SS 2027, copies the sampling steps and declines a shared repository link
- **THEN** sampling has an independent starter, the repository needs configuration, the earlier output remains in WS 2026 and the operator can review SS 2027 before activation.

### Requirement: Browse Artifacts by Workspace

Artifacts SHALL remain a separate tab. Publishing SHALL let the operator filter recorded outputs by Workspace and source, including inactive Workspaces, without activating them. Present existing slides SHALL use the selected output and its explicit context. A missing historical assignment SHALL never cause the active Workspace to supply its files implicitly.

#### Scenario: Revisit last semester

- **WHEN** SS 2027 is active and the operator filters Artifacts to WS 2026 and opens the Architecture PDF
- **THEN** the winter PDF opens and Publish continues to target SS 2027.
