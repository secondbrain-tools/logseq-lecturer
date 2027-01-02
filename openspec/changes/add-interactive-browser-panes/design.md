# Design for interactive Browser Panes

## Approach

Use one native Browser container with existing Group and Browser Pane children. Keep an authored starting tree, an occurrence-local layout and an independently keyed set of live pages. The [requirements](specs/interactive-browser-panes/spec.md) own command semantics. The [model](domain-model-changes.md) and [proposed decision](architectural-decisions/ADR-interactive-browser-panes-001.md) describe their identities.

The following outline shows the grouped case.

```text
Live coding                 #ll.Block.Browser       Columns
  Editor                    #ll.Block.BrowserPane   Code server, locked
  Demo                      #ll.Block.Group         Rows, 2 : 1
    Sampling                #ll.Block.BrowserPane   Local preview
    Console                 #ll.Block.BrowserPane   Optional log page
  Docs                      #ll.Block.BrowserPane   Website, tab only
```

The example uses the default prefix. For the common two-page demonstration, omit the log and place Sampling directly beside Editor. The existing terminal in the editor is sufficient for many demonstrations.

## Native contract

The plugin allocates the native identities in revision 30. The application adds that revision after Figure captions. The frozen projection remains unchanged. The optional owner on a property insertion distinguishes an existing Group inventory from an existing Browser Pane inventory. A new type already carries its complete ordered inventory.

| Owner and fields | Representation and activation |
| --- | --- |
| `browser` (`Block.Browser`) | A Slide content type derived from Block. Use the existing Presentation Layout and track fields for Columns or Rows. Default to equal Columns for multiple visible children. Use the same choices for a nested Group, retaining explicit settings. A single child needs no track choice. |
| `browser_display`, `browser_size`, `browser_height` | Presentation choices Browser, Focus, Embed and Fill free space, Fit to slide, Custom. Default a new Browser to Browser and Fill free space. A standalone pane with no display value retains its existing label. Offer a positive height only for Custom. Embed accepts one leaf with no inaccessible tab entries. |
| `browser_initial`, `browser_locked` | Direct Browser entries only. Initial values are Shown or Tab only and a Boolean lock. An unset lock is off. Only shown entries may be locked. Validate both fields together against the current saved values before writing. Reuse the block title or a stable accessible ordinal when empty. Group labels come from authored content, never editor-only hints. |
| `browser_session`, `browser_page_key` | Optional name on the Browser and optional page key on a leaf. A key requires a session name. A standalone pane can supply both. Treat them as case-sensitive identifiers within a deck. Unkeyed members stay independent. |
| `browser_source` on Browser Pane | Offer Website, Local preview and Code server. Keep `browser_url`, `domain_preset`, `project_directory`, `port` and `icon`. With no source choice, keep existing URL, domain and port precedence. An explicit source selects only its relevant controls. An icon is an escaped glyph or a built-in identifier. Do not fetch an image from icon text. |

Store settings in the existing typed projection under `browser.*`. Map new keys in order to `display`, `size`, `height`, `initial`, `locked`, `session`, `pageKey` and `source`. Keep `appearance.view`, visibility and layout meanings separate. Treat only the explicit Browser as a boundary. A free-standing Group containing web pages does not opt into browser management. Standalone panes retain ordinary content children. Inside a Browser, panes own a page and static explanatory content, while Groups own the nested splits. Reject ambiguous nested Browsers and other structural children inside a managed pane.

Live Coding is an explicit authoring preset for a starting pair, with a project and preview chosen by the author. Show the pending structure before creating blocks. The extra console in the example is an ordinary supplied page. Neither the mock console nor an assumed development port is a built-in service.

## Hexagonal realization

### Edit lecture in Authoring

Paths below are relative to `apps/lecturer-plugin`. Extend `config/schema.js`, `config/design-schema.js` and `config/property-help.js`. Compose pure applicability and starting-pair planning in `src/browser-fields.js` with `src/ribbon-model.js` and `src/outline-fields.js`. The inspector and outline in `src/main.js` and `src/outline-controls.js` drive the existing guarded saves. Resolve effective owners from the current outline and native identities.

The shared ribbon puts Tab first for direct entries, marks Shown as the default without writing it, and groups the remaining fields under Page, Display and Session. Server fields retain their Connection tab. On standalone and grouped panes, the Page note explains where placement belongs. Field search explains inactive controls using the same containment and source rules. Check all Browser fields in the ribbon model and exercise moves, placement and reload in the native host. The Browser Pane guide maps each setting to its owner.

Use the current Logseq gateway in `src/api.js` for reads and writes. Bind `browser-fields.js:applyLiveCodingPreset` in `src/main.js` to injected create, read and field-save operations. Recheck graph, parent and selection before writes. Verify order and values afterwards. If interrupted, show observed partial work and replan against it before retry. Never duplicate a verified child or delete a user's edits. No SDK access belongs in the pure policy. Publish only the typed projection across the deployment boundary.

### Plan output and publish in Publishing

For a missing destination, `browser_layout.py` identifies the affected field. `authoring/source_location.py` counts Browser Panes in the enclosing Browser's captured outline, including those inside Groups, before any presentation visibility filters. `authoring/diagnostic_text.py` uses that position and the existing title excerpt to distinguish unnamed panes and explains the correction for the selected source. The desktop and CLI share this description. On an automatic failure, `ui/auto_generate_ui.py` retains the report for Problems and `ui/failure_text.py` shows the first error and action in the Log. Technical details retain the original identifiers.

Paths below are relative to `apps/lecturer-app/app`. The existing desktop and CLI path through `native_processor.NativeProcessor.export`, `logseq/target_snapshot.py` and `authoring/boundary.py` binds `authoring/planner.py:TargetPlanner`. Add pure `authoring/browser_layout.py:plan_browser` over the resolved tree, with a deck-wide key check after occurrence expansion. Use ordered, visible entries and concrete occurrence anchors. Keep source UUIDs for diagnostics and runtime destinations. Reject invalid authoring with source locations before staging. The model requires no I/O.

Extend `renderer/block_renderer.py`, `renderer/browser.py:browser_data` and `browser_pane` to emit an escaped initial plan and accessible fallback. Keep a direct URL fallback for legacy frames. Avoid a preliminary navigation followed by a second mount. Keep private project resolution outside generated markup. Route Document traversal through `renderer/typst_renderer.py` with tab-only entries intact and ordinary notes and child order. Use the existing input fingerprints, composition capture, target caches and both publication adapters. Include new runtime assets in `renderer/runtime.py` and the captured resource bundle. Confirm that edited layout or runtime bytes invalidate stale cached output.

### Follow preview in Publishing

`native_processor.py` binds `presentation/session_specs.py:capture_runtime_spec` and `presentation/sessions.py:RuntimeSessionService` to the authorized output. Keep the existing source-keyed destination lookup separate from the occurrence and sharing keys. Extend the private specification compatibly for explicit source selection. Read previous specifications with their original interpretation. Keep `presentation/native_preview.py` and `presentation/server_process.py` on the same service contract.

Use the existing enabled runtime selection, domain configuration and code-server manifest. Bind an explicit Code server source to the healthy loopback launch. Resolve a relative project under the session copy of declared code-server resources in `work/runtimes/code-server`. Use a disposable project supplied by a selected runtime for qualification. Never copy an arbitrary host folder from a graph value. Validate containment and existence before constructing the encoded folder parameter. Keep the resolved folder, assigned endpoints and tokens outside public artifacts. A missing binding yields an unavailable pane. A failed enabled runtime launch retains the service's existing abort and teardown behavior. A separately supplied local preview uses the existing domain or port contract. No automatic application launch follows from an icon.

### Present browser panes in Publishing

The ribbon suggests `favicon` in the existing Icon text field. The view tracks the requested origin of each live page and reuses the icon across layout changes. It derives the fixed site icon path from the page, without reading the frame document or consulting an icon service. It discards stale results on address or binding changes. The value is a built-in identifier under the existing icon policy. This introduces no authored image address, download at publication or change to ADR-suite-019. Test tab activation, editing, unavailable icons, text symbols and session changes in the generated Presentation. Include the option and its network behavior in the Browser Pane guide.

Under `renderer/resources/runtime/` add a pure `browser-layout.js` transition function and a `browser-controller.js` command handler. The handler takes layout, command and page identities, applies the transition and requests a complete projection from an injected view. Its ports are the layout projection and live-page operations (resolve, show, hide, reload and dispose). They require a matching active delivery. A rejected or obsolete operation leaves the last valid layout intact. Repeat projection is idempotent. Explicit reload is a separate command.

Bind a DOM adapter in `browser-view.js` from `native-runtime.js` after Reveal has established the actual Slide occurrences. Inject session updates from `native-session.js`. Register the files as Lecturer-owned resources and check script order in `stage_runtime_html`. Avoid a second browser-mounter bootstrap. No core import of DOM, Reveal, host SDK, network, filesystem or process adapters is allowed.

Keep an ordered tree of leaves and splits with stable entry identities. Store active entry, focus history, locks and the two enlargement levels separately. Construct each command once, then project its enabled state into the toolbar and context menus. Provide a visual layout picker for two columns or rows, three columns or rows and the four arrangements with one large pane beside or above a pair. Respect locks and capacity when applying a preset.

For a directional command, identify the target by entry identity, detach an existing movable source, collapse the resulting singleton, then split the target on the chosen axis. Place the source before the target for Left or Above. Reuse unaffected tracks. Allocate the target's extent between the new children within legibility limits. Store geometry before a narrow-screen reflow. Use deck-local coordinates for pointer movement. Make divider changes keyboard accessible. Group an eligible split subtree under a named tab and keep its subtree when hidden. Ungroup removes the tab boundary without flattening the geometry.

The right end of the tab strip hosts Split, the global URL toggle and Browser enlargement. Inside Split use one source selector, four direction icons with visible names, a single Group section and contextual actions for the active entry. Popup commands are reachable by button and context menu. Restore focus after Escape. Offer a visible return path outside frames, without relying on interception inside the editor. Distinguish an unavailable runtime from an unobservable cross-origin load. Retain the open action even if the frame fires a load event. Use HTTP(S) validation, safe text, no referrer and opener isolation.

Use nested flex tracks and container queries for geometry. A ResizeObserver schedules a measurement of the page slots. During Reveal transitions the view also follows the changing screen coordinates. The controller passes page operations to a view that owns the deck-local frame registry. Project persistent page hosts onto measured placeholders. Hide inactive hosts from pointer, keyboard and accessibility traversal. Keep host identity stable through switches and Slide navigation. Check Reveal transforms, clipping, overview, notes, focus, browser history and live replacement. Rebind only matching delivery data and dispose obsolete hosts. A compatible edit within an unchanged binding may retain the instance. Never reuse a revoked endpoint. Review resource cost using a deck with many unopened tabs.

The address row starts as a host button. The controller validates an explicit HTTP(S) edit and delegates navigation to the frame registry. Keep the requested address on the live page separately from its original destination and binding. Matching refreshes preserve it. A changed binding discards the frame and any draft. Resetting the address navigates only that page. The code-server project stays private. No iframe location read, authoring write or new session API is needed.

Replace the fixed frame sizing in `renderer/resources/native.css` with bounded flex/grid tracks and explicit minimums. Resolve a viewport from the cell's available height after measuring siblings, controls and spacing. Reserve height for media at their existing starting sizes and let the existing `content-fit.js` pass handle media overflow. Use the existing content fit pass for Slide bounds. Browser controls and captions take space in the same flex layout before the view measures the page slots. Never measure the remote document or use the window height as Slide height.

## Delivery and rollback

Deliver standalone sizing first, then the native outline and static fallback, then live controls and session integration. Keep the producer, consumer and installed resources paired. Failed validation or capture leaves the last good output available. Roll back to a matched pair and regenerate from compatible input. Preserve unknown data and explain the need to update the pair. Do not downgrade a graph by deleting fields.

## Publication and reconciliation

| Basis | Action and maintained target | Check and phase |
| --- | --- | --- |
| Existing producer and packaged revision chain | Extend `apps/lecturer-plugin/docs/authoring-contract.json` and `schema-manifest.json` from the plugin source. Add `apps/lecturer-app/app/contracts/browser-panes-authoring-extension.json` to `manifest.json`. Prepare the revision entry in `contracts/README.md`. | During Apply use the supported producer and consumer workflow, compare identities and hashes and retain frozen inputs. Reconcile the authoritative contract index and dependent projections at authorized integration. |
| New requirements and terminology | Merge the feature into `openspec/specs/interactive-browser-panes/spec.md`, reconcile Purpose and `openspec/catalog.json`, and follow the [model mapping](domain-model-changes.md#consequences-and-publication-mapping). | Integration checks headings, terms and process links against the actual merged revision. |
| Hexagonal realization above | Prepare a Browser section for `openspec/specs/suite-foundation/architecture/implementation-map.md` and update its rendering, Preview and dependency references. | Publish only at integration. Resolve actual source symbols, test paths and the handbook include. |
| Existing Runtime chapter and implementation map | During Apply update `openspec/system-architecture/runtime.md` beside Interactive slide components with a separate browser interaction flow. Reuse Building blocks and Crosscutting concepts. | Review the deck and session lifetimes against real behavior. Defer new protected anchors until publication. |
| [Decision mapping](architectural-decisions.md#records-and-publication-mapping) | At integration add `openspec/system-architecture/adr-interactive-browser-panes-001.md` as an include and reconcile `architectural-decisions.md` and `SUMMARY.md` in that directory. | Verify actual status, rendered links and record ownership. |
| Demo coverage | Reconcile `demo/graph/exclusions.yaml` for the new native type and fields during Apply. Keep the existing runnable offline example independent of local services. | Exercise coverage and justify exclusions individually. Check the website's demo consumer. |

### Prepared companion text

At integration, link **Interactive Browser Panes, revision 30** after Figure captions in `contracts/README.md`. The link target is `../apps/lecturer-app/app/contracts/browser-panes-authoring-extension.json`. Revision 30 adds Browser, extends the native Block selector and adds display, size, height, initial placement, lock, session, page key and source. Existing Group and Browser Pane identities remain valid. The ordered manifest owns the hashes, including the source record projection whose schema version advanced.

Use the following mapping for the implementation map's Browser section. The paths in the realization sections above supply the module roots.

| Process and owner | Entry, policy and adapters | Checks |
| --- | --- | --- |
| Edit lecture in Authoring | `outlineModel` and the inspector read `browserContext` through the Logseq gateway. `browserFieldAllowed` governs placement. `liveCodingPair` and `applyLiveCodingPreset` use injected reads, creation, tagging and guarded field saves. | Plugin tests in `tests/browser-fields.test.js`, `tests/outline-fields.test.js` and `tests/e2e/specs/browser-panes.spec.mjs` exercise the policy, guarded changes and real host. |
| Plan output in Publishing | `TargetPlanner.plan` binds `plan_browser` to filtered occurrences. `browser_data` projects private bindings. `browser_pane` selects public values. `DocumentRenderer` uses the resolved static URL. | App tests in `tests/native/test_browser_layout.py` cover both publication modes and the compiled PDF. |
| Present browser panes in Publishing | `LecturerBrowserView.mount` binds Reveal and frame lifetime to `LecturerBrowserController`. Its dispatch uses `LecturerBrowserLayout.transition` and the injected project, message and navigate operations. | `tests/browser_layout.test.cjs` and `tests/e2e/production-specs/browser-panes.spec.mjs` exercise the transitions and the generated deck. |
| Follow preview in Publishing | `RuntimeSessionService._browser_config` maps a validated relative project into the private runtime directory. The session client validates the delivery and signals changes to the view. | `tests/native/test_runtime_sessions.py` covers the real editor, startup failure and cleanup. The browser test exercises revocation. |

The three first-party scripts are listed in `licenses/project-sources.json` under the existing export resource notice. The [dependency review change](../separate-project-source-from-dependency-review/design.md) separates source classification from approval. Product inspection verifies the packaged scripts and notices. No decision status in the architectural baseline changes.

## Verification strategy

| Check | Evidence planned for Apply | Limits |
| --- | --- | --- |
| A. Contracts and editing | Run `npm run contracts:check`, the plugin tests, compiled ribbon smoke and isolated Logseq editor checks. Add guards for wrong owner, read-back failure, interrupted preset creation, custom prefix and a standalone legacy block. | Exercise actual stored UUIDs and the packaged reader. Mocks do not qualify native writes. |
| B. Planning and output | Add `tests/native/test_browser_layout.py` in the app. Extend `test_html_renderer.py`, Document and publishing tests. Exercise visibility, malformed input, conflicting keys, staging failure, PDF text, info notices and resource invalidation in both modes. | Use actual compiler output and inspect generated files for private values. |
| C. Presentation | Test the pure command module with ordered before/after trees. Add `apps/lecturer-app/tests/e2e/production-specs/browser-panes.spec.mjs` to the installed harness. Drive generated decks with real local HTTP fixtures on separate origins, a refused frame and a counter for navigation. | Measure both axes and two-pixel fit tolerance at several deck scales. Cover keyboard, lock rejection, one grouping action, state after repeated swaps, narrow reflow and a second window. |
| D. Session delivery | Extend `tests/native/test_runtime_sessions.py`, `test_preview.py` and production Preview checks. Run an explicitly enabled real code-server with a disposable project and separate preview. Exercise unavailable, expired, failed health, containment, direct, pinned and live replacement paths. | A fixture proves protocol behavior only. An unavailable real executable leaves Live Coding qualification pending. |
| E. Dependencies and suite | Extend `scripts/architecture.py` and `scripts/architecture-js.mjs` to cover the actual new app planning and shipped runtime modules as well as plugin source. Verify scanned membership and injection order, direct, aliased, re-export, dynamic and type-only edges where supported. Add failing planner-to-renderer and layout-to-DOM-adapter fixtures. Run `npm run test:architecture`, `npm run check`, `npm test`, `npm run test:e2e` and `npx --no-install openspec validate --all --strict`. | Wire missing checks into existing suite wrappers and CI. Verify installed resource closure and generated bindings separately from source analysis. |
| F. Documentation | Run `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only`, `./scripts/book.sh build` and the same checker without `--source-only`. | Inspect both configured books and run the procedures below separately. |

## User documentation plan

| Reader and need | Inspected basis and target during Apply | Review and check |
| --- | --- | --- |
| Authors placing a page or a Group | Add `user-doc/browser-panes.md` beside `app-components.md` in `user-doc/SUMMARY.md`. Connect `edit.md` and `supported-content.md` to a standalone example, an initially locked pair and a grouped example. | Review whole topics with the existing component tutorial. Repeat the setup in an isolated graph and inspect both outputs. |
| Presenters switching layouts | In `user-doc/present-live.md` link the procedure near Keyboard shortcuts. In `present.md` connect Preview to session requirements. | Rehearse switching, resizing, locking, returning focus, restoring the Slide and presenting with hidden addresses. Preserve existing anchors. |
| Operators and integrators | Cover runtime enablement, trusted projects, external prerequisites, static limitations and recovery in the new guide and `user-doc/troubleshooting.md`. Update the runtime discussion in `apps/lecturer-app/README.md` with the existing settings and explicit project mapping. | Verify against the selected manifest and actual enabled-runtime settings. Warn at the action that hiding the bar does not conceal source data. Review length and repeated instructions, consolidate overlaps and record exceptions. |
