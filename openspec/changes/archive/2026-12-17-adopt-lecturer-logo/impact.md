# Impact: adopt-lecturer-logo

## Reviewed baseline

- Revision `416a676` on branch `fix-release-uv-pin`, plus the uncommitted working tree of the archived change `2026-12-07-streamline-content-ribbons`.
- `openspec/specs/suite-distribution/spec.md`, requirements "Name the Logseq Lecturer components" and "Name the Lecturer release assets".
- `openspec/specs/suite-foundation/architecture/implementation-map.md`, sections "Boundaries and composition" and "Required checks".
- `apps/lecturer-plugin/package.json`, `apps/lecturer-plugin/src/startup.js`, `apps/lecturer-plugin/scripts/build.mjs`, `scripts/suite.py`, `scripts/release.py`, `scripts/appimage.py`, `apps/lecturer-app/app/gui.py`, `apps/lecturer-app/pyproject.toml`.
- Evidence gap: on 2026-12-07 `npm run migration:check` failed before this change because `openspec/catalog.json` differs from its declared hash. `npm run check` passed. This change does not own that failure.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `suite-distribution` | Owner | Contract delta | New requirement "Show the Lecturer logo in both components". |
| `suite-foundation` | Consumer (import evidence, required checks) | Implementation only | `docs/migration/destination-changes.json` declares the replaced PNG files and the changed plugin files. No requirement changes. |
| `authoring-setup`, `authoring-ribbons` | Consumer of the plugin bundle | Unchanged | The toolbar button keeps its key, handler and accessible label. Only its visible content changes. |

## Boundary assessment

- **Show the plugin in Logseq (Authoring delivery).** Driving entry point: `start` in `apps/lecturer-plugin/src/startup.js`, which registers the toolbar item through the SDK. Disposition: change the toolbar template only. The listing icon is declared in `package.json` and read by Logseq itself. No outbound port is involved, because Logseq loads the icon file from the plugin folder.
- **Show the desktop window (Publishing delivery).** Driving adapter: `set_icon` in `apps/lecturer-app/app/gui.py`. Disposition: reuse unchanged. The method keeps reading `assets/icon16.png` and `assets/icon64.png`.
- **Build and check release artifacts (distribution tooling).** Entry points: `build` in `scripts/suite.py`, `check` in `scripts/release.py`, `main` in `scripts/appimage.py`. Disposition: change the payload lists and the AppImage icon source.

No cross-context contract, port or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary, ADR records: not affected.
- `openspec/specs/suite-distribution/spec.md`: one added requirement, merged during integration.
- Implementation map: reused without change.
- `docs/brand/`: source drawings, already present.
- `docs/migration/destination-changes.json`: new hashes for the replaced PNG files and for the changed imported plugin files.

## arc42 impact

None. The handbook pages describe contexts, runtime and deployment structure. An icon file changes none of these views.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Author who opens Lecturer from the Logseq toolbar | `user-doc/migrate-from-publisher.md` step 1 and `user-doc/README.md` name the toolbar entry by its label "Lecturer", not by the letter | No change. The label stays valid. Apply re-reads both units and confirms that no page describes the button as "P". |
| Operator who installs the plugin ZIP | `user-doc/README.md` lists the installation steps, not the ZIP content | No change. The additional file needs no operator action. |
