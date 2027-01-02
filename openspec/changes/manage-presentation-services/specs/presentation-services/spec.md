# Presentation services

## Purpose

Let a presenter rehearse service availability and run a portable demonstration with locally managed programs, containers or existing applications. The [model proposal](../../domain-model-changes.md) defines the terms.

## ADDED Requirements

### Requirement: Reference a service during Edit lecture

Authoring SHALL offer a Service destination with a runtime ID on a Browser Pane and an alternative to entering a preview port in the Live Coding preset. The existing separate port option SHALL remain available. Native saves SHALL retain the existing graph, selection and read-back guards. A reference SHALL NOT specify a launch command, Docker image, host project directory or credential, or silently change the composition.

#### Scenario: Prepare a pair without host ports

- **WHEN** an author chooses Code server with directory `.` and the service `vite` for Preview
- **THEN** the saved pair contains a locked editor and a separate service pane for `vite`. Reopening it shows the service ID with no port required.

#### Scenario: Preserve an externally started preview

- **WHEN** an author reopens a pair configured with Local preview on port 5173
- **THEN** it still uses that port and no Vite service is inferred.

### Requirement: Plan service references without executing them

During Plan output, Publishing SHALL resolve visible named references against the effective Presentation composition, including the service's declared dependencies. Missing, ambiguous, cyclic or unsuitable references SHALL produce located diagnostics before publication. Shared live pages SHALL have compatible destinations. Check lecture and export SHALL require no machine profile, executable, network probe or container. Document-only output SHALL retain static explanations and the existing fallback notice.

#### Scenario: Diagnose an omitted runtime

- **WHEN** a visible service pane requests `vite` while the composition contains only `code-server`
- **THEN** the diagnostic identifies the pane and missing ID, the last good output remains intact and no program starts.

#### Scenario: Generate on a different computer

- **WHEN** an author generates both outputs with valid catalog declarations and no installed editor or Docker
- **THEN** generation succeeds without probing those programs. Neither output contains a machine profile, assigned port, token, private filesystem path or server log.

### Requirement: Configure presentation services locally

Publishing SHALL expose presentation-scoped runtimes from the effective catalog and let the operator save a Service profile for each supported mode. Local SHALL support executable and argument selection, including a trusted start script. Docker SHALL support an image, container port and declared project mount. External SHALL accept an existing HTTP(S) destination. Settings SHALL show the launch source, readiness check, timeout and applicable options, and distinguish installation from permission. Invalid edits SHALL leave the last valid configuration intact.

A service declaration SHALL be reusable through a custom runtime module. A graph field, template title or browser request SHALL NOT supply executable settings. A changed launch definition or provider SHALL require renewed local authorization before execution. Legacy enabled runtime IDs SHALL continue to work with their existing trusted local declarations.

#### Scenario: Add a service without changing the app

- **WHEN** an operator registers a trusted presentation runtime with ID `lab-viewer`, selects a local start script and reopens Settings
- **THEN** the profile still identifies that script and its arguments, and the same check and launch controls are available as for Vite.

#### Scenario: Detect a changed script

- **WHEN** a custom module with an approved ID is replaced with a different start script
- **THEN** opening a Lecture does not run the changed script and the desktop identifies the definition awaiting review.

### Requirement: Check presentation services

Check presentation services begins on a desktop request for one service, all configured services or the selected Presentation. Publishing SHALL report per-service prerequisites, permission, selected provider and a next action for any problem. Distinguish a missing executable, inaccessible script, missing dependency, port conflict, unavailable Docker CLI, inaccessible engine, unsupported engine context, missing image and unreachable external destination. Report detected versions where supported. Results SHALL identify the selection checked and become stale when relevant inputs change.

The check SHALL complete with results or a bounded cancellation or timeout. It SHALL NOT start presentation services, run user start scripts, download software, change the output or enable anything. Only approved version probes and scoped readiness checks may run.

#### Scenario: Rehearse offline

- **WHEN** code-server is installed locally, Docker responds and the selected Vite image is absent
- **THEN** the check identifies the local editor version and offers an explicit image preparation action for Vite. No editor, container or download starts.

#### Scenario: Explain a failed Docker check

- **WHEN** the Docker CLI is present but its engine cannot be reached
- **THEN** the result identifies engine access as the failed prerequisite and leaves local services available for independent checks.

### Requirement: Prepare presentation services

Prepare presentation services begins when the operator explicitly requests an image download or a test start. Publishing SHALL show the selected target and any network or execution effects before proceeding. Downloading SHALL record the resolved image identity and verify local availability. A test start SHALL exercise the configured provider and readiness contract in a disposable session. It SHALL finish by reporting the result and verified cleanup or identifying outstanding cleanup. External checks SHALL leave the external application running.

The desktop SHALL disable the test action and explain the next step for unsaved settings or a missing permission, selection or review on the requested service or a dependency. After confirmation, Prepare presentation services SHALL check the saved prerequisites of the entire requested chain before starting its first service. It SHALL report the outcome on the requested row and identify a blocking prerequisite. A prior manual check SHALL NOT be necessary.

#### Scenario: Test an enabled editor before reviewing it

- **WHEN** Code Server is enabled but has no reviewed profile
- **THEN** Test start is disabled and the dialog points to Review and save without asking for confirmation or starting a process.

#### Scenario: Check the entire pair on demand

- **WHEN** the presenter confirms Test start for a reviewed Vite pair and the configured Vite executable is missing
- **THEN** the Vite row identifies the missing program and the editor never starts
- **AND** after correcting and reviewing the program the presenter can retry immediately without choosing Check saved.

#### Scenario: Prepare before travel

- **WHEN** a presenter downloads an approved code-server image, disconnects from the network and requests a test start
- **THEN** the test uses the recorded local image, verifies its endpoint and removes its own container. No image pull occurs during the test.

#### Scenario: Cancel a rehearsal

- **WHEN** the presenter cancels while a trial process is waiting for readiness
- **THEN** the application ends that process and its owned children, reports the cancellation and leaves an existing live session undisturbed.

### Requirement: Authorize only the selected presentation

Publishing SHALL derive the effective set from the intersection of the exact delivery's captured runtime IDs, local permissions and the operator's opening selection. A selection omitted for an ordinary open defaults to all locally permitted entries in that composition. The session boundary SHALL still reject explicit unauthorized launch requests. It SHALL NOT enable dependencies implicitly, transfer approval to a different definition, or start a service from a tab, port or icon. Disabled services SHALL leave affected panes unavailable without disabling independent pages.

#### Scenario: Change Lectures

- **WHEN** code-server is globally permitted and a presenter opens a Lecture whose composition contains no runtimes
- **THEN** Preview displays that Lecture with zero services and no runtime mismatch. A direct launch request for code-server against this delivery is rejected.

#### Scenario: Open a pinned presentation

- **WHEN** an earlier retained Generation declares just code-server and a newer one also declares Vite
- **THEN** the pinned opening considers only the earlier editor declaration and cannot launch Vite from the current revision.

### Requirement: Run presentation services

Run presentation services begins with an authorized Preview opening or an explicit desktop start for that opening. Publishing SHALL prepare the required session resources, start selected dependencies in order and expose only ready endpoints to matching clients. Repeated requests for one active instance SHALL be idempotent. Local and Docker launches SHALL default to an automatically assigned loopback host port. An explicit local port conflict SHALL fail visibly without connecting to an unrelated process or guessing a replacement.

An enabled launch failure SHALL retain the existing bounded startup failure and cleanup behavior. The process completes on stop, cancellation, expiry, failed startup or loss of the authorized delivery. It SHALL revoke affected bindings, release owned resources and report any incomplete cleanup. A separately authorized pinned session SHALL remain independent.

#### Scenario: Share the live exercise

- **WHEN** a presenter opens the approved code-server and Vite pair with a prepared example, edits a visible string and saves it
- **THEN** Vite serves the changed string from the same session copy. The two services use distinct endpoints. Opening another tab and refreshing the session does not relaunch them. The original material and published files retain their original bytes.

#### Scenario: Handle a startup failure

- **WHEN** the editor becomes ready and Vite then times out
- **THEN** startup reports Vite and the failing readiness check, revokes the editor binding and stops the editor started for that attempt. A later retry can succeed.

### Requirement: Respect provider ownership and readiness

Each provider SHALL implement bounded inspection, startup or attachment, readiness, status and release. A Local launch SHALL use the authorized argument vector and track its process group. A Docker launch SHALL use an approved local image, a loopback host mapping, a session-specific container identity and only approved session storage. It SHALL NOT implicitly pull images or expose the Docker socket, host networking, privileged mode or arbitrary host directories. An External attachment SHALL probe only the configured destination and SHALL never start, stop, restart or reconfigure the external process.

An endpoint SHALL pass its declared readiness check before binding. Failed checks after activation SHALL withdraw obsolete bindings. On recovery from interruption, Publishing SHALL verify instance ownership before cleanup. An ambiguous instance SHALL be reported without terminating it.

#### Scenario: Stop only the demonstration

- **WHEN** an editor container and an unrelated container use the same image and the presenter stops the editor
- **THEN** only the recorded editor container is removed. Reopening Preview does not recover its old endpoint.

#### Scenario: Disconnect an external viewer

- **WHEN** a presenter attaches an external dashboard, its health probe later fails and the session closes
- **THEN** the pane loses its destination and the application sends no shutdown or restart request to the dashboard.

### Requirement: Operate a live presentation from the desktop

Publishing SHALL show per-instance state, provider, current endpoint when available and bounded diagnostic output with sensitive values removed. Authorized desktop actions SHALL include start, stop, restart, open and logs where meaningful. External instances SHALL offer connection checks and disconnect in place of process controls. Stop and restart SHALL show affected dependents before disrupting them. A stopped service SHALL remain stopped across polling. The deck SHALL receive only the client data it needs, with no desktop control authority.

#### Scenario: Restart only the preview

- **WHEN** the operator restarts Vite after saving an editor change
- **THEN** the preview receives its verified new binding, the editor keeps the same instance and file contents, and stopping Vite leaves the editor running.

#### Scenario: Keep control private

- **WHEN** a page using a valid Preview cookie attempts to restart the editor and an operator opens a log containing a configured secret
- **THEN** the page cannot restart the editor and the displayed log omits the secret.
