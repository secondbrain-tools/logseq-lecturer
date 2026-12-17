# Third Impeccable critique of the main window (2026-12-10)

This record keeps the findings of the third critique that task 8.2 requires. The earlier critiques are `../refresh-desktop-appearance/evidence/impeccable-critique-2026-12-10.md` (15/40) and `impeccable-critique-2026-12-10-second.md` (25/40). The findings are review output. They are not tests and do not establish acceptance. Captures were made only for the review and are not kept (evidence rule in `openspec/config.yaml`).

## Method

- **Target:** the main window in the working tree of 2026-12-10, after tasks 2.1 to 7.1. Mode: Operate.
- **Assessment A:** a design review in a separate agent, using Impeccable's critique rubric, `PRODUCT.md`, the source, both earlier records, this change's design and tasks, and twelve captures of the running window at 800 × 760 px. The captures used eight demo Presentations, demo row states, one injected configuration issue, and no real Logseq. The Impeccable detector reads web markup and does not apply to Tk.
- **Capture limits:**
  - The three dialog captures were blank, so the reviewer judged the dialogs from the source.
  - The capture script staged the failure status, the Problems count and the Log text. The reviewer did not count these as defects.
- **Task 7.2:** it was stopped and not delivered, and the review knew this.

## Score

| # | Heuristic | First | Second | Third |
| --- | --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | 2 | 3 |
| 2 | Match with the real world | 2 | 3 | 3 |
| 3 | User control and freedom | 2 | 3 | 3 |
| 4 | Consistency and standards | 1 | 2 | 2 |
| 5 | Error prevention | 1 | 2 | 3 |
| 6 | Recognition rather than recall | 2 | 3 | 3 |
| 7 | Flexibility and efficiency | 1 | 3 | 3 |
| 8 | Aesthetic and minimalist design | 1 | 2 | 3 |
| 9 | Error recognition and recovery | 2 | 2 | 3 |
| 10 | Help and documentation | 1 | 3 | 3 |
| | **Total** | **15** | **25** | **29** |

The reviewer's Help score assumes there is no user guide. The repository's `user-doc/README.md` covers the window, but the app does not link to it.

## Second-critique findings

- **Resolved:** N1–N9, N11, N13, N15, N16, N20, N21, N24–N41, N43 and N45–N49.
- **Partly resolved:**
  - N10: failures are plain sentences with Show Log, but they name no Publication and no fix (see T2).
  - N12: the out-of-date notice covers only a recorded `stale` state (see T1).
  - N14: the tooltips explain Preview and Present, but the Present success text says "browser" (see T9).
  - N17: the state column exists, but see T1, T4 and T5.
  - N19: the Log still uses the setting key `output-dir`.
  - N22: the shortcuts dialog exists, but the app does not link to a guide.
  - N23: tooltips appear on focus, but too often (see T11).
  - N42: Shift-click works, but there is no keyboard range (see T17).
  - N44: the explanation is in tooltips only.
- **Open:** N18. The Look boxes still read "From Logseq (default)" (task 7.2 was stopped).

## New findings

| ID | Severity | Finding | Suggested change |
| --- | --- | --- | --- |
| T1 | P1 | The row state "up to date" claims a freshness that the app does not know. It shows the recorded state of the last generation, and later Logseq edits do not change it. | Show what is known, for example "generated 14:32". Keep "out of date" for a recorded `stale` state. |
| T2 | P2 | The footer status line has about 220 px beside the four buttons, so outcomes and reasons wrap onto two to four lines and the list loses rows. | Give the status line its own full-width line above the buttons, end it with an ellipsis and its link, and add a tooltip with the full text. |
| T3 | P2 | Below the list, a band of page background of varying height stays empty (22 to 37 px). | Let the bordered list area fill its height and keep the remainder inside it. |
| T4 | P2 | The state column is right-aligned at a fixed width and has no heading. Its words differ from the Artifacts tab ("Slides and PDF up to date", "·"). | Left-align it, use one formatter and sentence case for both tabs, and consider a state mark. |
| T5 | P2 | Problem counts keep only the latest run: a Preview of one Publication removes the counts of the others. | Replace counts only for the Publications in the run. |
| T6 | P2 | Link styles and routes are inconsistent: accent and text-coloured links, "Show in Log" and "Show Log", five names for Settings, and Dismiss stronger than the fix in the banner. | Use one link style and one "Settings › Page…" pattern. In the banner, make the fix the strongest action. |
| T7 | P2 | After Dismiss, issues found on a later Save show nowhere, and revalidation does not write to the Log. | Dismiss only the current issues, and log each revalidation. |
| T8 | P2 | Present from Artifacts reports its result on the hidden Publish status line, and returns silently during a run. | Report on the Artifacts message line, and disable the action with a reason while busy. |
| T9 | P2 | Present is described three ways: "presentation window" in the tooltip, "opened in the browser" in the success text, and "Presentation runtimes: none enabled" in Artifacts. | Name the runtime actually used, and explain "none enabled". |
| T10 | P2 | For Documents the footer shows three disabled slide actions, and Open PDF is only in the menu. | Choose the footer actions by Publication type. |
| T11 | P2 | Tooltips show on every focus gain, also without keyboard traversal, and always open below the widget. | Show them on `<<TraverseIn>>`, and keep them on screen. |
| T12 | P2 | The Problems detail text is set in monospace and does not emphasise Where, Why and What to do. | Use the default font with bold labels. |
| T13 | P2 | The connection dialog shows the raw last error, and its title differs from the menu entry. | Describe the error through `failure_text`, put the raw text behind Technical details, and use one name. |
| T14 | P3 | The banner text "“5” is not a folder name" is wrong: the YAML value is a number. | Say that the value is the number 5 and how to write it as text. |
| T15 | P3 | The configuration banner comes last in Tab order. | Lower it below the notebook in the stacking order. |
| T16 | P3 | The Problems summary leaves out warnings, and a problem does not open with Return or a double click. | Name errors and warnings, and bind both to Open in Logseq. |
| T17 | P3 | Range checking has no keyboard path, yet the shortcuts list includes Shift+click. | Add Shift+Space and Shift+Up/Down. |
| T18 | P3 | The Auto-generate status has a fixed 20-character width, and "Last update failed at 14:32" barely fits. | Make the width a minimum. |
| T19 | P3 | Once a run outcome is shown, the reason why Present is unavailable is visible only in its tooltip. | Add the readiness note to the outcome. |
| T20 | P3 | The Help and Shortcuts dialogs set no initial focus or default button, and Copy gives no feedback. | Focus the default button, group the shortcuts, and confirm "Copied." |

## Reviewer's most valuable next changes

1. Make the row state truthful and readable (T1, T4, T5).
2. Rebuild the footer (T2, T3, T10, T19).
3. Use one navigation and feedback system (T6, T7, T8).

N18 stays open: on 2026-12-10 the user removed the requirement "Name the resolved Look" from this change.
