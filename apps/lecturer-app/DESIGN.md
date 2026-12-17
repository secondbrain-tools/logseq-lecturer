---
name: Lecturer app
description: Calm desktop workbench that turns Logseq Publications into slides and PDFs.
colors:
  surface: "#F6F7F7"
  sunken: "#ECEFEF"
  field: "#FFFFFF"
  border: "#D3D9DA"
  control: "#7A898E"
  text: "#15282E"
  muted: "#4A5A5F"
  disabled: "#8C989C"
  accent: "#1F6F73"
  accent-active: "#185A5D"
  accent-pressed: "#134749"
  accent-soft: "#DCEFEF"
  on-accent: "#FFFFFF"
  ok: "#2E7D32"
  warn: "#9A5B00"
  warn-soft: "#FBF0DC"
  error: "#B3261E"
typography:
  title:
    fontFamily: "DejaVu Sans"
    fontSize: "14pt"
    fontWeight: 700
  section:
    fontFamily: "DejaVu Sans"
    fontSize: "11pt"
    fontWeight: 700
  navigation:
    fontFamily: "DejaVu Sans"
    fontSize: "11pt"
    fontWeight: 400
  body:
    fontFamily: "DejaVu Sans"
    fontSize: "10pt"
    fontWeight: 400
  hint:
    fontFamily: "DejaVu Sans"
    fontSize: "9pt"
    fontWeight: 400
  mono:
    fontFamily: "DejaVu Sans Mono"
    fontSize: "10pt"
    fontWeight: 400
rounded:
  none: "0px"
  mark: "3px"
  pill: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.none}"
    padding: "4px 12px"
  button-primary-hover:
    backgroundColor: "{colors.accent-active}"
  button-primary-pressed:
    backgroundColor: "{colors.accent-pressed}"
  button-secondary:
    backgroundColor: "{colors.field}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: "4px 12px"
  button-secondary-hover:
    backgroundColor: "{colors.accent-soft}"
  segment:
    backgroundColor: "{colors.field}"
    textColor: "{colors.text}"
    padding: "4px 14px"
  segment-selected:
    backgroundColor: "{colors.accent-soft}"
  input:
    backgroundColor: "{colors.field}"
    textColor: "{colors.text}"
    padding: "4px"
  tab:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    padding: "6px 14px"
  tab-selected:
    backgroundColor: "{colors.field}"
  banner:
    backgroundColor: "{colors.warn-soft}"
    textColor: "{colors.text}"
  tooltip:
    backgroundColor: "{colors.field}"
    textColor: "{colors.text}"
    typography: "{typography.hint}"
    padding: "4px 8px"
---

# Design System: Lecturer app

The source of truth is `app/ui/theme.py` (theme `lecturer` on ttk's `clam`). This file describes it; when the two differ, the code wins and this file is stale. `PRODUCT.md` holds the product context.

## Overview

**Creative North Star: "The Quiet Lectern"**

The window is a lectern, not a stage. It holds the lecturer's material steady and out of the way, so that attention goes to the Publications and the one action that turns them into slides. Surfaces are light and nearly neutral, structure comes from spacing and headings rather than boxes, and a single deep teal from the Lecturer logo marks what can be acted on.

It is dense the way a desk tool is dense: every control is visible at 800 × 600 and reachable by keyboard. It never relies on colour alone. A state is always a word, with a dot or a mark beside it.

**Key Characteristics:**
- One light theme for every window, with no local colours in widget code.
- One accent, the logo teal, reserved for the primary action, checked marks, focus and the selected tab.
- Status is text plus a mark ("● Logseq: connected"); colour only reinforces it.
- Flat surfaces; depth comes from the field-on-surface contrast and the selected tab.
- DejaVu Sans throughout, shipped with the app and rendered through Xft.

## Colors

The palette is a cool, near-neutral grey-white with one teal accent and three status colours. Every text pair reaches 4.5:1 and every control outline 3:1; `TEXT_PAIRS` and `CONTROL_PAIRS` in `theme.py` list them and `test_desktop_theme.py` checks them.

### Primary
- **Lectern Teal** (accent): the primary button (Generate, Save), checked check boxes and switches, focus outlines, the selected tab's top line and the progress bar. Its hover and pressed steps (accent-active, accent-pressed) darken it; nothing else uses them.
- **Chalk Teal** (accent-soft): selection and hover backgrounds of rows, segments and menus. It is never a text colour.

### Neutral
- **Paper** (surface): window and page background.
- **Sheet** (field): entries, lists, trees, the Log, menus and tooltips: everything the user reads or types into.
- **Recess** (sunken): the Settings navigation column and hover on flat controls.
- **Rule** (border): separators and decorative section borders, below 3:1 on purpose.
- **Outline** (control): borders that identify a control (fields, buttons, check boxes, the switch track), 3:1 on Paper and Sheet.
- **Ink** (text): body text, derived from the logo navy.
- **Pencil** (muted): hints and secondary labels.
- **Faded** (disabled): disabled text, exempt from contrast minimums.

### Status
- **Ok**, **Warn**, **Error**: status dots and inline messages, always next to words. **Warn Wash** (warn-soft) is the background of the configuration banner, with a Warn border.

### Named Rules
**The One Teal Rule.** Only one Accent button exists per window: Generate in the main window, Save in Settings. Every other button is a secondary button.

**The Words First Rule.** No state is shown by colour alone. A dot, a switch or a check mark always sits beside a word that says the same thing.

## Typography

**Body Font:** DejaVu Sans (shipped with the app; the host's fonts are a fallback)
**Mono Font:** DejaVu Sans Mono, for the Log and technical details

**Character:** one humanist sans in four sizes; weight, not a second family, carries the hierarchy.

### Hierarchy
- **Title** (bold, 14 pt): window and page titles, the graph name in the header.
- **Section** (bold, 11 pt): section headings such as Publication type, Look and Output folder, the Advanced disclosure, and LabelFrame captions.
- **Navigation** (regular, 11 pt): rows of the Settings navigation.
- **Body** (regular, 10 pt): labels, buttons, list rows, entries.
- **Hint** (regular, 9 pt, Pencil): hints under fields, the status line's secondary text, the shortcut line and tooltips.
- **Mono** (regular, 10 pt): the Log, connection details and technical details.

### Named Rules
**The Named Font Rule.** Widgets use the named fonts (`TkDefaultFont`, `LecturerTitle`, `LecturerSection`, `LecturerNavigation`, `LecturerHint`, `TkFixedFont`), never a family and size of their own.

## Layout

- **Main window:**
  - A header with the product mark, the graph name and the status items.
  - An optional configuration banner.
  - Tabs at the top: Publish, Artifacts, Problems and Log.
  - The Publish tab stacks Publication type, the searchable list, Look, Advanced and Output folder.
  - A footer below the tabs holds Outputs, the Auto-generate switch, the status line and the actions, with Generate at the right.
- **Groups:** a section is a Section heading followed by its controls, not a nested LabelFrame.
- **Spacing:** steps of 4, 8, 12, 16 and 24 px.
- **Size:**
  - The window opens at 960 × 760, at most 90% of the screen, centred.
  - Its minimum is its requested size. Every control stays whole down to 800 px wide.
  - The status line wraps before the actions are cut.
  - The last geometry is restored on the next start.

## Elevation & Depth

The system is flat. Depth comes from tone:
- Sheet fields on a Paper surface.
- The selected tab in Sheet, with a teal top line.
- The sunken Settings navigation.

Buttons keep clam's thin raised edge in their own colour, so they read as pressable without shadows. The only floating surfaces are menus and tooltips, which carry a one-pixel Outline border and no shadow.

## Shapes

- **Sharp corners** (0 px) on buttons, fields, segments, tabs and the banner. These are clam's native shapes, kept as they are.
- **Softened corners** (about 3 px) on check-box marks.
- **Round forms:** the pill-shaped switch track and the round status dots.

Marks are SVG images that Tk 9 rasterises at the size `tk scaling` asks for, so they stay crisp at every scale.

## Components

### Buttons
- **Primary** (`Accent.TButton`):
  - Default: Lectern Teal with white text.
  - Hover and pressed: the two darker steps.
  - Disabled: Rule fill with white text.
  - While a run is going, Generate becomes Cancel in place.
- **Secondary** (`TButton`):
  - Default: a Sheet fill with an Outline border.
  - Hover: Chalk Teal.
  - Focus: a teal border.
- **Toolbar** (`Toolbar.TButton`): compact padding, so the list toolbar fits at 800 px.
- **Disclosure** (`Disclosure.TButton`): a flat Section-weight label with a chevron mark, used for Advanced.

### Segmented control
`Segment.TRadiobutton`:
- Each choice is a bordered segment.
- Selected: a Chalk Teal fill and a teal border.
- Hover: Recess.

It is used for Publication type and Outputs.

### Inputs / Fields
- Entries, comboboxes and spinboxes have a Sheet field, an Outline border and 4 px padding.
- Focus turns the border teal.
- Disabled fields fall back to Paper.

### Check boxes and switch
- **Check box:** an image indicator, with an Outline box when off and a teal box with a white check when on.
- **Switch** (`Switch.TCheckbutton`):
  - Used for Auto-generate on change.
  - Off: an Outline track with a grey knob.
  - On: a teal track with a white knob.
  - A word beside it states the state.

### Lists and tables
- Treeview rows have the line height plus 8 px and a Chalk Teal selection.
- The Publication list draws its own check marks in the tree column.
- Headings are flat, on Paper.

### Navigation
- **Main window:** ttk Notebook tabs at the top. The selected tab is Sheet with a teal top line, and hover is Chalk Teal.
- **Settings:** a sunken Navigation Treeview.

### Status items
Each status item in the header (`Status.TMenubutton`) is:
- a dot mark;
- a sentence ("Logseq: connected");
- a menu of the actions for that state.

It takes keyboard focus.

### Configuration banner
- A Warn Wash band with a Warn border, a warn dot, one sentence, and the actions "Show in Log" and "Open Settings".
- It replaces red error text.

### Tooltip
- An undecorated popup in Sheet with an Outline border and Hint type, after a 500 ms rest.
- A disabled action's tooltip gives the reason it is disabled.

## Do's and Don'ts

### Do:
- **Do** take every colour from `TOKENS` and every font from the named fonts; add a token, and its contrast pair, before using a new colour.
- **Do** pair each status mark with words, and give every disabled action a reason in the status line and its tooltip.
- **Do** use the Accent button once per window.
- **Do** separate sections with Section headings and 8 to 24 px of space.

### Don't:
- **Don't** set `bg`, `fg` or `font` on a widget; classic Tk widgets get their colours from the option database.
- **Don't** use classic `tk.Button`, `tk.Checkbutton` or coloured `tk.Label` in place of the themed widgets.
- **Don't** use Rule (`border`) as the only outline of a control; it reaches 1.4:1.
- **Don't** show state by colour alone, and don't use pure red or green backgrounds.
