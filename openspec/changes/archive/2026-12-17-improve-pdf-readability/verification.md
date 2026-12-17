# Verification: improve-pdf-readability

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `neutral-default-theme` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `apps/lecturer-app/MODULAR_TEMPLATES.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/system-architecture/implementation-map.md`
- `user-doc/themes.md`

- Reviewed the shared requirement with ship-fonts-with-themes and applied the later implemented rule while preserving the other named scenarios.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-15 on branch `fix-demo-graph-findings`, on top of `d387de8`, in the same uncommitted checkout as the changes applied before it.

- **Delivered:** tasks 1.1 to 5.1. Each scenario of the added requirement is proved by an automated test named below.
- **Decided by the lecturer on 2026-12-15, after comparing samples:** margins of 25 mm; justified paragraphs, including notes; left-aligned bullet lists.
- **Margin token (task 1.3):** the renderer sets the margin after the Template's shell. The shell does not read tokens.
- **Found during Apply:** the cheat sheet of the Demo graph sets its **Theme font** to DejaVu Sans. At 11 pt in two columns this wide font broke row labels within a word. The Demo graph now names Source Sans 3 there. A Publication of an author with **Theme font** DejaVu Sans and two columns can show the same effect.
- **Page counts:** Demo tour 60 pages before, 63 after; cheat sheet 5 before, 5 after.
- **Limits:** the lecturer has seen the samples, not yet a handout of an own lecture.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Font files

Source: Adobe, release 3.052R, `https://github.com/adobe-fonts/source-sans/releases/download/3.052R/TTF-source-sans-3.052R.zip`, 2,478,353 bytes, SHA-256 `1b0dd1ec44b39f1dd98bbd153a1a3815f083639874ddee02c842bd601bad3d21`. `OFL.txt` is the file `LICENSE.md` of the same release. The app's font reader reports the family `Source Sans 3` with the weights 400 and 700, each upright and italic.

| File | SHA-256 |
| --- | --- |
| `OFL.txt` | `db4728023c37bd1db542fd14ff9e4f3bcc23836b8374f6fe1f2351d38c2996d5` |
| `SourceSans3-Bold.ttf` | `9214b9d95e4231c609802815c2646c98174e2102d0d37f88978a7f8e71006e6a` |
| `SourceSans3-BoldIt.ttf` | `7978291fc1bf314db887e0366853b33c5cf2e964c7b95cfb9ce403a6ec46a842` |
| `SourceSans3-It.ttf` | `192afd78f0f54a3c69eaf02d43f4d9a821e9d6110e41d3d25d61a7385cd580e4` |
| `SourceSans3-Regular.ttf` | `4644c81b86ec9caaa76b634889968ed3c4f4f52f054855933acc7c2b21e53b0f` |

## Results

| Subject | Check | Result |
| --- | --- | --- |
| Font, size, margin and bold face; **Theme font** first; values of a Theme; alignment; two columns; code; a font that is not shipped; distances that follow the size; Document without a Template | `apps/lecturer-app/tests/native/test_document_look.py`, with the real Template, renderer and compiler | Failed first, except the unchanged Document without a Template; then pass. |
| Catalog output and available families | `test_cli_catalog.py`, `test_theme_fonts.py` | Expectations of five tests changed: they list the new tokens and family, and the PDF's default font. No other Document test changed. |
| Complete tests | `npm test` | Pass: plugin 613, Demo tools 63, app 1,291. |
| Production browser suite | Complete run | 80 of 96 pass. The 16 failures were recorded before this change. |
| Demo graph in Logseq 2.0.2 | `npm run demo:check` | 8 of 8 pass, with the new look in the tour and the cheat sheet. |
| Repository | `npm run check`, `contracts:check`, `test:architecture`, `migration:check`, book build, `docs-check.py`, strict OpenSpec validation | Pass. |
