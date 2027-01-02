# Design for presentation services

## Desktop workflow

Deliver **Presentation services** immediately after Browser Panes and before Project steps. Use the existing runtime catalog and session copies. A Workspace is unnecessary.

1. In Settings, replace the split between the enabled list and runtime options with one Presentation services page. Keep the browser choice in Presentation Frontend. List each service's permission, mode, availability and last check. Retain the existing per-runtime tool and environment controls. Selecting a row shows the resolved definition and effective settings. Offer Check, Check all and Test start. Docker adds Download image. External offers Test connection.
2. On Publish and Artifacts, show a compact **Services** summary for the selected Lecture. Show no service work for a deck that needs none. Expand the summary to see which entries come from the composition, which are locally permitted, what can run and what needs attention. Offer Check, Prepare and an opening selection. Leave unrelated settings unchanged.
3. When presenting, show the selected session's endpoint, state and most recent failure. Provide Start, Stop, Restart, Open and Logs for managed services. Show affected dependents before proceeding. For External offer Open, Check connection and Disconnect. Expose only available operations.
4. Keep checks cancellable and off the Tk thread. A successful export remains useful even if the host cannot run an optional service. Show the failing service and a concrete recovery action. Do not start software while browsing settings.

An example rehearsal could show these results.

| Service | Execution | Observation | Next action |
| --- | --- | --- | --- |
| Code Server | Local | Executable found | Test start |
| Vite | Local | Executable path missing | Choose executable |
| Lab viewer | Docker | Approved image absent | Download image |
| Dashboard | External | Timed out | Check connection |

## Profiles and runtime declarations

Keep `presentation-frontend.artifact-enabled-runtimes` as the machine permission list. The `presentation-frontend.service-profiles` mapping is keyed by runtime ID. Each entry selects one `provider` and stores its reviewed local choices. An enabled entry without a profile uses the verified installed Local declaration when it matches the captured launch. A custom command requires review. Keep the current Publisher compatibility reader, domain presets and `presentation-frontend.runtime` viewer selector. Preserve existing tool-only runtimes and their explicit activation path.

| Profile fields | Interpretation |
| --- | --- |
| `provider`, `timeout`, `health-path`, `port` | Choose `local`, `docker` or `external`. Use a bounded readiness timeout, a same-origin path and automatic or explicit host port for managed services. |
| `local.executable`, `local.args`, `local.version-args` | Resolve an installed program or explicitly selected script. Use an argument list. Keep the existing manifest command when no override is present. |
| `docker.image`, `docker.container-port`, `docker.project-target`, `docker.args` | Record an image reference, its prepared immutable identity, an internal listening port and a validated container directory for the session copy. Use reviewed arguments for the image entry point. The adapter owns the engine options. |
| `external.url` | Use an operator-supplied HTTP(S) endpoint without embedded credentials. External mode has no local launch, folder translation or process ownership. |
| `approval` | Bind authorization to the reviewed launch inputs, provider and resolved executable, script or image identity. Keep secrets in the existing local environment mechanism. |

Prefer the existing manifest fields `id`, `type: runtime`, `scope: presentation`, `outputs`, `output-root`, `start`, `health-url`, `stop-mode`, `env` and `tools`. Add an optional `service` section for `version-args`, `requires` and `project-from`. Validate capability and runtime IDs, resource containment and acyclic dependencies. Keep tool invocations separate from long-running commands. Machine overrides stay outside the catalog and graph.

The shipped Vite declaration pairs the preview with code-server.

```yaml
id: vite
type: runtime
name: Vite
scope: presentation
outputs: [presentation]
output-root: runtimes/vite
start: [vite, "{project_dir}", --host, "{host}", --port, "{port}", --strictPort]
health-url: /
stop-mode: terminate
service:
  version-args: [--version]
  requires: [code-server]
  project-from: code-server
```

This example uses an installed Vite executable and a simple dependency-free HTML exercise. The [Vite port guidance](https://vite.dev/config/server-options#server-strictport) explains strict binding. A different trusted module may use `start: ["./start.sh", "{host}", "{port}", "{project_dir}"]`. Do not run the archived Publisher helper or invoke a shell with interpolated graph values.

Use the existing session copy of declared demonstration resources. When `project-from` is set, obtain the single validated relative editor directory from the captured panes for that provider. Require an unambiguous directory, reject missing, conflicting or escaping destinations and never select the first of several distinct projects. Pass that exact directory as `{project_dir}` to the dependent managed service. Use a dedicated demo subdirectory containing only files intended for the audience. Reject a shared web root containing launcher scripts, credentials or runtime control files. Show a missing example entry point during the Vite readiness check. A custom root with both runtime declarations can supply this exercise in qualification. Keep provider metadata, private settings and logs outside its served tree. The unmodified built-in editor can still open `.` on its own. Never infer a host import, package install or Workspace from the project text.

Existing runtime resources can be part of the published Presentation. Warn authors at selection that declared materials must be publishable. Keep future solutions and confidential source out of those resources. Later Project steps can supply a private Working copy through the folder binding without changing the execution contract.

## Hexagonal realization

### Edit lecture and Plan output

Under `apps/lecturer-plugin`, extend `config/design-schema.js`, `config/authoring-semantics.js` and `config/property-help.js`. Add the `service` choice to `browser_source` and the optional ID field `browser_service` mapped to `browser.service`. Use the next available additive revision after Browser Panes. Retain the Code server source and the Local preview port or domain choice. The latter remains the default for an existing pair. The service ID has the same grammar as a runtime ID. It cannot be a command or URL.

Extend the pure `src/browser-fields.js` field policy and `liveCodingPair` planner. Bind the chosen preview alternative through the inspector and outline in `src/main.js` and `src/outline-fields.js`. Use guarded `src/api.js` reads, writes and verification. The graph supplies a reference and the existing composition choice. A runtime-specific setting stays in the desktop app.

Further paths are relative to `apps/lecturer-app/app`. Extend `authoring/browser_layout.py:browser_data` and shared destination comparison in `plan_browser`. Validate syntax, visibility and occurrence identity in the planner. At the shared Check lecture and export composition boundary compare references to resolved manifests using pure application policy. Route located problems through `authoring/diagnostic_text.py`. Include the effective service declarations and dependency order in the private `presentation/session_specs.py:capture_runtime_spec` and `RuntimeSpecStore` validation. Bind it through `native_processor.py`. A changed reference or declaration invalidates the relevant input fingerprint. Read existing version 1 specifications with the new optional fields absent. Never load plugin code, machine settings or service endpoints into the renderer.

### Check and Prepare presentation services in Publishing

The desktop uses the saved Opening and dependency order to explain blocked tests without I/O. It tracks edits separately and records each test result against the requested service. After confirmation, the catalog verifies the prepared project copies and applies the same provider checks as Check saved across the selected chain before launching any service. Final launch authorization and readiness checks remain in the session adapter. Cover the button states with Tk, failed dependencies with provider tests and the operator sequence in the service guide. No model or decision change is needed.

The policy in `application/presentation_services.py` validates declarations and profiles, orders dependencies and computes the authorized selection. The check handler accepts an inspection function and returns an observation per ID. The desktop and server compose the concrete operations under the [check](specs/presentation-services/spec.md#requirement-check-presentation-services), [preparation](specs/presentation-services/spec.md#requirement-prepare-presentation-services) and [provider](specs/presentation-services/spec.md#requirement-respect-provider-ownership-and-readiness) contracts.

| Application operation | Concrete binding |
| --- | --- |
| Read declarations and profiles, save reviewed configuration | Extend `template_architecture/catalog.py:TemplateCatalog`, `template_architecture/models.py`, `presentation/runtime_manager.py:PresentationRuntimeManager` and `config.py`. Validate before saving and preserve unknown unrelated settings. |
| Inspect, prepare, start or attach, observe and release | Bind inspection, image preparation, ownership and probing from `presentation/service_providers.py`. The session service adapts process, container and external observations to a RuntimeLaunch. |
| Observe readiness and report diagnostics | Extract bounded, no-redirect HTTP probing from `presentation/sessions.py`. Scope probes to the approved origin. Bound and redact evidence before storage or display. |
| Bind and revoke instances, recover abandoned work | Extend `presentation/sessions.py:RuntimeSessionService` with provider-specific state and lease checks. Keep release idempotent and distinguish incomplete cleanup. |

Drive Settings from `ui/config_ui.py`, the selected Lecture from `gui.py` and existing builds from `artifacts/ui.py`. Before generation, use the machine catalog in Settings. The Lecture dialog requires completed slides and reads their private specification. Checks for a planned composition before the first build remain a possible extension. Recheck against the actual delivery on open. Distinguish stale asynchronous results by selection and profile revision. Use the same adapters for a disposable test session and a normal opening. In the Lecture dialog, verify the captured resources and resolve all project paths before starting the first prerequisite. In Settings, use the installed example. Check unrelated dependency graphs independently. Local checks can resolve executables without executing a script. Only reviewed version arguments may invoke a program. Keep image preparation a separate desktop command with explicit consent.

### Run presentation services during Follow preview in Publishing

Derive the requested set per opening in the application policy. Capture the effective permission and launch fingerprints in a private opening grant. Treat the absence of an opening selection differently from an empty selection. Filter unrelated machine permissions before validating the request. Reject requested IDs outside the delivery or grant at the receiving boundary. Check required dependencies before any launch. Retain ordered startup for legacy declarations and existing tool semantics. A changed custom definition requires review. For legacy permissions lacking recorded fingerprints, match the captured declaration to a verified built-in or previously reviewed local source. Ask for review if that match cannot be established.

Bind desktop opening in `presentation/opening.py`, `gui.py`, `ui/live_server_ui.py` and `artifacts/ui.py`. Use the same handlers in `presentation/native_preview.py:NativePreviewService` and `presentation/server_process.py`. Extend `presentation/server_registry.py` and the authenticated control routes with inspection, operation and status requests scoped to the exact opening. Carry a revision-bound profile snapshot privately to a reused detached server. Avoid stale server-start settings. Keep secrets, executable arguments, source paths and desktop tokens off browser routes. A browser refresh cannot authorize a provider change. Separate the live session and each pinned opening within the same browser and delivery. A failed launch remains failed for its grant. Only a fresh opening can retry it. Renewal never starts a session. Report unresolved container cleanup to the desktop after shutdown and during interrupted-session recovery.

Resolve the authorized intersection for each new delivery. Preserve only unchanged approvals within the opening grant. A live revision adding an unapproved service leaves it disabled. A changed delivery revokes superseded instances without disrupting independent pinned sessions. A desktop stop records the stopped intent until an explicit start or a new opening. Offer to stop active dependents first or cancel. Restart only the affected previously active set in dependency order after approval. Reuse its session copy so saving work survives a provider restart. Coalesce concurrent starts by session and ID. Use operation IDs and bounded status queries for work longer than the registry's request timeout. Recheck the grant before publishing results. Unwind owned launches in reverse dependency order on failed startup or cancellation.

Replace assumptions about `process.poll()` in session projection, persistence and recovery with provider observations. Map `browser.service` through the selected ready instance by source UUID. Use the existing code-server folder binding with provider-specific path translation. Plain External connections use a Service pane to an already configured destination. They cannot satisfy a dedicated Code server request for private session files. Keep the existing domain, explicit port and Website behavior. `renderer/resources/runtime/native-session.js` and `browser-view.js` consume the existing binding refresh events. Withdraw stale endpoints and preserve healthy unaffected frames.

### Provider specifics

- **Local.** Reuse the current process-group ownership checks, controlled environment and session working directory. Revalidate script identity immediately before execution. Use an argument vector, bounded output and a declared readiness probe. Retry a bounded number of automatic port collisions after cleanup. Report an explicit port conflict without falling through to an existing listener. Code-server retains its loopback launch and [health endpoint](https://coder.com/docs/code-server/FAQ#what-is-the-healthz-endpoint). Use a trusted private host for the existing unauthenticated editor.
- **Docker.** Use the Docker CLI against a verified local engine. Separate client, daemon and image checks. Resolve an approved image to an immutable local identity during preparation and use [no implicit pull](https://docs.docker.com/reference/cli/docker/container/run/#pull) during launch. Publish the container port only to [host loopback](https://docs.docker.com/engine/network/port-publishing/). Reject environments without the required isolation, including the documented older-engine localhost exposure. Have Docker allocate the host port when automatic, inspect the actual mapping and probe it. Bind only the verified [session directory](https://docs.docker.com/engine/storage/bind-mounts/) needed for the exercise. Translate editor paths into the container namespace. Check the image entry point and its listening address from inside the container network. Avoid reusing the local loopback-only process arguments inside a bridged container. Probe the mapped host endpoint and exercise the editor WebSocket before qualifying the profile. Use a private per-session network, suitable file ownership and no privileged flags. Record the engine identity, session ownership label, random launch nonce and container ID before activation. Recover an interrupted create through the recorded intent. Verify ownership before removing containers or networks. Never clean up by image name or port.
- **External.** Validate the operator-provided HTTP(S) base and the bounded probe on the same origin. Do not follow redirects to other hosts. Represent disconnect as revocation of a local attachment. Never issue process commands, project paths or credentials from the graph.
- **Readiness.** Require a successful HTTP probe for named web services before publishing endpoints. Allow existing non-web runtimes to retain their established process or tool semantics. A successful probe does not establish that a site allows framing. Keep the existing safe external-open fallback.

Application policy imports no Tk, process, Docker, HTTP, filesystem or concrete provider adapters. Desktop and server composition inject adapters. The plugin field policy remains independent of the Logseq SDK. Exercise actual dependency edges, including aliases, re-exports, dynamic and type-only imports as supported.

## Delivery and rollback

Deliver the permission fix and local code-server check first. Follow with named destinations and a working local pair, then External and Docker using the same lifecycle. Keep provider selection explicit. Roll back to a matched app and plugin, retain authored values and use the existing Local preview port path for compatible Lectures. Shut down owned instances through their original provider first. Do not silently substitute another execution mode.

## Publication and reconciliation

| Reviewed basis | Action and maintained destination | Phase and check |
| --- | --- | --- |
| Native projections and packaged revisions | Generate `apps/lecturer-plugin/docs/{authoring-contract,schema-manifest,source-record-contract}.json`. Add `apps/lecturer-app/app/contracts/presentation-services-authoring-extension.json` and pin it in the adjacent `manifest.json`. | During Apply verify producer identities, hashes, activation and the isolated reader. Preserve frozen revisions. |
| Source and installed catalog | Add a Vite reference manifest under `template-modules/runtimes/vite/`. Retain the code-server launch and add reviewed discovery metadata as needed. Update `apps/lecturer-app/builtin-public-inventory.json` and regenerate `apps/lecturer-app/app/builtin_artifacts/` through `apps/lecturer-app/scripts/verification/vendor_artifacts.py`. | Apply verifies the reviewed catalog and license inputs, without issuing release approval. Do not ship program binaries, demo credentials or container images. |
| New capability and [language mapping](domain-model-changes.md#publication-mapping) | Integrate `openspec/specs/presentation-services/spec.md`, its Purpose, glossary links and `openspec/catalog.json`. | Integration checks actual ownership, process links and overlapping changes. |
| Native field, profile and runtime contract sections above | Link the actual extension in `contracts/README.md`. Reconcile the settings mapping, optional manifest properties, private runtime data and authenticated control semantics with the suite contract references. | Integration verifies keys, defaults, old readers, module examples and the local execution boundary against tested code. |
| Hexagonal realization | Reconcile Edit lecture, Plan output and Follow preview in `openspec/specs/suite-foundation/architecture/implementation-map.md`. Add the three processes, dependency checks and tested adapter bindings. | Integration verifies actual symbols, includes and coverage. |
| Current Browser Pane flow and host prerequisites | During Apply extend `openspec/system-architecture/runtime.md` beside Present browser panes with the grant, readiness and cleanup sequence. Update `openspec/system-architecture/deployment.md` with optional providers and local engine constraints. | Compare with real launches and verify both rendered views. |
| [Decision mapping](architectural-decisions.md#records-and-publication-mapping) | Add `openspec/system-architecture/adr-presentation-services-001.md` as an include and reconcile that directory's `architectural-decisions.md` and `SUMMARY.md`. | Integration verifies actual decision status and rendered navigation. |
| Browser Pane prerequisites and later Project steps | Before either Apply, recheck native revision ordering, the Preview control channel and project binding against the selected overlay. Keep the Project steps scope separate. | Verify that managed services run without a Workspace and existing explicit-port pairs remain usable. |

## Prepared companion text

These are change-local inputs for the owners in the [publication map](#publication-and-reconciliation). The baseline and decision status await separate integration.

| Owner | Text and implementation binding |
| --- | --- |
| Authoring contract | Revision 31 extends the revision 30 browser source with `service` and optional text field `browser_service` mapped to `browser.service`. It preserves the Code server and Local preview alternatives. See the [extension](../../../apps/lecturer-app/app/contracts/presentation-services-authoring-extension.json). The paired inspector defaults the named preview to `vite`. |
| Edit lecture and Plan output | The plugin's [field policy](../../../apps/lecturer-plugin/src/browser-fields.js) prepares the alternative for guarded native edits. The [snapshot builder](../../../apps/lecturer-app/app/logseq/target_snapshot.py) calls `validate_references` with resolved runtime declarations and visible pane facts. Version 1 of the private runtime specification gains optional `manifest`, `service` and pane `service` data. A runtime reference cannot confer machine permission. |
| Configuration | The [profile fields](#profiles-and-runtime-declarations) live under `presentation-frontend.service-profiles.<runtime-id>`. Host port zero requests automatic allocation. Readiness defaults to ten seconds with a maximum of sixty. Docker records the inspected image ID in `docker.identity`. The optional `presentation-frontend.service-selection` mapping uses `graph-uuid/publication-uuid` keys. Omission selects all permitted services in that delivery, while an empty array selects none. |
| Check and Prepare presentation services | [ServiceWindow](../../../apps/lecturer-app/app/ui/presentation_services.py) invokes [catalog operations](../../../apps/lecturer-app/app/presentation/service_catalog.py) on a worker. The [application policy](../../../apps/lecturer-app/app/application/presentation_services.py) provides `Opening.effective`, `ordered`, `check_services`, `validate_profile` and `dependents`. [Host adapters](../../../apps/lecturer-app/app/presentation/service_providers.py) check local executable bytes, inspect or explicitly prepare a Docker image and probe an HTTP origin. A test start creates a disposable working directory. |
| Follow preview and Run presentation services | [NativePreviewService](../../../apps/lecturer-app/app/presentation/native_preview.py) scopes the opening ticket to a Lecture and the requested live or pinned route. The initial authorized intersection bounds future deliveries. Pinned session reads and renewals carry the shell client UUID in the `pin` query parameter. Older decks can supply that parameter through a same-origin resource referrer. The UUID selects a session within the client cookie and grants no permissions. [RuntimeSessionService](../../../apps/lecturer-app/app/presentation/sessions.py) owns session copies, process groups, container journals, external connections and browser binding withdrawal. Only the matching ready instance supplies the service URL. |
| Desktop API | Authenticated POST `/control/open` accepts the private profile snapshot and optional selection. POST `/control/services` takes the graph and publication UUIDs for status. Actions carry the session ID, delivery ID, service key, action and optional dependent confirmation. A returned operation token permits bounded polling through the same desktop route. An in-process caller invokes the same handler directly. Browser cookies cannot authorize desktop commands. |
| Publication | Integrate the [model mapping](domain-model-changes.md#publication-mapping), [proposed record](architectural-decisions.md#records-and-publication-mapping) and the [capability delta](specs/presentation-services/spec.md) with the verified configuration, source and API mappings above. The existing diagnostic codes include `BROWSER_SERVICE_INVALID` for invalid pane references and `SERVICE_REVIEW_REQUIRED` for a changed launch. |

## Verification strategy

| Check | Planned tests and commands | Evidence and limits |
| --- | --- | --- |
| A. Selection and application boundary | Add `apps/lecturer-app/tests/native/test_presentation_services.py` and extend `test_runtime_sessions.py`, `test_config_editor.py`, `test_artifacts_page.py` and `test_preview.py`. Run with the app virtual environment's `python -m pytest -q`. | Cover two Lectures, explicit empty selection, disabled dependencies, unauthorized calls, changed profiles, legacy settings and tool-only declarations, pinned and live replacement, stale responses, concurrent starts, expiry and cancellation. |
| B. Contract and authoring | Run `npm run contracts:check`, plugin tests, `npm run test:ribbon -w logseq-plugin-lecturer` and the isolated Logseq scenario in `apps/lecturer-plugin/tests/e2e/specs/browser-panes.spec.mjs`. Extend app `tests/native/test_browser_layout.py`. | Verify actual native saves and reload with a custom prefix, the two preset forms, diagnostics, hidden references, direct and history export, Document-only output and absence of private data. |
| C. Local and External | Add `apps/lecturer-app/tests/native/test_service_providers.py`. Run with A. Use real code-server, a trusted custom script, installed Vite, a disposable same-origin probe and an independently started HTTP server. | Prove local cleanup, port races, malformed scripts, changed approvals, health failure, redaction, read-only checks, cancellation, external survival, restart and interruption recovery. Avoid real user projects. |
| D. Docker | Run an isolated provider integration suite in `apps/lecturer-app/tests/native/test_docker_services.py` with a qualified local engine and explicitly prepared test image. | Check missing client, unavailable daemon, remote context, missing image and wrong digest. Run a real editor with translated paths, loopback-only automatic port, offline start, readable file change, cancellation, crash recovery and unrelated-container survival. Record missing prerequisites as unqualified. Fakes alone cannot pass this gate. |
| E. Production and dependencies | Extend installed `apps/lecturer-app/tests/e2e/production-specs/browser-panes.spec.mjs` and `preview-status.spec.mjs`. Exercise desktop, detached control, paired wheel and plugin, and release wrapper coverage. Run `npm run test:architecture`, `npm run check`, `npm test`, `npm run test:e2e`, `npm run website:check` and `npx --no-install openspec validate --all --strict`. | Verify a saved edit in code-server changes Vite in Chromium, two independent deliveries, frame preservation on restart, live failure and a second Lecture without services. Check real scans and rejected imports from policy to Tk, subprocess, Docker adapters and plugin SDK via `scripts/architecture.py` and `scripts/architecture-js.mjs`. Exercise suite and CI wiring, catalog closure, offline demo coverage and license gates. |
| F. Documentation | Run `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only`, `./scripts/book.sh build` and the same checker without `--source-only`. | Check both configured books and run the procedures below separately. |

## User documentation plan

| Reader and need | Inspected basis and target during Apply | Review and procedure |
| --- | --- | --- |
| Presenter preparing a demonstration | Add `user-doc/presentation-services.md` under Generate and present in `user-doc/SUMMARY.md`. Link from `user-doc/present.md`, `user-doc/present-live.md` and Set up Live Coding in `user-doc/browser-panes.md`. | Rehearse the paired example and the single port alternative. Test before travel, disconnect and stop. Warn at the action about executable trust, editor access and publishable resources. |
| Operator choosing execution mode | Update `apps/lecturer-app/README.md` near enabled runtimes. Add diagnosis routes in `user-doc/troubleshooting.md`. Reuse installation guidance for the unchanged base product. | Verify missing software, unavailable engine, image preparation and service ownership. Review complete topics, navigation, overlap and warnings. |
| Integrator supplying another service | Reconcile the runtime section and activation description in `apps/lecturer-app/MODULAR_TEMPLATES.md`. Link from the service guide. Keep normative definitions with the contract owners. | Run a separate disposable custom module and compare the example with real parsing, launch and cleanup. Inspect previous keys and remove obsolete procedural claims. |
