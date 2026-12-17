# Proposal: adopt-lecturer-logo

## Why and outcome

Logseq Lecturer has no consistent visual identity. The inspected state on 2026-12-07 is:

- The plugin declares no listing icon, and its toolbar button shows the letter "P", a leftover of the earlier product name Publisher.
- The desktop application uses four PNG files in `apps/lecturer-app/app/assets/` that show an open book with the letters "L" and "P".
- `scripts/appimage.py` writes a placeholder desktop-entry icon with the text "LP".

The user selected the logo concept "outline on a slide" on 2026-12-07 and asked to adopt it in the plugin and the desktop application. The source drawings are in `docs/brand/`. After this change an operator recognizes both components by the same logo in the Logseq plugin list, the Logseq toolbar, the desktop window and the AppImage desktop entry.

## Scope and acceptance

In scope:

- The plugin declares and ships the logo as its listing icon, and the toolbar button shows the single-color mark.
- The desktop application shows the logo as its window icon, and the AppImage uses it as its desktop-entry icon.
- The plugin ZIP assembly and the release checker accept exactly one additional payload file, the icon.
- One executable check keeps the shipped copies identical to the source drawings.

Acceptance examples are the scenarios in `specs/suite-distribution/spec.md` of this change.

Not in scope: a macOS or Windows icon format, a favicon for the generated books, logos inside generated presentations or PDFs, and any change to display names, plugin ID, package names or release asset names.

## Owning contexts and architecture

The logo is distribution and presentation metadata. It belongs to the `suite-distribution` capability and adds no domain behavior to Authoring or Publishing. The change reuses the existing composition points: the plugin startup registration in `apps/lecturer-plugin/src/startup.js`, the Tk adapter in `apps/lecturer-app/app/gui.py`, and the build and release tooling in `scripts/`. The implementation map needs no new boundary.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-distribution`: adds the requirement that both components show the Lecturer logo and that the plugin ZIP carries its icon file.

## Decisions and risks

- **Decision (user, 2026-12-07):** logo concept A, colors taken from the Logseq application icon, adoption in plugin and desktop application.
- **Proposal, not yet confirmed:** the four existing desktop PNG files are replaced in place. The user approved adoption before the existing files were reported. Task 2.3 is blocked until the user confirms the replacement.
- **Unknown:** whether Logseq keeps an inline SVG in a toolbar item template. The plugin E2E run in Logseq 2.0.2 decides this. If the SVG is removed, the button falls back to the letter "L" and the mark stays limited to the listing icon.
- **Risk:** adding `icon` to the plugin `package.json` changes the plugin build fingerprint. Earlier artifact-bound qualification receipts do not cover the rebuilt bundle.
- **Risk:** the working tree holds the uncommitted work of the archived change `2026-12-07-streamline-content-ribbons`. Apply rebuilds `apps/lecturer-plugin/dist/` and edits `docs/migration/destination-changes.json`, which that work also modified. Apply starts only after the user confirms that this is safe.
