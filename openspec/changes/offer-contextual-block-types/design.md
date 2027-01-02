# Contextual Block types during Edit lecture

## Interaction

The following sketch shows one active row in a Slide. Only the disclosure opens the menu. The main target includes the existing tag symbol. The two targets share the existing inline style and occupy one reserved area on the right.

```text
Live demo                                        Slide
  Introduction
  Sampling                                  Block  ⌄
                           ┌──────────────────────────────────┐
                           │ Text                             │
                           │ Group                            │
                           │ Quote                            │
                           │ Table                            │
                           ├──────────────────────────────────┤
                           │ Browser                          │
                           │ Multiple pages, tabs and splits  │
                           │ Browser Pane                     │
                           │ A single web page                │
                           │ App Component                    │
                           ├──────────────────────────────────┤
                           │ More types…               ›      │
                           └──────────────────────────────────┘
```

Inside a Browser the same space serves a shorter list.

```text
Live demo                                        Slide
  Live coding                                  Browser
    Editor                                Browser Pane
    Demo                                         Group
      Preview                        Browser Pane  ⌄
                                     ┌───────────────────┐
                                     │ Browser Pane      │
                                     │ A single web page │
                                     │ Group             │
                                     └───────────────────┘
```

The [Authoring delta](specs/authoring-ribbons/spec.md) owns the rules. Use the existing theme tokens, focus treatment and type glyphs with a tag fallback. Render More types… as a second view in the same popup with Back, so it fits in narrow columns. Keep the menu inside the visible viewport, including at the lower edge. Use a single host-document popup anchored to the owning row. Pointer travel into it must keep that row active. Avoid modifying editable text or reserving a new line. Dismiss on Tab without capturing the next focus target. Restore focus only to a still connected trigger.

## Authoring boundary and composition

Paths below are relative to `apps/lecturer-plugin/src/`. Extend the [existing Edit lecture mapping](../../specs/suite-foundation/architecture/implementation-map.md#contextual-edit-lecture-binding).

1. **Determine the offer.** Extend `structureAction` in `structure-actions.js` with a read-only choice policy. Use installed identities and inheritance from `formatting-context.js`, the selector and `block_type` choices from `../config/schema.js`, and the Browser containment semantics used by `browserContext` in `outline-fields.js`. Resolve the most specific known role so an inherited Block parent does not conflict with Browser or Group. Reject incompatible roles, unknown subtypes, multiple raw parents, loops and incomplete paths. Stop at ordinary intermediate paragraphs. Match the Slide path to the saved Structure or its established default. Keep the hierarchy check independent of the content classifier.
2. **Project the offer.** Return the row identity, ordered ancestor identities and roles, Structure, eligible keys and installed identities plus the optional primary key. Use the existing selector labels and availability rules with an explicit presentation order and a remainder in schema order. Keep read dependencies in the revision-scoped outline cache. In `outline-controls.js`, check new children of Slides, Groups and Browsers before caching a negative result. Reuse shared reads for siblings. Retain the native formatting entry when one exists. Build menu elements only on demand.
3. **Choose and save.** `OutlineControls` owns the two targets, menu lifetime and graph/UUID pending state. Reuse dismissal and focus conventions from `outline-menu.js`. Send the chosen key and original scope through `main.js`'s `assignTag`, `RibbonSaves` and the exclusive `SchemaInstaller` session. `assignStructureTag` recomputes eligibility from fresh reads before writing. Compare the full path, graph, target and chosen identity even if the primary label still matches. Use the chosen subtype directly. Never create an intermediate Text tag.
4. **Complete or recover.** The existing read and write ports use `LogseqGateway` in `api.js` for `block`, `pull`, `parentEdges` and `addBlockTag` plus graph session checks. After read-back, reuse `OutlineControls.tagAssigned`, `AuthoringController.acknowledgeTag`, `initializeDefaults` and existing native type synchronization. Handle a missing acknowledgement separately from a confirmed failed write. A timeout cannot prove that the SDK discarded a write. Refresh before retry and never roll back an uncertain write automatically.

The policy accepts injected reads and data. It has no import of the SDK, DOM, composition or outline adapters. Extract shared pure predicates inward if needed. No new service, persisted preference, schema migration or Publishing dependency is planned.

## Verification plan

| Risk | Planned checks and limits |
| --- | --- |
| Wrong choice or stale assignment | Extend `apps/lecturer-plugin/tests/structure-actions.test.js` with the delta scenarios, custom prefixes, inherited tags, unknown structure, conflicting ancestry, invalid references, a move between two otherwise eligible Groups, a changed tag identity and failed read-back. Assert exact writes and preserved siblings, children, text and unrelated tags. |
| Editing and latency | Extend `refresh-scope.test.js` and `outline-performance.test.js` in the same directory. Check inserted paragraphs, ancestor moves, remounts, no stale menus, pending duplicates, delayed verification and retry. Measure query counts for unrelated edits and shared parents. Exercise the existing long-page budget separately from simulated delays. |
| Presentation and access | Run `npm run test:ribbon --workspace logseq-plugin-lecturer` against the compiled plugin with added coverage for keyboard navigation, outside dismissal, pointer travel, light and dark themes, clipping, drafts, contextual code and waiting states. The SDK fixture cannot prove native persistence. |
| Native host | Run `npm --prefix apps/lecturer-plugin/tests/e2e test -- structure-actions.spec.mjs browser-panes.spec.mjs` in an isolated Logseq DB 2.0.2 graph. Exercise the tutorial, standalone pane, Browser, nested Group and a move. Read back identities, synchronized type and unchanged descendants. Verify that menu use opens no URL or service. |
| Boundaries and production | Run `npm run test:architecture` with the real JS graph and forbidden direct, re-exported and dynamic edges from the policy to adapters. Check all new modules. Run the plugin build and `check:build`, `npm run check`, `npm test` and the repository-pinned `npx --no-install openspec validate --all --strict`. |

## Documentation and publication mapping

| Reader and basis | Delivery and target | Check |
| --- | --- | --- |
| New authors following the answer example | During Apply update `user-doc/first-lecture.md` under “Put a question inside a Slide” and `apps/lecturer-plugin/README.md` under “Install or update”. Retain manual tag entry and prefix guidance. | Walk through Text and verify the resulting ribbon with controls enabled. Inspect the fallback with controls disabled. |
| Authors looking for a type | Update `user-doc/ribbons.md` under “Which ribbon do I need?” and “Try a change and undo it”. Reuse its current navigation. | Compare the primary target, menu, More types… and existing type selector. Check the Group example in `user-doc/edit.md` for consistency. |
| Authors choosing a single page or tabs | Update “Place a page” and “Prepare a group and a spare tab” in `user-doc/browser-panes.md`. Keep source setup, privacy warnings and the Live Coding preset separate. | Rehearse both placements in the isolated graph. Review the surrounding instructions and links without starting a service. |
| Maintainers tracing a save | Update “Editing in Logseq” in `openspec/system-architecture/runtime.md` during Apply. Stage the changed binding in a change-local companion for “Contextual Edit lecture binding” in `openspec/specs/suite-foundation/architecture/implementation-map.md`. | Compare the native trace and module checks to the described responsibilities. |
| Integration owner | Reconcile the predecessor's addition before this modification of “Offer structural tags during Edit lecture” in `openspec/specs/authoring-ribbons/spec.md`. Merge the added requirements and reconcile their supporting text with the Browser overlay. | Preserve predecessor scenarios, confirm one current rule for each action, review the implementation map, affected links and `openspec/catalog.json`. The model and decision assessments propose no further publication. |

Use the two books selected in `book-builder.toml`. Run `./scripts/book.sh build` and `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py` with and without `--source-only`. Review whole procedures, duplicate explanations, label consistency, navigation, local links and rendered output. Record actual host exercises separately from rendering. Publication of protected material requires separate authorization.
