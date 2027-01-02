# Design for Workspaces and Project steps

## Approach

Use the [Workspace and Project contracts](specs/workspaces/spec.md) for local setup and the [step contract](specs/project-steps/spec.md) for prepared files. Follow the [decision proposals](architectural-decisions.md). The [future concept](future-concept.md) does not expand this design.

For Prepared steps, a trainer can populate this example in a file manager. The Project needs no per-step manifest.

```text
Vue training/
  projects/
    sampling/
      steps/
        01-starter/
          main.js
        02-measurements/
          data/
            samples.csv
        03-solution/
          main.js
          plot.js
```

| Slide | Project | Action | Step | Intended demonstration |
| --- | --- | --- | --- | --- |
| 1 | sampling | Replace | 01-starter | Open the initial code and edit it. |
| 2 | sampling | Continue | — | Keep editing the same live page. |
| 3 | sampling | Add | 02-measurements | Introduce the CSV beside the edited code. |
| 4 | sampling | Replace | 03-solution | Deliberately show another version after saving any work to keep. |

The operator can omit the Workspace entirely. Keep existing graph membership independent of local settings. Prepared materials are local prerequisites for the exercise, outside the Generation and Current build. A pinned deck pins instructions. It cannot reproduce a historical Workspace whose contents have since changed.

## Desktop workflow

The proposed header and tab order keep the active context visible while the operator browses another Workspace.

```text
Graph: Practice        Workspace: [SS 2027 ▾]       Logseq   Preview   Presenting

Publish   Workspaces   Artifacts   Problems   Log

Workspaces          Add workspace…   From selection…   Duplicate…   Refresh
─────────────────────────────────────────────────────────────────────────
▾ SS 2027 (active)              │ Software Engineering
  ▾ Software Engineering       │ Parent page · 12 Lectures
    sampling            Ready  │ Project folder     [Open folder]
    chargesim           Ready  │ Output folder      [Change…]
    testing-demo      Missing  │
  ▸ Web development            │ Projects                         Uses
  ▸ Architecture workshop      │ sampling         Prepared steps     2
  ▸ Shared projects            │ chargesim        Local folder       1
▸ WS 2026                      │ testing-demo     Unconfigured       1
▸ Vue training                 │
▸ Conference talk              │ Add project…   Resolve missing…
```

The header menu lists registered Workspaces, No workspace, Add workspace, Duplicate and Manage workspaces. Manage opens the tab. Selecting a tree row changes the inspector. Use Activate for a deliberate switch. Keep all commands keyboard accessible and show the selected target by name before actions that write.

| Selection | Inspector and commands |
| --- | --- |
| Workspace | Show name, description, root, output directory, template preferences and assigned sources. Offer Activate, Rename, Add source, Duplicate and Remove from list. Confirm a root change and recheck all relative paths. |
| Parent page, Lecture group or individual Lecture | Show the native source, count and ordered members, directory overrides, assigned Projects and missing references. Offer Open in Logseq, reassignment, removal, folder access and overrides for an individual member. |
| Project or unresolved key | Show Project ID, display name, mode, directory, requested services, Lectures using the key, detected step names and status. Offer Save, Open folder and Test project. Keep the source tree to three levels. Show step names as a summary in the inspector. File navigation and editing belong to the system file manager and editor. |

In Publish, keep Document, Presentation and Lecture group. Offer Workspace as an additional filtered view when active. Show generation status and separate Project readiness with an optional Show projects control. Context actions include Create workspace from selection, Add to workspace, Remove assignment, Open in Workspaces, Manage projects, Open folder, Services and Show artifacts where applicable. Open in Workspaces selects the same source and key. Without a Workspace the existing Publish flow remains available.

Keep Artifacts independent. Its filters default to the active Workspace when present and also offer other Workspaces, groups and all outputs. Opening an earlier PDF needs no activation. Preserve the existing distinction between Present and Present existing slides.

## Hexagonal realization

Paths below are relative to `apps/lecturer-app/app` unless a repository path is given. The implementation uses the following bindings.

### Manage Workspaces and Activate a Workspace in Publishing

Compose the header, `ui/workspaces.py:WorkspacesPage`, `ui/publish_page.py` and `artifacts/ui.py:ArtifactsPage` in `gui.py:PresentationApp`. Route both assignment menus through the same `application/workspaces.py:ManageWorkspaces` commands. Its revision-checked store port loads a registration or commits a validated change. Bind the `workspace_store.py:WorkspaceStore` adapter in desktop composition. Use `state.py:AppState` for the registry, last active identity and separate No workspace state. Preserve old settings when the registry is absent.

Store a versioned description in `.lecturer/workspace.json` beneath the selected root. Keep a stable Workspace ID, name, description, source identities, relative directories, Project definitions, scoped assignments and preferences there. Keep external folder mappings, explicit write grants and service approvals local to the machine. A moved or conflicting ID requires review. Reject unsupported versions without rewriting them. Stage and compare revisions before atomic replacement. Treat an imported file as untrusted input. Validate roots and ownership again before every copy or folder grant. Keep managed material and output trees disjoint, including nested and linked paths.

Route Add workspace from both controls through `ManageWorkspaces.add`. The store distinguishes absent metadata from a failed load. Only the former permits a name prompt for an unregistered folder. Reserve the metadata directory exclusively at initialization. Reuse registration and moved-root review for existing descriptors. Keep Locate limited to existing roots and From selection limited to creation. Update the procedure and toolbar captures in `user-doc/workspaces.md` and check both entry points with temporary folders.

For duplication, preview the selected assignments, template and service preferences and each copy, shared reference or omission. Default to an independent target under a new ID with fresh output. Preserve internal relationships between assignments that share a Project. A linked original remains unresolved until separately confirmed. Prepare the new directory before registering it, report partial failures and never remove pre-existing content. Record destination identity and completion so retry after a failed registration can reopen a completed copy. Unregistering the active Workspace returns to No workspace.

The switcher and Activate invoke `WorkspacesPage.activate`. The selection and watcher adapters use `ui/ui_calls.py:UiCalls`, `logseq/selection.py:NativeSelection` and the existing `watcher/auto_generator.py` worker. Preflight the next state, finish or cancel outstanding automatic work against its captured root, then install the validated selection and preferences as a unit. On failure restore the previous watch. Carry a context revision on asynchronous callbacks and reject stale results. Resume an enabled watcher only when ready. Keep launch settings and graph connectivity machine-local.

Derive parent membership from the native page ancestry used by `logseq/presentation_selection.py:group_presentations` and curated membership from `NativeRepository.group_members`. Preserve the source association before `NativeSelection.publications` flattens graph and Lecture keys. No context menu writes through the Logseq gateway. Parent membership follows the existing eligibility and ancestry rules. An individual source refers to one Lecture. Dynamic membership within a curated group remains [issue 14](https://github.com/secondbrain-tools/logseq-lecturer/issues/14).

Use the Workspace output directory (default `output/`) or an explicit source override as the existing output root. The graph-wide Lecture group picker clears a source filter and returns to the Workspace output. The All outputs view combines distinct configured directories and keeps the originating store for every row and action. Pass distinct roots to separate generation requests. Do not silently merge conflicting settings for the same destination. Retain the graph and Lecture identity of each Current build. Keep Workspace/source associations in a private desktop index keyed by output root, graph, Lecture and recorded delivery, alongside `artifacts/models.py:ArtifactStore`. Validate against the existing authoritative output lookup. Handle old unassigned outputs under All outputs. Ask which context to use for ambiguous interactive openings.

### Configure Projects in Publishing

Both desktop surfaces open `ui/workspace_project.py:ProjectInspector`. It uses `application/workspaces.py` for requirements, assignment and resolution. Its inputs include a Workspace revision, source and optional member Lecture, plus planned references from `UiCalls.workspace_pages`. Reuse the private planning projection below for discovery without generating, starting a service or writing files. Mark unavailable reads separately and retain stale assignments for review. Resolve each request by the [assignment rules](specs/workspaces/spec.md#requirement-resolve-projects-in-the-selected-context) before handing the result to Preview. Keep multiple uses visible even when the generation request is deduplicated.

Bind inventory, checked copy and original verification through `presentation/project_files.py`. Use the desktop's existing folder opener for Open folder. Resolve a user-selected folder with a native picker. Offer an independent copy, an explicit link to an existing Project, a fresh empty directory or deferral. No missing requirement creates material automatically. Recheck the resolved directory identity, access mode, service and session at opening. Before editing an original, identify the exact local target and persistent effect in a separate approval. Never run session cleanup against that directory. Copy operations exclude secrets or special entries through review and fail closed on ambiguous or unsupported layouts.

Drive Test project through `application/presentation_services.py:Opening` and `presentation/service_catalog.py` with a disposable copy and the existing test confirmation. For Prepared steps choose one reviewed step for the test. Verify dependencies, project compatibility, health and cleanup. Pass project preferences as an opening selection under the [service authorization contract](../manage-presentation-services/specs/presentation-services/spec.md#requirement-authorize-only-the-selected-presentation). Machine-wide launch approval stays separate. Qualify the local code-server and Vite pair first. Reject an unsupported provider, ambiguous pair or unsafe web root with a local diagnostic. Never infer a new Docker mount or a remote filesystem from a reference.

### Authoring and private delivery

Under `apps/lecturer-plugin`, extend `config/design-schema.js`, `config/authoring-semantics.js` and `config/property-help.js`. Extend `src/browser-fields.js:browserFieldAllowed` and its inspector and outline bindings in `src/main.js` and `src/outline-fields.js`. Use existing native identities and the guarded `src/api.js` read and save operations for Edit lecture. Expose a choice between an ordinary directory and a named Project. A Project can be used without a prepared action. Returning to directory mode uses the existing directory value. Suppress inactive values in the effective projection. Preserve unrelated edits on an interrupted save.

| Proposed native field on Browser Pane | Typed projection | Values |
| --- | --- | --- |
| `project_source` | `browser.projectSource` | The default `directory` preserves the old behavior. Select `project` for a named example. |
| `project_key` | `browser.projectKey` | A required portable key for a named Project. |
| `project_action` | `browser.projectAction` | Optional for a named Project. Choose `replace`, `add` or `continue` for Prepared steps. |
| `project_step` | `browser.projectStep` | A step key for Add or Replace. |

Revision 32 adds Workspace Projects and revision 33 adds Project steps after Presentation services revision 31. Both extensions pin the same combined producer export. Introduce the source and key first, then the optional action and step. Preserve both projections once shipped. Use the existing owner-specific insertion and verified extension manifest. Keep old `project_directory` and `browser.project` behavior intact. Never derive new keys from an old directory. Render the new labels as Project source, Project ID, Project action and Step. The author supplies normal Browser session and Page key values when frame continuity is desired.

In `authoring/planner.py:TargetPlanner.plan` and `authoring/browser_layout.py`, use the pure `authoring/projects.py:reference` parser and `planned_pages` projection. Allow ASCII letters and digits followed by letters, digits, hyphens or underscores, up to 64 characters total. Reject reserved device names, ambiguous case aliases and noncanonical inputs. Check the Project key as part of the shared editor destination and omit the action and step from destination equality. Map failures through `authoring/diagnostic_text.py` and the existing Source location path.

Bind the optional list of Project references and instructions in `native_processor.py:NativeProcessor` through `presentation/session_specs.py:capture_runtime_spec` and `RuntimeSpecStore`. Store the Slide and pane occurrence anchors, source UUID, slide label or ordinal, Project key, optional action and applicable step. Use the planned Presentation tree, excluding notes and filtered occurrences. Keep the existing source-keyed editor lookup for binding the resulting destination. Read earlier private specifications as having no instructions. Verify that step-only edits invalidate the private specification and target reuse even when HTML is unchanged. Never add this list to `renderer/browser.py`, client configuration or the PDF.

### Follow preview in Publishing

Use the existing desktop Preview and Artifacts opening surfaces in `gui.py`, `ui/live_server_ui.py` and `artifacts/ui.py`. Pass the chosen Workspace, source and resolved mode for this opening or use the independent No workspace state. Bind it through `presentation/opening.py`, `presentation/server_registry.py` and `presentation/native_preview.py:NativePreviewService`. Resolve the selection when the matching opening ticket establishes a session. Bind it to the actual desktop opening and delivery. A second opening cannot replace a live binding implicitly. Require a new session to change the selection. Reject ambiguous targets.

For [Single Window](../streamline-desktop-preview-and-present/specs/suite-distribution/spec.md#requirement-reuse-the-desktop-preview-window), include the Workspace identity, source and effective Project binding revision in the private match supplied to `application/desktop_slides.py:preview_action`. Exclude incidental inspector focus and label changes. Validate this context again at the server. Keep it out of the public URL and build identity. Exercise both successful and failed switches for the same Lecture in `tests/native/test_preview_window.py` and `tests/native/test_desktop_slides.py` under W.

Use the same application handler for in-process and detached Preview. Keep operator requests on the authenticated desktop control channel. Issue an opaque desktop handle for the opening and map it to the server's client, graph, Lecture, delivery and runtime session. Keep this handle out of the public URL, browser client and logs. A client cookie or source UUID alone cannot authorize an operation. On delivery change, revoke outstanding reviews and require a fresh selection or confirmation for the new session.

In `presentation/sessions.py:RuntimeSessionService._browser_config`, keep ordinary editor lookup unchanged. A plain reference binds the reviewed original or a fresh copy. A prepared instruction targets a session-owned Working copy. Key the binding by session, source and resolved Project identity. Never let a change of active Workspace retarget an existing opening. Until initialization, deliver a bounded status for that pane. Reuse the existing `native-session.js` refresh and `browser-view.js` binding updates. Only a successful Replace changes that Project's destination. Add and Continue keep the same frame and runtime. For a managed pair, defer both project bindings until initialization. Stage replacement and check the dependent preview against the new directory before switching both endpoints. Keep the previous pair on failure. Add and Continue retain the endpoints. An independently supplied external preview remains operator-managed.

### Apply a project step in Publishing

Use **Apply project step** in `ui/presentation_services.py:ServiceWindow.step_controls` for the selected Preview or Present session. Identify the presentation and Slide occurrence, let the operator select the authored instruction by Slide and pane, and show its effect. Use no audience-facing menu, speaker cue or Slide event handler. Show conflicting paths and the replacement warning before accepting a write. Explain how to save work before replacing or ending the session. Continue needs no write approval.

Drive `application/project_steps.py:ProjectSteps.review` and `ProjectSteps.apply` from `presentation/session_projects.py:control` through the authenticated Preview controller. The application owns the following operations under the [file contract](specs/project-steps/spec.md#requirement-constrain-and-reconcile-local-file-operations).

| Inward-facing operation | Concrete binding and responsibility |
| --- | --- |
| Resolve instruction, recheck session, activate copy | `presentation/sessions.py` checks the current authorized identity, health and occurrence, reserves the Project for an operation and publishes the selected private binding. |
| Inspect step and destination, prepare replacement, add reviewed files | `presentation/project_files.py` walks the selected trees through checked directory handles. Return inventories, relative conflicts, changes and structured errors. The application chooses the operation and omission policy. |
| Store review and request outcomes | The runtime session holds short-lived review identities, inventory digests, the current copy revision and request results. Consume each approval once. Repeating a request returns the recorded outcome. Session teardown invalidates the handles. |

Bind these operations when composing `NativePreviewService` and `RuntimeSessionService` in the desktop and detached server. Client requests carry only opaque identifiers and the reviewed conflict choice after selection. Derive all file paths on the server. Discovery, material copies, tests and runtime operations run on workers. A publication lock serializes step operations with the existing controller. Preview polling can wait during an operation. Use bounded control replies and an operation status lookup for work exceeding the current registry request timeout. Recheck ownership before committing. A timeout never implies that the operation was undone.

The application layer imports no UI, session service, renderer, SDK or concrete filesystem adapter. Adapters import its contracts. Keep JS field policy free of SDK and DOM effects. Apply the existing module graph checks to direct, aliased, dynamic, type-only and re-export edges supported by each stack.

## File operations and recovery

For Prepared steps, resolve the source beneath the assigned Project root at `steps/<step>`. The default Project root is `projects/<project>` under the selected material directory. Verify every component, reject root overlap and ambiguous names, and copy regular file content without inheriting links or executable metadata. Compare directory identities and fingerprints at review and commit. Reject unsafe layouts on platforms without equivalent checks. Never pass a prepared source folder to code-server. This supports progressive disclosure in a trusted demonstration. A terminal running as the operator retains access to other files.

For Replace, stage in a fresh private sibling under the session work area. Validate the complete result before switching the active binding to its unique directory. Discard failed staging and retire superseded directories through owned session cleanup. Do not retain restorable checkpoints. A lost client reply after activation is reconciled by request identity.

For Add, compare the whole incoming tree first. Omit an incompatible subtree together with its conflicting parent if approved. Use exclusive file creation in the private working directory. A reader can see a newly created file before its write completes. Track entries created by this request. A concurrent collision aborts the remaining writes. On failure, roll back only entries still proven unchanged and owned by the request. Report retained paths if safe rollback cannot be established. Never replay a partial operation after restart. An unchanged session may be reviewed again.

## Delivery and rollback

Deliver the Workspace lifecycle and sources first, then Project references and folder modes, then prepared actions. Qualify review, replacement and addition on disposable folders before enabling each operation. Pair the producer and consumer builds. Rollback uses matching versions and compatible Lectures. Retain the graph fields and all prepared material. Do not silently reinterpret an instruction as an ordinary editor path.

## Publication and reconciliation

| Reviewed basis | Action and maintained destination | Phase and check |
| --- | --- | --- |
| Existing native projections and extension manifest | Generate `apps/lecturer-plugin/docs/{authoring-contract,schema-manifest,source-record-contract}.json`. Add `apps/lecturer-app/app/contracts/workspace-projects-authoring-extension.json` and `apps/lecturer-app/app/contracts/project-steps-authoring-extension.json` and pin both in the adjacent `manifest.json`. | During Apply run the producer and consumer checks. Keep frozen contracts unchanged. |
| New capability and [model mapping](domain-model-changes.md#consequences-and-publication-mapping) | Integrate `openspec/specs/workspaces/spec.md` and `openspec/specs/project-steps/spec.md` with both Purpose sections. Apply the full Select presentations by parent page delta to `openspec/specs/presentation-selection/spec.md`. Reconcile `openspec/catalog.json`. Publish scoped definitions and link the process and glossary. | Separate integration checks the final terms, headings and anchors. |
| Authoring and private delivery above | Add the actual extension revisions and links to `contracts/README.md`. Document the Workspace format, machine-local registry and grant separation, private reference fields, desktop authorization and compatibility with older inputs in the contract index and suite map. | Integration verifies paths, field names, checksums and private API consumers. |
| Hexagonal realization above | Extend Select presentations, Edit lecture, Plan output and Follow preview in `openspec/specs/suite-foundation/architecture/implementation-map.md`. Add Manage Workspaces, Activate a Workspace, Configure Projects and Apply a project step with the tested adapters and bindings. | Integration verifies actual symbols, dependency checks and the handbook include. |
| Runtime chapter | Extend Automatic updates, Present browser panes and Run presentation services in `openspec/system-architecture/runtime.md` with switching, desktop review and copy lifetime. Update the desktop adapter paragraph in `openspec/system-architecture/building-blocks.md`. | Apply reviews the flow against the running service. Reuse Crosscutting concepts. |
| [Decision mapping](architectural-decisions.md#records-and-publication-mapping) | Add `openspec/system-architecture/adr-project-steps-001.md` and `openspec/system-architecture/adr-workspaces-001.md` as includes and reconcile that directory's `architectural-decisions.md` and `SUMMARY.md`. | Integration verifies authority, record status, rendered links and indexes. |
| Offline example and packaged app | Check `demo/graph/exclusions.yaml`, release notes and owned script inventory if runtime files change. | Apply justifies each offline exclusion and verifies packaging without granting release approval. |

## Prepared integration text

For the protected implementation map, link **Manage Workspaces** to `WorkspacesPage`, `ManageWorkspaces.change` and `WorkspaceStore`. Link **Activate a Workspace** to `WorkspacesPage.activate`, `LiveServerUI.park_workspace` and `AutoGenerator.enable(watch_only=True)`. Link **Configure Projects** to `ProjectInspector`, `requirements`, `assign`, `resolve` and `service_catalog.trial`. Link **Apply a project step** to `ServiceWindow.step_controls`, `NativePreviewService.control_services`, `ProjectSteps` and `SessionFiles`. The existing Edit lecture, Plan output and Follow preview entries connect through `browserFieldAllowed`, `planned_pages`, `NativeProcessor._build_with_tools` and `RuntimeSessionService._browser_config`.

For the contract index, the version 1 Workspace descriptor stores source IDs, project IDs, scoped assignments, relative folders, modes and preferences. AppState keeps machine-local roots, external folder identities and output associations. Version 1 of the registry uses graph and object UUIDs. The private runtime specification extends browser entries with optional `projectKey`, `occurrence`, `slide`, `slideTitle`, `action` and `step`. The desktop sends a reviewed opening through the private control channel. Preview uses a server-specific cookie and scopes each Workspace opening to its shell ID via the existing `pin` query parameter. A live opening follows the current delivery. Only an explicit generation pin fixes a revision. The authenticated services endpoint accepts `review-step` for an occurrence and `apply-step` for a confirmed review, both scoped to a session and delivery. A client sees available URLs and a refresh hint. Revisions 32 and 33 and their pinned digests are recorded in the packaged contract manifest. Earlier directory references remain valid.

## Verification strategy

| Check | Planned tests and commands | Proof and limits |
| --- | --- | --- |
| W. Manage and activate | In `apps/lecturer-app`, run `.venv/bin/python -m pytest -q tests/native/test_workspaces.py tests/native/test_list_grouping.py tests/native/test_publish_page.py tests/native/test_artifacts_page.py tests/native/test_watcher.py`. Use real Tk and temporary local stores. | Cover inactive inspection, keyboard access, No workspace, both assignment paths, overlapping sources, refreshed membership, duplicate titles, failures and old settings. Switch during an export, verify stale callbacks, then open a previous PDF without activation. |
| P. Configure Projects | Extend W with `tests/native/test_workspace_projects.py`, `tests/native/test_presentation_services.py` and `tests/native/test_service_providers.py`. Exercise actual folder operations and a disposable local editor and Vite. | Verify all three modes, empty and missing folders, precedence, stale grants and failed copies. Duplicate a semester with independent steps and a declined original link. Check that copied settings never grant access, folder opening targets the selected source and a failed pair switch preserves both prior endpoints. |
| A. Authoring | Run `npm run contracts:check`, plugin field tests, `npm run test:ribbon -w logseq-plugin-lecturer` and a new scenario in `apps/lecturer-plugin/tests/e2e/specs/browser-panes.spec.mjs` with the isolated Logseq profile. | Read back plain Project references and all three actions under a custom prefix. Cover stale saves, ordinary directories, switching modes and an interrupted save. |
| B. Planning and output | In `apps/lecturer-app`, run `.venv/bin/python -m pytest -q tests/native/test_browser_layout.py tests/native/test_project_steps.py`. Test Check lecture, direct and history outputs, a pinned build and compiled PDF. | Exercise missing Workspace, invalid keys, repeated occurrences, hidden panes, shared identity, private input invalidation and scans of served resources for a sentinel solution. |
| C. Project operations | Extend the focused run with `tests/native/test_runtime_sessions.py` and `tests/native/test_preview.py`. Use actual disposable directories and the control transport alongside deterministic failure injection. | Cover two Workspaces, replay, overlap, concurrent creation, path swaps, unauthorized requests, disk errors, partial Add, cancellation, delivery changes, teardown and timeout reconciliation. |
| D. Presentation | Extend `apps/lecturer-app/tests/e2e/production-specs/browser-panes.spec.mjs` and desktop integration tests. Run installed Playwright fixtures and a trusted local code-server against a temporary project. | Exercise the four-Slide example, saved edits, deliberate replacement, ordinary pane compatibility and revocation. Verify one editor process, retained page on Add, unchanged source and independent sessions. Test an installed package separately from mocks. |
| E. Dependencies and suite | Run `npm run test:architecture`, `npm run check`, `npm test`, `npm run test:e2e`, `npm run website:check` and `npx --no-install openspec validate --all --strict`. | Verify real scan membership and negative controls for application-to-filesystem, application-to-Tk and plugin-policy-to-SDK dependencies in `scripts/architecture.py` and `scripts/architecture-js.mjs`. Verify suite and CI wiring. Record unavailable release candidates separately. |
| F. Documentation | Run `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only`, `./scripts/book.sh build` and the same checker without `--source-only`. | Verify both configured books and run the procedures below separately. |

## User documentation plan

| Audience and need | Inspected basis and target during Apply | Review and checks |
| --- | --- | --- |
| Presenter choosing material for code-server | Link the Browser Pane, presentation service and Workspace guides from `user-doc/README.md` and name the features in `user-doc/SUMMARY.md`. Connect the Browser Pane ribbon to the editor-only procedure in `user-doc/presentation-services.md` and the local assignment example in `user-doc/workspaces.md`. | Check the rendered routes for the included demo, paired preview and local folder. Compare ribbon fields, service status and Project assignment with the adapters and focused tests. |
| Presenter identifying the next control | Illustrate the four linked procedures with real plugin and desktop captures in `user-doc/images/`. Place the Project ID next to the assignment procedure and the Replace action next to the prepared steps. | Use isolated sample data. Review visible details and metadata, image descriptions, captions, narrow layouts and the rendered links. |
| Trainer preparing local folders | Add `user-doc/project-steps.md` beside `browser-panes.md` in `user-doc/SUMMARY.md`. Link from Set up Live Coding and `user-doc/edit.md`. | Use a disposable workshop folder and custom Logseq prefix. Show ordinary directory selection and Project instructions in the same example. |
| Presenter protecting edits | Link from `user-doc/present-live.md` to the new procedure. Keep loss warnings at Replace and session close. Add recovery routes to `user-doc/troubleshooting.md`. | Rehearse cancellation, omitted conflicts and navigation. Verify status labels and paths with the actual UI. |
| Operator organizing local material | Add `user-doc/workspaces.md` and its `user-doc/SUMMARY.md` entry. Link the selection workflow from `user-doc/present.md`. Cover the switcher, inactive inspection, associations and file manager. | Rehearse a one-off talk, reusing a Lecture and duplicating a semester. Check keyboard navigation and original-edit warnings. |
| Operator reviewing output and access | Extend `user-doc/files.md` for filters and output overrides, `user-doc/presentation-services.md` for Project tests and `apps/lecturer-app/README.md` for store versions and machine-local grants. | Open an inactive PDF. Check absence of private materials from outputs, session cleanup and terminal limitations. Review complete topics, anchors, obsolete links and duplicate instructions. |
