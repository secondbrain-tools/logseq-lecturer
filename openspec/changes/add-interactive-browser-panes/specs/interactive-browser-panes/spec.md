# Interactive Browser Panes

## Purpose

Authoring prepares embedded pages during Edit lecture. Publishing plans their initial layout and lets a presenter use live pages during a Presentation. The change-local model defines Browser, Browser Pane, Group in a Browser, Browser tab, Browser layout and Live page.

## ADDED Requirements

### Requirement: Prepare a Browser during Edit lecture

Authoring SHALL offer an explicit Browser container on a Slide and retain the standalone Browser Pane. The Browser SHALL accept ordered Browser Panes and ordinary Groups of Browser Panes or further Groups. Authors SHALL be able to set the initial display, entry visibility as shown or tab only, initial locks on shown entries, labels, icons and relative track sizes. Columns and Rows SHALL reuse the existing layout names and values. The plugin SHALL use the installed tag prefix, contextual outline and inspector controls and guarded native save and read-back. Merely editing, checking or generating SHALL NOT open a destination or start a service.

#### Scenario: Prepare a demonstration

- **WHEN** an author saves a Browser with Columns, locked Editor, Group Demo with Rows at 2 to 1 containing Sampling and Console, and Docs as tab only
- **THEN** reopening the outline and inspector shows the same order, ratio and initial settings, and Demo retains the native Group identity
- **AND** an ordinary Group elsewhere on the Slide offers no tab or lock control.

#### Scenario: Retain a standalone placement

- **WHEN** a graph containing a standalone Browser Pane with an icon, a title, an HTTPS URL and explanatory children is opened after Install schema
- **THEN** the existing UUID, values and children remain intact and the author can present the page without adding a parent.

### Requirement: Plan the initial Browser layout

Publishing SHALL resolve target visibility before composing the Browser. Each remaining direct entry SHALL have one tab in outline order. A Group SHALL count as one tab and consume one visible page per displayed leaf. The initial visible entries SHALL fit within three pages per Browser, with at least one visible entry for a nonempty Browser. Each selectable Group SHALL fit by itself. Unset entries SHALL start shown. An empty Group after filtering SHALL be omitted. An entirely filtered Browser SHALL take no space.

Publishing SHALL reject unsupported members, unsupported split layouts, inconsistent track counts, invalid initial locks, impossible initial selections and invalid destinations with a located problem before replacing a completed Presentation. It SHALL preserve ordinary Group behavior outside the Browser.

#### Scenario: Locate an unfinished Browser Pane

- **WHEN** a Browser on Slide S3 "Demo" contains three configured Browser Panes and an untitled fourth Browser Pane without a destination
- **THEN** the problem identifies Browser Pane 4 as untitled on S3, tells the author to set Page source and its destination or remove the unused pane, and links to the fourth block in Problems after an automatic generation fails.

#### Scenario: Count pages inside a tab

- **WHEN** Editor, Demo containing two visible pages, and Docs all start shown
- **THEN** the problem identifies the Browser and the requested four pages, the previous Presentation stays current, and marking Docs as tab only permits the next generation.

#### Scenario: Visibility excludes a destination

- **WHEN** Console is excluded from the Presentation and the remaining tracks use equal proportions
- **THEN** Demo displays Sampling alone and the Presentation requests no Console destination.

### Requirement: Present browser panes

Publishing SHALL start Present browser panes when the deck first displays a planned Browser. It SHALL display the initial selection, accept commands for that occurrence until the deck closes or is replaced, and retain its layout on a return to the Slide. Each command SHALL either install a complete valid arrangement or leave the previous one intact with accessible feedback. Restore original layout SHALL restore authored layout, locks and display choices without resetting running pages. No presentation command SHALL write to the graph, Current build or Generation.

#### Scenario: Revisit and restore

- **WHEN** a presenter resizes Editor to 60 percent, switches to Docs, advances one Slide and returns
- **THEN** Docs is still visible and Editor retains its width
- **AND** restoring the original layout returns the authored equal columns and Demo while retaining the edited sample rate.

### Requirement: Choose how pages appear

Publishing SHALL support Browser with named tabs and address bars, Focus with a compact icon toolbar and no initial address bars, and Embed with only the embedded content and no presenter chrome. Embed SHALL use a single prepared page. Standalone placements without a display choice SHALL retain their label, optional icon, accessible frame title and content. Focus SHALL expose controls on activation and keyboard focus. Icon-only controls SHALL have accessible names.

For Browser and Focus, one control on the right of the tab strip SHALL toggle all address bars including subsequently selected pages. Outside explicit editing the address identifies only the host and optional port last requested by the presenter or configuration. It makes no claim about navigation inside a frame. A second control SHALL maximize the complete Browser within the presentation surface. A separate pane action SHALL temporarily enlarge one page. Restoring each level SHALL recover the underlying layout, tabs, locks and divider positions.

For an Icon value of `favicon`, a Browser or Focus tab or standalone label SHALL try the conventional `/favicon.ico` at the live page's requested HTTP(S) origin. It SHALL retain the default glyph until a usable image loads and on failure. The request SHALL omit the referrer and follow a change of origin. Editing, generating, an unopened page and Embed alone SHALL NOT initiate an icon request. Other Icon values SHALL remain literal text.

#### Scenario: Display a preview's own icon

- **WHEN** Preview starts as a spare tab with Icon set to `favicon` and the presenter first opens it at `http://localhost:5173/demo?rate=2`
- **THEN** the tab switches from its default glyph to the image at `http://localhost:5173/favicon.ico` after that image loads
- **AND** changing the port to 5174, where the image is missing, restores the glyph and leaves the new preview usable.

#### Scenario: Enlarge and restore both levels

- **WHEN** a presenter hides addresses, maximizes the Browser, selects Docs, maximizes Docs alone and restores the page
- **THEN** Editor and Docs fill the enlarged Browser with neither address visible
- **AND** restoring the Browser shows the Slide heading and footer again with Docs still selected.

#### Scenario: Present without a visible URL

- **WHEN** a Focus tab is configured with an HTTPS address ending in a private path and query
- **THEN** the initial controls show its named icon and no URL, and enabling addresses shows only the host and any explicit nondefault port.

#### Scenario: Embed a single experiment

- **WHEN** a presenter changes a slider on an Embed page
- **THEN** the experiment responds inside the allocated cell without a visible label, tab strip, address bar or split handle.

### Requirement: Fill the available height

Publishing SHALL use the remaining bounded Slide or cell height by default for a Browser and standalone Browser Pane, including the space consumed by their own controls. Siblings, titles, footer reservations, spacing and explicit tracks SHALL be respected. Multiple flexible Browsers in a flow SHALL share residual space equally. Fit to slide SHALL cap a preferred 380 px frame at available height. Custom SHALL use the authored positive length subject to the enclosing bounds. Unbounded flow SHALL use the preferred height unless explicitly sized. Resizing, font readiness, changing controls, splits and restoration SHALL recompute the viewport without reloading pages or changing media fitting precedence.

#### Scenario: Reclaim the address bar

- **WHEN** a single Browser has a 600 px bounded cell and controls occupying 80 px including a 30 px address row
- **THEN** the page has 520 px and grows to 550 px when the address row is hidden, within two CSS pixels before deck scaling.

#### Scenario: Preserve the rest of the Slide

- **WHEN** a 700 px content area contains a 100 px introduction, a 20 px gap and a standalone Browser Pane
- **THEN** the pane including its label occupies 580 px without pushing the footer out of view.

### Requirement: Switch tabs and protect locked entries

Selecting an already visible tab SHALL focus its entry. Selecting another tab SHALL replace the active unlocked entry, or the most recently active eligible unlocked entry, with outline order breaking ties. A locked tab SHALL keep its position and membership through ordinary switching, movement, grouping, removal and ungrouping. A lock SHALL permit interaction, divider resizing and temporary maximization. Explicit unlock or restoring the authored arrangement SHALL release a temporary lock. With no eligible replacement or insufficient capacity the command SHALL leave all entries intact and explain the constraint.

#### Scenario: Switch away from a locked editor

- **WHEN** Editor is active and locked beside Demo and the presenter selects Docs
- **THEN** Docs replaces the complete Demo group, the editor stays on the same side and selecting Demo again restores both member pages and their previous split.

#### Scenario: All entries are locked

- **WHEN** Editor and Demo are both locked and Docs is selected
- **THEN** both stay visible and the presenter receives an instruction to unlock an entry. Unlocking Demo allows the same switch.

### Requirement: Split relative to the selected entry

The Split menu SHALL identify the reference entry and let the presenter choose a compatible tab or an unlocked visible entry to place on its left, right, above or below. Left and right SHALL create adjacent columns. Above and below SHALL create adjacent rows. A local split SHALL divide the reference region and preserve unaffected regions as space permits. Repositioning an existing entry SHALL move it once. At the three-page limit the menu SHALL offer valid moves without adding a fourth page. The same operations SHALL be reachable from the tab or pane context menu and without a secondary click.

The presenter SHALL be able to resize both axes with pointer and keyboard, swap eligible entries and return an unlocked entry to the tab strip without closing it. Closing a split SHALL give its remaining sibling the released space. The last visible entry SHALL remain. When widths cannot support adjacent panes the view SHALL stack in reading order and restore the chosen arrangement when space returns.

The layout picker SHALL offer two or three columns, two or three rows and each of the four positions for one large page beside a pair. It SHALL preserve the visible membership of locked entries and indicate unavailable arrangements. Each direction control SHALL identify the new position visually and by name.

#### Scenario: Four positions for Console

- **WHEN** Editor occupies the left half, Sampling is active on the right, and Console is placed to the left of Sampling
- **THEN** the order is Editor, Console, Sampling with the editor region preserved where minimum widths allow
- **AND** moving Console to the right of Sampling yields Editor, Sampling, Console with only one Console instance.

#### Scenario: Change just the right column

- **WHEN** Console is placed below Sampling beside a locked Editor and the presenter moves their divider to 70 percent
- **THEN** Sampling occupies the upper 70 percent of that column and Editor still spans its full height
- **AND** moving Console above Sampling reverses their vertical order without moving Editor.

#### Scenario: Rearrange at capacity

- **WHEN** Editor is locked on the left, Sampling and Console are visible on the right, and the presenter opens Split for Sampling
- **THEN** Console is available to move, Editor is excluded as a movable source and Docs cannot be added as a fourth page
- **AND** selecting the three-column arrangement keeps Editor on the left.

### Requirement: Group and ungroup during the presentation

Publishing SHALL allow the presenter to group adjacent unlocked entries forming a complete split region into one named tab and ungroup it in place. The group SHALL retain its ordered members, internal orientation and proportions across tab changes. Ungrouping SHALL restore individually selectable tabs with the same live pages and geometry. A member can then return to the tab strip. Groups SHALL expose their membership and page count. The Split menu SHALL offer each eligible grouping operation exactly once in the Group section, separately from placement and active-entry actions.

#### Scenario: Avoid duplicate grouping commands

- **WHEN** Editor is locked on the left and separate Sampling and Console entries share the right column with Console active
- **THEN** the menu contains exactly one “Group Sampling + Console” under Group and no copy under Split or Console
- **AND** invoking it produces one two-page tab whose menu offers Ungroup.

#### Scenario: Keep a demonstration without its log

- **WHEN** the presenter ungroups Demo and moves Console to tabs
- **THEN** Sampling fills the released area, Console remains available as a tab and reopening it below Sampling retains the previously entered sample rate.

### Requirement: Edit a live page address

In Browser and Focus, the visible address row SHALL let a presenter inspect and edit the requested HTTP(S) URL of a Website, available preview or service page. Only the editor SHALL show its full path, query and fragment. The private code-server project binding SHALL remain read-only and unavailable bindings SHALL stay unavailable. Enter or the Go action SHALL navigate only that live page. Escape or leaving the editor without confirming SHALL discard the draft. Invalid or credential-bearing addresses SHALL leave the page intact and explain the error.

Reload and Open in new tab SHALL use the confirmed address. The presenter SHALL be able to restore the configured address independently of the layout. The change SHALL follow the live page through tab and Slide transitions. A new deck, changed binding or session revocation SHALL discard it. Editing SHALL NOT write the graph, a generated file or desktop settings.

#### Scenario: Change a port and query during a demonstration

- **WHEN** a presenter changes Preview from HTTP port 5173 to 5174 with query `rate=2` and confirms
- **THEN** Preview loads the requested query on port 5174 while an adjacent Editor retains its unsaved text
- **AND** the closed address row shows the new port without the query and restoring the address returns to port 5173.

#### Scenario: Reject invalid navigation

- **WHEN** a presenter enters a script URL, attempts to navigate and presses Escape
- **THEN** the current page stays loaded, the address error clears and the Slide remains selected.

### Requirement: Preserve page identity and control focus

Publishing SHALL keep an opened live page through switching, regrouping, resizing and maximization without navigating or recreating it. Sharing across Slides SHALL require matching explicit session and page keys and compatible destinations in the same deck. Conflicting definitions or simultaneous placements of one shared page SHALL fail planning. A different deck or delivery SHALL NOT inherit live pages. Normal focus and editing inside an iframe SHALL remain local. The outer controls SHALL support keyboard navigation, visible focus, menu dismissal, a reachable return to the Slide and restoration without requiring events from another origin.

#### Scenario: Continue a demonstration across Slides

- **WHEN** Slide 12 edits the running page identified by session signals and page sample, and Slide 14 embeds the same page alone
- **THEN** the value remains changed and the fixture reports one initial load. A separate unnamed placement of the same URL starts independently.

#### Scenario: Return to the deck

- **WHEN** the presenter adjusts a divider with arrow keys and closes an open outer menu with Escape
- **THEN** the Slide index is unchanged and focus returns to the menu trigger. After returning focus to the Slide, Right advances it.

### Requirement: Resolve live coding destinations only in an authorized session

The Live Coding preset SHALL prepare an editor and a separate preview as the initial pair. An optional third page MAY supply a console through its own destination. The preset SHALL NOT require a second terminal or infer process activation from a tab, icon or project name.

Publishing SHALL retain direct HTTP(S) URL, configured domain preset and explicit port handling for existing panes. For an explicit code-server destination it SHALL use only the selected, enabled, healthy runtime and a validated project within its private session work area. No privileged fallback to another host, arbitrary local path or guessed port is permitted. Repeated session refreshes SHALL NOT restart or reload an unchanged destination. Session stop, expiry or conflicting identity SHALL revoke runtime bindings. Existing Preview startup failure and cleanup behavior SHALL be preserved.

#### Scenario: Open a project once

- **WHEN** a presenter opens a Live Coding example using the enabled code-server and a separately configured preview and switches between both views
- **THEN** the editor opens the chosen session project, one editor service serves that session, and no console or additional service starts from the preset.

#### Scenario: Reject a project outside the session

- **WHEN** the selected project is an absolute path, contains a parent traversal or resolves through a link outside the authorized project root
- **THEN** no editor receives that destination, the presenter receives a located error and no outside file changes.

#### Scenario: Runtime activation remains explicit

- **WHEN** a generated Presentation includes a Code server pane, the runtime is selected in the composition but disabled for Preview, and the presenter opens that tab
- **THEN** the tab reports an unavailable editor, an independent Docs page still works and no code-server process starts.

### Requirement: Preserve usable fallbacks and static output

Publishing SHALL reject malformed or credential-bearing destinations before publication and render authored values as data. For an unavailable runtime binding, the Presentation SHALL keep other pages usable when the deck is available and identify the affected entry. For a blocked external embed the presenter SHALL retain access to a safe open-in-new-tab action for a validated explicit URL without requiring reliable detection of cross-origin failure. Reload SHALL be explicit and limited to the chosen page. Session-derived addresses and private paths SHALL stay out of public artifacts.

The Document SHALL retain each included pane's authored static content and safe authored URL in outline order, including tab-only entries, independently of live visibility, with the existing `DOCUMENT_BROWSER_STATIC` information notice. It SHALL contain no runtime controls or session destinations.

#### Scenario: A site refuses framing

- **WHEN** Docs disallows embedding while the presenter is editing a local example
- **THEN** Docs can be opened separately without sharing an opener and the editor keeps its unsaved text.

#### Scenario: Print the demonstration

- **WHEN** a Browser includes a runtime editor with a written explanation and a tab-only Docs entry with a public URL
- **THEN** the PDF includes the explanation followed by the Docs link and contains no runtime port, project path or tab strip. The static fallback is reported as information.
