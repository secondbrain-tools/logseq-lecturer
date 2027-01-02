# Runtime

The Lecturer app captures the selected Lecture, plans the enabled targets and stages the requested HTML and PDF. Direct publication installs changed files at the stable Current build path and records completion after validation and cleanup. A journal restores affected files before Preview or another export uses an interrupted build. Live Preview opens verified resources from the completed revision. When history is enabled, Lecturer commits an immutable Generation and projects it into the same Current build path. Pinned Preview reads retained Generations in either mode.

Both modes capture the configured number of ancestor labels with the selected Lecture and allocate readable paths. Ownership metadata keeps the graph and Lecture identities available for directory checks. Generation location metadata maps immutable Generation identities to the stored directories. On the first readable commit for a legacy Lecture, the store activates the prepared location atomically. Pinned lookups still resolve earlier retained Generations. The [implementation map](implementation-map.md) owns the publication and Preview bindings.

## Following an edit in Preview

[Follow preview](domain-model.md#follow-preview) opens a live link for the selected Lecture. The first desktop Preview of each Lecture in a session requests slides even if output already exists. Later openings reuse available slides. [ADR-suite-010](adr-suite-010.md) explains how the completed Direct Output build or the current Generation supplies the live result. A pin keeps its retained Generation.

The desktop keeps the Preview destination in its window state. Browser hands the live address to the default browser. Single Window controls an isolated Chromium app page over private pipes. Each Preview request verifies the entrypoint. A matching live opening with unchanged permissions can be activated in place. A different Lecture, server or invalid opening needs a fresh ticket before navigation. See the [Preview delivery bindings](implementation-map.md#preview-delivery).

Present runs incremental slides-only generation before opening the detached presentation frontend. A failed or cancelled run stops before opening. Present existing slides and activation of a slide artifact go directly to the detached opening. The desktop can close its dedicated Preview without shutting down that presentation.

Generate and Preview report progress through a queue for each run. The Tk thread can read the published output to refresh available actions while the worker checks the graph. The worker can release the publication lock without waiting for Tk to display progress. The desktop processes queued updates in order and stops polling the queue when the run ends.

After a successful result, the desktop wakes the in-process service. The service checks the completed output again. Periodic checks allow a detached server or a reconnecting tab to catch up after missed notifications. An unchanged Presentation can show a new freshness warning without reloading. Withdrawal makes the live view unavailable.

For a compatible text edit, the live shell compares the new HTML with the original deck source. It binds the session to the new revision and updates the affected text in the running Reveal deck. A change to slide structure, a different resource directory or a failed compatibility check makes the shell load the new deck in the frame. Preview preserves the numbered slide and fragment where possible. If the deck is shorter, Preview moves to its last slide.

A text edit can change the HTML while keeping the same stylesheet and modules. [ADR-suite-008](adr-suite-008.md) separates the HTML revision from the resource directory. Changing any dependency changes the directory address. The [delivery adapter](implementation-map.md#preview-delivery) verifies requested files and handles session and availability checks independently of browser caching.

Opening checks the selected HTML entrypoint. The delivery adapter checks other declared resources on request. Publishing reuses digest evidence for matching opened regular file versions when validating output or comparing a Current build. A missing or changed file triggers verification and the applicable repair or failure path. The browser can load bundled table styles without following their import chain.

## Automatic updates

An edit can reach the app through a change notice even when the plugin has no controls on that page. Auto Generate checks the selected outline and its dependencies independently. Multiple notices can share a pending check. A gap requires reconciliation, and an unannounced move into the selection remains observable by polling.

If successive edits to the same Lecture interrupt two automatic runs before either delivers fresh slides, the worker spaces further starts at least 1.5 seconds apart. The configured debounce still applies. The worker keeps checking for changes during the wait. A new selection, a different session or a file or template change clears the delay. Interrupting PDF compilation after fresh slides are available does not count toward this delay.

Before enabling Auto Generate, the desktop takes a nonblocking file lock per selected Lecture under the artifact root. Another desktop requesting an overlapping selection reports the conflict before starting its monitors. The worker updates its locks for changed selections before export and releases them on exit. Explicit exports still participate in the ordinary job sequence.

### Slides before PDF

When desktop Auto Generate requests both enabled outputs, it publishes changed slides first. The desktop wakes live Preview before the PDF compiler starts. The browser can display the edit while the previous PDF remains available with its recorded freshness. On a first run there may be no PDF yet.

An unchanged Presentation can be reused. A fresh Document needs no further work. Otherwise, the worker checks that the original job still owns the request in the same session before reserving the Document job. Completing the PDF leaves the displayed slide and fragment in place. A failed compilation leaves the published slides available. If the previous PDF cannot be retained safely, the worker rebuilds both outputs together.

[ADR-suite-023](adr-suite-023.md) explains why one edit can produce two Generations. The [implementation map](implementation-map.md#ordered-automatic-publication) traces the checks between jobs. Manual Generate and CLI export still publish the requested outputs together.

## Editing in Logseq

The toolbar offers a Lecture tag for the current page. For an untyped outline row, Authoring checks its direct parent and the Lecture's Structure before offering a Chapter or Slide tag. For Slide content, the inline adapter reuses tracked ancestor reads to distinguish ordinary Groups from Browser entries. The disclosure presents eligible installed types without writing. Activation enters the shared save queue and checks the graph, target, ancestor path and selected tag identity again. After native tag read-back, the existing Start values and inline editor flows handle the tagged node.

During Edit lecture, Authoring derives formatting eligibility from current outline containment and selects a field subset from own content, including native code display metadata. Ordinary text inside a Slide has no contextual formatting surface. Explicit Lecturer-tagged content uses its existing editor, including Table captions. General Block settings are excluded from the untagged menu. Outline controls and the inspector share typed saves that recheck graph, Slide context, applicable fields and concurrent values before a native write and read-back. Discovery does not add tags or values. Contextual eligibility does not suppress unrelated native editors.

On a native DB change, Authoring distinguishes complete ordinary rows from changes that may affect definitions. A move can include a page and both parents. Authoring rechecks the affected rows and dependent models across views. A complete plain paragraph can retain a negative result without another read. Authoring keeps unrelated results within the same graph and replaces the native read cache for the new revision. Unknown changes invalidate discovery. Styles use the last confirmed projection to avoid rescanning tagged content for unrelated text. These decisions never authorize a save.

The initial tagged rows for start values can also supply Slide controls while ordinary blocks load. Authoring checks coverage and intervening changes before reuse. When a move also reports a tagged parent, a full read must confirm that parent before reuse. A read-only exclusive check can delay an outline update without producing a DB event. In that case the outline schedules another attempt.

The loaded editing model also supplies a pure ribbon description for header controls, task groups and default-state captions. Navigation and detail opening reuse the loaded data. Leaving an edited text field can submit its draft for guarded read-back. The shared application queue orders saves within the plugin, and each confirmed write acknowledges the draft revision it submitted. Displaying a normal fallback does not run a second effective-export resolver in Authoring.

## Generate from the command line

`logseq-lecturer generate` loads the desktop settings, or the file named by `--config` or `LOGSEQ_LECTURER_CONFIG`, and validates them before it connects. It connects through the same gateway and refreshes the same Lecture selection as the desktop list. It resolves each Lecture reference to exactly one Lecture key, or stops with a reference error before any write. The request then follows the desktop Generate path through `NativeProcessor`, so incremental decisions, staging, direct installation and its interruption recovery are identical. With `--into`, an explicit build writer claims the destination before staging and installs the build flat into that folder, keeping its bookkeeping under `.lecturer`. Check lecture captures and prepares the same request without creating a job or writing output. `watch` and `preview` reuse automatic generation and the preview service until SIGINT or SIGTERM.

## Present browser panes

During Plan output, Publishing filters entries by target, resolves the initial splits and checks shared destinations. A Presentation carries the initial tree and public addresses. The Document keeps the ordered explanations and website links. The private runtime specification binds each source UUID to its session inputs.

Reveal establishes the Slide occurrences before the browser view attaches. Selecting a tab submits a command to the occurrence controller. The layout function checks locks and capacity, then the view replaces the controls and measures the visible page positions. A deck owns the frames independently of those controls. Unopened tabs allocate no frame. A session name and a page key let matching occurrences use the same live page on different Slides.

Preview supplies runtime destinations after it verifies the delivery. The code-server working copy belongs to that session. Expiry or a changed binding removes affected frames. A Presentation with Browser Panes reloads as a complete deck on live replacement. The existing text-only update path remains available to compatible decks without Browser Panes.

## Run presentation services

Publishing captures the runtime manifests, resource hashes and pane references during generation. The desktop supplies local permissions, reviewed profiles and the Lecture selection at opening. The Preview controller resolves these against the authorized delivery. It separates live Preview from each pinned opening, even for the same delivery in the same browser. A failed launch requires a fresh opening. Lease renewal cannot launch a service. It copies verified resources into the session and starts prerequisites first. The editor and Vite share the selected project directory. A successful readiness probe supplies the corresponding Browser Pane binding.

The desktop controls the in-process Preview directly and uses authenticated requests for the detached server. A restart can replace one binding while preserving independent frames. Session shutdown releases managed processes and containers and removes the connection to external services. Recovery checks recorded ownership before removing abandoned instances.

## Switch teaching materials

**Activate a Workspace** reads a revision-checked local descriptor and restores the corresponding desktop view. The watcher stops before the selection and destination change. The desktop invalidates old results and parks the previous Preview server. Inspecting an inactive assignment leaves the active view and open sessions untouched. A new opening carries the selected source and reviewed Project bindings on the private control channel.

**Apply a project step** resolves a captured Slide occurrence against one runtime session. The desktop requests review. Replace stages a new directory and checks the paired preview before switching the editor binding. Add installs new entries exclusively and reports conflicts. Continue reuses the current binding. The session owns temporary directories. The original source and the generated presentation remain outside that cleanup.

## Interactive slide components

Publishing resolves visible App Component blocks against the selected apps
and captures their entry modules before committing the Reveal output. The
native deck supplies each app with the host and lifecycle of its placement.
Document planning uses the authored fallback content. The
[implementation map](implementation-map.md) owns concrete boundary bindings.
