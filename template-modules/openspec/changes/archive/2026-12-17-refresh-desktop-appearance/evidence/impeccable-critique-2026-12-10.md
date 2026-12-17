# Impeccable critique: desktop main window, 2026-12-10

Method: design review only. The Impeccable detector is not applicable because it reads web markup and this is a Tk application. The review ran in a separate subagent on the source of `apps/lecturer-app/app/gui.py` and its `app/ui/` and `app/artifacts/` widgets, and on the screenshots in `screenshots-2026-12-10/`. The scores refer to the Xft rendering. The application was started with empty settings and without a Logseq connection. The parent session checked F6 and F21 against the source.

This record is review evidence for planning. It is not a requirement; obligations are in `../specs/`.

## Design health score

| # | Heuristic | Score | Next point earned by |
|---|---|---|---|
| 1 | Visibility of system status | 2 | F7, F21, F18, F22 → 3; F10, F39, F34, F43 → 4 |
| 2 | Match between system and real world | 2 | F4, F12, F15, F32 → 3; F28, F33 → 4 |
| 3 | User control and freedom | 2 | F11, F23, F24 → 3 |
| 4 | Consistency and standards | 1 | F6, F9, F16, F17 → 2; F29, F30, F35 → 3 |
| 5 | Error prevention | 1 | F5, F6, F14 → 2; F26, F31 → 3 |
| 6 | Recognition rather than recall | 2 | F3, F10, F11 → 3 |
| 7 | Flexibility and efficiency | 1 | F38, F45 → 2; F16, F31 → 3 |
| 8 | Aesthetic and minimalist design | 1 | F1, F2, F8 → 2; F29, F36 → 3 |
| 9 | Error recovery | 2 | F20, F19 → 3 |
| 10 | Help and documentation | 1 | F37 → 2; F18, F41 → 3 |
| **Total** | | **15/40** | **Poor** |

## Design specificity

The main window is generic. It consists of nine nested LabelFrames in Tk's default theme, uses one type size and gives every button the same weight. Its layout does not reflect the workflow of choosing content, choosing its look, generating, and previewing or presenting. The publication list, which holds the primary choice, receives the least space (about 90 px in the capture), while the rarely used overrides take about three times as much. The Settings dialog is the only window with an authored style, but its styles are local to `config_ui.py` and cannot be reused.

## Cognitive load

Seven of eight checklist items fail, which means the cognitive load is high. Decision points with more than four visible options:

- the bottom action area, with 9 controls;
- the top bar, with 6 targets;
- the composition area, with about 10 controls;
- 8 or more ways to see the output;
- 4 abbreviated buttons on every Artifacts row.

## Emotional journey

The window opens to a red "Disconnected" label and empty boxes without guidance. A successful Generate ends without confirmation. **Open Presentation**, the step closest to teaching, writes internal warnings about crashing subprocesses to the Log. The Problems tab is the strongest part of the window.

## Strengths

1. The Problems tab gives task-focused recovery: Why, What to do, Open in Logseq, and copy for support.
2. The Settings dialog gets the target style right: page navigation, page titles with hints, grouped fields, a footer with keyboard hints, and screen fitting.
3. Logseq stays the source of truth: the "Use Logseq selection" defaults, **Reset to Logseq selections**, persisted selections, and grouping by parent page.

## All findings

| ID | P | H | Where | What is wrong | Fix |
|---|---|---|---|---|---|
| F1 | P1 | 8 | `gui.py:376-389`, `:101` | The publication list, the primary choice, gets the remaining height (about 90 px). | Give the picker the weighted row or a PanedWindow and compact the overrides. |
| F2 | P1 | 8 | `gui.py:530-587` | Three override lists, each with its own search field; four search fields on one screen. | Use three readonly Comboboxes whose first value is "From Logseq (default)". |
| F3 | P2 | 6 | `gui.py:541-559`, `:853-868` | Applying a theme to both outputs is a hidden double-click. | Add an explicit "Use the same theme for the PDF" check box. |
| F4 | P1 | 2 | `gui.py:602-605`, `:746-749`, `state.py:233-237` | In Publication Group mode the labels are built from internal keys and contradict each other. | Use an explicit label map. |
| F5 | P1 | 5 | `gui.py:1037-1201`, `auto_generate_ui.py:76-86` | The actions are enabled when they cannot succeed, and validation happens only after the click, as a modal. | Compute readiness and disable the actions with the reason shown inline. |
| F6 | P1 | 4/5 | `gui.py:620-633`, `:1321-1324`; `config_ui.py` | Export Directory in the main window and Output Directory in Settings are the same setting; saving Settings overwrites the main window value. Checked in the source. | Give the setting one home and one name. |
| F7 | P1 | 1 | `gui.py:1088-1094` | A successful Generate shows no confirmation, and the Problems tab shows no count. | Add a result status line and a count in the tab label. |
| F8 | P1 | 8 | `gui.py:683-686` | Generate looks the same as Browse. | Add an accent style and put Generate in a footer, like Save. |
| F9 | P1 | 4 | `gui.py:688-696`, `auto_generate_ui.py:106-127` | Auto Generate is a classic button whose state is shown by colour only. | Use a styled ttk switch and a text status. |
| F10 | P1 | 6/1 | `gui.py:1371-1385`, `:1493-1501`, `live_server_ui.py:40` | The server labels show state by colour only and look disabled. | Use a status dot and text that changes with the state. |
| F11 | P1 | 6/3 | `gui.py:1405-1421`, `live_server_ui.py:11`, `:49-50` | Server actions are only in a right-click menu that closes after 5 s; a left click copies silently. | Use Menubuttons with a visible menu and confirm copies. |
| F12 | P1 | 2 | `gui.py:630-633`, `:698-710` | Five server and preview concepts. | Reduce them to Preview and Present, and show servers as status only. |
| F13 | P2 | 4 | `gui.py:630-633` | Start Live Server sits inside the Export Directory frame. | Group it with Preview and Present. |
| F14 | P2 | 5 | `gui.py:662-679`, `:1641-1653` | Two check boxes act as a three-state choice. | Use one three-way control for the outputs. |
| F15 | P2 | 2 | `gui.py:1342`, `:599-612`, `:552` | Jargon: schema, Typst, "resolved at export", App Presets. | Use plain labels and "PDF" instead of "Typst". |
| F16 | P2 | 4 | `gui.py:1331-1356` | The menu bar is a frame with one Menubutton holding one item. | Use a real `tk.Menu` menu bar with accelerators. |
| F17 | P2 | 4/6 | `gui.py:385-389`, `:1300-1316` | Two navigation systems: an Artifacts toggle at the top, tabs at the bottom. | Use one navigation. |
| F18 | P2 | 1/10 | `gui.py:1595-1605` | An empty list without explanation while disconnected or loading. | Show empty and loading states with actions. |
| F19 | P2 | 9 | `gui.py:1364-1368`, `:1531-1545` | The connection label cannot get keyboard focus, and its dialog offers no fix. | Use a focusable control and add Open connection settings and Retry. |
| F20 | P2 | 9 | `gui.py:1043-1086`, `state.py:246-263` | Modals titled only "Error"; raw tracebacks in the Log. | Validate inline; put tracebacks behind technical details. |
| F21 | P1 | 1 | `gui.py:998-1060` | `generate()` runs on a worker thread and calls Tk directly (`messagebox`, `progress`, `log_text.insert`, `generate_button.config`). Tk is not thread-safe. Checked in the source. | Route every UI update through `after` or a queue. |
| F22 | P2 | 1 | `gui.py:713-717` | The progress bar is always visible, without a label. | Show it only while running, with a step label. |
| F23 | P2 | 3 | `gui.py:1028-1031` | A running generation cannot be cancelled. | Offer Cancel if the pipeline can stop cooperatively; at least show the step. |
| F24 | P2 | 3 | `gui.py:417-418`, `:1053` | Every Generate clears the Log; the Log is editable and has no scrollbar. | Make it read-only, add a scrollbar, timestamped runs, Copy and Clear. |
| F25 | P3 | 4 | `fonts.py:103` | `TkFixedFont` uses a proportional face. | Use DejaVu Sans Mono. |
| F26 | P2 | 5 | `gui.py:589-620`, `:822-841` | Template overrides expand inside the fixed window and squeeze the list. | Move them into a collapsible advanced section or Comboboxes. |
| F27 | P2 | 6 | `gui.py:796-810` | Count, grouping and Refresh only in Presentation mode. | Use the same list toolbar in every mode. |
| F28 | P2 | 2 | `gui.py:1342`, `:582-584`, `artifacts/ui.py:189` | Three refresh actions without explained difference. | One "Refresh from Logseq"; schema reload in the menu. |
| F29 | P2 | 8 | main window; `config_ui.py:181-198` | Default 3D theme, nested LabelFrames, one type size, no accent; the Settings styles are local. | Add `app/ui/theme.py` with a clam-based theme, a type scale and option database rules. |
| F30 | P2 | 4 | `gui.py:590-599`, `presentation_tree.py` | A classic Listbox and a Treeview do the same job. | Use Treeview everywhere. |
| F31 | P2 | 5/7 | `gui.py:591-594` | Multi-select needs Ctrl/Shift; one click replaces a selection. | Add check marks in rows and Select all / none. |
| F32 | P2 | 2 | `artifacts/ui.py:118`, `:296-337`; `models.py:46-148` | Artifacts shows graph UUIDs and compressed technical rows. | Use names and columns Name / Type / Updated / Status. |
| F33 | P2 | 2/5 | `artifacts/ui.py:340-417` | Row buttons "Pres", "Doc", "Dir", "Del"; "Del" only removes the entry. | Use selection-based actions with full labels; "Remove from list". |
| F34 | P2 | 1 | `artifacts/ui.py:141-170` | The empty Artifacts page is a blank canvas. | Show an empty state with an action. |
| F35 | P2 | 4 | `artifacts/ui.py:195-289`; `config_ui.py:477-488` | Presentation runtimes are chosen in two places with two commit models. | Keep the setting in Settings only. |
| F36 | P3 | 8 | `gui.py:1366`, `:1596`, `:1616` | Pure red and green status backgrounds; black on green is about 4.1:1. | Neutral pill with a coloured dot and stated text. |
| F37 | P2 | 10 | whole app | No Help menu, user guide link or About. | Add a Help menu. |
| F38 | P1 | 7 | `gui.py` | No keyboard shortcuts and no default button in the main window. | Bind Generate, Refresh, Settings, search and Preview; show them in the menu. |
| F39 | P2 | 1 | `gui.py:1183-1204` | Open Presentation logs internal preflight details and a crash warning. | Show "Opening presentation…" and one actionable message after a real timeout. |
| F40 | P3 | 4 | `gui.py:101` | Fixed 800 × 760 geometry without minimum size or screen fitting. | Fit to the screen, set a minimum size, remember the geometry. |
| F41 | P3 | 10 | `gui.py:421-429` | The configuration notice is red text with a path and only the first issue. | A banner with Open Settings and an issue count. |
| F42 | P3 | 8 | `gui.py:530-717` | Controls irrelevant to the current mode stay visible. | Hide them or disable them with a reason. |
| F43 | P3 | 1 | `problem_list.py:50` | "No problems reported." is ambiguous before the first run. | Distinguish "not run yet" from "last run: no problems". |
| F44 | P3 | 8 | main window header | No product identity and no graph name. | A slim header with logo and graph name. |
| F45 | P2 | 7 | `gui.py:376-389` | Tab order differs from the visual order; the list comes last. | Create widgets in visual order; initial focus on the search field. |
| F46 | P2 | 4 | `artifacts/ui.py:212-216`; `config_ui.py:197` | Hint text below AA contrast, including the Settings hint style. | 9 pt minimum and a darker hint colour. |

## Persona red flags

- **Power user:** reaches the publication list last with Tab. Has no shortcut for Generate and must find it in a row of nine equal buttons. Preview with two selected items answers with a modal "Error". Stopping a server needs a right-click menu that closes after 5 s.
- **First-time lecturer:** sees red "Disconnected" and empty boxes without instructions. The Settings menu has a single item. Three lists say "Use Logseq selection". Generate ends without confirmation. Five server and preview concepts leave it unclear which one shows the slides.
- **Keyboard and low-vision user:** cannot focus the connection status. Progress, Auto Generate and the server states are not stated in text. Hint text fails contrast.

## Questions raised by the review

1. Should Publish and Artifacts be one list, with each publication showing its last build state and its actions on the row?
2. Why do the overrides take most of the main screen if Logseq is the source of truth?
3. Do lecturers need to know that two servers exist?
4. Is auto-generate the real primary mode during course preparation?
5. What should the window offer five minutes before a lecture?
