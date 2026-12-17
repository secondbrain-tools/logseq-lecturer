# Second Impeccable critique of the main window (2026-12-10)

This record keeps the findings of the second critique that task 5.2 requires. The first critique is `impeccable-critique-2026-12-10.md` (15/40, 46 findings). The findings are review output: they are not tests and do not establish acceptance. Captures were made only for the review and are not kept (evidence rule in `openspec/config.yaml`).

## Method

- **Target:** the main window of the Lecturer app (`app/gui.py` with `app/ui/*` and `app/artifacts/ui.py`) in the working tree of 2026-12-10, after tasks 4.1 to 4.11 and 5.1. Mode: Operate.
- **Assessment A:** a design review in a separate agent with Impeccable's critique rubric, `PRODUCT.md`, the source, and captures of the running window. The captures show eight demo Presentations, one injected configuration issue and no real Logseq. The Impeccable detector reads web markup and does not apply to Tk.
- **Capture limits:**
  - The tooltip captures did not contain the override-redirect tooltip window.
  - The Help dialog capture was blank.
  - The reviewer judged these three items from the source.
- **Since last run:** the implementer assessed each finding of the first critique against the second review and the code. The reviewer did not re-score the first critique's findings one by one.

## Score

| # | Heuristic | First | Second |
| --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | 2 |
| 2 | Match with the real world | 2 | 3 |
| 3 | User control and freedom | 2 | 3 |
| 4 | Consistency and standards | 1 | 2 |
| 5 | Error prevention | 1 | 2 |
| 6 | Recognition rather than recall | 2 | 3 |
| 7 | Flexibility and efficiency | 1 | 3 |
| 8 | Aesthetic and minimalist design | 1 | 2 |
| 9 | Error recognition and recovery | 2 | 2 |
| 10 | Help and documentation | 1 | 3 |
| | **Total** | **15** | **25** |

The first column repeats the scores of `impeccable-critique-2026-12-10.md`. Visibility of system status and error recovery keep their score: the reviewer found new defects there (N1, N2, N9 to N12) that outweigh the fixed ones.

**Cognitive load:** 4 of 8 checklist items fail (high load, borderline). Single focus, chunking, minimal choices and working memory fail. Grouping, visual hierarchy, one thing at a time and progressive disclosure pass. The decision points with more than four visible options are the Publish footer (8), the list toolbar (5), the Look group (5) and the Artifacts toolbar (5).

**Strengths named by the reviewer:**
- Every disabled action says why: the readiness model drives the status line, the tooltips and the Publish menu.
- The Problems view gives Where, Why and What to do, with a Logseq deep link.
- Status never relies on colour alone, and the token palette has checked contrast.

## Since last run

**Resolved:** F1, F2, F3, F4, F5, F6, F7, F8, F9, F10, F11, F13, F14, F16, F17, F19, F21, F22, F23, F24, F25, F26, F27, F28, F29, F30, F31, F32, F33, F34, F36, F38, F39, F40, F41, F43, F44, F45, F46.

**Partly resolved:** each of these first-critique findings continues as a new finding.

| First critique | What remains | New finding |
| --- | --- | --- |
| F12 Five server and preview concepts | The header items "Preview: off" and "Presentation: off" still read like states of the Publication | N13, N48 |
| F15 Jargon | "App preset" and "Presentation runtimes" stay unexplained | N44 |
| F18 Empty list without explanation | Disconnected, the explanation advises F5, which does nothing visible | N21 |
| F20 "Error" modals and raw tracebacks | The modals and tracebacks are gone; failure messages still pass raw exception text | N10, N11 |
| F35 Runtimes chosen in two places | The Artifacts tab shows the runtime line and leads to Settings, which has the only control | N44 |
| F37 No Help | Help covers only the connection. The user guide link was left out by decision (issue 7). | N22 |
| F42 Irrelevant controls visible | The footer still holds eight controls | N27 |

## New findings

The reviewer numbered the new findings F1 to F49. This record renames them N1 to N49, so they do not collide with the first critique's IDs.

**Status:**
- **Fixed in this change:** N6 and N7. They concern the Preview behavior added in task 4.9, and the fix is recorded under task 4.12 in `verification.md`.
- **Open:** all other new findings. They are candidates for a follow-up change, and this change does not decide them.

| ID | Sev. | Heuristic | Finding | Proposed fix |
| --- | --- | --- | --- | --- |
| N1 | P1 | 1, 9 | Auto-generate failures and problems are silent; the switch label keeps "Watching for changes" | Log section per auto run, problems to Problems, last-failure line beside the switch |
| N2 | P1 | 5, 9 | Present is enabled for a never-generated Presentation and then fails with `PRESENTATION_UNAVAILABLE` | Readiness input "slides exist"; plain sentences for native error codes |
| N3 | P1 | 4 | The keyboard cursor row of the Publication list is nearly invisible (selection 1.19:1, no focus ring) | A 3:1 marker for the focused row and a focus border |
| N4 | P2 | 4 | A selected segment differs only by a faint fill and border hue | Accent fill with white text, or a check mark |
| N5 | P1 | 5 | The Output folder field commits on every keystroke, so Auto-generate may use a half-typed path (inferred from code) | Commit on Return, focus-out or Change…; confirm before creating a folder |
| N6 | P2 | 5 | Preview and Present re-enabled while their work was still running | **Fixed (task 4.12)** |
| N7 | P2 | 1, 5 | The first Preview generated with no visible progress and left Generate enabled | **Fixed (task 4.12)** |
| N8 | P2 | 5 | A double-click on Generate cancels the run it just started | Ignore clicks briefly after the start, or a separate Cancel |
| N9 | P2 | 1 | After a failed run, Problems keeps the previous run's list | Mark Problems as "failed before problems were collected" |
| N10 | P2 | 9 | Generate failures are technical ("typst exited with status 1") and offer no way to the Log | Known causes as sentences; "Show Log" in the status line |
| N11 | P2 | 9 | Preview, Present and Auto-generate failures pass raw exception text and codes | One message catalogue, reusing `diagnostic_text` |
| N12 | P2 | 1 | Present shows out-of-date slides without notice | Say that the slides are older and offer "Generate and Present" |
| N13 | P2 | 2, 4 | "Presentation" names the Publication type, the header item, the window and the runtimes | Rename the header items, e.g. "Presenting", "Preview server" |
| N14 | P2 | 2, 4 | The tooltips and messages do not say how Preview and Present differ | State the difference in tooltips and help |
| N15 | P2 | 4 | Present in Artifacts runs on the UI thread without status or Log heading | One app-level present command |
| N16 | P2 | 4 | The Artifacts Type column calls a PDF-only Presentation "Document" | Use the Publication type of the entry |
| N17 | P2 | 1, 6 | The Publish list shows no state per Publication (up to date, out of date, problems) | A muted state suffix or column per row |
| N18 | P2 | 6, 1 | The Look boxes say "From Logseq (default)" without naming the theme in use | Show the resolved theme name |
| N19 | P2 | 2, 6 | The configuration banner names no issue; the Log uses the key `output-dir` | Show the first issue in interface words |
| N20 | P2 | 3, 1 | The banner cannot be dismissed and is not re-checked after Settings are saved | Re-validate on save; "Dismiss for this session" |
| N21 | P2 | 9, 10 | Disconnected, the empty list advises F5, which only writes to the Log | Explain the automatic reconnect; offer setup and Settings |
| N22 | P2 | 10 | Help covers only the connection: no shortcuts list, no guide | Help › Keyboard shortcuts; an offline guide |
| N23 | P2 | 6, 10 | Tooltips appear only on mouse hover; a disabled check box explains itself only there | Show tooltips on focus; a visible hint for the same-theme reason |
| N24 | P2 | 4 | "Show technical details" in the Log works with the mouse only | A keyboard toggle |
| N25 | P2 | 4 | The Connection details dialog uses classic widgets, ignores Escape and offers no actions | ttk widgets, Escape, Copy, Settings and Try again |
| N26 | P2 | 8 | The permanent shortcut line is noisy and omits Present | Move it to Help › Keyboard shortcuts |
| N27 | P2 | 8 | The footer has eight controls in two rows; Outputs sits apart from Look and Output folder | Move Outputs up; keep status, Preview, Present and Generate |
| N28 | P2 | 5, 4 | Present depends on the Outputs choice, not on whether slides exist | Base Present on existing slides |
| N29 | P3 | 8 | Section labels and boxes do not share one left edge; group borders are invisible | One left edge |
| N30 | P3 | 8 | The last visible list row is cut in half | Whole-row list height |
| N31 | P3 | 4 | The scrollbar thumb is 1.21:1 against its trough | A thumb of at least 3:1 |
| N32 | P3 | 8 | The disabled Generate label is 1.43:1 | Disabled text on a light surface |
| N33 | P3 | 6 | The Output folder shows a relative path | Absolute path with `~` |
| N34 | P3 | 4 | Problems headings are centred, Artifacts headings left-aligned | Anchor all headings west |
| N35 | P3 | 8 | The Problems page before any run shows empty widgets | One message with "Go to Publish" |
| N36 | P3 | 9 | The Problems detail pane has no scrollbar | Add one |
| N37 | P3 | 6 | Severity is not marked at the start of a problem row | A shape-distinct mark at the row start |
| N38 | P3 | 1 | "Completed at … · 2 problems" offers no next step | Link to Problems; Open folder |
| N39 | P3 | 8 | The Artifacts Updated column cuts the time | Measure the column from the font |
| N40 | P3 | 2 | The Log hint says runs stay until cleared, but the Log is lost on quit | Add "or quit the app" |
| N41 | P3 | 3 | Log Clear has no undo or confirmation | Undo or confirm when failures are logged |
| N42 | P3 | 7 | No range selection; Select all and Select none treat hidden rows differently | Both act on visible rows; Shift-click range |
| N43 | P3 | 7 | Open PDF has no shortcut; Ctrl+P with Caps Lock starts Present | Check Shift explicitly; Ctrl+O |
| N44 | P3 | 2 | "App preset" and "Presentation runtimes" are unexplained | Short inline explanations |
| N45 | P3 | 3 | "Reset to Logseq" is enabled when nothing is overridden | Disable it then |
| N46 | P3 | 1 | A Log run section does not record its outcome | End each section with the outcome |
| N47 | P3 | 10 | Help step 3 reads "The app now uses ." when no URL is configured | Conditional sentence |
| N48 | P3 | 1 | "Preview: off" beside an enabled Preview suggests starting the server first | "Preview server: idle (starts with Preview)" |
| N49 | P3 | 3 | The banner's Open Settings reaches only the first issue's page | One link per issue |

## Persona red flags (summary)

- **Power user:** the list cursor is invisible (N3). There is no range selection (N42). A double-click cancels Generate (N8).
- **Keyboard and screen-reader user:** contrast falls below 3:1 for the list cursor, the segments and the scrollbar (N3, N4, N31). Tooltips and technical details need a mouse (N23, N24). AT-SPI exposure of Tk 9 was not tested.
- **First-timer:** unexplained terms (N44). Look boxes that name nothing (N18). Preview and Present look alike (N14).
- **Lecturer before class:** Present fails for a never-generated Presentation (N2) or shows old slides silently (N12). A remembered "PDF only" disables Present (N28).

## Questions the reviewer raised

1. Should the Publish tab become a list of Publications with per-row state and actions, rather than a form with the list as one section?
2. Is Generate the primary action for a lecturer, or should Present generate when needed?
3. Should the per-session theme overrides stay, given that the graph is the source?
