# Verification of responsive editing in Logseq

## Current conclusion

The release scope covers bounded background work, passive editor behavior and safe delivery to Preview. The [six matched sets](#six-matched-sets-on-the-long-mixed-workloads) met the proposed typing, movement and structural task limits on a 300-block ordinary note in the mixed graph. Median paired differences from the plugin-free control were +2.2 ms per key, +24.9 ms for the first outdent and +28.4 ms for the second indent. Separate diagnostics counted no plugin DataScript queries during those edits. The workload still made a graph identity check. These observations cannot establish imperceptible overhead across all notes.

**Logseq can still lose text typed immediately after a move.** The [plugin-free, API-off control](#persistence-and-installed-auto-generate) lost 13 characters. All rapid sequences on the mixed graph failed the intended-text check, including the plugin-free sequence. The shortened value was already in the editor and survived reopening. In contrast, the installed worker run preserved all 24 settled moves. Timing effects from Lecturer remain possible. No safe delay or persistence guarantee follows from these results. The [editing procedure](../../../../user-doc/edit.md#arrange-two-items-side-by-side) asks authors to let indentation settle and check their text.

The 30-Slide Lecture used 27.4% more structural renderer task time than the plugin-free control. Further work on large Lectures is deferred by agreement. The [qualification targets](design.md#qualification-protocol) remain exploratory. This review accepts no general latency claim. The desktop deadlock found during qualification is fixed and the installed Preview procedure passed.

## Integration review on 2026-12-29

### Ordinary notes and transitions

The earlier first-outdent differences of +50.8 ms on the plain graph and +50.7 ms on the mixed graph exceeded the proposed 50 ms limit. Only the long mixed case was repeated after the scroll and move changes. Its first-outdent difference fell to +24.9 ms. The plain result remains unresolved. The mixed note used three and four plugin queries during scrolling, down from seven and nine. Median paired scroll time was 448.3 ms below the earlier build and 14.7 ms above the plugin-free control. The wide range in the individual sets prevents a stronger conclusion.

Separating the [recorded runs](#six-matched-sets-on-the-long-mixed-workloads) by the preceding view gives three observations per route. From Homebase, median note opening took 805 ms without Lecturer and 660 ms with the follow-up. After the 30-Slide Lecture it took 4908 and 4712 ms respectively. The three paired differences after the Lecture were −1590, +2955 and −1025 ms. The slow transition also occurs without Lecturer. This small, order-dependent sample cannot explain the additional delay in the second pair or separate navigation from earlier rendering.

### Native schema events from another client

The maintained command `node tests/e2e/editor/remote-schema.mjs` passed on a fresh copy of the plain seed in the [editor harness](../../../../apps/lecturer-plugin/tests/e2e/README.md). The iframe created the native Slide definition through the Lecturer SDK. A separate HTTP client checked the active graph path and UUID before editing the definition and the open paragraph. Both renames produced SDK events requiring rediscovery. Adding the tag produced a scoped event. The controls appeared exactly once and disappeared on removal without reloading. The paragraph kept its UUID and text, and the definition retained its native identity.

A tag created only through the HTTP API belonged to a different namespace. The test deliberately seeds the genuine Lecturer identity. This covers external writes to one running Logseq host. It does not test cross-device Logseq Sync.

### Installed desktop procedure

Two isolated launches stalled on the first desktop Preview after Auto Generate finished both outputs. Repeated thread dumps showed the worker inside the unchanged-output graph check, holding the publication lock and waiting for Tk to register a progress callback. The Tk thread was refreshing available actions and waiting for the same lock. The worker now queues callbacks for the Tk thread. The final graph check and publication lock remain in place. The regression in `tests/native/test_publish_page.py` holds the UI busy during the simulated locked check for both Generate and Preview, then verifies progress on the main thread before completion.

The one-off desktop rehearsal used `uv build --offline --wheel` and a private installation of wheel `2cbfc0b90c53a9a9` (SHA-256 prefix). The isolated Logseq DB 2.0.2 host ran plugin `0de4f87646bd1e98` on AC with a 1400 × 900 window and the `power` CPU preference. With the mixed seed, a private output directory and a loopback listener, the driver opened the 10-Slide Seminar, invoked the Tk Auto Generate switch and waited for HTML and PDF. It then invoked Preview with no intervening edit. Browser dispatch opened the real local URL in Playwright Chromium. A native SDK edit to the second topic appeared in the visible Slide at `#/1` without navigation. Native read-back, the HTML and text extracted from the PDF all contained the marker. The desktop exited successfully. This was a functional test. Other tests ran concurrently, and the operating system's default browser association was outside the check.

### Regression and package checks

The first run of the Tk tests exposed eight assertions that inspected simulated progress before the new queue drained. The scripted-clock tests now use inline dispatch. The two real-thread cases hold back the Tk loop to exercise the queue, then verify the visible progress and button state before allowing the worker to finish. All 111 tests in `tests/native/test_publish_page.py` passed with a display. The app's publication, opening and performance modules also exercise the worker callbacks and unchanged-output graph check.

`npm test --workspace logseq-plugin-lecturer` passed 673 tests. `npm run contracts:check` verified the producer projections and 24 shared vectors. The packaged plugin verifier matched all 84 build inputs. The desktop change introduced no new third-party input. Inspection rejected the previous AppImage at `app/gui.py`. After `npm run build` and `npm run build:appimage`, the four development products passed `python3 -B scripts/license_inputs.py --products` against the published base. The license preview and its read-only distribution check passed. The original source snapshot remained intact in the protected specifications and catalog before integration. The independent dependency review updated its own approval record.

### Baseline and documentation review

The four integrated requirements and twelve scenarios cover ordinary notes, passive refresh, observation and automatic starts. They preserve the existing long-page limits, protected saves, Slide numbering, independent polling, selection boundaries and Presentation-before-Document rule. Passive refresh is constrained by Lecturer's actions. It cannot certify native input persistence. The stored `publication` and `publication-group` keys still identify Lecture and Lecture group. The domain model, glossary, configuration, notice protocol, schema projections, decisions and catalog retain their meanings.

The implementation map now binds the SDK event, dependent views, watcher and desktop queue to their owning adapters. Source checks resolved the controller and worker symbols, compared each delta with its baseline and checked 92 change-local links and anchors. `npm run check` and `npm run test:architecture` passed, including 109 script tests and negative controls for imported adapters. All 31 active changes and specifications validated strictly before closure. Both configured books built. The source and rendered documentation checks passed. Inspection of the rendered implementation map, runtime, quality page, editing caution and troubleshooting link confirmed the mapped content. The Mermaid preprocessor reported a minor mdBook version mismatch. No diagram changed.

## Follow-up measurements on 2026-12-29

### Work during a move and a scroll

The comparison starts from the combined branch at `a24a96a` with build `1bc81d8d5fe8cd4a`. The follow-up build is `0de4f87646bd1e98`. Both report version 0.10.0. The comparison reused the closed mixed seed from the [combined comparison](#native-editor-qualification).

The earlier scroll timer could inspect a block window after a newer scroll, even when the new window had already replaced it. In a separate diagnostic trace, two refreshes began one millisecond apart, reading 15 and 44 rows respectively. The new timer checks the latest scroll time on wakeup. A DOM refresh queued just before a scroll now performs the same check. A mounted control, a pending automatic edit or an unavailable snapshot bypasses deferral. The deadline for continuous scrolling remains 750 ms.

During indentation Logseq reported both a tagged parent and a moved paragraph. The prior version read the parent, read the plain paragraph and could then traverse its ancestors. The new version still schedules parent verification. It keeps a negative result only for the ordinary subset when the same safeguards used on an ordinary note hold. Changed parent inputs invalidate the results. Incomplete rows, formatting syntax and references still require discovery.

From the disposable extension directory, `IDLE=1 ONLY=Longnotes,Course node tests/e2e/editor/bench.mjs baseline-probe probe` and the reverse order measured the following **plugin DataScript query counts**. The first pair recorded additional scheduling details. The second used the maintained probe unchanged. Other checks ran concurrently. These observations measure work and cannot establish elapsed time improvements.

| Phase | Before, first pair | After, first pair | Before, reverse | After, reverse |
| --- | ---: | ---: | ---: | ---: |
| 300 ordinary blocks, open | 2 | 2 | 2 | 2 |
| 300 ordinary blocks, scroll | 7 | 3 | 9 | 4 |
| 300 ordinary blocks, type and move | 0 | 0 | 0 | 0 |
| 30 Slides, type | 0 | 0 | 0 | 0 |
| 30 Slides, move | 20 | 10 | 18 | 10 |
| 30 Slides, idle after movement | 0 | 0 | 0 | 0 |

All four launches retained the typed suffix and the new paragraph's identity, level and text. The ordinary structural sequence still made one graph identity check. The mixed note still needs discovery on opening. The Slide scroll counts were 10 and 9 before and 7 in both follow-ups. The rendered scroll ranges differed. The scheduler does not defer active controls.

### Six matched sets on the long mixed workloads

The targeted repeat on AC used the same Logseq DB 2.0.2 host, 1400 × 900 visible window, X11 and CPU preference `power`. The two plugin conditions were the combined build above and the follow-up at `fe51a77`. The control had no plugin iframe. Each launch restored the same closed mixed graph. The native regression, packaging and Auto Generate checks finished before timing began. The following commands ran in the private mixed directory with the earlier bundle as `baseline`.

```sh
IDLE=1 REOPEN=1 ONLY=Longnotes,Course node tests/e2e/editor/bench.mjs off baseline on on baseline off baseline on off off on baseline on off baseline baseline off on
IDLE=1 REOPEN=1 OUT=retry ONLY=Longnotes,Course node tests/e2e/editor/bench.mjs off baseline on
```

All 21 launches retained the typed suffix and structural sequence. The first absent launch lacked the second-frame timestamp for the final character on the Lecture. The report rejected its timing. The second command repeated the entire first set in the same order. `node tests/e2e/editor/report.mjs` accepted the three replacements with the other 15 original launches. Each condition appeared twice in each position. The paired median long-note scroll difference was +14.7 ms with either first set. The paired Lecture scroll difference changed from −36.2 to +124.1 ms. The latter is sensitive to individual launches. There were no other exclusions.

The following entries are **medians of six paired differences** in milliseconds except for structural renderer task time, which is the paired percentage change. Positive values mean extra work or time with the follow-up. Key and p95 use 25 keystrokes per launch. The report separates actions across the two indentation cycles.

| Workload and comparison | Key | p95 | Enter | Tab 1 | Out 1 | Tab 2 | Out 2 | Task | Open | Scroll |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Note minus absent | 2.2 | 2.5 | −0.6 | −28.3 | 24.9 | 28.4 | 9.6 | 5.6% | −118.4 | 14.7 |
| Note minus combined | 0.2 | −1.6 | −47.7 | −12.3 | 26.6 | 16.5 | 34.1 | 5.3% | 126.4 | −448.3 |
| Lecture minus absent | 7.4 | 21.9 | −292.4 | −199.8 | −265.1 | −83.5 | 50.3 | 27.4% | −151.3 | 124.1 |
| Lecture minus combined | 2.9 | 13.2 | −106.1 | 112.1 | 3.9 | −27.6 | 39.4 | −7.1% | −160.3 | 240.2 |

The individual values below are rounded milliseconds in set order. The note opened from Homebase in odd sets and immediately after reopening the Lecture in even sets.

| Action | Absent | Combined | Follow-up |
| --- | --- | --- | --- |
| Note open | 805, 4908, 900, 4354, 579, 5737 | 589, 4136, 800, 5172, 562, 4289 | 821, 3318, 660, 7309, 582, 4712 |
| Note Out 1 | 292, 341, 290, 291, 280, 138 | 263, 286, 256, 224, 299, 232 | 257, 305, 300, 330, 326, 258 |
| Note Tab 2 | 159, 192, 280, 278, 320, 227 | 304, 159, 227, 274, 285, 289 | 268, 218, 300, 309, 278, 287 |
| Lecture Tab 2 | 380, 622, 415, 523, 586, 950 | 647, 523, 708, 439, 563, 535 | 581, 366, 261, 702, 574, 690 |

- The long note met the proposed typing, p95, movement and structural task limits in this repeat. Its paired second-indent difference ranged from −42 to +109 ms. The paired scroll range was −1817 to +653 ms. Leaving the Lecture was slow even without the plugin. In one set the follow-up added 2955 ms to that transition. The experiment cannot isolate the cause. The initial host view also took a paired 1443 ms longer than absent across the six launches.
- The Lecture used less structural task time than the combined plugin but more than absent in every set. The second-indent difference against absent ranged from −260 to +201 ms. The first indent took a paired 112 ms longer than with the combined plugin. The earlier consistent second-indent penalty did not repeat. The median time to the first control changed from 7507 to 7161 ms and the return from 658 to 681 ms. Fewer reads did not consistently reduce frame latency.
- This follow-up did not repeat the plain graph, shorter workloads or rapid post-move typing matrix. The [earlier measurements](#native-editor-qualification) remain specific to the earlier builds. The results do not establish an absence of noticeable overhead or safe rapid typing.

### Native coverage and review

The new `tests/e2e/editor/events.mjs` check restores a private plain seed after the timing runs. A reference to Homebase required discovery even though the SDK reported zero references. Replacing the link with plain text produced an ordinary event. Creating a Slide definition through the SDK invalidated discovery and tagging the first paragraph mounted its controls. A different native graph UUID opened with no inherited controls. Installing the schema on the already open note and tagging the existing paragraph mounted controls without a reload or a change to its text. This tests schema changes outside the installer in a single client. It does not exercise cross-device synchronization.

The independent sidebar case verified both views of the same Slide, changed contextual content and moved it back. The other note retained focus and text. The five new or revised movement and timer tests failed against the earlier outline controller and passed with the updated implementation. `npm test --workspace logseq-plugin-lecturer` passed 673 tests. `npm run check`, `npm run test:architecture` (109 project tests) and `npm run contracts:check` passed. The verifier matched all 84 build inputs.

In the app, `playwright test --config tests/e2e/production.config.mjs preview-status.spec.mjs` passed seven cases. The observed times from commit to visible slide and verified resource were 517 ms in Direct Output and 500 ms in Generation History. Both showed the edit before PDF completion. The native Preview, staged runtime, presentation template and license pytest modules passed 40 tests.

The native Playwright run selected `inline-save.spec.mjs`, `long-page.spec.mjs`, `slide-context-formatting.spec.mjs` and `slide-reference.spec.mjs`. All five tests passed in a new profile. Controls on the 700-block page took 7922 ms on load and 1154 ms on return. All 70 rendered hosts outside the visible window received controls. The optional export in the formatting test was disabled.

The separate `SETTLED_MOVES=1 OUT=settled node tests/e2e/editor/stress.mjs auto` run used the newly built wheel with SHA-256 prefix `8764b9d45aa364f2` and the follow-up plugin. All 12 movements on the 10-Slide Lecture and 12 on the unrelated note retained their text and identity. Native read-back and reopening matched on both pages. The run checked four Preview observations and verified the Lecture text in HTML and PDF. Edits to the unrelated note did not start a new export. This smoke check overlapped the tail of the native regression suite. It did not measure latency or rerun the rapid input control.

### Packaging rehearsal

`npm run build` succeeded after allowing pip to resolve the pinned build dependency. `npm run build:appimage`, `python3 -B scripts/license_inputs.py --products` and `python3 -B scripts/release.py license-preview` succeeded for the four local 0.10.0 packages. The ZIP contained the follow-up plugin bytes. The presentation export test preserved the runtime and Rectdraw source and notices after relocation. The offline HTML included the complete Reveal, Marked and Lecturer notices. The first-party change to `native-runtime.js` dispatches the pre-Reveal event used by Preview. The package checks compare first-party scripts with the current source under the existing review rule.

The 58 dependency records passed against `main` at `03403c2`. Checking against the published 0.10.0 commit still requires the pending runtime, Rectdraw, catalog and speaker bundle review in `licenses/approval.json`. This was a local packaging rehearsal, without a version bump, authorization decision or release qualification.

## Combined branch on 2026-12-29

### Merge and compatibility

The editor change was saved as `4e69fcb`, `ec4c5f4` and `049a80e` on top of `codex/preview-speed` at `e25c34a`. Merge `7fd32df` included `main` at `03403c2`. Only the generated plugin files conflicted. Rebuilding with `npm run dev:plugin` produced `1bc81d8d5fe8cd4a`. The build verifier matched the bundle and 84 input hashes. The change now references the integrated Edit lecture process.

The initial production Preview run passed five of seven cases. Both Auto Generate modes reported one unexpected frame navigation. The renderer on main had added the Speaker View script. The Preview shell classified every new deck containing that script as incompatible. Replacing the fixture's hand-written script list with the renderer's actual scripts reproduced a lost Reveal instance on a plain edit. Commit `fecbad1` recognizes the exact bundled script path. Other scripts and structural edits remain subject to the existing compatibility checks. The change does not alter the published resources or the delivery contract.

### Native editor qualification

From `apps/lecturer-plugin`, the comparison used `bash tests/e2e/editor/run.sh e25c34a` with the verified local host cache. The plain graph had no installed definitions. The mixed graph contained both Lectures and both ordinary notes. Logseq DB 2.0.2 ran on X11 at 1400 × 900. Recorded samples showed AC connected and CPU preference `power`. The original comparison plugin was `2912fe81bd3d630f`. The candidate used the merged plugin above. The separate installed 0.10.0 app wheel had SHA-256 prefix `6f0f4fd1610f6f9e`.

All 36 uninstrumented launches completed. Each graph used six sets covering all six orders of absent, baseline and merged. The driver restored a closed seed before each launch. Each edit verified the typed suffix and each structural sequence verified the new block identity, text and nesting. No timed set was excluded. The diagnostic probes and fixture preparation overlapped some regression tests. The timed sets ran separately. The launcher waited between the mixed diagnostic runs and the timed sets for the second full suite to finish.

Each cell below gives the median milliseconds across six launches in the order **absent / Preview baseline / merged**. Keys measure the second animation frame across 25 characters. Structural actions end one frame after the expected editor and nesting appear.

| Graph and page | Key median | Tab 1 | Shift+Tab 1 | Tab 2 | Shift+Tab 2 |
| --- | --- | --- | --- | --- | --- |
| Plain 50 | 34 / 34 / 36 | 238 / 275 / 252 | 247 / 298 / 273 | 233 / 371 / 233 | 238 / 301 / 234 |
| Plain 300 | 31 / 29 / 29 | 272 / 298 / 268 | 248 / 263 / 292 | 244 / 348 / 289 | 241 / 249 / 240 |
| Mixed 50 | 37 / 37 / 37 | 289 / 877 / 252 | 291 / 1007 / 240 | 243 / 269 / 258 | 266 / 298 / 273 |
| Mixed 300 | 33 / 32 / 33 | 308 / 808 / 285 | 250 / 1057 / 285 | 290 / 319 / 266 | 270 / 304 / 254 |
| Mixed 10 Slides | 32 / 39 / 36 | 480 / 1004 / 503 | 310 / 311 / 362 | 350 / 379 / 341 | 331 / 302 / 361 |
| Mixed 30 Slides | 62 / 70 / 63 | 699 / 571 / 546 | 865 / 1063 / 342 | 397 / 1130 / 502 | 446 / 1024 / 515 |

The next table uses the **median of six paired differences**, merged minus absent. Positive values mean extra time. Task is the percentage change in renderer task time during the structural sequence. Other columns use milliseconds. The p95 is calculated within each launch before pairing. The paired summaries can differ from subtracting the medians above.

| Graph and page | Key | p95 | Enter | Tab 1 | Out 1 | Tab 2 | Out 2 | Task | Open | Scroll |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Plain 50 | 0.6 | 5.5 | -13.7 | 32.8 | 3.8 | 11.1 | -6.1 | 2.5% | -8.5 | -0.7 |
| Plain 300 | -1.1 | 1.1 | -18.9 | -9.5 | 50.8 | 49.4 | 11.2 | 3.7% | -63.5 | 70.8 |
| Mixed 50 | 0.0 | -3.3 | 18.3 | 31.9 | -30.5 | 32.9 | 24.2 | -1.4% | 141.2 | -2.1 |
| Mixed 300 | 0.8 | 4.6 | 36.2 | 17.7 | 50.7 | -40.3 | 15.1 | 3.2% | 243.6 | 289.6 |
| Mixed 10 Slides | 4.3 | 1.3 | 33.4 | -44.6 | 12.8 | -22.0 | -6.4 | 18.3% | -322.1 | 37.8 |
| Mixed 30 Slides | 2.8 | -5.9 | -123.3 | -102.8 | -451.1 | 166.9 | 138.5 | 28.9% | -298.6 | 208.8 |

The spread table gives the minimum and maximum paired differences. The last two columns estimate native variation as the median absolute difference between all pairs of the six absent launches on that page. These are descriptive statistics. The pairs are not independent samples.

| Graph and page | Key difference | Tab 2 difference | Absent Tab 2 range | Native key variation | Native Tab 2 variation |
| --- | --- | --- | --- | --- | --- |
| Plain 50 | 0.0 to 7.1 | -22.7 to 61.6 | 167.4 to 271.7 | 1.8 | 37.5 |
| Plain 300 | -6.7 to 0.9 | -51.6 to 74.1 | 216 to 322.9 | 1.6 | 26.4 |
| Mixed 50 | -6.5 to 4.9 | -51.2 to 43.6 | 206.3 to 301.3 | 4.4 | 41.9 |
| Mixed 300 | -2.9 to 2.9 | -92.3 to 74.6 | 187.9 to 314.5 | 1.5 | 49.7 |
| Mixed 10 Slides | -1.7 to 8.3 | -144.8 to 134.5 | 288.6 to 419.2 | 6.2 | 49.6 |
| Mixed 30 Slides | -4.3 to 50.4 | 22.7 to 252.1 | 240.4 to 471.7 | 7.7 | 69.9 |

For the reported second-indent problem, these are the individual launch times in set order, rounded to milliseconds.

| Graph and page | Absent | Preview baseline | Merged |
| --- | --- | --- | --- |
| Plain 50 | 241, 246, 272, 208, 225, 167 | 353, 218, 390, 430, 311, 398 | 218, 232, 269, 233, 258, 229 |
| Plain 300 | 242, 252, 238, 245, 323, 216 | 356, 391, 435, 340, 268, 262 | 316, 224, 306, 311, 271, 249 |
| Mixed 50 | 223, 268, 259, 206, 301, 226 | 242, 931, 276, 262, 301, 230 | 257, 217, 303, 248, 300, 258 |
| Mixed 300 | 188, 312, 314, 246, 284, 296 | 924, 270, 294, 345, 267, 812 | 116, 233, 306, 298, 359, 203 |
| Mixed 10 Slides | 289, 348, 352, 338, 383, 419 | 387, 325, 1044, 568, 238, 371 | 423, 236, 362, 351, 330, 274 |
| Mixed 30 Slides | 392, 422, 402, 240, 472, 374 | 1217, 1452, 1042, 1504, 439, 980 | 491, 634, 654, 438, 494, 509 |

- Ordinary notes met the proposed typing, p95 and structural task limits. The long notes exceeded the first-outdent limit by 0.8 ms and 0.7 ms. The paired differences for that action ranged from −121 to +91 ms on the plain graph and −50 to +112 ms on the mixed graph. The margins are small relative to the spread. On the mixed long note, the paired scroll difference reached +1568 ms in one set. Initial page display and editing are separate concerns.
- On 10 Slides, the baseline and merged paired typing differences were +3.6 and +4.3 ms. Scroll differences were +61 and +38 ms. On 30 Slides they were +6.8 and +2.8 ms for typing and +336 and +209 ms for scrolling. Only the larger Lecture's median typing difference fell by at least half. Observed p95 differences from the baseline were +0.2 and +0.9 ms. Enter on the larger Lecture took 205 ms longer than baseline in the paired comparison. The scroll distance varies with rendered controls.
- Median time to the first control on 10 Slides was 7929 ms with the baseline and 8105 ms merged. On return it fell from 5701 to 524 ms. On 30 Slides it fell from 13789 to 8936 ms on first open and from 10924 to 654 ms on return. On the larger Lecture, the second indent improved substantially over the baseline while still costing 167 ms more than absent in the paired comparison.
- Separate instrumentation counted plugin DataScript calls during typing and the structural sequence. On both plain notes the respective counts went from 1 and 5 to zero. On the short mixed note they went from 4 and 34 to zero, and on the long mixed note from 7 and 37 to zero. The long mixed scroll still required six queries. On 10 and 30 Slides typing fell from 6 and 10 queries to zero, and structural work from 33 and 45 to 13 and 20. These counts exclude the host and the separate desktop worker.

### Persistence and installed Auto Generate

In the plain control with neither plugin nor HTTP API, both suffixes typed immediately after a move were briefly visible and then lost. Across delays of 0, 40, 80 and 150 ms only one of eight suffixes survived. All four later 300 or 600 ms samples and four separate settled samples survived. These observations provide no universally safe delay. Reopening the block reproduced the shortened value.

The installed worker comparison on the mixed graph used the merged plugin throughout. On Notes, 14 typed characters took a median of 44.0 ms to the second frame with Auto Generate off and 26.1 ms with it on. The separate cold navigation run measured 42.4 ms with it on. These single windows cannot qualify a latency difference. The warm worker made 22 background checks during eight seconds idle and 19 while typing. The cold worker made 16 and 15. Neither started an additional export for the unrelated edit.

The settled run waited for the expected indentation frame and then another 400 ms. All 12 moves on each page preserved the expected strings, editor identity and native tree after reload. On the Lecture the worker started 16 attempts after initial generation and finished one. The complete sequence reached the visible Preview and both outputs. The two observation runs and the settled run kept the same visible Slide through the edit and both unannounced moves, with no transport failures. The previous [worker comparison](#automatic-generation-during-repeated-moves) measured the scheduling trade-off separately.

The rapid stress test used four settled moves followed by eight moves with delays between 0 and 150 ms. Each cell below shows the number of suffixes retained out of the eight rapid attempts and the total number of characters missing after reload.

| Condition | Lecture retained | Lecture missing | Note retained | Note missing |
| --- | --- | --- | --- | --- |
| Absent | 0/8 | 15 | 0/8 | 16 |
| Preview baseline | 0/8 | 16 | 0/8 | 16 |
| Merged | 0/8 | 16 | 0/8 | 14 |
| Merged with Auto Generate | 0/8 | 16 | 0/8 | 14 |

All four initial settled pairs survived on both pages in each condition. All rapid sequences failed the full intended-text check. The same editor UUID remained active. Final editor, independent native read and reopened text agreed on each shortened value. The marker reached Preview, HTML and PDF in the automatic arm. That confirms delivery of the retained source only. The observations demonstrate native loss and cannot exclude additional timing effects from Lecturer.

### Regression checks and handoff

- `npm test` initially reported ten failures. Eight assertions inspected the UI before the queued Auto Generate callbacks ran. Commit `171430f` lets Tk deliver the batch with a bounded wait in the test helper. The production callback stays asynchronous. The tray geometry failure did not recur in the targeted or full rerun. The environment's first `pdftoppm` required unavailable GLIBC 2.38. The rerun selected `/usr/bin/pdftoppm` and a private pytest directory. All ten targeted cases passed, then the full suite passed 670 plugin tests, 73 demo tests, 1518 app tests with 147 subtests, and 109 project tests. Pytest reported nine warnings.
- In `apps/lecturer-app`, `playwright test --config tests/e2e/production.config.mjs preview-status.spec.mjs` passed all seven tests after the fix. Commit to visible Slide and verified resource took 522 ms direct and 545 ms with history. Both modes showed edited slides before PDF completion. The native Preview, staged runtime and presentation template pytest modules passed another 36 checks.
- In the extension's `tests/e2e`, Playwright ran `inline-save.spec.mjs`, `slide-context-formatting.spec.mjs`, `slide-reference.spec.mjs` and `long-page.spec.mjs` on an isolated profile. All five tests passed. The optional installed export in the formatting test was not selected. The native 700-block page showed controls after 9026 ms on load and 821 ms on return, within the existing 20000 and 10000 ms limits. All 70 rendered offscreen hosts had controls. The mixed sidebar check also passed with two simultaneous views and focus retained in the ordinary note.
- `npm run check`, `npm run test:architecture`, the source and rendered documentation checks, `./scripts/book.sh build` and strict OpenSpec validation passed. The existing Mermaid preprocessor warning remained. The baseline specs match main byte for byte. Only the mapped descriptive runtime and quality chapters differ in the architecture tree. Two independent proposals now use ADR-suite-021, one for arrangement and one for automatic Presentation publication. Resolve that identifier during the separate integration review. Neither proposal has been published or renumbered.

At the time of this comparison, the remaining tasks and pending receipt kept the change open. This comparison did not authorize acceptance, publication or deployment.

## Earlier assessment on 2026-12-27

On 2026-12-27 the final candidate made no DataScript calls while typing or indenting ordinary paragraphs in either test graph after discovery. On the 300-block mixed note, the second indent fell from 1218 ms with the original plugin to 280 ms. The absent sample took 222 ms. The result supports keeping the scoped reads. **The latency targets remain unqualified.** The short note opened more slowly in the final sample. Large Lectures still showed long first loads and slow individual keystrokes.

The [installed worker comparison](#automatic-generation-during-repeated-moves) reduced starts during repeated relevant edits from 25 to 16 in the settled trial. The final job finished later. Neither worker started a new export for edits to the unrelated note. Both retained the complete settled edits in the visible Preview and both outputs. Independent polling continues in the background.

**Typing immediately after moving a block still risks losing text.** The problem occurred [without the plugin](#persistence-and-auto-generate) and with each worker. Lecturer cannot recover text missing from the native editor. The measurements do not rule out additional timing effects from the plugin or app.

## Follow-up evidence on 2026-12-27

### Automatic generation during repeated moves

The comparison kept the final plugin `ba8aa18d03a82cf2`, host, power preference, AC supply and mixed graph from the [earlier measurements](#apply-evidence-on-2026-12-27). The two installed 0.10.0 wheels had SHA-256 prefixes `918bd96a0c76be9b` (original) and `295a5c4f91e8862a` (spaced retries). All 164 Python sources in the candidate installation matched the working tree. Each arm used a separate copy of the closed seed. The worker monitored Seminar and both outputs. A separate connection check and a real browser followed the installed Preview.

The rapid test used `node tests/e2e/editor/stress.mjs auto` with the earlier December 27 sample as its original control. A new pair used `SETTLED_MOVES=1 OUT=safeB node tests/e2e/editor/stress.mjs auto` with each installed wheel in turn. This test waited for a frame with the expected UUID and depth, then 400 ms, before typing after each of 12 alternating moves on each page. The delay is a test condition. The native editor provides no proven safe timeout.

The table excludes initial generation. Starts count reported worker attempts before the note and unannounced moves. Exactly one of these attempts completed in each case. An interrupted attempt need not have reached PDF compilation. Queries are cumulative worker DataScript calls through the Lecture check including startup. Completion time runs from the last editor sample to the worker completion event. It is not a measurement of Preview latency.

| Movement | Worker | Starts | Interrupted | Queries | Completion (ms) |
| --- | --- | --- | --- | --- | --- |
| Rapid | Original | 20 | 19 | 131 | 3983 |
| Rapid | Spaced | 14 | 13 | 121 | 4039 |
| Settled | Original | 25 | 24 | 140 | 3216 |
| Settled | Spaced | 16 | 15 | 127 | 4702 |

In this pair of settled tests, attempts fell by 36%. The final change report measured 60 ms of waiting for the original worker and 850 ms with spacing. The final job itself also took longer, 4533 ms versus 3641 ms. The two samples provide evidence of less repeated work and a possible additional wait. They do not demonstrate faster typing. The median time to the expected frame across the 12 Lecture moves was 300 ms originally and 328 ms with spacing.

The settled runs retained all 12 cumulative strings and the expected editor UUID on each of the two pages in both arms. The native tree matched after editing and after reload, and the reopened paragraphs matched the intended strings. The driver checked every move for local suffix survival. A separate comparison verified the full expected string at every step and the maintained assertion now checks it directly.

Both workers delivered the complete Lecture suffix sequence in the visible Preview, HTML and PDF. Preview stayed on the first Slide. Suppressing plugin notices and moving a paragraph in and out produced one occurrence and then zero in all outputs. Each run recorded a single connected session and no transport failures. No additional generation started on Notes. During the candidate's eight-second idle and edit windows on Notes the worker made 18 and 17 background checks respectively. Those windows contain 18 and 17 query calls. The paired original windows contained 19 and 18 checks and 19 and 19 calls. The median of 12 note moves was 219 ms with the original worker and 241 ms with spacing. This comparison does not establish zero overhead.

**The rapid test still lost text.** With the new worker, all four initial settled pairs survived on each page. Of the eight rapid pairs only one survived on the note and none on the Lecture. The reopened note lacked 14 characters and the Lecture lacked 16. The final editor sample, independent native read and reopened text agreed. The older worker retained one rapid pair on each page. The [plugin-free controls](#text-retention-after-indentation) also lost text. These are failed persistence cases even though the last marker reached the outputs. The observations establish a host failure mode and cannot rule out additional timing effects from Lecturer.

### Typing before and after scrolling the large Lecture

A separate diagnostic used a temporary variant of the native timing driver on Course. It typed 25 keys at a requested 50 ms interval in successive sibling paragraphs, verified each edit after Escape, scrolled down and back after the first sample, then toggled the two settings in sequence. The absent arm repeated the same edits without toggles. A preliminary attempt to reuse a paragraph failed the cursor precondition after wrapping and was discarded. Each entry below gives the median and p95 in milliseconds from one window. The order and paragraphs differ across rows.

| Window | Plugin absent | Plugin enabled | Mounted blocks absent / enabled | Lecturer controls |
| --- | --- | --- | --- | --- |
| Before scrolling | 32.7 / 64.2 | 25.6 / 41.9 | 85 / 76 | 31 |
| After scrolling | 64.3 / 85.7 | 93.3 / 158.2 | 301 / 301 | 31 |
| Inline controls off | 70.5 / 138.9 | 73.6 / 159.4 | 301 / 301 | 0 |
| Both settings off | 101.3 / 173.2 | 74.7 / 146.9 | 301 / 301 | 0 |
| Only inline controls on | 69.1 / 113.8 | 72.4 / 160.2 | 301 / 301 | 31 |
| Both settings on again | 80.0 / 132.3 | 113.6 / 173.0 | 301 / 301 | 31 |

After scrolling, both arms kept all 301 hosts mounted and both slowed down. Removing controls reduced the candidate DOM from 9518 to 9085 elements. Slow keys persisted. The variation and fixed order prevent assigning a reliable cost to a particular setting.

In another diagnostic, a Chromium CPU profile of the same 25-key workload after scrolling sampled the renderer at a requested interval of 500 microseconds. The enabled arm recorded about 3560 ms of self time in Logseq's main script over 5608 ms, with less than 1 ms directly attributed to the plugin bundle. The absent arm recorded about 2925 ms in the main script over 4706 ms. These samples do not account for all frames, host work induced by the plugin or indirect layout effects. No change to native input, automatic disabling of controls or host virtualization follows from this observation.

### Follow-up checks

- `tests/native/test_editor_observation.py` drives the real worker loop with a deterministic clock. Eight cases cover repeated edits, a different selection or session, a template, an unclassified scan, files, a visible Presentation before PDF completion and a longer configured debounce. With the watcher, generation notices, generation publisher, Preview and gateway modules, pytest passed 120 tests and 14 subtests.
- The production Playwright `preview-status.spec.mjs` command passed all seven tests. A committed update reached the visible Slide with a verified resource after 479 ms for direct output and 475 ms with history. Both modes showed fresh slides before the blocked PDF completed. These times exclude the wait for generation.
- `npm run check` passed including the 24 shared contract vectors. `npm run test:architecture` passed all 109 tests with 166 Python, 81 plugin and six website modules. Both documentation checks and the configured book build passed. The new timing guidance appears in the runtime and presentation chapters and both print views. The existing Mermaid processor warning remains.
- Another 48 native tests passed across GUI async, automatic publication, presentation selection, presentation opening and runtime sessions. Both app runs used the earlier pytest command with new temporary directories.
- `node tests/e2e/editor/sidebar.mjs` passed on the mixed seed in Logseq DB 2.0.2. Moving the parent of nested code under a Slide gave one formatting entry per view. The main view and right sidebar both displayed the changed code. The sidebar followed moves into and out of the Slide while the editor on Notes retained focus and both typed additions. Navigating back confirmed the code content and absence of Lecturer tags. An exploratory assertion had expected changing a code block's text to remove its type. Reading the native row before and after the edit showed that Logseq retains its own Code-block tag. The regression test now checks the actual type and requires the formatting entry to disappear outside the Slide.

The protected snapshot comparison showed only the mapped runtime chapter changed across the baseline specs and architecture tree in this follow-up. Earlier changes remain intact. The paired measurements do not qualify the latency targets. The [remaining work](tasks.md) includes the wider event matrix, matched AC qualification and the full comparison rehearsal. Integration and deployment remain separate.

## Apply evidence on 2026-12-27

The original bundle from `e25c34a` has fingerprint `2912fe81bd3d630f`. The scoped build was `290c498fde727bcc`. The final build on `plugin-performance` is `ba8aa18d03a82cf2`. Tests used Logseq DB 2.0.2 with disposable copies of closed graphs. The window was 1400 × 900 on X11. The AC file reported 1 and the CPU preference was `power`. No personal graph or desktop configuration was used. Results on battery on December 26 remain separate.

### Changes during measurement

The first AC run of `d4ce8d709a780efe` made two DataScript calls during ordinary typing and five during the structural sequence. Waiting for the first Slide control on Seminar then reached the 65 s timeout. The intermediate `3737cce74516f9dd` reduced the two counts to zero but still timed out. A trace showed a read-only exclusive check overlapping completion of the outline reads. Aborting that work could leave no later event to mount the controls. The regression test acquires the lock inside a pending batch, requires a retry without a new edit and verifies the resulting models.

Logseq created a native Journal while the initial tagged read was pending. A disjoint ordinary change can now leave that read usable. A native insertion under a Slide produced a parent with 112 available class property identifiers and no positioned properties. The test for a moving child distinguishes this list from a Block type request. A changed parent still invalidates the initial rows and dependent models.

### Native work counts

The independent diagnostic command was `IDLE=1 node tests/e2e/editor/bench.mjs probe` with output labels `nolect27` and `roll27` for the final build. The five work columns count plugin DataScript calls. The last two columns show milliseconds from navigation to the first Slide control and to controls on all visible Slides. They are diagnostic values. Opening or scrolling a mixed note can discover new hosts. Host notifications and DOM work can occur even with zero database calls.

| Graph | Page | Open | Scroll | Type | Structure | Idle | First control | All visible |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Plain | 50 blocks | 0 | 0 | 0 | 0 | 0 | — | — |
| Plain | 300 blocks | 0 | 0 | 0 | 0 | 0 | — | — |
| Mixed | 50 blocks | 2 | 0 | 0 | 0 | 0 | — | — |
| Mixed | 300 blocks | 2 | 7 | 0 | 0 | 0 | — | — |
| Mixed | 10 Slides | 4 | 1 | 0 | 14 | 0 | 4884.8 | 4895.3 |
| Mixed | 30 Slides | 8 | 11 | 0 | 20 | 0 | 11125.7 | 11130.4 |

Neither ordinary note triggered a catalogue or hierarchy scan, tagged enumeration or CSS compilation after discovery. No controls appeared there. Editing the tested paragraph within either Lecture also avoided these calls. Moving it can still require parent and projected style checks. The counters exclude the separate app and the host's internal work.

### AC timing observations

The first uninstrumented command was `IDLE=1 REOPEN=1 OUT=ac27 node tests/e2e/editor/bench.mjs off baseline on`. After the scroll refinement, `IDLE=1 REOPEN=1 OUT=acscroll27 node tests/e2e/editor/bench.mjs on` measured the final build. Each arm started with a separate copy of the same mixed graph. The key measurements use the second frame after each of 25 keys. Move times end on the first frame after the expected level and editor identity appear. Task time is renderer task duration across the structural sequence. All entries are milliseconds. A dash means no applicable observation.

| Page | Plugin | Open | Scroll | Key median | Key p95 | Enter | Tab 1 | Out 1 | Tab 2 | Out 2 | Task | First control | All visible | Reopen controls |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 50 blocks | Absent | 497 | 1906 | 32.3 | 42.5 | 366 | 307 | 286 | 233 | 227 | 1896.2 | — | — | — |
| 50 blocks | Original | 613.9 | 1965 | 31.4 | 46.2 | 318 | 791 | 1079 | 218 | 566 | 2970.0 | — | — | — |
| 50 blocks | Scoped | 745.7 | 1904 | 33.1 | 49.4 | 340 | 284 | 232 | 241 | 169 | 1884.9 | — | — | — |
| 50 blocks | Final | 937.8 | 1902 | 34.6 | 56.8 | 316 | 366 | 282 | 264 | 307 | 2023.2 | — | — | — |
| 300 blocks | Absent | 821.1 | 3246 | 30.5 | 38.5 | 426 | 271 | 305 | 222 | 287 | 2019.2 | — | — | — |
| 300 blocks | Original | 596.3 | 3705 | 31.4 | 43.4 | 381 | 1241 | 807 | 1218 | 319 | 3267.0 | — | — | — |
| 300 blocks | Scoped | 595.6 | 4101 | 30.1 | 45.1 | 313 | 241 | 315 | 257 | 302 | 1909.4 | — | — | — |
| 300 blocks | Final | 981.1 | 3384 | 30.3 | 39.5 | 329 | 211 | 281 | 280 | 322 | 1910.3 | — | — | — |
| 10 Slides | Absent | 868.8 | 1904 | 35 | 60.9 | 445 | 495 | 368 | 281 | 231 | 1883.7 | — | — | — |
| 10 Slides | Original | 665.3 | 1910 | 37.4 | 49.4 | 334 | 802 | 234 | 367 | 294 | 2829.8 | 7595.8 | 7602.0 | 5505.4 |
| 10 Slides | Scoped | 949.2 | 1930 | 33.5 | 51.2 | 352 | 430 | 326 | 284 | 271 | 2255.9 | 5364.4 | 5374.9 | 346.6 |
| 10 Slides | Final | 1176.5 | 1962 | 37.4 | 59.4 | 469 | 490 | 305 | 341 | 301 | 2389.6 | 5580.6 | 5589.8 | 660.9 |
| 30 Slides | Absent | 1274 | 2454 | 55.8 | 117.7 | 1160 | 594 | 581 | 534 | 510 | 4336.4 | — | — | — |
| 30 Slides | Original | 975.8 | 2994 | 75 | 134.6 | 494 | 287 | 975 | 854 | 976 | 5463.4 | 13576.2 | 13582.4 | 10095.1 |
| 30 Slides | Scoped | 1326.7 | 3644 | 63.3 | 162.3 | 670 | 383 | 273 | 373 | 333 | 4247.7 | 11449.2 | 11459.4 | 724.0 |
| 30 Slides | Final | 1547.9 | 2720 | 79.2 | 165.7 | 444 | 435 | 408 | 566 | 350 | 4533.8 | 10016.4 | 10023.3 | 809.2 |

All four launches completed the edit and structural checks on all four pages. Each structural sequence retained its expected UUID, text and level. The first application view took 8998 ms absent, 8147 ms original, 6820 ms scoped and 7846 ms final. The plugin-free launch overlapped the tail of a headless UI test that ended before the editing windows. Launch order and caching can influence these values.

On the long ordinary note, the two indents took 211 and 280 ms with the final build, 1241 and 1218 ms originally and 271 and 222 ms absent. The second indent still exceeded the absent sample by 58 ms. On the short note, the final median key time was 2.3 ms above absent and the p95 was 14.3 ms higher. The initial text became visible later on both ordinary notes in the final run. Opening, typing and movement have distinct costs.

The scoped build took 4101 ms to scroll through the long mixed note versus 3246 ms absent. The final change groups discovery of rapidly replaced windows when no controls or automatic editing request need attention. In separate diagnostic runs, this reduced the scroll reads from 12 to 7. The final uninstrumented scroll took 3384 ms. This is a reason to keep the change under evaluation. It does not establish a repeatable reduction.

On the larger Lecture, reopening reduced time to the first control from 10095 ms originally to 809 ms in the final run. First opening still required about 10 s for all visible controls. The p95 key time rose to 166 ms from 135 ms originally. Scroll distance on a Lecture changes with the height of the controls. These fixed-order observations cannot distinguish all regressions from variation or demonstrate the [qualification thresholds](design.md#qualification-protocol). The timing driver checked power samples and the actual iframe state. The original three arms also passed the report script. The later scroll candidate is a separate launch.

The 25-key edit window on the 30-Slide page occupied the renderer for 3524 ms absent, 5191 ms original and 5218 ms final. Script time accounted for 2749, 4072 and 4131 ms respectively. The number of recorded long tasks was 21, 52 and 53. On the 300-block ordinary note the corresponding renderer totals were 1416, 1576 and 1530 ms. These are whole-window renderer measurements including Logseq. They do not attribute individual tasks to the plugin. In the separate instrumented run, only one Authoring notification appeared among the observed operations during each of these edits. In the timing runs each edit with the plugin generated two intercepted loopback requests. The harness aborted them before delivery. No running Auto Generate worker contributed to those timings. Characterizing the large Lecture needs a renderer profile that separates native editing, DOM observation, control layout and notifications.

### Desktop, Auto Generate and Preview

The installed 0.10.0 wheel matched all 164 Python sources in the app checkout. The driver started the installed Auto Generate worker on the selected Lecture while Logseq showed Homebase. It also ran the connection check used by the desktop and opened the installed Preview in headless Chromium. This exercises the worker, gateway and actual browser output independently of the Tk windows. The separate Tk tests exercised real event handling with a fixture gateway.

The initial pass on `c732740ed46a634e` retained both edited texts after reopening. The ordinary note produced 18 background checks during 8.089 s idle and 16 during 8.076 s of editing. One edit notice arrived. No extra export started. This comparison measures continuing background work even when Authoring makes no database reads.

A second cold-navigation run used `COLD_NAVIGATION=1 OBSERVATION_ONLY=1 OUT=cold27 node tests/e2e/editor/stress.mjs auto` with `290c498fde727bcc`. It required the target Slide to be present without navigating the browser to the marker. It passed. The transport reported no failure and there was one connected session. There were 19 background checks and 19 worker DataScript calls during 8.004 s idle, then 17 checks and 17 calls during 8.001 s of unrelated typing. There was one edit notice batch and no additional export for the note. With notices suppressed, the moved paragraph appeared exactly once in the visible Preview, HTML and PDF and disappeared from all three on the return move. The selected edit survived both changes. Both edited paragraphs matched the intended text, identity and structure after reopening.

The December 26 worker-only timeout remains relevant. The worker does not own connection restoration. The new driver includes the connection check the desktop uses. A successful run without a disconnect cannot establish how every prolonged interruption will recover.

The final `ba8aa18d03a82cf2` repeat used the same cold command with `OUT=follow27`. All four browser states and both reopened paragraphs passed. The Preview stayed on the first Slide. The worker recorded 18 checks and calls in 8.003 s idle and 16 in 8.049 s while typing on the ordinary note, with one edit notice batch and no additional export. There were no transport failures. These are counts from a short run with one selected Lecture.

### Text retention after indentation

The final AC comparison ran `OUT=type27 node tests/e2e/editor/stress.mjs off on auto`. All three disposable launches used the native HTTP API for independent read-back. The first had no plugin or worker, the second enabled the final plugin, and the third also ran Auto Generate on the Lecture. Each page alternated Tab and Shift+Tab. The first four suffix pairs followed observed completion plus 400 ms. The next eight requested delays of 0, 40, 80 and 150 ms in both orders. These are requested delays, not guaranteed key delivery times. A surviving pair requires both characters to remain after the move. Some other trials kept one character.

| Condition | Page | Settled pairs kept | Rapid pairs kept | Characters missing after reload |
| --- | --- | --- | --- | --- |
| Absent | Lecture | 4/4 | 0/8 | 16 |
| Absent | Note | 4/4 | 1/8 | 13 |
| Plugin | Lecture | 4/4 | 0/8 | 15 |
| Plugin | Note | 4/4 | 0/8 | 13 |
| Plugin and Auto Generate | Lecture | 4/4 | 1/8 | 14 |
| Plugin and Auto Generate | Note | 4/4 | 1/8 | 13 |

**All six rapid sequences failed the intended-text comparison.** The driver completed the observation despite the mismatch. The same UUID remained active at each settled sample. The final editor value was already short and matched both the independent read and the reopened text in every case. The results show a native failure without either component. The variation in which characters survived does not rule out an effect on timing. These runs do not establish a safe fixed delay or explain resets away from a move.

In the Auto Generate stress run the 12 moves with edits in the selected Lecture took about 19 s. The worker reported 21 starts including the initial build, 20 change checks, two completions including the initial build and no failure. The worker reports completion only when a run has not been cancelled. New work superseded the other 19 attempts. A Presentation can become available before completion, so this is not a count of individual browser updates or PDF writes. The ordinary note added no starts. The Preview and both outputs contained the final marker, and the unannounced move still appeared once and then disappeared. Repeated generation work during sustained relevant edits remains a separate performance risk. The worker schedule and production app are unchanged.

### Automated checks

- The final plugin build passed `npm run dev:plugin` and all 670 cases in `npm test --workspace logseq-plugin-lecturer`.
- In `apps/lecturer-app`, the native pytest modules for Preview, watcher, gateway, generation notices, generation publisher, editor observation and desktop theme passed 137 tests and 76 subtests. The GUI async, automatic publication, presentation selection, presentation opening and runtime session modules passed another 48 tests. Both runs used `.venv/bin/python -m pytest -q -p no:cacheprovider` with private temporary directories.
- The production Playwright command `playwright test --config tests/e2e/production.config.mjs preview-status.spec.mjs` passed seven cases. A committed update reached the visible Slide with its expected resource in 553 ms for direct output and 643 ms with history in these tests. These intervals start at commit. They exclude capture and rendering. Both modes also displayed the updated Slide before blocked PDF completion. The tests covered fragment position, in-place editing, structural reload and connection status.
- The Chromium ribbon runner passed its eight scripts, including inline saves, context controls, host replacement and pending drafts. It used the same bundle bytes as the checkout. The branch build verified 84 input hashes. `npm run check` passed the contract checks with 24 shared vectors. `npm run test:architecture` passed 109 tests and scanned 166 Python modules, 81 plugin modules and six website modules.
- The configured books built with `./scripts/book.sh build`. The selected schema checker passed with and without `--source-only`. The runtime paragraph appeared in the rendered chapter and print view. The existing Mermaid processor warning for mdBook 0.5.0 versus 0.5.4 remained.
- The existing `playwright test specs/long-page.spec.mjs` passed on a new profile with the final bundle. It built 50 Slides and 13 children per Slide through Logseq. All visible controls were available after 8702 ms on reload and 1139 ms on return, within the respective 20000 and 10000 ms limits. All 68 rendered hosts outside the window had controls. The narrower style read matched the full read for the checked fields across 700 blocks, with 77514 bytes instead of 389731. These thresholds apply to that separate fixture.
- Native Playwright tests for `inline-save.spec.mjs`, `slide-context-formatting.spec.mjs` and `slide-reference.spec.mjs` passed repeated layout saves, contextual formatting with an installed app export, removal of stale controls after reparenting without saving the draft, reference updates after reordering without graph writes and deep-link navigation in the running host.
- The strict OpenSpec check for this change and all 39 entries passed. The change contained all seven planning artifacts. Local checks resolved 75 change links and headings. This leaves the native event and sidebar matrix, repeated qualification sets and full comparison rehearsal open.

### Apply boundary on December 27

The before and after SHA-256 comparison of the baseline specs and architecture tree showed only the mapped runtime paragraph changed during this iteration. All prior changes to the quality chapter, user books and implementation remained in the branch. Requirement integration, companion publication, reconciliation, acceptance and deployment remain separate. The [remaining tasks](tasks.md) and pending receipt keep the change open.

## Apply evidence on 2026-12-26

### Prior assessment on December 26

On 2026-12-26 the candidate reduced repeated Authoring reads on plain paragraphs. The observations support keeping scoped discovery. **Editor latency, native persistence and cold Lecture navigation remain unqualified.** The notebook reported battery power and the CPU preference `power` during the new runs. The [qualification protocol](design.md#qualification-protocol) requires stable AC power. Do not compare today's timings with yesterday's AC measurements.

No code takes ownership of native input, indentation or draft recovery. In a separate stress run on the intermediate build `3959f77295d8eec4`, the selected Lecture and ordinary note each retained 4 of 4 suffix pairs after a visible move and a further 400 ms. Neither retained any of the 8 complete pairs typed with requested waits of 0, 40, 80 or 150 ms. The worker disconnected during that run, so it cannot establish a causal effect of Auto Generate. The [earlier plugin-free controls](#persistence-and-auto-generate) also lost text. Those controls establish a native failure mode. Other reported resets still need attribution.

The working tree is based on `plugin-performance` at `e25c34a`. The baseline fingerprint is `2912fe81bd3d630f`. The scoped candidate fingerprint is `6fdafaf9f6a39f9d`. The final build `d4ce8d709a780efe` also corrects the retry counter, with 84 verified inputs. Measurements refer to the scoped candidate unless identified otherwise. Tests used disposable copies of closed synthetic Logseq DB 2.0.2 profiles on Linux, X11, 1400 × 900, GPU disabled. The mixed graph contained both Lectures and the full schema. No personal graph or shared output participated.

### Work during native editing

The diagnostic driver was `IDLE=1 OUT=final node tests/e2e/editor/bench.mjs probe` in the isolated plugin copies. The private instrumented bundle counted gateway calls by start time. Local notifications were intercepted. Each text edit typed 25 keys and left the editor. Each structural sequence used Enter, inserted a marker and completed Tab, Shift+Tab, Tab, Shift+Tab. The driver checked the active block UUID, editor, level and text after each step. The idle window lasted three seconds after the final wait. This check is separate from checking reload persistence.

| Graph and page | DataScript calls on open | Scroll | Edit | Structure | Following idle |
| --- | ---: | ---: | ---: | ---: | ---: |
| No schema, 50 paragraphs | 0 | 0 | 0 | 0 | 0 |
| No schema, 300 paragraphs | 0 | 0 | 0 | 0 | 0 |
| Mixed, 50 ordinary paragraphs | 2 | 0 | 2 | 5 | 0 |
| Mixed, 300 ordinary paragraphs | 2 | 10 | 2 | 5 | 0 |
| Mixed, 10 Slides | 9 | 1 | 2 | 13 | 5 |
| Mixed, 30 Slides, final retry build | 11 | 8 | 2 | 20 | 0 |

Both ordinary pages in both graphs had zero catalogue, parent-edge and tagged-node reads, CSS compilations and mounted controls in these windows. The earlier smaller mixed note had 22 DataScript starts during the same structural workload. Five is about 77% fewer. The scoped candidate still checked graph identity seven times during each mixed structural sequence. The larger note needed discovery of additional rows during scrolling. In each ordinary edit and structural window the harness intercepted two and twelve loopback requests respectively. The counters exclude host-internal work and a paired desktop session. Zero gateway queries still leaves event handling and notification costs.

Early pilots exposed an unexpected system page paired with Logseq's unlinked references view. Treating every such event as a schema change repeated broad discovery. The classifier now checks the complete pair. The ten-Slide text edit required no style compilation or tagged-node read. Its structural sequence included one catalogue read and the following idle window still contained two tagged-node reads and a CSS compilation. The first control took 16.55 s. In the mixed run the 30-Slide page displayed its text, but the first control did not appear within 65 s. The plugin reported repeated eight-second timeouts reading native blocks. The same 65 s timeout occurred in an isolated repeat. A previous diagnostic on intermediate build `3959f77295d8eec4` reached the first control after 44.97 s. That result cannot substitute for either failure.

Five overlapping refreshes awaited one failing read. The previous code consumed all four retry opportunities while coalescing timers. The final change checks generation, revision and retry round so the failure advances the retry count only once. The test failed with four instead of one before the change and passed afterwards. The existing per-read timeout, retry delays and write policy remain unchanged.

The final repeat used `IDLE=1 ONLY=Course,Notes node tests/e2e/editor/bench.mjs probe`. The text on the larger Lecture appeared after 3.77 s and its first control after 47.55 s. The edit and both move cycles passed. The text edit triggered no full style work. The structural sequence still used three hierarchy and three tagged-node reads and compiled CSS once. The two Tab observations were 1.29 s and 0.76 s in this instrumented run. The ordinary note after leaving that Lecture took 2 DataScript calls for editing and 5 for the structural sequence. The repeat used a different navigation order from the full diagnostic and the load varied. Control readiness is still slow. A successful retry does not remove the earlier timeouts or establish a control deadline.

### Uninstrumented ordinary-note pilot

A single fixed-order set used `EXPLORATORY=1 ONLY=Notes,Longnotes node tests/e2e/editor/bench.mjs off baseline on` with separate launches from the same mixed seed and no worker. The comparison used the scoped candidate before the retry correction. The script verified the iframe state, build fingerprints, text and both moves in each direction. All figures below are milliseconds. Key columns summarize 25 keys. Tab and Shift+Tab columns show the first and second actions separately. Task is renderer task time for the complete structural phase.

| Blocks | Plugin | Open | Scroll | Key median | Key p95 | Enter | Tab 1 | Tab 2 | Shift+Tab 1 | Shift+Tab 2 | Task |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50 | Absent | 2058.2 | 2048 | 60.4 | 92.9 | 463 | 458.3 | 582.5 | 489 | 456.7 | 3118.2 |
| 50 | Baseline | 1488.6 | 2235.6 | 51.8 | 68.9 | 465 | 2458.1 | 5631.7 | 421 | 404.5 | 5313.0 |
| 50 | Scoped | 1315.1 | 1997.7 | 53.7 | 72.5 | 501.4 | 576.3 | 322 | 440.7 | 328 | 3117.8 |
| 300 | Absent | 1625.1 | 9118.8 | 45.5 | 58.8 | 391 | 388.7 | 394.9 | 467.9 | 359.9 | 2682.6 |
| 300 | Baseline | 8684.3 | 9791.7 | 50.3 | 68.2 | 371 | 2111.4 | 4065.1 | 348.7 | 369.1 | 4323.7 |
| 300 | Scoped | 1169.5 | 8760.8 | 34 | 45.8 | 363.8 | 430 | 344.8 | 420.5 | 329.7 | 2686.3 |

The baseline's second indent exceeded four seconds on both notes. Neither the absent nor the scoped arm showed that stall. The first indent on the smaller note was 118 ms slower with the scoped plugin than without it. The differences in renderer task time for the complete structural phase were −0.01% and +0.14% versus absent. The key measurements varied across runs and conditions. One set cannot estimate noise or establish that a user cannot perceive the difference. A low-priority rebuild overlapped part of baseline startup. No installer or other benchmark ran during the typing sequences.

### Auto Generate and persistence

The installed 0.10.0 wheel had SHA-256 `918bd96a0c76be9b0993910330e0b6ed2ef05f3dec6c16e2ff7439491bba300a`. The isolated worker used the actual HTTP gateway, a private change listener, Preview service, HTML and PDF, 200 ms polling and 100 ms debounce. The driver used a dependency-only environment and excluded editable imports. It did not open the desktop GUI.

Opening the ten-Slide Lecture after the initial export timed out a `logseq.DB.datascriptQuery` after eight seconds. The gateway invalidated the session. Both edits read back from Logseq, but the published Presentation lacked the final marker. The observed error was `NATIVE_NOT_CONNECTED`. No retry or extended deadline was added to the product.

A separate control ran without the plugin or worker, using the same profile and the native HTTP API. The client checked the graph identity every 250 ms after the preceding reply during the first 8.5 seconds of navigation, allowing slow replies to finish. Peak response times were 1.713 s for the 50-paragraph note, 7.849 s for the smaller Lecture and 18.028 s for the larger one. A low-priority project check overlapped part of this control. The host can exceed the gateway deadline independently. This does not isolate additional plugin delay, prove the cause of the earlier timeout or justify relaxing session checks.

With the Lecture already open, `OBSERVATION_ONLY=1 OUT=steady node tests/e2e/editor/stress.mjs auto` passed. The selected edit appeared in both the Presentation and text extracted from the Document. An unrelated note then produced the following counters.

| Window | Elapsed | Background checks | Notice batches | Worker DataScript calls | New exports |
| --- | ---: | ---: | ---: | ---: | ---: |
| Idle | 8.004 s | 13 | 0 | 13 | 0 |
| Type an ordinary edit | 8.036 s | 13 | 1 | 13 | 0 |

With notices blocked, moving an outside paragraph into the first Slide produced exactly one occurrence in both HTML and PDF. Moving it back removed it from both. The earlier marker remained. Both edited trees matched their expected text, order, identity and parents after leaving edit mode and after reload. The reopened rows showed the same text. This run omitted rapid movement to isolate observation. It establishes continued polling and successful publication on a healthy session, not a bound on typing latency or a general guarantee of persistence.

The blocked-capture test delivered ten hints during a pending pass. It required zero further passes with continuous delivery and exactly one with a new stream. The next independent check detected a change without a hint. There is no demonstrated duplicate wake-up to remove in these cases. The production worker remains unchanged. Selection transitions and interrupted work still use the existing monitors and tests.

### Automated checks and review

- `npm run dev:plugin` and `npm run check` passed. The latter verified the bundle, schema, licensed inputs, packaged contracts and all 24 shared contract vectors, scanned production dependencies and checked local documentation sources.
- `npm test --workspace logseq-plugin-lecturer` passed all 660 tests across 63 files on the final build. After adding remote-reference, out-of-order and concurrent timeout cases, `node tests/refresh-scope.test.js` passed 14 tests from the plugin root. These include stale graph reads, no-schema discovery, native tag removal, deferred style reads, the paired system view, mixed Slide parents and rejection of an incorrect UUID, nesting level or suffix. The existing root wrappers discover the new test files.
- In `apps/lecturer-app`, `.venv/bin/python -m pytest -q -p no:cacheprovider tests/native/test_editor_observation.py tests/native/test_watcher.py tests/native/test_generation_notices.py` with a separate temporary directory and loopback passed all 51 tests. No production Python module changed.
- `npm run test:architecture` passed 109 wrapper tests. Both that run and the final check resolved 166 Python modules with 39 existing exceptions, 81 plugin JS modules and six website modules. Negative controls rejected an aliased desktop import in the worker and a gateway re-export, dynamic composition import and control adapter import in the pure decision. The generated JS entry was rebuilt and verified independently.
- `./scripts/book.sh build` and the selected schema's `helpers/docs-check.py` with and without `--source-only` passed. mdBook 0.5.4 warned that the Mermaid processor targeted 0.5.0. The rendered runtime, quality requirements, editing and troubleshooting pages contained the mapped text. The move warning links to recovery and the recovery section links back. The author procedure prioritizes preserving source text without a guaranteed pause. The Preview instructions and navigation still apply. The diagram tool warning did not affect the edited prose or local links. External sites and the complete desktop procedure were not tested.
- The [harness instructions](../../../../apps/lecturer-plugin/tests/e2e/README.md#compare-native-typing-and-indentation) describe the full comparison. The observations used its individual drivers on closed seeds. The final harness also records visible control readiness on newly created fixtures, includes the standalone native navigation control and can compare equal observation windows with the worker disabled. No full runner, entire application suite or release qualification was completed. The six matched sets per graph, detailed native event coverage, selection and sidebar matrix and separate 700-block deadline test remain open. No result here replaces that fixture.
- OpenSpec status reported all seven artifacts complete. Strict change validation and all 39 items in the suite passed. A change-local path and heading check covered 71 links to the design, requirements, baseline references and test instructions. These checks do not confirm the runtime targets.

### Integration boundary

The pre-Apply status listed the untracked planning files of this change. A before and after SHA-256 comparison of `openspec/specs` and `openspec/system-architecture` found only the two descriptive handbook edits mapped in [design](design.md#publication-and-reconciliation-mapping). No model, requirement baseline, ADR, catalog, translation, stored setting, API or configuration contract changed. The [remaining tasks](tasks.md) and pending integration receipt keep validation, reconciliation and authorized publication distinct. There was no deployment, acceptance, synchronization or archive move.

## Planning history through 2026-12-26

### Checked basis

The source was `plugin-performance` at `e25c34acb3f6e68493e9512b3898b375c34b8861`, Lecturer 0.10.0, with the [reviewed overlays](impact.md#reviewed-baseline). Linux ran on an Intel Core i7-1265U with 32 GB RAM. The plugin build verifier matched 83 inputs and fingerprint `2912fe81bd3d630f` before instrumentation. Native runs used isolated synthetic graphs and disposable profiles.

### Baseline from 2026-12-25

The timed comparison used the pinned Logseq DB 2.0.2 AppImage on AC power, X11, GPU disabled and a 1400 × 900 viewport. Two paired launches per graph reversed plugin order, restoring the same seed. The plugin-free arm had no external plugins. The active arm enabled native authoring, inline controls, styles and Automatic mode. Neither ran Auto Generate. Each page and state supplied 50 typed keys and four moves per direction. Key timing ends at the second animation frame. A move ends one frame after the expected level appears. These are exploratory observations with substantial host variability.

| Workload and measure | Absent | Active |
| --- | ---: | ---: |
| No schema, 50 blocks, median key | 32.4 ms | 32.5 ms |
| No schema, 300 blocks, median key | 29.8 ms | 29.9 ms |
| Mixed graph, 50 ordinary blocks, median indent | 324 ms | 617 ms |
| Mixed graph, 300 ordinary blocks, median outdent | 311 ms | 762 ms |
| Mixed graph, 300 ordinary blocks, median indent | 266 ms | 266 ms |
| 10 Slides, median key | 32.9 ms | 43.5 ms |
| 30 Slides, median key | 69.3 ms | 120.8 ms |
| 30 Slides, p95 key | 166.8 ms | 208.3 ms |
| 30 Slides, median scroll sequence | 3.05 s | 3.96 s |

Renderer task time for Enter and two move cycles increased by 34% and 27% on the ordinary pages in the mixed graph. A separate diagnostic found 12 gateway reads on opening the smaller note, including 283 definitions and 42 tagged rows elsewhere. The structural sequence started 54 reads including 22 DataScript queries. On the 30-Slide page the first control appeared after 14.52 and 15.90 seconds. Rendering controls took 79 ms over 31 calls during a diagnostic opening with an 11.34 s refresh. These intervals overlap. The existing 700-tagged-block requirement uses a different fixture.

### Persistence and Auto Generate

On a disposable 50-block note, append a unique prefix to the second block, press Tab and immediately type two letters. Repeat with Shift+Tab. Check the same UUID after the level changes, after settling, on leaving edit mode and after reload. Avoid personal graphs because text can disappear.

Across six sequences on notes and Slides with Lecturer absent, present and present with Auto Generate, the editor initially showed both letters in 31 of 36 rapid cases at 0, 40 or 80 ms. No complete pair survived settling. Shortened values persisted through native read-back and reload. In separate clean controls without plugins, schema, app or HTTP API, both 2.0.2 and 2.0.4 retained zero of eight complete pairs per version at 0–150 ms. In each version four of four survived at 300 or 600 ms and four of four after seeing the move plus 400 ms. These observations establish no safe fixed delay. The local 2.0.4 host used different graphics settings.

One live worker session used the branch wheel, Preview service, HTML and PDF, 200 ms polling and 100 ms debounce without the desktop GUI. While editing a note outside the selection, counters rose by 40 DataScript reads and 14 notice batches with zero additional export starts. The worker's calls were reads. Median Tab on that note increased from 249 to 496 to 933 ms across absent, plugin and plugin with Auto Generate. On 10 Slides it changed from 402 to 446 to 262 ms. A single fixed-order session per state without matched idle windows cannot isolate the app's contribution. No cause for all everyday resets has been established.

### Native feasibility experiment on 2026-12-26

Two temporary copies of the test profile used Logseq 2.0.2 and a privately instrumented plugin. The notebook was on battery. Only work counts were compared. Auto Generate was absent and local notice requests were intercepted. The fixture used 50 ordinary sibling blocks, one Slide elsewhere and a partial schema with Layout, date mode and block type. The harness warmed the page and ran the ordinary branch before the experimental branch in the same process.

In the experimental branch, after change notification, the DB callback retained native authoring and skipped outline invalidation, edit scheduling and style scheduling for recognized rows. The check used fixture identities, cached absence of controls, a small allowed field set, known parents, plain titles, no references or positioned properties and no transaction details or deletions. The first experiment recognized only ordinary blocks. Both moves included a native Page row, so both fell back to broad work. The second allowed the verified fixture page with its native Page tag. This is evidence for inspecting all affected rows together.

| Action in the second experiment | Gateway reads | DataScript subset | Catalogue reads | Tagged-node reads | CSS compilations |
| --- | ---: | ---: | ---: | ---: | ---: |
| Append text and exit, current | 13 | 6 | 1 | 1 | 1 |
| Append text and exit, experimental | 3 | 1 | 0 | 0 | 0 |
| Tab then Shift+Tab, current | 39 | 17 | 2 | 2 | 2 |
| Tab then Shift+Tab, experimental | 18 | 6 | 0 | 0 | 0 |

Counts use gateway read starts and separate method counters through 4.2 seconds after each action sequence. Columns overlap. The driver typed a distinct suffix, moved the same second block to level one and back to zero, verified the UUID and saved suffix through the native page tree and found zero controls. Adding a Slide tag to the fourth block displayed its mode button. Removing it removed the control. Both changes used the broader path. One ordered comparison cannot exclude later work or establish general cache safety. The pilot did not test rapid typing during moves, full schema transitions, graph replacement or arbitrary incoming references.

### Publishing feasibility experiment on 2026-12-26

Two temporary pytest cases used the real `PageMonitor`, `NativeProcessor` and `DependencyProbe` with the repository's `TargetSnapshotTests` fake host. After initial observation of one selection, the test blocked the next capture after reading rows and delivered ten unmatched hints directly to `_notice`. With an established stream there were zero pending rescans. With the first hint marked initial there was one. After release and consuming any pending rescan there were respectively one and two captures beyond initialization, with zero change callbacks. A subsequent unannounced change to a tracked paragraph triggered exactly one callback at the next explicit check in both cases. This isolates scheduling and detection. Real HTTP, continuous polling, actual group collisions and output latency remain outside this experiment.

### Planning checks

| Check | Result and coverage |
| --- | --- |
| Local benchmark integrity | `python3 apps/lecturer-plugin/output/playwright/impact-2026-12-25/validate.py` passed on the local prior results. The ignored output is optional and contains the historical runner. This assessment records the relevant observations directly. |
| Plugin checks from `apps/lecturer-plugin` | `node scripts/verify-build.mjs` passed. `node --test tests/{authoring-changes,outline-performance,structure-context-performance,style-read,style-stability,change-notice,formatting-context}.test.js` passed all seven files. |
| App checks from `apps/lecturer-app` | `.venv/bin/python -m pytest -q -p no:cacheprovider tests/native/test_watcher.py tests/native/test_generation_notices.py` with isolated temporary directories passed 49 tests with local sockets enabled. |
| Temporary experiments | `node spike.mjs`, `LOGSEQ_E2E_PROFILE=move node move.mjs` and `.venv/bin/python -m pytest -q -p no:cacheprovider <temporary>/test_burst.py` passed the checks above. These exploratory drivers are outside the checkout. Maintained regression tests are pending. |
| Architecture | `npm run test:architecture` passed. The scanners reported 166 resolved Python modules with 39 explicit legacy edges, 80 plugin JS modules and six website modules. The existing JS import, re-export and literal dynamic import controls ran. The wrapper passed 108 tests. Proposed modules and their new negative controls do not yet exist. |
| Planning validation | OpenSpec reported seven of seven artifacts complete. Both the strict change check and `openspec validate --all --strict` passed, with 39 items in the latter. A local Markdown path and heading check resolved 66 links. |

### Planning review

Inspection traced Edit lecture from the DB handler to unconditional outline invalidation and style scheduling. The CSS equality check occurs after compilation. The save queue and change notification use separate paths. Inspection traced Capture snapshot through the monitor and independent gateway reads. The existing rescan event combines wake-ups and an unmatched hint can interrupt continuity. The plugin cannot infer the selected Lecture from the current route.

The [mapping](design.md#publication-and-reconciliation-mapping) covers the handbook, glossary, runtime, native harness and author procedures. The baseline glossary groups Authoring and Publishing and still lists Edit publication. The selected naming overlay explains Edit lecture and preserves stored keys. Quality requirements still reference a superseded Publishing target. These are inspected sources. No book rendering, complete glossary audit, procedure acceptance, full suite or candidate qualification was performed for this proposal.

### Planning write boundary

At proposal time, planning added only this change in the branch checkout. The experiments used temporary copies and existing tests. No production code, maintained model, requirements baseline, catalog, decision status, book, personal graph or shared output was changed. The [Apply tasks](tasks.md) at that stage reserved implementation, evidence and publication preparation for Apply.
